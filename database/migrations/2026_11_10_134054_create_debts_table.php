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
        Schema::create('debts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('person_id')->constrained()->restrictOnDelete();
            $table->foreignId('source_transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
            $table->string('type', 20);
            $table->decimal('amount', 20, 4);
            $table->char('currency_code', 3)->default('IDR');
            $table->date('debt_date');
            $table->string('status', 20)->default('open');
            $table->text('description')->nullable();
            $table->timestamps();

            $table->unique(['source_transaction_id', 'person_id', 'type']);
            $table->index(['user_id', 'person_id', 'currency_code', 'status', 'debt_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('debts');
    }
};
