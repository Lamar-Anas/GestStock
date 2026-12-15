<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::orderBy('name');
        $this->rechercher($query, $request->query('search'), ['name', 'email']);

        return UserResource::collection($this->lister($query, $request))->additional(['stats' => [
            'admins' => User::where('role', 'admin')->count(),
            'magasiniers' => User::where('role', 'magasinier')->count(),
            'comptables' => User::where('role', 'comptable')->count(),
        ]]);
    }

    public function store(UserRequest $request)
    {
        return new UserResource(User::create($request->validated()));
    }

    public function update(UserRequest $request, User $user)
    {
        $data = $request->validated();
        if (blank($data['password'] ?? null)) {
            unset($data['password']);
        }
        $user->update($data);

        if (! $user->actif) {
            $user->tokens()->delete(); // déconnexion immédiate
        }

        return new UserResource($user);
    }
}
