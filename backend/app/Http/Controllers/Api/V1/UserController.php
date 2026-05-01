<?php
namespace App\Http\Controllers\Api\V1;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::withCount(['clients', 'invoices', 'expenses'])->paginate(20);
        return response()->json([
            'success' => true,
            'data'    => UserResource::collection($users),
            'meta'    => ['total' => $users->total(), 'last_page' => $users->lastPage()],
        ]);
    }

    public function show(User $user): JsonResponse
    {
        $user->loadCount(['clients', 'invoices', 'expenses']);
        return response()->json(['success' => true, 'data' => new UserResource($user)]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name'      => 'sometimes|string|max:255',
            'email'     => 'sometimes|email|unique:users,email,' . $user->id,
            'role'      => 'sometimes|in:admin,user',
            'is_active' => 'sometimes|boolean',
        ]);
        $user->update($validated);
        return response()->json(['success' => true, 'message' => 'User updated.', 'data' => new UserResource($user->fresh())]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['success' => false, 'message' => 'Cannot delete yourself.'], 422);
        }
        $user->delete();
        return response()->json(['success' => true, 'message' => 'User deleted.']);
    }
}
