<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class VerifierRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        if ($request->user()->role !== $role) {
            return response()->json(['message' => "Cette action est réservée à l'administrateur."], 403);
        }

        return $next($request);
    }
}
