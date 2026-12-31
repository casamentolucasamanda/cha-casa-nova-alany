<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckNoivosRole
{
    public function handle(Request $request, Closure $next): Response
    {
        // Mantém o apelido 'noivos' por compatibilidade com o bootstrap/app.php e o deploy,
        // mas o acesso é dos anfitriões da celebração (Alany e Daniel).
        if (!$request->user() || !$request->user()->isAnfitriao()) {
            return response()->json([
                'status' => 'erro',
                'mensagem' => 'Acesso restrito aos anfitriões da celebração.'
            ], 403);
        }

        return $next($request);
    }
}
