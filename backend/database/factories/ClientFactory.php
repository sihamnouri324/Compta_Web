<?php
namespace Database\Factories;

use App\Models\Client;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class ClientFactory extends Factory
{
    protected $model = Client::class;

    public function definition(): array
    {
        return [
            'user_id'    => User::factory(),
            'name'       => fake()->company(),
            'email'      => fake()->companyEmail(),
            'phone'      => fake()->phoneNumber(),
            'address'    => fake()->streetAddress(),
            'city'       => fake()->city(),
            'country'    => 'Morocco',
            'tax_number' => 'IF' . fake()->numerify('######'),
            'notes'      => fake()->optional()->sentence(),
            'is_active'  => true,
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }
}
