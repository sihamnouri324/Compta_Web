<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Client\StoreClientRequest;
use App\Http\Requests\Client\UpdateClientRequest;
use App\Http\Resources\Client\ClientResource;
use App\Http\Resources\Invoice\InvoiceResource;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Client::query()->where('user_id', $request->user()->id);

        if ($search = $request->get('search')) {
            $query->search($search);
        }

        if ($sortBy = $request->get('sort_by', 'created_at')) {
            $query->orderBy($sortBy, $request->get('sort_dir', 'desc'));
        }

        $clients = $query->withCount('invoices')
                         ->withSum('invoices', 'total_ttc')
                         ->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data'    => ClientResource::collection($clients),
            'meta'    => [
                'total'        => $clients->total(),
                'per_page'     => $clients->perPage(),
                'current_page' => $clients->currentPage(),
                'last_page'    => $clients->lastPage(),
            ],
            'message' => 'OK',
        ]);
    }

    public function store(StoreClientRequest $request): JsonResponse
    {
        $client = Client::create(array_merge(
            $request->validated(),
            ['user_id' => $request->user()->id]
        ));

        return response()->json([
            'success' => true,
            'message' => 'Client created successfully.',
            'data'    => new ClientResource($client),
        ], 201);
    }

    public function show(Request $request, Client $client): JsonResponse
    {
        $this->authorizeClient($request, $client);

        $client->load('invoices.items');
        $client->loadCount('invoices');

        return response()->json([
            'success' => true,
            'data'    => new ClientResource($client),
            'message' => 'OK',
        ]);
    }

    public function update(UpdateClientRequest $request, Client $client): JsonResponse
    {
        $this->authorizeClient($request, $client);
        $client->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Client updated successfully.',
            'data'    => new ClientResource($client->fresh()),
        ]);
    }

    public function destroy(Request $request, Client $client): JsonResponse
    {
        $this->authorizeClient($request, $client);

        if ($client->invoices()->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete a client that still has invoices.',
                'data' => null,
            ], 422);
        }

        $client->delete();

        return response()->json([
            'success' => true,
            'message' => 'Client deleted successfully.',
            'data'    => null,
        ]);
    }

    public function invoices(Request $request, Client $client): JsonResponse
    {
        $this->authorizeClient($request, $client);

        $invoices = $client->invoices()
                           ->with('items')
                           ->orderByDesc('date')
                           ->paginate(10);

        return response()->json([
            'success' => true,
            'data'    => InvoiceResource::collection($invoices),
            'message' => 'OK',
        ]);
    }

    private function authorizeClient(Request $request, Client $client): void
    {
        if ($client->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized.');
        }
    }
}
