<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Invoice\StoreInvoiceRequest;
use App\Http\Requests\Invoice\UpdateInvoiceRequest;
use App\Http\Resources\Invoice\InvoiceResource;
use App\Models\Invoice;
use App\Services\InvoiceExcelService;
use App\Services\InvoicePdfService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InvoiceController extends Controller
{
    public function __construct(
        private InvoicePdfService $pdfService,
        private InvoiceExcelService $excelService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Invoice::query()
                        ->where('user_id', $request->user()->id)
                        ->with(['client', 'items']);

        if ($search = $request->get('search')) {
            $query->search($search);
        }
        if ($status = $request->get('status')) {
            $query->byStatus($status);
        }
        if ($clientId = $request->get('client_id')) {
            $query->where('client_id', $clientId);
        }

        $query->forPeriod($request->get('date_from'), $request->get('date_to'));

        $sortField = $request->get('sort_by', 'date');
        $sortDir   = $request->get('sort_dir', 'desc');
        $query->orderBy($sortField, $sortDir);

        $invoices = $query->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data'    => InvoiceResource::collection($invoices),
            'meta'    => [
                'total'        => $invoices->total(),
                'per_page'     => $invoices->perPage(),
                'current_page' => $invoices->currentPage(),
                'last_page'    => $invoices->lastPage(),
            ],
            'message' => 'OK',
        ]);
    }

    public function store(StoreInvoiceRequest $request): JsonResponse
    {
        DB::beginTransaction();
        try {
            $data = $request->validated();

            $invoice = Invoice::create([
                'user_id'        => $request->user()->id,
                'client_id'      => $data['client_id'],
                'invoice_number' => Invoice::generateNumber(),
                'date'           => $data['date'],
                'due_date'       => $data['due_date'] ?? null,
                'status'         => $data['status'] ?? Invoice::STATUS_DRAFT,
                'tva_rate'       => $data['tva_rate'] ?? 20,
                'notes'          => $data['notes'] ?? null,
                'total_ht'       => 0,
                'tva_amount'     => 0,
                'total_ttc'      => 0,
            ]);

            foreach ($data['items'] as $item) {
                $invoice->items()->create([
                    'description' => $item['description'],
                    'quantity'    => $item['quantity'],
                    'unit_price'  => $item['unit_price'],
                ]);
            }

            $invoice->recalculate();
            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Invoice created successfully.',
                'data'    => new InvoiceResource($invoice->load(['client', 'items'])),
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function show(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeInvoice($request, $invoice);
        $invoice->load(['client', 'items', 'user']);

        return response()->json([
            'success' => true,
            'data'    => new InvoiceResource($invoice),
            'message' => 'OK',
        ]);
    }

    public function update(UpdateInvoiceRequest $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeInvoice($request, $invoice);

        DB::beginTransaction();
        try {
            $data = $request->validated();

            $invoice->update([
                'client_id' => $data['client_id'] ?? $invoice->client_id,
                'date'      => $data['date']       ?? $invoice->date,
                'due_date'  => $data['due_date']   ?? $invoice->due_date,
                'status'    => $data['status']     ?? $invoice->status,
                'tva_rate'  => $data['tva_rate']   ?? $invoice->tva_rate,
                'notes'     => $data['notes']      ?? $invoice->notes,
            ]);

            if (isset($data['items'])) {
                $invoice->items()->delete();
                foreach ($data['items'] as $item) {
                    $invoice->items()->create([
                        'description' => $item['description'],
                        'quantity'    => $item['quantity'],
                        'unit_price'  => $item['unit_price'],
                    ]);
                }
                $invoice->recalculate();
            }

            DB::commit();

            return response()->json([
                'success' => true,
                'message' => 'Invoice updated successfully.',
                'data'    => new InvoiceResource($invoice->fresh(['client', 'items'])),
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function destroy(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeInvoice($request, $invoice);
        $invoice->delete();

        return response()->json([
            'success' => true,
            'message' => 'Invoice deleted.',
            'data'    => null,
        ]);
    }

    public function updateStatus(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorizeInvoice($request, $invoice);
        $request->validate(['status' => 'required|in:draft,sent,pending,paid,overdue,cancelled']);
        $invoice->update(['status' => $request->status]);

        return response()->json([
            'success' => true,
            'message' => 'Status updated.',
            'data'    => new InvoiceResource($invoice->fresh()),
        ]);
    }

    public function exportPdf(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);
        $invoice->load(['client', 'items', 'user']);

        return $this->pdfService->generate($invoice);
    }

    public function exportExcel(Request $request, Invoice $invoice)
    {
        $this->authorizeInvoice($request, $invoice);
        $invoice->load(['client', 'items', 'user']);

        return $this->excelService->generate($invoice);
    }

    private function authorizeInvoice(Request $request, Invoice $invoice): void
    {
        if ($invoice->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized.');
        }
    }
}
