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
        Schema::create('debt_closures', function (Blueprint $table) {
            $table->id();
            $table->foreignId('debt_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('amount_written_off', 20, 4);
            $table->string('reason')->nullable();
            $table->timestamp('closed_at');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('debt_closures');
    }
};
