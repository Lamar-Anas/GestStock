<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class VerifierRole
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        if (! in_array($request->user()->role, $roles, true)) {
            return response()->json(['message' => $roles === ['admin']
                ? "Cette action est réservée à l'administrateur."
                : "Votre rôle ne permet pas cette action."], 403);
        }

        return $next($request);
    }
}
