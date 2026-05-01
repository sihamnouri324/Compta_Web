<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\SmartDocumentScanResource;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\SmartDocumentScan;
use App\Services\SmartDocumentScanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SmartDocumentScanController extends Controller
{
    public function __construct(
        private SmartDocumentScanService $scanService
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $query = SmartDocumentScan::query()
            ->where('user_id', $request->user()->id)
            ->with(['importedInvoice.client', 'importedExpense']);

        if ($type = $request->get('type')) {
            $query->where('document_type', $type);
        }

        if ($status = $request->get('status')) {
            $query->where('status', $status);
        }

        $query->search($request->get('search'));
        $query->forPeriod($request->get('date_from'), $request->get('date_to'));

        $documents = $query->latest()->paginate($request->integer('per_page', 12));

        $statsBase = SmartDocumentScan::query()->where('user_id', $request->user()->id);

        return response()->json([
            'success' => true,
            'data' => SmartDocumentScanResource::collection($documents),
            'meta' => [
                'total' => $documents->total(),
                'per_page' => $documents->perPage(),
                'current_page' => $documents->currentPage(),
                'last_page' => $documents->lastPage(),
            ],
            'stats' => [
                'total_documents' => (clone $statsBase)->count(),
                'pending_imports' => (clone $statsBase)->where('status', SmartDocumentScan::STATUS_ANALYZED)->count(),
                'total_ventes' => (clone $statsBase)->where('document_type', SmartDocumentScan::TYPE_VENTE)->count(),
                'total_achats' => (clone $statsBase)->where('document_type', SmartDocumentScan::TYPE_ACHAT)->count(),
                'total_ttc' => round((clone $statsBase)->sum('amount_ttc'), 2),
            ],
            'message' => 'OK',
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'document' => 'nullable|file|mimes:jpg,jpeg,png,pdf,txt|max:10240',
            'ocr_text' => 'nullable|string|max:20000',
            'source_type' => 'nullable|in:upload,camera',
        ]);

        if (! $request->hasFile('document') && blank($data['ocr_text'] ?? null)) {
            return response()->json([
                'success' => false,
                'message' => 'Upload a document or provide OCR text.',
                'errors' => [
                    'document' => ['A document or OCR text is required.'],
                ],
            ], 422);
        }

        $analysis = $this->scanService->analyze(
            $request->file('document'),
            $data['ocr_text'] ?? null,
            $data['source_type'] ?? 'upload'
        );

        $scan = SmartDocumentScan::create(array_merge($analysis, [
            'user_id' => $request->user()->id,
        ]));

        return response()->json([
            'success' => true,
            'data' => new SmartDocumentScanResource($scan),
            'message' => 'Document analyzed successfully.',
        ], 201);
    }

    public function import(Request $request, SmartDocumentScan $smartScan): JsonResponse
    {
        $this->authorizeScan($request, $smartScan);

        $payload = $request->validate([
            'document_type' => 'nullable|in:vente,achat,cnss,banque,autre',
            'company_name' => 'nullable|string|max:255',
            'reference_number' => 'nullable|string|max:255',
            'document_date' => 'nullable|date',
            'amount_ht' => 'nullable|numeric|min:0',
            'tva_amount' => 'nullable|numeric|min:0',
            'amount_ttc' => 'nullable|numeric|min:0',
            'payment_method' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:1000',
        ]);

        DB::beginTransaction();
        try {
            $smartScan->fill($payload);
            $smartScan->document_type = $payload['document_type'] ?? $smartScan->document_type;
            $smartScan->target_model = $smartScan->document_type === SmartDocumentScan::TYPE_VENTE
                ? SmartDocumentScan::TARGET_INVOICE
                : SmartDocumentScan::TARGET_EXPENSE;

            $amountHt = $smartScan->amount_ht ?? 0;
            $tvaAmount = $smartScan->tva_amount ?? 0;
            $amountTtc = $smartScan->amount_ttc ?? ($amountHt + $tvaAmount);

            if ($smartScan->target_model === SmartDocumentScan::TARGET_INVOICE) {
                $client = Client::firstOrCreate(
                    [
                        'user_id' => $request->user()->id,
                        'name' => $smartScan->company_name ?: 'Client SmartComptaScan',
                    ],
                    [
                        'email' => null,
                        'phone' => null,
                        'address' => null,
                        'notes' => 'Created automatically by SmartComptaScan',
                    ]
                );

                $invoice = Invoice::create([
                    'user_id' => $request->user()->id,
                    'client_id' => $client->id,
                    'invoice_number' => $smartScan->reference_number ?: Invoice::generateNumber(),
                    'date' => $smartScan->document_date ?: now()->toDateString(),
                    'status' => 'pending',
                    'tva_rate' => $amountHt > 0 ? round(($tvaAmount / $amountHt) * 100, 2) : 20,
                    'notes' => $payload['notes'] ?? 'Imported from SmartComptaScan',
                    'payment_terms' => $smartScan->payment_method,
                    'total_ht' => 0,
                    'tva_amount' => 0,
                    'total_ttc' => 0,
                ]);

                $invoice->items()->create([
                    'description' => $smartScan->meta['suggested_item_description'] ?? 'Imported from SmartComptaScan',
                    'quantity' => 1,
                    'unit_price' => $amountHt > 0 ? $amountHt : $amountTtc,
                ]);
                $invoice->recalculate();

                $smartScan->status = SmartDocumentScan::STATUS_IMPORTED;
                $smartScan->imported_invoice_id = $invoice->id;
                $smartScan->imported_expense_id = null;
            } else {
                $expense = Expense::create([
                    'user_id' => $request->user()->id,
                    'category' => $payload['category'] ?? ($smartScan->meta['suggested_category'] ?? 'autres'),
                    'description' => $smartScan->company_name
                        ? 'SmartComptaScan - '.$smartScan->company_name
                        : 'Imported from SmartComptaScan',
                    'amount' => $amountTtc > 0 ? $amountTtc : ($amountHt + $tvaAmount),
                    'date' => $smartScan->document_date ?: now()->toDateString(),
                    'receipt_path' => $smartScan->file_path,
                    'is_deductible' => true,
                    'notes' => $payload['notes'] ?? $smartScan->reference_number,
                ]);

                $smartScan->status = SmartDocumentScan::STATUS_IMPORTED;
                $smartScan->imported_expense_id = $expense->id;
                $smartScan->imported_invoice_id = null;
            }

            $smartScan->save();
            DB::commit();

            return response()->json([
                'success' => true,
                'data' => new SmartDocumentScanResource($smartScan->fresh(['importedInvoice.client', 'importedExpense'])),
                'message' => 'Document imported successfully.',
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function export(Request $request): StreamedResponse
    {
        $rows = SmartDocumentScan::query()
            ->where('user_id', $request->user()->id)
            ->search($request->get('search'))
            ->forPeriod($request->get('date_from'), $request->get('date_to'))
            ->when($request->get('type'), fn ($query, $type) => $query->where('document_type', $type))
            ->latest()
            ->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="smart-compta-scan-export.csv"',
        ];

        return response()->streamDownload(function () use ($rows) {
            $handle = fopen('php://output', 'w');
            fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));
            fputcsv($handle, ['Date', 'Type', 'Nom', 'Reference', 'HT', 'TVA', 'TTC', 'Paiement', 'Statut']);

            foreach ($rows as $row) {
                fputcsv($handle, [
                    optional($row->document_date)->toDateString(),
                    $row->document_type,
                    $row->company_name,
                    $row->reference_number,
                    $row->amount_ht,
                    $row->tva_amount,
                    $row->amount_ttc,
                    $row->payment_method,
                    $row->status,
                ]);
            }

            fclose($handle);
        }, 'smart-compta-scan-export.csv', $headers);
    }

    private function authorizeScan(Request $request, SmartDocumentScan $smartScan): void
    {
        if ($smartScan->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized.');
        }
    }
}
