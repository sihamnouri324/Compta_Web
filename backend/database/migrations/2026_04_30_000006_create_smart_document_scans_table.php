<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('smart_document_scans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('document_type')->default('autre');
            $table->string('source_type')->default('upload');
            $table->string('status')->default('analyzed');
            $table->string('target_model')->nullable();
            $table->string('original_name')->nullable();
            $table->string('mime_type')->nullable();
            $table->string('file_path')->nullable();
            $table->text('ocr_text')->nullable();
            $table->string('reference_number')->nullable();
            $table->string('company_name')->nullable();
            $table->date('document_date')->nullable();
            $table->decimal('amount_ht', 12, 2)->nullable();
            $table->decimal('tva_amount', 12, 2)->nullable();
            $table->decimal('amount_ttc', 12, 2)->nullable();
            $table->string('payment_method')->nullable();
            $table->decimal('confidence_score', 5, 2)->default(0);
            $table->foreignId('imported_invoice_id')->nullable()->constrained('invoices')->nullOnDelete();
            $table->foreignId('imported_expense_id')->nullable()->constrained('expenses')->nullOnDelete();
            $table->json('meta')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'document_type']);
            $table->index(['user_id', 'status']);
            $table->index(['user_id', 'document_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('smart_document_scans');
    }
};
