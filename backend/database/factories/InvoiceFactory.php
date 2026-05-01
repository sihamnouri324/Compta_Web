<?php
namespace Database\Factories;

use App\Models\Client;
use App\Models\Invoice;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class InvoiceFactory extends Factory
{
    protected $model = Invoice::class;

    public function definition(): array
    {
        $ht        = fake()->randomFloat(2, 500, 50000);
        $tvaRate   = fake()->randomElement([0, 7, 10, 14, 20]);
        $tvaAmount = round($ht * $tvaRate / 100, 2);
        $date      = fake()->dateTimeBetween('-1 year', 'now');

        $year = date('Y', $date->getTimestamp());

        return [
            'user_id'        => User::factory(),
            'client_id'      => Client::factory(),
            'invoice_number' => 'INV-' . $year . '-' . str_pad(fake()->unique()->numberBetween(1, 9999), 4, '0', STR_PAD_LEFT),
            'status'         => fake()->randomElement(['draft', 'pending', 'paid', 'overdue']),
            'date'           => $date,
            'due_date'       => fake()->dateTimeBetween($date, '+30 days'),
            'total_ht'       => $ht,
            'tva_rate'       => $tvaRate,
            'tva_amount'     => $tvaAmount,
            'total_ttc'      => $ht + $tvaAmount,
            'notes'          => fake()->optional()->sentence(),
            'payment_terms'  => fake()->optional()->randomElement(['30 jours net', '15 jours', 'À réception']),
        ];
    }

    public function paid(): static
    {
        return $this->state(fn () => ['status' => 'paid']);
    }

    public function pending(): static
    {
        return $this->state(fn () => ['status' => 'pending']);
    }
}
