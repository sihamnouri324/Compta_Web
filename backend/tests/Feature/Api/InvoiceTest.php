<?php

namespace Tests\Feature\Api;

use App\Models\Client;
use App\Models\Invoice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvoiceTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private string $token;
    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user   = User::factory()->create();
        $this->token  = $this->user->createToken('test')->plainTextToken;
        $this->client = Client::factory()->create(['user_id' => $this->user->id]);
    }

    private function auth(): self
    {
        return $this->withHeader('Authorization', "Bearer {$this->token}");
    }

    public function test_can_list_invoices(): void
    {
        Invoice::factory()->count(3)->create([
            'user_id'   => $this->user->id,
            'client_id' => $this->client->id,
        ]);

        $this->auth()->getJson('/api/v1/invoices')
             ->assertOk()
             ->assertJsonStructure(['success', 'data', 'meta']);
    }

    public function test_can_create_invoice(): void
    {
        $payload = [
            'client_id' => $this->client->id,
            'date'      => '2025-01-15',
            'due_date'  => '2025-02-15',
            'status'    => 'pending',
            'tva_rate'  => 20,
            'items'     => [
                ['description' => 'Service Web', 'quantity' => 1, 'unit_price' => 5000],
                ['description' => 'Maintenance',  'quantity' => 3, 'unit_price' => 500],
            ],
        ];

        $response = $this->auth()->postJson('/api/v1/invoices', $payload);

        $response->assertStatus(201)
                 ->assertJson(['success' => true])
                 ->assertJsonPath('data.total_ht', 6500)
                 ->assertJsonPath('data.tva_rate', 20)
                 ->assertJsonPath('data.total_ttc', 7800);

        $this->assertDatabaseHas('invoices', ['client_id' => $this->client->id]);
        $this->assertDatabaseCount('invoice_items', 2);
    }

    public function test_tva_calculation_is_correct(): void
    {
        $response = $this->auth()->postJson('/api/v1/invoices', [
            'client_id' => $this->client->id,
            'date'      => '2025-01-15',
            'tva_rate'  => 20,
            'items'     => [['description' => 'Test', 'quantity' => 2, 'unit_price' => 1000]],
        ]);

        $data = $response->json('data');
        $this->assertEquals(2000,  $data['total_ht']);
        $this->assertEquals(400,   $data['tva_amount']);
        $this->assertEquals(2400,  $data['total_ttc']);
    }

    public function test_can_update_invoice_status(): void
    {
        $invoice = Invoice::factory()->create([
            'user_id'   => $this->user->id,
            'client_id' => $this->client->id,
            'status'    => 'pending',
        ]);

        $this->auth()->putJson("/api/v1/invoices/{$invoice->id}/status", ['status' => 'paid'])
             ->assertOk()
             ->assertJsonPath('data.status', 'paid');
    }

    public function test_cannot_access_other_users_invoice(): void
    {
        $other   = User::factory()->create();
        $invoice = Invoice::factory()->create([
            'user_id'   => $other->id,
            'client_id' => Client::factory()->create(['user_id' => $other->id])->id,
        ]);

        $this->auth()->getJson("/api/v1/invoices/{$invoice->id}")
             ->assertStatus(403);
    }

    public function test_can_delete_invoice(): void
    {
        $invoice = Invoice::factory()->create([
            'user_id'   => $this->user->id,
            'client_id' => $this->client->id,
        ]);

        $this->auth()->deleteJson("/api/v1/invoices/{$invoice->id}")
             ->assertOk()
             ->assertJson(['success' => true]);

        $this->assertSoftDeleted('invoices', ['id' => $invoice->id]);
    }

    public function test_invoice_creation_requires_at_least_one_item(): void
    {
        $this->auth()->postJson('/api/v1/invoices', [
            'client_id' => $this->client->id,
            'date'      => '2025-01-15',
            'tva_rate'  => 20,
            'items'     => [],
        ])->assertStatus(422);
    }
}
