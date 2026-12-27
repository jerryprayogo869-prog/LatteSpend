<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Category;
use App\Models\QuickTemplate;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * Manages reusable quick-add transaction templates (System Flow SF-06).
 *
 * Past transactions created from a template remain completely independent of
 * subsequent edits or deletions to the template itself.
 */
class QuickTemplateService
{
    private const SCALE = 4;

    public function __construct(
        private readonly TransactionService $transactionService,
    ) {}

    /**
     * Create a quick template owned by the user.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): QuickTemplate
    {
        $account = $this->resolveAccount($user, $data['account_id'] ?? null);
        $category = $this->resolveCategory($user, $data['category_id'] ?? null);
        $currency = $account !== null
            ? strtoupper($account->currency_code)
            : strtoupper((string) ($data['currency_code'] ?? 'IDR'));

        return QuickTemplate::query()->create([
            'user_id' => $user->id,
            'account_id' => $account?->id,
            'category_id' => $category?->id,
            'name' => trim((string) $data['name']),
            'icon' => $data['icon'] ?? null,
            'amount' => number_format((float) $data['amount'], self::SCALE, '.', ''),
            'currency_code' => $currency,
            'description' => isset($data['description']) ? trim((string) $data['description']) : null,
        ]);
    }

    /**
     * Update an existing quick template.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(User $user, QuickTemplate $template, array $data): QuickTemplate
    {
        $account = $this->resolveAccount($user, $data['account_id'] ?? null);
        $category = $this->resolveCategory($user, $data['category_id'] ?? null);
        $currency = $account !== null
            ? strtoupper($account->currency_code)
            : strtoupper((string) ($data['currency_code'] ?? $template->currency_code));

        $template->update([
            'account_id' => $account?->id,
            'category_id' => $category?->id,
            'name' => trim((string) $data['name']),
            'icon' => $data['icon'] ?? null,
            'amount' => number_format((float) $data['amount'], self::SCALE, '.', ''),
            'currency_code' => $currency,
            'description' => isset($data['description']) ? trim((string) $data['description']) : null,
        ]);

        return $template->refresh();
    }

    /**
     * Record a new transaction immediately from a quick template (SF-06).
     */
    public function execute(User $user, QuickTemplate $template, ?string $date = null): Transaction
    {
        $classification = Transaction::CLASSIFICATION_EXPENSE;

        if ($template->category_id !== null) {
            $category = Category::query()
                ->where('user_id', $user->id)
                ->find($template->category_id);

            if ($category === null) {
                throw ValidationException::withMessages([
                    'template' => [__('messages.invalid_category')],
                ]);
            }

            $classification = $category->type;
        }

        return $this->transactionService->create($user, [
            'account_id' => $template->account_id,
            'category_id' => $template->category_id,
            'classification' => $classification,
            'subtotal_amount' => $template->amount,
            'tax_amount' => '0.0000',
            'service_amount' => '0.0000',
            'total_amount' => $template->amount,
            'currency_code' => $template->currency_code,
            'description' => $template->description ?: $template->name,
            'date' => $date ?? now()->toDateString(),
            'source' => 'quick_add',
        ]);
    }

    /**
     * Delete a quick template.
     */
    public function delete(QuickTemplate $template): void
    {
        $template->delete();
    }

    /**
     * Resolve an optional active account owned by the user.
     */
    private function resolveAccount(User $user, mixed $accountId): ?Account
    {
        if ($accountId === null || $accountId === '') {
            return null;
        }

        $account = Account::query()->where('user_id', $user->id)->find($accountId);

        if (! $account || $account->archived_at !== null) {
            throw ValidationException::withMessages([
                'account_id' => [__('messages.invalid_account')],
            ]);
        }

        return $account;
    }

    /**
     * Resolve an optional category owned by the user.
     */
    private function resolveCategory(User $user, mixed $categoryId): ?Category
    {
        if ($categoryId === null || $categoryId === '') {
            return null;
        }

        $category = Category::query()->where('user_id', $user->id)->find($categoryId);

        if (! $category) {
            throw ValidationException::withMessages([
                'category_id' => [__('messages.invalid_category')],
            ]);
        }

        return $category;
    }
}
