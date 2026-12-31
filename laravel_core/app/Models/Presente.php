<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Presente extends Model
{
    use HasUuids;

    protected $table = 'presentes';

    protected $fillable = [
        'nome',
        'descricao',
        'valor_estimado',
        'imagem_url',
        'user_id',
        'recebido',
        'recebido_em',
    ];

    protected $casts = [
        'recebido' => 'boolean',
        'recebido_em' => 'datetime',
        'valor_estimado' => 'decimal:2',
    ];

    public function comprador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function mensagens(): HasMany
    {
        return $this->hasMany(Mensagem::class);
    }
}
