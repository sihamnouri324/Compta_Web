<?php

namespace Tests\Feature\Api;

use App\Models\SmartDocumentScan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SmartDocumentScanTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private string $token;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->user = User::factory()->create();
        $this->token = $this->user->createToken('test')->plainTextToken;
    }

    private function auth(): self
    {
        return $this->withHeader('Authorization', "Bearer {$this->token}");
    }

    public function test_can_analyze_document_with_ocr_text(): void
    {
        $response = $this->auth()->postJson('/api/v1/smart-scans', [
            'source_type' => 'upload',
            'ocr_text' => "Facture client\nSociete: Atlas Web\nFacture N: FA-2026-15\nDate: 30/04/2026\nMontant HT 1000,00\nTVA 200,00\nTTC 1200,00\nPaiement virement",
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.document_type', SmartDocumentScan::TYPE_VENTE)
            ->assertJsonPath('data.company_name', 'Atlas Web')
            ->assertJsonPath('data.amount_ttc', 1200);
    }

    public function test_can_analyze_uploaded_text_document(): void
    {
        $file = UploadedFile::fake()->createWithContent('cnss.txt', "CNSS\nReference CNSS-2026-04\nDate 30/04/2026\nMontant 450,00");

        $this->auth()->post('/api/v1/smart-scans', [
            'document' => $file,
            'source_type' => 'upload',
        ])->assertStatus(201)
            ->assertJsonPath('data.document_type', SmartDocumentScan::TYPE_CNSS);
    }

    public function test_can_import_vente_document_as_invoice(): void
    {
        $scan = SmartDocumentScan::create([
            'user_id' => $this->user->id,
            'document_type' => SmartDocumentScan::TYPE_VENTE,
            'source_type' => 'upload',
            'status' => SmartDocumentScan::STATUS_ANALYZED,
            'target_model' => SmartDocumentScan::TARGET_INVOICE,
            'company_name' => 'Client Atlas',
            'reference_number' => 'SCAN-INV-01',
            'document_date' => '2026-04-30',
            'amount_ht' => 1000,
            'tva_amount' => 200,
            'amount_ttc' => 1200,
            'meta' => ['suggested_item_description' => 'Facture importee'],
        ]);

        $this->auth()->postJson("/api/v1/smart-scans/{$scan->id}/import")
            ->assertOk()
            ->assertJsonPath('data.status', SmartDocumentScan::STATUS_IMPORTED)
            ->assertJsonPath('data.imported_invoice.invoice_number', 'SCAN-INV-01');

        $this->assertDatabaseHas('clients', ['user_id' => $this->user->id, 'name' => 'Client Atlas']);
        $this->assertDatabaseHas('invoices', ['invoice_number' => 'SCAN-INV-01']);
    }

    public function test_can_import_achat_document_as_expense(): void
    {
        $scan = SmartDocumentScan::create([
            'user_id' => $this->user->id,
            'document_type' => SmartDocumentScan::TYPE_ACHAT,
            'source_type' => 'upload',
            'status' => SmartDocumentScan::STATUS_ANALYZED,
            'target_model' => SmartDocumentScan::TARGET_EXPENSE,
            'company_name' => 'Fournisseur One',
            'reference_number' => 'ACH-22',
            'document_date' => '2026-04-30',
            'amount_ht' => 500,
            'tva_amount' => 100,
            'amount_ttc' => 600,
            'meta' => ['suggested_category' => 'services'],
        ]);

        $this->auth()->postJson("/api/v1/smart-scans/{$scan->id}/import")
            ->assertOk()
            ->assertJsonPath('data.status', SmartDocumentScan::STATUS_IMPORTED)
            ->assertJsonPath('data.imported_expense.category', 'services');

        $this->assertDatabaseHas('expenses', ['description' => 'SmartComptaScan - Fournisseur One', 'amount' => 600]);
    }
}
