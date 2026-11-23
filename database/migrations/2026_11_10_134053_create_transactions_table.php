<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('account_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('destination_account_id')->nullable()->constrained('accounts')->restrictOnDelete();
            $table->foreignId('category_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignId('person_id')->nullable()->constrained()->restrictOnDelete();
            $table->string('direction', 24);
            $table->string('classification', 24);
            $table->decimal('subtotal_amount', 20, 4);
            $table->decimal('tax_amount', 20, 4)->default(0);
            $table->decimal('service_amount', 20, 4)->default(0);
            $table->decimal('total_amount', 20, 4);
            $table->char('currency_code', 3)->default('IDR');
            $table->text('description')->nullable();
            $table->date('date');
            $table->string('source', 30)->default('manual');
            $table->timestamps();

            $table->index(['user_id', 'date']);
            $table->index(['user_id', 'currency_code', 'date']);
            $table->index(['user_id', 'account_id', 'date']);
            $table->index(['user_id', 'person_id', 'date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
