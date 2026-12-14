<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CompteActif
{
    public function handle(Request $request, Closure $next)
    {
        if (! $request->user()->actif) {
            return response()->json(['message' => 'Ce compte est désactivé.'], 401);
        }

        return $next($request);
    }
}
