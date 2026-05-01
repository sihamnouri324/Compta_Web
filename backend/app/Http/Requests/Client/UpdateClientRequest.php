<?php

namespace App\Http\Requests\Client;

use App\Http\Requests\ApiFormRequest;

class UpdateClientRequest extends ApiFormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name'    => 'sometimes|string|max:255',
            'email'   => 'sometimes|nullable|email|max:255',
            'phone'   => 'sometimes|nullable|string|max:30',
            'address' => 'sometimes|nullable|string|max:500',
            'company' => 'sometimes|nullable|string|max:255',
            'notes'   => 'sometimes|nullable|string|max:1000',
        ];
    }
}
