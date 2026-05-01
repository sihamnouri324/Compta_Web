<?php

namespace App\Http\Requests\Client;

use App\Http\Requests\ApiFormRequest;

class StoreClientRequest extends ApiFormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name'    => 'required|string|max:255',
            'email'   => 'nullable|email|max:255',
            'phone'   => 'nullable|string|max:30',
            'address' => 'nullable|string|max:500',
            'company' => 'nullable|string|max:255',
            'notes'   => 'nullable|string|max:1000',
        ];
    }
}
