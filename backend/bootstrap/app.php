<?php

use App\Http\Middleware\CompteActif;
use App\Http\Middleware\VerifierRole;
use App\Services\JournalErreurs;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'actif' => CompteActif::class,
            'role' => VerifierRole::class,
        ]);
        // Derrière nginx (Docker), lit la vraie adresse du client : elle sert à limiter les essais de connexion.
        if ($proxys = env('PROXYS')) {
            $middleware->trustProxies(at: $proxys);
        }
        // API seule : pas de page de connexion vers laquelle rediriger.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->report(fn (Throwable $e) => app(JournalErreurs::class)->noterException($e));
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson()
        );
        $exceptions->render(function (AuthenticationException $e, Request $request) {
            return response()->json(['message' => 'Vous devez être connecté.'], 401);
        });
        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Élément introuvable.'], 404);
            }
        });
    })->create();
