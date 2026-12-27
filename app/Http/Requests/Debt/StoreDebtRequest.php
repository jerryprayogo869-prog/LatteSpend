<?php

namespace App\Http\Requests\Debt;

use App\Models\Debt;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDebtRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'person_id' => [
                'required',
                'integer',
                Rule::exists('people', 'id')->where(fn ($query) => $query->where('user_id', $userId)),
            ],
            'type' => ['required', 'string', Rule::in([Debt::TYPE_RECEIVABLE, Debt::TYPE_PAYABLE])],
            'amount' => ['required', 'numeric', 'gt:0'],
            'currency_code' => ['required', 'string', 'size:3'],
            'debt_date' => ['required', 'date'],
            'description' => ['nullable', 'string', 'max:500'],
        ];
    }
}
