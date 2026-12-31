<?php

use App\Http\Controllers\AuthController;
use App\Models\Local;
use App\Models\Mensagem;
use App\Models\PixConfig;
use App\Models\Presenca;
use App\Models\Presente;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\Rule;

// --- ROTAS PÚBLICAS DE AUTENTICAÇÃO ---
// Login e senha cadastrados previamente no painel dos anfitriões.
Route::post('/login', [AuthController::class, 'login']);
Route::post('/logout', [AuthController::class, 'logout']);
Route::get('/debug-auth', function (Request $request) {
    return response()->json([
        'check' => auth('web')->check(),
        'user' => auth('web')->user(),
        'session_id' => $request->session()->getId(),
        'all_session_data' => $request->session()->all(),
    ]);
});

function valorFormatado(?float $valor): ?string
{
    return $valor === null ? null : 'R$ ' . number_format($valor, 2, ',', '.');
}

function dadosPixConfig(): array
{
    $config = PixConfig::first();

    return [
        'chave_pix' => $config->chave_pix ?? '',
        'nome_recebedor' => $config->nome_recebedor ?? '',
        'cidade' => $config->cidade ?? '',
        'mcc' => $config->mcc ?? '0000',
        'txid' => $config->txid ?? '***',
    ];
}

function dadosMimo(Presente $p): array
{
    return [
        'id' => $p->id,
        'nome' => $p->nome,
        'descricao' => $p->descricao,
        'valor_estimado' => (float) $p->valor_estimado,
        'valor_formatado' => valorFormatado($p->valor_estimado !== null ? (float) $p->valor_estimado : null),
        'imagem_url' => $p->imagem_url,
        'reservado' => ! is_null($p->user_id),
        'status_reserva' => is_null($p->user_id) ? 'Disponível' : 'Reservado',
        'reservado_por_mim' => $p->user_id === auth()->id(),
        'reservado_por' => $p->comprador ? $p->comprador->name : null,
        'recebido' => (bool) $p->recebido,
        'recebido_em' => $p->recebido_em ? $p->recebido_em->format('d/m/Y \à\s H:i') : null,
        'comprador' => $p->comprador ? $p->comprador->name : null,
    ];
}

// --- ROTAS PROTEGIDAS PELO SANCTUM (CONVIDADOS E ANFITRIÕES) ---
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', function (Request $request) {
        return response()->json([
            'usuario' => [
                'id' => $request->user()->id,
                'name' => $request->user()->name,
                'username' => $request->user()->username,
                'email' => $request->user()->email,
                'role' => $request->user()->role,
            ]
        ]);
    });

    // Confirmar presença (RSVP) para o jantar no Restaurante Camarões
    Route::get('/presenca', function (Request $request) {
        $presenca = Presenca::where('user_id', $request->user()->id)->first();

        return response()->json([
            'ja_respondido' => ! is_null($presenca),
            'confirmado' => $presenca ? (bool) $presenca->confirmado : null,
            'status' => ! $presenca ? 'Pendente' : ($presenca->confirmado ? 'Confirmado' : 'Não comparecerá'),
            'observacoes' => $presenca ? ($presenca->observacoes ?? '') : '',
            'updated_at' => $presenca && $presenca->updated_at
                ? $presenca->updated_at->format('d/m/Y \à\s H:i')
                : null,
        ]);
    });

    Route::post('/confirmar-presenca', function (Request $request) {
        $validated = $request->validate([
            'confirmado' => ['required', 'boolean'],
            'observacoes' => ['nullable', 'string', 'max:500'],
        ]);

        $presenca = Presenca::updateOrCreate(
            ['user_id' => $request->user()->id],
            [
                'confirmado' => $validated['confirmado'],
                'observacoes' => $validated['observacoes'] ?? '',
                'acompanhantes' => 0,
            ]
        );

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => $presenca->confirmado
                ? 'Presença confirmada! Aguardamos você no jantar do Restaurante Camarões.'
                : 'Sua resposta de ausência foi registrada. Sentiremos sua falta!',
            'presenca' => [
                'confirmado' => (bool) $presenca->confirmado,
                'status' => $presenca->confirmado ? 'Confirmado' : 'Não comparecerá',
                'observacoes' => $presenca->observacoes,
            ]
        ]);
    });

    // Lista de mimos simbólicos para o novo lar
    Route::get('/presentes', function () {
        $presentes = Presente::with('comprador:id,name')->orderBy('nome')->get();

        return response()->json([
            'presentes' => $presentes->map(fn (Presente $p) => dadosMimo($p))->values(),
            'pix_config' => dadosPixConfig(),
            'mensagens' => Mensagem::where('destinatario_id', auth()->id())
                ->with('presente:id,nome')
                ->orderByDesc('created_at')
                ->get()
                ->map(fn ($m) => [
                    'id' => $m->id,
                    'presente' => $m->presente ? $m->presente->nome : null,
                    'mensagem' => $m->mensagem,
                    'criado_em' => $m->created_at ? $m->created_at->format('d/m/Y \à\s H:i') : null,
                ]),
        ]);
    });

    // Reserva atômica: um mimo disponível só pode ser reservado uma vez.
    Route::post('/escolher-presente', function (Request $request) {
        $validated = $request->validate([
            'presente_id' => ['required', 'string', 'exists:presentes,id']
        ]);

        $userId = $request->user()->id;
        $presente = Presente::findOrFail($validated['presente_id']);

        // O próprio convidado já reservou este mimo: operação idempotente.
        if ($presente->user_id === $userId) {
            return response()->json([
                'status' => 'sucesso',
                'mensagem' => 'Este mimo já está reservado para você!',
                'presente' => dadosMimo($presente->load('comprador:id,name')),
                'pix' => dadosPixConfig(),
            ]);
        }

        $reservado = false;

        DB::transaction(function () use ($validated, $userId, &$reservado) {
            $reservado = Presente::where('id', $validated['presente_id'])
                ->whereNull('user_id')
                ->update(['user_id' => $userId]) > 0;
        });

        if (! $reservado) {
            return response()->json([
                'status' => 'erro',
                'mensagem' => 'Este mimo já foi reservado por outro convidado.'
            ], 422);
        }

        $presente = Presente::with('comprador:id,name')->findOrFail($validated['presente_id']);

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Mimo reservado com sucesso! Muito obrigado pelo carinho.',
            'presente' => dadosMimo($presente),
            'pix' => dadosPixConfig(),
        ]);
    });

    // Detalhes do evento (data 09/01/2027, 18h30, Restaurante Camarões)
    Route::get('/local', function (Request $request) {
        $tipo = $request->query('tipo');

        $query = Local::query();
        if ($tipo) {
            $query->where('tipo', $tipo);
        }

        $locais = $query->get()->map(fn ($l) => [
            'tipo' => $l->tipo,
            'horario' => $l->horario,
            'nome' => $l->nome,
            'endereco' => $l->endereco,
            'cidade_uf' => $l->cidade_uf,
            'mapa_iframe' => $l->mapa_iframe,
        ]);

        if ($tipo) {
            return response()->json($locais->first());
        }

        return response()->json($locais->values());
    });
});

// --- ROTAS EXCLUSIVAS DOS ANFITRIÕES (role 'noivos' mantida internamente) ---
Route::middleware(['auth:sanctum', 'noivos'])->group(function () {
    Route::post('/usuarios/cadastrar', [AuthController::class, 'register']);

    Route::put('/pix-config', function (Request $request) {
        $validated = $request->validate([
            'chave_pix' => ['required', 'string', 'max:255'],
            'nome_recebedor' => ['required', 'string', 'max:25'],
            'cidade' => ['required', 'string', 'max:15'],
            'mcc' => ['nullable', 'string', 'max:4'],
            'txid' => ['nullable', 'string', 'max:25'],
        ]);

        $config = PixConfig::first() ?? new PixConfig();
        $config->chave_pix = trim($validated['chave_pix']);
        $config->nome_recebedor = trim($validated['nome_recebedor']);
        $config->cidade = trim($validated['cidade']);
        $config->mcc = $validated['mcc'] ?? '0000';
        $config->txid = $validated['txid'] ?? '***';
        $config->save();

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Configuração PIX salva com sucesso!',
        ]);
    });

    // Lista de convidados com status de RSVP e mimos reservados
    Route::get('/painel-noivos/convidados', function () {
        $convidados = User::where('role', 'convidado')
            ->with('presenca')
            ->withCount('presentes')
            ->orderBy('name')
            ->get();

        return response()->json($convidados->map(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'username' => $u->username,
            'email' => $u->email,
            'presenca' => $u->presenca ? [
                'confirmado' => (bool) $u->presenca->confirmado,
                'status' => $u->presenca->confirmado ? 'Confirmado' : 'Não comparecerá',
                'acompanhantes' => (int) $u->presenca->acompanhantes,
                'observacoes' => $u->presenca->observacoes,
                'updated_at' => $u->presenca->updated_at ? $u->presenca->updated_at->format('d/m/Y \à\s H:i') : null,
            ] : ['confirmado' => null, 'status' => 'Pendente', 'acompanhantes' => 0, 'observacoes' => null, 'updated_at' => null],
            'total_presentes' => (int) $u->presentes_count,
        ]));
    });

    Route::put('/convidados/{convidado}', function (Request $request, User $convidado) {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:255', Rule::unique('users', 'username')->ignore($convidado->id)],
            'password' => ['nullable', 'string', 'min:6'],
            'role' => ['string', 'in:convidado,noivos'],
        ]);

        $convidado->name = trim($data['name']);
        $convidado->username = trim($data['username']);
        if (! empty($data['password'])) {
            $convidado->password = Hash::make($data['password']);
        }
        $convidado->role = $data['role'] ?? $convidado->role;
        $convidado->save();

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Convidado atualizado com sucesso!',
            'convidado' => [
                'id' => $convidado->id,
                'name' => $convidado->name,
                'username' => $convidado->username,
                'role' => $convidado->role,
            ],
        ]);
    });

    Route::delete('/convidados/{convidado}', function (User $convidado) {
        if ($convidado->role !== 'convidado') {
            return response()->json([
                'status' => 'erro',
                'mensagem' => 'Não é possível remover a conta dos anfitriões.'
            ], 422);
        }

        $convidado->delete();

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Convidado removido com sucesso!',
        ]);
    });

    // Resumo do painel
    Route::get('/painel-noivos/resumo', function (Request $request) {
        $confirmados = Presenca::where('confirmado', true)->with('user:id,name')->get();
        $naoConfirmados = Presenca::where('confirmado', false)->count();
        $totalConvidados = User::where('role', 'convidado')->count();

        $mimosRecebidos = Presente::whereNotNull('user_id')->where('recebido', true)->get();
        $mimosReservados = Presente::whereNotNull('user_id')->count();
        $totalMimos = Presente::count();

        return response()->json([
            'usuario' => [
                'id' => $request->user()->id,
                'name' => $request->user()->name,
                'username' => $request->user()->username,
                'email' => $request->user()->email,
                'role' => $request->user()->role,
            ],
            'total_convidados' => $totalConvidados,
            'total_convidados_confirmados' => $confirmados->count(),
            'total_convidados_nao_confirmaram' => $naoConfirmados,
            'total_aguardando_resposta' => max(0, $totalConvidados - $confirmados->count() - $naoConfirmados),
            'presentes_ganhos' => $mimosReservados,
            'presentes_recebidos' => $mimosRecebidos->count(),
            'presentes_disponiveis' => max(0, $totalMimos - $mimosReservados),
            'valor_total_presentes' => (float) Presente::whereNotNull('user_id')->sum('valor_estimado'),
            'lista_confirmados' => $confirmados->map(fn ($p) => [
                'nome' => $p->user->name ?? 'Convidado',
                'acompanhantes' => (int) $p->acompanhantes,
            ])->values(),
        ]);
    });

    // Lista de mimos no painel administrativo
    Route::get('/painel-noivos/presentes', function () {
        $presentes = Presente::with(['comprador:id,name', 'mensagens'])
            ->orderByRaw('CASE WHEN user_id IS NULL THEN 0 ELSE 1 END')
            ->orderBy('nome')
            ->get();

        return response()->json([
            'presentes' => $presentes->map(fn (Presente $p) => array_merge(dadosMimo($p), [
                'mensagens' => $p->mensagens->sortByDesc('created_at')->values()->map(fn ($m) => [
                    'id' => $m->id,
                    'mensagem' => $m->mensagem,
                    'criado_em' => $m->created_at ? $m->created_at->format('d/m/Y \à\s H:i') : null,
                ]),
            ]))->values(),
            'pix_config' => dadosPixConfig(),
        ]);
    });

    // Alterna o status de recebimento do mimo e registra a data da confirmação.
    Route::post('/presentes/{presente}/receber', function (Presente $presente) {
        if (! $presente->user_id) {
            return response()->json([
                'status' => 'erro',
                'mensagem' => 'Este mimo ainda não foi reservado; não é possível confirmar recebimento.'
            ], 422);
        }

        $presente->recebido = ! $presente->recebido;
        $presente->recebido_em = $presente->recebido ? now() : null;
        $presente->save();

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => $presente->recebido ? 'Recebimento confirmado!' : 'Status de recebimento reaberto.',
            'presente' => dadosMimo($presente),
        ]);
    });

    // Libera a reserva de um mimo para que outro convidado possa escolhê-lo.
    Route::post('/presentes/{presente}/liberar', function (Presente $presente) {
        $presente->user_id = null;
        $presente->recebido = false;
        $presente->recebido_em = null;
        $presente->save();

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Reserva liberada com sucesso!',
            'presente' => dadosMimo($presente),
        ]);
    });

    Route::delete('/presentes/{presente}', function (Presente $presente) {
        $presente->delete();

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Mimo excluído com sucesso!',
        ]);
    });

    Route::post('/presentes', function (Request $request) {
        $validated = $request->validate([
            'nome' => ['required', 'string', 'max:255'],
            'descricao' => ['nullable', 'string', 'max:500'],
            'valor_estimado' => ['nullable', 'numeric', 'min:0'],
            'imagem_url' => ['nullable', 'string', 'max:2048'],
        ]);

        $presente = Presente::create([
            'nome' => trim($validated['nome']),
            'descricao' => $validated['descricao'] ?? null,
            'valor_estimado' => $validated['valor_estimado'] ?? null,
            'imagem_url' => $validated['imagem_url'] ?? null,
        ]);

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Mimo adicionado com sucesso!',
            'presente' => dadosMimo($presente),
        ], 201);
    });

    Route::post('/presentes/{presente}/duplicar', function (Presente $presente) {
        $novo = Presente::create([
            'nome' => $presente->nome . ' (cópia)',
            'descricao' => $presente->descricao,
            'valor_estimado' => $presente->valor_estimado,
            'imagem_url' => $presente->imagem_url,
        ]);

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Mimo duplicado com sucesso!',
            'presente' => dadosMimo($novo),
        ], 201);
    });

    Route::put('/presentes/{presente}', function (Request $request, Presente $presente) {
        $validated = $request->validate([
            'nome' => ['required', 'string', 'max:255'],
            'descricao' => ['nullable', 'string', 'max:500'],
            'valor_estimado' => ['nullable', 'numeric', 'min:0'],
            'imagem_url' => ['nullable', 'string', 'max:2048'],
        ]);

        $presente->update([
            'nome' => trim($validated['nome']),
            'descricao' => $validated['descricao'] ?? null,
            'valor_estimado' => $validated['valor_estimado'] ?? null,
            'imagem_url' => $validated['imagem_url'] ?? null,
        ]);

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Mimo atualizado com sucesso!',
            'presente' => dadosMimo($presente),
        ]);
    });

    Route::post('/presentes/{presente}/mensagem', function (Request $request, Presente $presente) {
        $validated = $request->validate([
            'mensagem' => ['required', 'string', 'max:1000'],
        ]);

        if (! $presente->user_id) {
            return response()->json([
                'status' => 'erro',
                'mensagem' => 'Este mimo ainda não foi reservado por nenhum convidado.'
            ], 422);
        }

        $mensagem = Mensagem::create([
            'presente_id' => $presente->id,
            'remetente_id' => $request->user()->id,
            'destinatario_id' => $presente->user_id,
            'mensagem' => trim($validated['mensagem']),
        ]);

        return response()->json([
            'status' => 'sucesso',
            'mensagem' => 'Mensagem enviada ao convidado!',
            'mensagem_id' => $mensagem->id,
        ]);
    });

    Route::get('/admin/migrate', function () {
        Artisan::call('migrate', ['--force' => true]);

        return response()->json([
            'success' => true,
            'output' => Artisan::output(),
        ]);
    });
});
