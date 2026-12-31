<?php

namespace Database\Seeders;

use App\Models\Presente;
use Illuminate\Database\Seeder;

class PresenteSeeder extends Seeder
{
    public function run(): void
    {
        // Mimos simbólicos convertidos em contribuições para montar o novo lar.
        $mimos = [
            [
                'nome' => 'Um brinde à nova idade 🎂',
                'descricao' => 'Um mimo simbólico para celebrar o novo ciclo da Alany.',
                'valor_estimado' => 80.00,
                'imagem_url' => '/images/luminaria.png',
            ],
            [
                'nome' => 'As chaves do nosso lar 🔑',
                'descricao' => 'Contribuição simbólica para dar o primeiro passo na casa nova.',
                'valor_estimado' => 150.00,
                'imagem_url' => '/images/icone-local.png',
            ],
            [
                'nome' => 'Jogo de cama para noites aconchegantes',
                'descricao' => 'Conjunto de cama para o quarto do novo lar.',
                'valor_estimado' => 220.00,
                'imagem_url' => '/images/jogodecama.png',
            ],
            [
                'nome' => 'Luminária de cantinho',
                'descricao' => 'Uma luz quentinha para a sala ou para o quarto.',
                'valor_estimado' => 120.00,
                'imagem_url' => '/images/luminaria.png',
            ],
            [
                'nome' => 'Mesa para receber os amigos',
                'descricao' => 'Para os jantares e brindes que ainda vêm por aí.',
                'valor_estimado' => 350.00,
                'imagem_url' => '/images/mesa.png',
            ],
            [
                'nome' => 'Móveis para a sala nova',
                'descricao' => 'Contribuição para deixar a sala com a nossa cara.',
                'valor_estimado' => 400.00,
                'imagem_url' => '/images/moveissala.png',
            ],
            [
                'nome' => 'Móvel planejado sob medida',
                'descricao' => 'Ajudando a organizar cada cantinho do novo lar.',
                'valor_estimado' => 500.00,
                'imagem_url' => '/images/movelplanejado.png',
            ],
            [
                'nome' => 'Sofá para as tardes de descanso',
                'descricao' => 'Para receber visitas e relaxar depois de cada conquista.',
                'valor_estimado' => 600.00,
                'imagem_url' => '/images/sofa.png',
            ],
            [
                'nome' => 'Smart TV para as noites em família',
                'descricao' => 'Para os filmes, séries e risadas na sala nova.',
                'valor_estimado' => 550.00,
                'imagem_url' => '/images/TV.png',
            ],
            [
                'nome' => 'Ar-condicionado para o nosso ninho',
                'descricao' => 'Conforto para os dias quentes de Natal.',
                'valor_estimado' => 450.00,
                'imagem_url' => '/images/arcondicionado.png',
            ],
        ];

        foreach ($mimos as $mimo) {
            Presente::firstOrCreate(
                ['nome' => $mimo['nome']],
                [
                    'descricao' => $mimo['descricao'],
                    'valor_estimado' => $mimo['valor_estimado'],
                    'imagem_url' => $mimo['imagem_url'],
                ]
            );
        }
    }
}
