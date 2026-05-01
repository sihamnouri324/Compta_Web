<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Expense\StoreExpenseRequest;
use App\Http\Requests\Expense\UpdateExpenseRequest;
use App\Http\Resources\Expense\ExpenseResource;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Expense::query()->where('user_id', $request->user()->id);

        if ($search = $request->get('search')) {
            $query->search($search);
        }
        if ($category = $request->get('category')) {
            $query->where('category', $category);
        }
        $query->forPeriod($request->get('date_from'), $request->get('date_to'));

        $expenses = $query->orderByDesc('date')
                          ->paginate($request->get('per_page', 15));

        return response()->json([
            'success' => true,
            'data'    => ExpenseResource::collection($expenses),
            'meta'    => [
                'total'        => $expenses->total(),
                'sum'          => round((clone $query)->sum('amount'), 2),
                'per_page'     => $expenses->perPage(),
                'current_page' => $expenses->currentPage(),
                'last_page'    => $expenses->lastPage(),
            ],
            'message' => 'OK',
        ]);
    }

    public function store(StoreExpenseRequest $request): JsonResponse
    {
        $expense = Expense::create(array_merge(
            $request->validated(),
            ['user_id' => $request->user()->id]
        ));

        return response()->json([
            'success' => true,
            'message' => 'Expense created.',
            'data'    => new ExpenseResource($expense),
        ], 201);
    }

    public function show(Request $request, Expense $expense): JsonResponse
    {
        $this->authorizeExpense($request, $expense);
        return response()->json([
            'success' => true,
            'data'    => new ExpenseResource($expense),
            'message' => 'OK',
        ]);
    }

    public function update(UpdateExpenseRequest $request, Expense $expense): JsonResponse
    {
        $this->authorizeExpense($request, $expense);
        $expense->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Expense updated.',
            'data'    => new ExpenseResource($expense->fresh()),
        ]);
    }

    public function destroy(Request $request, Expense $expense): JsonResponse
    {
        $this->authorizeExpense($request, $expense);
        $expense->delete();

        return response()->json([
            'success' => true,
            'message' => 'Expense deleted.',
            'data'    => null,
        ]);
    }

    public function categories(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data'    => Expense::CATEGORIES,
            'message' => 'OK',
        ]);
    }

    private function authorizeExpense(Request $request, Expense $expense): void
    {
        if ($expense->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized.');
        }
    }
}
