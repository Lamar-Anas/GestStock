<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Assistant;
use Illuminate\Http\Request;

class AssistantController extends Controller
{
    public function store(Request $request, Assistant $assistant)
    {
        $request->validate(['question' => ['present', 'nullable', 'string', 'max:300']], [
            'question.max' => 'Votre question est trop longue (300 caractères au plus).',
        ]);

        return $assistant->repondre((string) $request->input('question'), $request->user());
    }
}
