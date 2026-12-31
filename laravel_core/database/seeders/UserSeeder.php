<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Anfitriões da celebração (role 'noivos' mantida internamente para o middleware/admin)
        User::firstOrCreate(
            ['username' => 'alany'],
            [
                'name' => 'Alany e Daniel 🤍',
                'email' => null,
                'password' => Hash::make('CasaNova2027'),
                'role' => 'noivos',
            ]
        );

        // Convidado de teste para validar o fluxo de RSVP e reserva de mimos
        User::firstOrCreate(
            ['username' => 'convidado'],
            [
                'name' => 'Família Silva (Convidado Teste)',
                'password' => Hash::make('Celebracao2027'),
                'role' => 'convidado',
            ]
        );
    }
}
