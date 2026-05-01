<?php

namespace Tests\Feature\Api;

use App\Models\Client;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private string $token;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user  = User::factory()->create();
        $this->token = $this->user->createToken('test')->plainTextToken;
    }

    private function auth(): self
    {
        return $this->withHeader('Authorization', "Bearer {$this->token}");
    }

    public function test_can_list_clients(): void
    {
        Client::factory()->count(5)->create(['user_id' => $this->user->id]);

        $response = $this->auth()->getJson('/api/v1/clients');

        $response->assertOk()
                 ->assertJsonStructure(['success', 'data', 'meta'])
                 ->assertJsonCount(5, 'data');
    }

    public function test_can_create_client(): void
    {
        $payload = [
            'name'       => 'Acme Corp',
            'email'      => 'acme@test.ma',
            'phone'      => '+212600000000',
            'city'       => 'Casablanca',
            'country'    => 'Morocco',
        ];

        $this->auth()->postJson('/api/v1/clients', $payload)
             ->assertStatus(201)
             ->assertJson(['success' => true, 'data' => ['name' => 'Acme Corp']]);

        $this->assertDatabaseHas('clients', ['email' => 'acme@test.ma', 'user_id' => $this->user->id]);
    }

    public function test_client_name_is_required(): void
    {
        $this->auth()->postJson('/api/v1/clients', ['email' => 'test@test.ma'])
             ->assertStatus(422)
             ->assertJsonPath('success', false);
    }

    public function test_can_update_client(): void
    {
        $client = Client::factory()->create(['user_id' => $this->user->id]);

        $this->auth()->putJson("/api/v1/clients/{$client->id}", ['name' => 'Updated Name'])
             ->assertOk()
             ->assertJsonPath('data.name', 'Updated Name');
    }

    public function test_can_soft_delete_client_without_invoices(): void
    {
        $client = Client::factory()->create(['user_id' => $this->user->id]);

        $this->auth()->deleteJson("/api/v1/clients/{$client->id}")
             ->assertOk()
             ->assertJson(['success' => true]);

        $this->assertSoftDeleted('clients', ['id' => $client->id]);
    }

    public function test_cannot_delete_client_with_invoices(): void
    {
        $client = Client::factory()->create(['user_id' => $this->user->id]);
        \App\Models\Invoice::factory()->create(['user_id' => $this->user->id, 'client_id' => $client->id]);

        $this->auth()->deleteJson("/api/v1/clients/{$client->id}")
             ->assertStatus(422);
    }

    public function test_users_cannot_see_each_others_clients(): void
    {
        $otherUser   = User::factory()->create();
        $otherClient = Client::factory()->create(['user_id' => $otherUser->id]);

        // Our list should be empty
        $this->auth()->getJson('/api/v1/clients')
             ->assertOk()
             ->assertJsonCount(0, 'data');

        // Direct access should be denied
        $this->auth()->getJson("/api/v1/clients/{$otherClient->id}")
             ->assertStatus(403);
    }

    public function test_can_search_clients(): void
    {
        Client::factory()->create(['user_id' => $this->user->id, 'name' => 'Acme Corporation']);
        Client::factory()->create(['user_id' => $this->user->id, 'name' => 'Beta Inc']);

        $this->auth()->getJson('/api/v1/clients?search=Acme')
             ->assertOk()
             ->assertJsonCount(1, 'data')
             ->assertJsonPath('data.0.name', 'Acme Corporation');
    }
}
