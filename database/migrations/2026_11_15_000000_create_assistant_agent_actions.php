<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assistant_agent_actions', function (Blueprint $table) {
            $table->uuid('action_id')->primary();
            $table->foreignUuid('thread_id')->constrained('assistant_threads')->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained('users', 'user_id')->cascadeOnDelete();
            $table->unsignedBigInteger('assistant_message_id')->nullable();
            $table->string('tool', 80)->index();
            $table->string('status', 32)->default('PENDING_CONFIRMATION')->index();
            $table->json('arguments');
            $table->json('result')->nullable();
            $table->uuid('execute_key')->nullable()->unique();
            $table->string('failure_code', 80)->nullable();
            $table->timestamp('expires_at')->index();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('executed_at')->nullable();
            $table->timestamps();

            $table->foreign('assistant_message_id')->references('id')->on('assistant_messages')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assistant_agent_actions');
    }
};
