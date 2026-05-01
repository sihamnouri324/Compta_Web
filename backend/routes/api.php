<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ClientController;
use App\Http\Controllers\Api\V1\InvoiceController;
use App\Http\Controllers\Api\V1\ExpenseController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\SearchController;
use App\Http\Controllers\Api\V1\SmartDocumentScanController;

Route::prefix('v1')->group(function () {

    // ── Public ──────────────────────────────────────────────────────────────────
    Route::prefix('auth')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login',    [AuthController::class, 'login']);
    });

    // ── Protected ───────────────────────────────────────────────────────────────
    Route::middleware(['auth:sanctum'])->group(function () {

        Route::prefix('auth')->group(function () {
            Route::post('logout', [AuthController::class, 'logout']);
            Route::get('me',      [AuthController::class, 'me']);
            Route::put('profile', [AuthController::class, 'updateProfile']);
        });

        Route::get('dashboard',            [DashboardController::class, 'index']);
        Route::get('dashboard/chart-data', [DashboardController::class, 'chartData']);
        Route::get('search',               [SearchController::class, 'index']);

        Route::apiResource('clients',  ClientController::class);
        Route::get('clients/{client}/invoices', [ClientController::class, 'invoices']);

        Route::apiResource('invoices', InvoiceController::class);
        Route::get('invoices/{invoice}/pdf',        [InvoiceController::class, 'exportPdf']);
        Route::get('invoices/{invoice}/excel',      [InvoiceController::class, 'exportExcel']);
        Route::match(['put', 'patch'], 'invoices/{invoice}/status', [InvoiceController::class, 'updateStatus']);

        Route::apiResource('expenses', ExpenseController::class);
        Route::get('expenses-categories', [ExpenseController::class, 'categories']);
        Route::get('smart-scans/export', [SmartDocumentScanController::class, 'export']);
        Route::get('smart-scans',        [SmartDocumentScanController::class, 'index']);
        Route::post('smart-scans',       [SmartDocumentScanController::class, 'store']);
        Route::post('smart-scans/{smartScan}/import', [SmartDocumentScanController::class, 'import']);

        // Admin only
        Route::middleware(['role:admin'])->prefix('admin')->group(function () {
            Route::get('users',               [AuthController::class, 'listUsers']);
            Route::put('users/{id}/role',     [AuthController::class, 'updateRole']);
            Route::delete('users/{id}',       [AuthController::class, 'deleteUser']);
        });
    });
});
