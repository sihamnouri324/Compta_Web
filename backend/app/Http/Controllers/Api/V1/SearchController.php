<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\SmartDocumentScan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate(['q' => 'required|string|min:2|max:100']);

        $term   = $request->get('q');
        $userId = $request->user()->id;

        $clients = Client::where('user_id', $userId)
            ->search($term)
            ->limit(5)
            ->get(['id', 'name', 'email', 'company']);

        $invoices = Invoice::where('user_id', $userId)
            ->search($term)
            ->with('client:id,name')
            ->limit(5)
            ->get(['id', 'invoice_number', 'client_id', 'date', 'total_ttc', 'status']);

        $documents = SmartDocumentScan::where('user_id', $userId)
            ->search($term)
            ->limit(5)
            ->get(['id', 'document_type', 'company_name', 'reference_number', 'status']);

        return response()->json([
            'success' => true,
            'data'    => [
                'clients'  => $clients->map(fn ($c) => [
                    'id'    => $c->id,
                    'type'  => 'client',
                    'label' => $c->name . ($c->company ? " ({$c->company})" : ''),
                    'sub'   => $c->email,
                ]),
                'invoices' => $invoices->map(fn ($i) => [
                    'id'     => $i->id,
                    'type'   => 'invoice',
                    'label'  => $i->invoice_number,
                    'sub'    => optional($i->client)->name . ' - ' . number_format($i->total_ttc, 2) . ' MAD',
                    'status' => $i->status,
                ]),
                'documents' => $documents->map(fn ($d) => [
                    'id'     => $d->id,
                    'type'   => 'smart-scan',
                    'label'  => $d->reference_number ?: ($d->company_name ?: 'Document scanne'),
                    'sub'    => strtoupper($d->document_type) . ' - ' . ($d->company_name ?: 'Sans nom'),
                    'status' => $d->status,
                ]),
            ],
            'message' => 'OK',
        ]);
    }
}
