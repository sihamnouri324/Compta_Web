<?php
namespace App\Http\Controllers\Api\V1;
use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function revenue(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $year   = $request->year ?? date('Y');

        $monthly = Invoice::where('user_id', $userId)
            ->whereYear('date', $year)
            ->where('status', 'paid')
            ->select(DB::raw('MONTH(date) as month'), DB::raw('SUM(total_ttc) as revenue'), DB::raw('COUNT(*) as count'))
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        $yearly = Invoice::where('user_id', $userId)
            ->where('status', 'paid')
            ->select(DB::raw('YEAR(date) as year'), DB::raw('SUM(total_ttc) as revenue'))
            ->groupBy('year')
            ->orderBy('year')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => ['monthly' => $monthly, 'yearly' => $yearly],
        ]);
    }

    public function expenses(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $year   = $request->year ?? date('Y');

        $byCategory = Expense::where('user_id', $userId)
            ->whereYear('date', $year)
            ->select('category', DB::raw('SUM(amount) as total'), DB::raw('COUNT(*) as count'))
            ->groupBy('category')
            ->orderBy('total', 'desc')
            ->get();

        $byMonth = Expense::where('user_id', $userId)
            ->whereYear('date', $year)
            ->select(DB::raw('MONTH(date) as month'), DB::raw('SUM(amount) as total'))
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        return response()->json([
            'success' => true,
            'data'    => ['by_category' => $byCategory, 'by_month' => $byMonth],
        ]);
    }

    public function profit(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $year   = $request->year ?? date('Y');
        $months = range(1, 12);

        $revenue  = Invoice::where('user_id', $userId)->whereYear('date', $year)->where('status', 'paid')
            ->select(DB::raw('MONTH(date) as month'), DB::raw('SUM(total_ttc) as value'))
            ->groupBy('month')->pluck('value', 'month');

        $expenses = Expense::where('user_id', $userId)->whereYear('date', $year)
            ->select(DB::raw('MONTH(date) as month'), DB::raw('SUM(amount) as value'))
            ->groupBy('month')->pluck('value', 'month');

        $labels = ['Jan','Fév','Mar','Avr','Mai','Jui','Jul','Aoû','Sep','Oct','Nov','Déc'];
        $data   = collect($months)->map(fn($m) => [
            'month'    => $labels[$m-1],
            'revenue'  => round($revenue[$m] ?? 0, 2),
            'expenses' => round($expenses[$m] ?? 0, 2),
            'profit'   => round(($revenue[$m] ?? 0) - ($expenses[$m] ?? 0), 2),
        ]);

        return response()->json(['success' => true, 'data' => $data]);
    }
}
