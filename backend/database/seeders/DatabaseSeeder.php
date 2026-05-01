<?php

namespace Database\Seeders;

use App\Models\Client;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::create([
            'name'      => 'Admin COMPTAWeb',
            'email'     => 'admin@comptaweb.com',
            'password'  => Hash::make('password'),
            'role'      => 'admin',
            'is_active' => true,
        ]);

        $demo = User::create([
            'name'      => 'Demo User',
            'email'     => 'demo@comptaweb.com',
            'password'  => Hash::make('password'),
            'role'      => 'user',
            'is_active' => true,
        ]);

        foreach ([$admin, $demo] as $user) {
            $this->seedUser($user);
        }
    }

    private function seedUser(User $user): void
    {
        // ── Clients ──────────────────────────────────────────────────────────
        $clientRows = [
            ['Acme Corporation',   'acme@corp.ma',        '+212 522 001 001', 'Casablanca'],
            ['TechMa Solutions',   'contact@techma.ma',   '+212 537 002 002', 'Rabat'],
            ['GlobalTrade SARL',   'info@globaltrade.ma', '+212 528 003 003', 'Agadir'],
            ['Maroc Digital',      'hello@marocdig.ma',   '+212 524 004 004', 'Marrakech'],
            ['Atlas Consulting',   'info@atlas.ma',       '+212 535 005 005', 'Fès'],
            ['SudInfo Services',   'contact@sudinfo.ma',  '+212 528 006 006', 'Agadir'],
        ];

        $clients = [];
        foreach ($clientRows as [$name, $email, $phone, $city]) {
            $clients[] = Client::create([
                'user_id' => $user->id,
                'name'    => $name,
                'email'   => $email,
                'phone'   => $phone,
                'city'    => $city,
                'country' => 'Morocco',
                'address' => "123 Rue Mohammed V, $city",
            ]);
        }

        // ── Invoices (past 12 months) ─────────────────────────────────────
        $services  = [
            ['Développement application web',    1,    rand(12000, 25000)],
            ['Conseil & audit comptable',         1,    rand(5000,  15000)],
            ['Formation Laravel / React',         1,    rand(4000,   8000)],
            ['Maintenance système mensuelle',    12,    rand(800,    1500)],
            ['Design UI/UX',                      1,    rand(6000,  12000)],
            ['Intégration API',                   1,    rand(8000,  18000)],
            ['Hébergement & infra cloud',        12,    rand(400,     900)],
            ['Rédaction contenu marketing',       4,    rand(1500,   3000)],
            ['Optimisation SEO',                  3,    rand(2000,   4000)],
            ['Support technique',                10,    rand(500,    1200)],
        ];

        $statuses = ['paid', 'paid', 'paid', 'paid', 'pending', 'pending', 'overdue', 'draft'];
        $tvaRates = [20, 20, 14, 14, 10, 0];

        for ($i = 0; $i < 24; $i++) {
            $client  = $clients[array_rand($clients)];
            $status  = $statuses[array_rand($statuses)];
            $tvaRate = $tvaRates[array_rand($tvaRates)];
            $date    = now()->subDays(rand(0, 365));
            $numItems= rand(1, 3);

            $totalHt = 0;
            $items   = [];
            $picked  = (array) array_rand($services, $numItems);

            foreach ($picked as $idx) {
                [$desc, $qty, $price] = $services[$idx];
                $lineTotal  = $qty * $price;
                $totalHt   += $lineTotal;
                $items[]    = compact('desc', 'qty', 'price', 'lineTotal');
            }

            $tvaAmount = round($totalHt * $tvaRate / 100, 2);
            $year      = $date->format('Y');
            $seq       = Invoice::whereYear('date', $year)->count() + 1;

            $invoice = Invoice::create([
                'user_id'        => $user->id,
                'client_id'      => $client->id,
                'invoice_number' => sprintf('INV-%s-%04d', $year, $seq),
                'status'         => $status,
                'date'           => $date,
                'due_date'       => $date->copy()->addDays(30),
                'tva_rate'       => $tvaRate,
                'total_ht'       => $totalHt,
                'tva_amount'     => $tvaAmount,
                'total_ttc'      => $totalHt + $tvaAmount,
                'payment_terms'  => '30 jours net',
            ]);

            foreach ($items as $item) {
                $invoice->items()->create([
                    'description' => $item['desc'],
                    'quantity'    => $item['qty'],
                    'unit_price'  => $item['price'],
                    'total'       => $item['lineTotal'],
                ]);
            }
        }

        // ── Expenses (past 6 months) ──────────────────────────────────────
        $expenseRows = [
            ['loyer',         'Loyer bureau co-working',               2800, 0  ],
            ['loyer',         'Loyer bureau co-working',               2800, 30 ],
            ['loyer',         'Loyer bureau co-working',               2800, 60 ],
            ['loyer',         'Loyer bureau co-working',               2800, 90 ],
            ['loyer',         'Loyer bureau co-working',               2800, 120],
            ['loyer',         'Loyer bureau co-working',               2800, 150],
            ['matériel',      'Achat MacBook Pro M3',                  18500, 45 ],
            ['matériel',      'Écran 27" Dell UltraSharp',             3200, 60 ],
            ['logiciel',      'Adobe Creative Cloud (annuel)',         3600, 5  ],
            ['logiciel',      'Jetbrains All Products Pack',           1800, 10 ],
            ['logiciel',      'Figma Pro (annuel)',                    1200, 15 ],
            ['communication', 'Abonnement Maroc Telecom Pro',           450, 30 ],
            ['communication', 'Abonnement Maroc Telecom Pro',           450, 60 ],
            ['transport',     'Déplacement client Casablanca',          380, 5  ],
            ['transport',     'Taxi/Uber réunion Rabat',                250, 20 ],
            ['repas',         'Déjeuner d\'affaires client',            650, 12 ],
            ['repas',         'Déjeuner d\'affaires équipe',            850, 45 ],
            ['formation',     'Formation avancée Laravel Forge',       2500, 30 ],
            ['marketing',     'Campagne Google Ads',                   3000, 25 ],
            ['marketing',     'Campagne LinkedIn Ads',                 2200, 50 ],
            ['assurance',     'Assurance responsabilité civile pro',   1800, 180],
            ['services',      'Expert-comptable externe (mensuel)',    2500, 0  ],
            ['services',      'Expert-comptable externe (mensuel)',    2500, 30 ],
            ['services',      'Expert-comptable externe (mensuel)',    2500, 60 ],
        ];

        foreach ($expenseRows as [$cat, $desc, $amount, $daysAgo]) {
            Expense::create([
                'user_id'       => $user->id,
                'category'      => $cat,
                'description'   => $desc,
                'amount'        => $amount,
                'date'          => now()->subDays($daysAgo),
                'is_deductible' => true,
            ]);
        }
    }
}
