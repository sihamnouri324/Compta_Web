<?php
namespace Database\Factories;

use App\Models\Expense;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class ExpenseFactory extends Factory
{
    protected $model = Expense::class;

    public function definition(): array
    {
        return [
            'user_id'       => User::factory(),
            'category'      => fake()->randomElement(Expense::$categories),
            'description'   => fake()->sentence(4),
            'amount'        => fake()->randomFloat(2, 50, 15000),
            'date'          => fake()->dateTimeBetween('-1 year', 'now'),
            'is_deductible' => fake()->boolean(80),
            'notes'         => fake()->optional()->sentence(),
        ];
    }
}
