<?php

namespace Database\Seeders;

use App\Models\Local;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class LocalSeeder extends Seeder
{
    public function run(): void
    {
        // Remove dados do evento anterior, caso existam em um banco já migrado.
        DB::table('locais')->whereIn('tipo', ['CERIMONIA', 'RECEPCAO'])->delete();

        Local::updateOrCreate(
            ['tipo' => 'EVENTO'],
            [
                'horario' => '18h30',
                'nome' => 'Restaurante Camarões',
                'endereco' => 'Natal / RN',
                'cidade_uf' => 'Natal - RN',
                'mapa_iframe' => '<iframe src="https://www.google.com/maps?q=Restaurante+Camar%C3%B5es+Natal+RN&output=embed" width="100%" height="100%" style="border:0;" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>',
            ]
        );
    }
}
