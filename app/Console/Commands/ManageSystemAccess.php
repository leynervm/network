<?php

namespace App\Console\Commands;

use App\Models\Acceso;
use Illuminate\Console\Command;

class ManageSystemAccess extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'system:access
                            {action? : Acción a ejecutar: Activar, Suspender o Baja}
                            {--description= : Descripción o motivo del evento}
                            {--user= : ID del usuario que ejecuta la acción}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gestiona el estado de acceso y restricciones del sistema (Activar, Suspender o Baja).';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $action = $this->argument('action');

        if (!$action) {
            $action = $this->choice(
                '¿Qué acción deseas registrar en el sistema?',
                ['Activar', 'Suspender', 'Dar de Baja'],
                0
            );
        } else {
            $action = ucfirst(strtolower(trim($action)));
            if (!in_array($action, ['Activar', 'Suspender', 'Baja', 'Dar de baja'])) {
                $this->error('Acción no válida. Opciones permitidas: Activar, Suspender, Baja.');
                return Command::FAILURE;
            }
        }

        $statusCode = match ($action) {
            'Activar' => Acceso::ACTIVO,
            'Suspender' => Acceso::SUSPENDIDO,
            'Baja', 'Dar de baja', 'Dar de Baja' => Acceso::BAJA,
            default => Acceso::ACTIVO,
        };

        $description = $this->option('description');
        if ($description === null && !$this->argument('action')) {
            $description = $this->ask('Ingresa una descripción del evento (opcional)');
        }

        $userId = $this->option('user');
        if ($userId === null && !$this->argument('action')) {
            $userId = $this->ask('Ingresa el ID del usuario que ejecuta la acción (dejar vacío si no aplica)');
        }

        $acceso = Acceso::create([
            'status' => $statusCode,
            'description' => ($description !== null && trim($description) !== '') ? trim($description) : null,
            'date' => now('America/Lima'),
            'user_id' => $userId ? (int) $userId : null,
        ]);

        $statusLabel = match ($statusCode) {
            Acceso::ACTIVO => '<fg=green;options=bold>ACTIVO</>',
            Acceso::SUSPENDIDO => '<fg=yellow;options=bold>SUSPENDIDO</>',
            Acceso::BAJA => '<fg=red;options=bold>DADO DE BAJA</>',
            default => 'DESCONOCIDO',
        };

        $this->newLine();
        $this->info('El acceso al sistema ha sido actualizado exitosamente.');
        $this->table(
            ['Campo', 'Valor Configurado'],
            [
                ['Estado de Acceso', $statusLabel],
                ['Código de Estado', (string) $statusCode],
                ['Descripción', $acceso->description ?: 'Ninguna'],
                ['Usuario ID', $acceso->user_id ? (string) $acceso->user_id : 'Sistema / CLI'],
                ['Fecha', $acceso->date->format('Y-m-d H:i:s')],
            ]
        );

        return Command::SUCCESS;
    }
}
