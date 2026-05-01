<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\SmartDocumentScan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $userId    = $request->user()->id;
        $year      = $request->get('year', now()->year);
        $month     = $request->get('month');

        // ── KPI Cards ────────────────────────────────────────────────────────────
        $revenueQuery = Invoice::where('user_id', $userId)
                               ->where('status', 'paid')
                               ->whereYear('date', $year);
        if ($month) $revenueQuery->whereMonth('date', $month);

        $totalRevenue   = $revenueQuery->sum('total_ttc');
        $totalRevenueHt = $revenueQuery->sum('total_ht');

        $expenseQuery = Expense::where('user_id', $userId)->whereYear('date', $year);
        if ($month) $expenseQuery->whereMonth('date', $month);
        $totalExpenses  = $expenseQuery->sum('amount');

        $totalClients   = Client::where('user_id', $userId)->count();

        $pendingRevenue = Invoice::where('user_id', $userId)
                                 ->whereIn('status', ['sent', 'draft'])
                                 ->sum('total_ttc');

        // ── Recent Invoices ──────────────────────────────────────────────────────
        $recentInvoices = Invoice::where('user_id', $userId)
                                 ->with('client:id,name')
                                 ->orderByDesc('date')
                                 ->limit(5)
                                 ->get(['id', 'invoice_number', 'client_id', 'date', 'total_ttc', 'status']);

        // ── Expense Breakdown by Category ────────────────────────────────────────
        $expenseByCategory = Expense::where('user_id', $userId)
                                    ->whereYear('date', $year)
                                    ->groupBy('category')
                                    ->select('category', DB::raw('SUM(amount) as total'))
                                    ->get();

        $invoiceCounts = Invoice::where('user_id', $userId)
                               ->whereYear('date', $year)
                               ->groupBy('status')
                               ->select('status', DB::raw('COUNT(*) as count'))
                               ->pluck('count', 'status');

        $smartScanBase = SmartDocumentScan::where('user_id', $userId);

        return response()->json([
            'success' => true,
            'data'    => [
                'summary' => [
                    'total_revenue'   => round($totalRevenue, 2),
                    'total_revenue_ht'=> round($totalRevenueHt, 2),
                    'total_expenses'  => round($totalExpenses, 2),
                    'net_profit'      => round($totalRevenue - $totalExpenses, 2),
                    'total_clients'   => $totalClients,
                    'pending_revenue' => round($pendingRevenue, 2),
                    'profit_margin'   => $totalRevenue > 0 ? round((($totalRevenue - $totalExpenses) / $totalRevenue) * 100, 2) : 0,
                    'active_clients'  => Invoice::where('user_id', $userId)->distinct('client_id')->count('client_id'),
                ],
                'invoice_counts'      => $invoiceCounts,
                'recent_invoices'     => $recentInvoices,
                'expense_by_category' => $expenseByCategory,
                'smart_scan'          => [
                    'total_documents'   => (clone $smartScanBase)->count(),
                    'pending_imports'   => (clone $smartScanBase)->where('status', SmartDocumentScan::STATUS_ANALYZED)->count(),
                    'imported_documents'=> (clone $smartScanBase)->where('status', SmartDocumentScan::STATUS_IMPORTED)->count(),
                ],
            ],
            'message' => 'OK',
        ]);
    }

    public function chartData(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $year   = $request->get('year', now()->year);

        // Monthly revenue vs expenses (12 months)
        $monthly = [];
        for ($m = 1; $m <= 12; $m++) {
            $revenue  = Invoice::where('user_id', $userId)
                               ->where('status', 'paid')
                               ->whereYear('date', $year)
                               ->whereMonth('date', $m)
                               ->sum('total_ttc');

            $expenses = Expense::where('user_id', $userId)
                               ->whereYear('date', $year)
                               ->whereMonth('date', $m)
                               ->sum('amount');

            $monthly[] = [
                'month'    => $m,
                'label'    => now()->setMonth($m)->format('M'),
                'revenue'  => round($revenue, 2),
                'expenses' => round($expenses, 2),
                'profit'   => round($revenue - $expenses, 2),
            ];
        }

        // Invoice status distribution
        $statusCounts = Invoice::where('user_id', $userId)
                               ->whereYear('date', $year)
                               ->groupBy('status')
                               ->select('status', DB::raw('COUNT(*) as count'))
                               ->get();

        return response()->json([
            'success' => true,
            'data'    => [
                'monthly_chart'    => $monthly,
                'invoice_statuses' => $statusCounts,
            ],
            'message' => 'OK',
        ]);
    }
}
