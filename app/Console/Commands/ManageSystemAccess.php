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
                            {--limitsucursals= : Límite de sucursales (dejar vacío para ilimitado)}
                            {--validatemail= : Validación de correo (1 o 0)}
                            {--dominio= : Dominio permitido}';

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

        $acceso = Acceso::first();

        $limitOption = $this->option('limitsucursals');
        if ($limitOption === null && !$this->argument('action')) {
            $currentLimit = $acceso ? ($acceso->limitsucursals ?? 'Ilimitado') : Acceso::LIMIT_SUCURSALS;
            $limitInput = $this->ask("Límite de sucursales permitidas [Actual: {$currentLimit}] (dejar vacío para ilimitado)", $currentLimit === 'Ilimitado' ? '' : $currentLimit);
            $limitsucursals = (trim($limitInput) === '' || strtolower($limitInput) === 'ilimitado') ? null : (int) $limitInput;
        } elseif ($limitOption !== null) {
            $limitsucursals = (trim($limitOption) === '' || strtolower($limitOption) === 'ilimitado') ? null : (int) $limitOption;
        } else {
            $limitsucursals = $acceso ? $acceso->limitsucursals : Acceso::LIMIT_SUCURSALS;
        }

        $validateMailOption = $this->option('validatemail');
        if ($validateMailOption === null && !$this->argument('action')) {
            $validateMail = $this->confirm('¿Deseas activar la validación de correo electrónico?', $acceso ? (bool) $acceso->validatemail : false) ? 1 : 0;
        } elseif ($validateMailOption !== null) {
            $validateMail = (int) $validateMailOption;
        } else {
            $validateMail = $acceso ? $acceso->validatemail : 0;
        }

        $dominioOption = $this->option('dominio');
        if ($dominioOption === null && !$this->argument('action')) {
            $currentDomain = $acceso ? ($acceso->dominio ?? 'Ninguno') : 'Ninguno';
            $dominio = $this->ask("Dominio permitido (opcional) [Actual: {$currentDomain}]", $currentDomain === 'Ninguno' ? '' : $currentDomain);
            $dominio = trim($dominio) !== '' ? trim($dominio) : null;
        } elseif ($dominioOption !== null) {
            $dominio = trim($dominioOption) !== '' ? trim($dominioOption) : null;
        } else {
            $dominio = $acceso ? $acceso->dominio : null;
        }

        $data = [
            'access' => $statusCode,
            'limitsucursals' => $limitsucursals,
            'validatemail' => $validateMail,
            'dominio' => $dominio,
        ];

        if ($acceso) {
            $acceso->update($data);
        } else {
            $acceso = Acceso::create($data);
        }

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
                ['Límite de Sucursales', $limitsucursals === null ? 'Ilimitado' : $limitsucursals],
                ['Validación de Correo', $validateMail ? 'Activada' : 'Desactivada'],
                ['Dominio Permitido', $dominio ?: 'Ninguno (Todos)'],
            ]
        );

        return Command::SUCCESS;
    }
}
