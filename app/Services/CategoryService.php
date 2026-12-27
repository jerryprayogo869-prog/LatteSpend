<?php

namespace App\Services;

use App\Models\Category;
use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * Manages user-defined income and expense categories.
 */
class CategoryService
{
    /**
     * Default starter categories created for new users and development seeding.
     *
     * @var array<int, array{name: string, type: string, icon: string, color: string}>
     */
    public const DEFAULT_CATEGORIES = [
        ['name' => 'Makan & Kopi', 'type' => 'expense', 'icon' => '☕', 'color' => '#eab07d'],
        ['name' => 'Transportasi', 'type' => 'expense', 'icon' => '🛵', 'color' => '#a89b8c'],
        ['name' => 'Tagihan & Utilitas', 'type' => 'expense', 'icon' => '💡', 'color' => '#7ec49b'],
        ['name' => 'Belanja', 'type' => 'expense', 'icon' => '🛒', 'color' => '#e8c468'],
        ['name' => 'Hiburan', 'type' => 'expense', 'icon' => '🎬', 'color' => '#c792ea'],
        ['name' => 'Kesehatan', 'type' => 'expense', 'icon' => '💊', 'color' => '#e07a6c'],
        ['name' => 'Gaji', 'type' => 'income', 'icon' => '💼', 'color' => '#7ec49b'],
        ['name' => 'Freelance & Bonus', 'type' => 'income', 'icon' => '✨', 'color' => '#eab07d'],
        ['name' => 'Investasi & Lainnya', 'type' => 'income', 'icon' => '📈', 'color' => '#82aaff'],
    ];

    /**
     * Create a new category owned by the given user.
     *
     * @param  array{name: string, type: string, icon?: string|null, color?: string|null}  $data
     */
    public function create(User $user, array $data): Category
    {
        return Category::query()->create([
            'user_id' => $user->id,
            'name' => trim($data['name']),
            'type' => $data['type'],
            'icon' => $data['icon'] ?? null,
            'color' => $data['color'] ?? null,
        ]);
    }

    /**
     * Update a category while blocking type changes if records already depend on it.
     *
     * @param  array{name: string, type: string, icon?: string|null, color?: string|null}  $data
     */
    public function update(Category $category, array $data): Category
    {
        $isInUse = $category->transactions()->exists()
            || $category->transactionItems()->exists()
            || $category->budgets()->exists();

        if ($data['type'] !== $category->type && $isInUse) {
            throw ValidationException::withMessages([
                'type' => [__('messages.category_type_locked')],
            ]);
        }

        $category->update([
            'name' => trim($data['name']),
            'type' => $data['type'],
            'icon' => $data['icon'] ?? null,
            'color' => $data['color'] ?? null,
        ]);

        return $category;
    }

    /**
     * Delete a category if no transactions or receipt items reference it.
     */
    public function delete(Category $category): void
    {
        if ($category->transactions()->exists() || $category->transactionItems()->exists()) {
            throw ValidationException::withMessages([
                'category' => [__('messages.category_delete_in_use')],
            ]);
        }

        $category->delete();
    }

    /**
     * Idempotently seed starter categories for a user.
     */
    public function seedDefaultsForUser(User $user): void
    {
        foreach (self::DEFAULT_CATEGORIES as $definition) {
            Category::query()->firstOrCreate(
                [
                    'user_id' => $user->id,
                    'name' => $definition['name'],
                    'type' => $definition['type'],
                ],
                [
                    'icon' => $definition['icon'],
                    'color' => $definition['color'],
                ],
            );
        }
    }
}
