<?php

namespace App\Http\Middleware;

use App\Models\Acceso;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifySystemAccess
{
    /**
     * Verifica si el sistema tiene acceso activo antes de procesar la solicitud.
     */
    public function handle(Request $request, Closure $next): Response
    {
        try {
            $acceso = Acceso::latestAccess();
        } catch (\Throwable $e) {
            return $next($request);
        }

        $hasAccess = $acceso && $acceso->access();

        if ($request->routeIs('system.suspended') || $request->is('sistema-suspendido')) {
            if ($hasAccess) {
                return redirect('/');
            }

            return $next($request);
        }

        if ($request->is('database-setup*')) {
            return $next($request);
        }

        if (!$hasAccess) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => $acceso?->description ?: 'El acceso al sistema se encuentra deshabilitado o suspendido.',
                ], 503);
            }

            return redirect()->route('system.suspended');
        }

        return $next($request);
    }
}
