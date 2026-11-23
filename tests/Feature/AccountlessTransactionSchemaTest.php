<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Category;
use App\Models\QuickTemplate;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountlessTransactionSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_transaction_can_be_recorded_without_an_account(): void
    {
        $user = User::factory()->create();
        $category = Category::factory()->for($user)->create([
            'type' => 'expense',
        ]);

        // Tracking-only transactions omit account_id while preserving currency_code for budgets/reports.
        $transaction = Transaction::factory()
            ->for($user)
            ->for($category)
            ->withoutAccount()
            ->create([
                'currency_code' => 'IDR',
            ]);

        $this->assertNull($transaction->account_id);
        $this->assertSame('IDR', $transaction->currency_code);

        $this->assertDatabaseHas('transactions', [
            'id' => $transaction->id,
            'user_id' => $user->id,
            'account_id' => null,
            'category_id' => $category->id,
            'currency_code' => 'IDR',
        ]);
    }

    public function test_quick_template_can_be_created_without_an_account(): void
    {
        $user = User::factory()->create();
        $category = Category::factory()->for($user)->create([
            'type' => 'expense',
        ]);

        $template = QuickTemplate::factory()
            ->for($user)
            ->for($category)
            ->withoutAccount()
            ->create([
                'currency_code' => 'IDR',
            ]);

        $this->assertNull($template->account_id);
        $this->assertSame('IDR', $template->currency_code);

        $this->assertDatabaseHas('quick_templates', [
            'id' => $template->id,
            'user_id' => $user->id,
            'account_id' => null,
            'category_id' => $category->id,
            'currency_code' => 'IDR',
        ]);
    }

    public function test_deleting_account_nullifies_quick_template_account_instead_of_deleting_template(): void
    {
        $user = User::factory()->create();
        $account = Account::factory()->for($user)->create();
        $category = Category::factory()->for($user)->create([
            'type' => 'expense',
        ]);

        $template = QuickTemplate::factory()
            ->for($user)
            ->for($account)
            ->for($category)
            ->create();

        // Deleting an unused account should clear the template's account reference instead of deleting the template.
        $account->delete();

        $template->refresh();

        $this->assertNull($template->account_id);
        $this->assertDatabaseHas('quick_templates', [
            'id' => $template->id,
            'account_id' => null,
        ]);
    }
}
