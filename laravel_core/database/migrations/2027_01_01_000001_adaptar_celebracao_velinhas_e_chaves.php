<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Adapta o schema do antigo site de casamento para a celebração
     * "Entre velinhas e chaves!" (Aniversário + Chá de Casa Nova).
     */
    public function up(): void
    {
        // Remove o local de cerimônia e reaproveita o registro de recepção
        // como o único local do evento (jantar no Restaurante Camarões).
        DB::table('locais')->where('tipo', 'CERIMONIA')->delete();
        DB::table('locais')->where('tipo', 'RECEPCAO')->update(['tipo' => 'EVENTO']);

        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE `locais` MODIFY `tipo` ENUM('EVENTO', 'RECEPCAO', 'CERIMONIA') NOT NULL DEFAULT 'EVENTO'");
        }

        // Registra quando o recebimento de um mimo foi confirmado pelos anfitriões.
        if (! Schema::hasColumn('presentes', 'recebido_em')) {
            Schema::table('presentes', function (Blueprint $table) {
                $table->timestamp('recebido_em')->nullable()->after('recebido');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('presentes', 'recebido_em')) {
            Schema::table('presentes', function (Blueprint $table) {
                $table->dropColumn('recebido_em');
            });
        }

        DB::table('locais')->where('tipo', 'EVENTO')->update(['tipo' => 'RECEPCAO']);
    }
};
