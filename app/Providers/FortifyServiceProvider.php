<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Actions\Fortify\UpdateUserPassword;
use App\Actions\Fortify\UpdateUserProfileInformation;
use App\Models\Acceso;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Fortify::createUsersUsing(CreateNewUser::class);
        Fortify::updateUserProfileInformationUsing(UpdateUserProfileInformation::class);
        Fortify::updateUserPasswordsUsing(UpdateUserPassword::class);
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())) . '|' . $request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        RateLimiter::for('two-factor', function (Request $request) {
            return Limit::perMinute(5)->by($request->session()->get('login.id'));
        });

        Fortify::authenticateUsing(function (Request $request) {
            $ultimoAcceso = Acceso::latestAccess();

            if (!$ultimoAcceso) {
                throw ValidationException::withMessages([
                    'acceso' => ['Acceso al sistema se encuentra restringido. Comunicarse con el administrador.'],
                ]);
            }

            if ($ultimoAcceso->suspended()) {
                $prefix = (int) $ultimoAcceso->status === Acceso::BAJA
                    ? 'El sistema ha sido dado de baja. '
                    : 'El sistema se encuentra suspendido. ';
                throw ValidationException::withMessages([
                    'acceso' => [$prefix . ($ultimoAcceso->description ?: 'No puedes iniciar sesión en este momento.')],
                ]);
            }

            $user = \App\Models\User::where(Fortify::username(), $request->input(Fortify::username()))->first();

            if ($user && \Illuminate\Support\Facades\Hash::check($request->password, $user->password)) {
                return $user;
            }

            return null;
        });
    }
}
