<?php

namespace Tests\Feature;

use App\Models\{AssistantAgentAction, AssistantMessage, Order, User};
use Database\Seeders\InitMasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AssistantAgentTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitMasterDataSeeder::class);
        $this->buyer = User::where('email', 'buyer@reloop.vn')->firstOrFail();
        config(['assistant.provider' => 'openai', 'assistant.api_key' => null, 'assistant.fallback_provider' => null]);
        Http::preventStrayRequests();
        Sanctum::actingAs($this->buyer);
    }

    private function thread(): array
    {
        return $this->postJson('/api/assistant/threads')->assertOk()->json('data.thread');
    }

    private function order(string $status = 'CONFIRMED'): Order
    {
        return Order::create(['buyer_id' => $this->buyer->user_id, 'status' => $status, 'total_amount' => 8900000, 'payment_method' => 'COD']);
    }

    private function ask(array $thread, Order $order, string $body = 'Tôi muốn hủy đơn hàng này')
    {
        return $this->postJson('/api/assistant/threads/'.$thread['id'].'/messages', [
            'body' => $body,
            'client_key' => (string) Str::uuid(),
            'order_id' => $order->order_id,
        ]);
    }

    public function test_config_exposes_safe_agent_tool_registry(): void
    {
        $response = $this->getJson('/api/assistant/config')->assertOk()->assertJsonPath('data.agent_enabled', true);
        $tools = collect($response->json('data.tools'));
        $this->assertSame('CONFIRMATION_REQUIRED', $tools->firstWhere('name', 'orders.request_cancellation')['access']);
        $this->assertContains('So sánh điện thoại dưới 10 triệu', $response->json('data.quick_replies'));
        $response->assertJsonMissingPath('data.api_key');
    }

    public function test_agent_prepares_then_executes_order_cancellation_only_after_confirmation(): void
    {
        $thread = $this->thread();
        $order = $this->order();
        $payload = $this->ask($thread, $order)->assertOk()->assertJsonPath('data.messages.1.payload.mode', 'AGENT')->json('data.messages.1.payload');

        $this->assertSame('PENDING_CONFIRMATION', $payload['agent_action']['status']);
        $this->assertSame('orders.request_cancellation', $payload['agent_action']['tool']);
        $this->assertDatabaseMissing('order_cancellations', ['order_id' => $order->order_id]);
        $this->assertSame('CONFIRMED', $order->fresh()->status);

        $path = '/api/assistant/threads/'.$thread['id'].'/actions/'.$payload['agent_action']['id'].'/execute';
        $this->postJson($path, ['confirmed' => false, 'client_key' => (string) Str::uuid()])->assertUnprocessable();
        $this->assertSame('CONFIRMED', $order->fresh()->status);

        $key = (string) Str::uuid();
        $result = $this->postJson($path, ['confirmed' => true, 'client_key' => $key])->assertOk();
        $this->assertSame('CANCELLED', $order->fresh()->status);
        $this->assertDatabaseCount('order_cancellations', 1);
        $this->assertDatabaseHas('assistant_agent_actions', ['action_id' => $payload['agent_action']['id'], 'status' => 'COMPLETED', 'execute_key' => $key]);
        $this->assertSame('COMPLETED', $result->json('data.messages.1.payload.agent_action.status'));
        $this->assertSame('AGENT_RESULT', collect($result->json('data.messages'))->last()['payload']['mode']);

        $this->postJson($path, ['confirmed' => true, 'client_key' => $key])->assertOk();
        $this->assertDatabaseCount('order_cancellations', 1);
        $this->assertSame(1, AssistantMessage::where('thread_id', $thread['id'])->where('payload->mode', 'AGENT_RESULT')->count());
    }

    public function test_expired_confirmation_never_changes_the_order(): void
    {
        $thread = $this->thread();
        $order = $this->order();
        $actionId = $this->ask($thread, $order)->assertOk()->json('data.messages.1.payload.agent_action.id');
        AssistantAgentAction::whereKey($actionId)->update(['expires_at' => now()->subSecond()]);

        $this->postJson('/api/assistant/threads/'.$thread['id'].'/actions/'.$actionId.'/execute', [
            'confirmed' => true,
            'client_key' => (string) Str::uuid(),
        ])->assertUnprocessable();

        $this->assertSame('CONFIRMED', $order->fresh()->status);
        $this->assertDatabaseMissing('order_cancellations', ['order_id' => $order->order_id]);
        $this->assertDatabaseHas('assistant_agent_actions', ['action_id' => $actionId, 'status' => 'EXPIRED']);
    }

    public function test_read_only_order_question_does_not_create_an_action(): void
    {
        $thread = $this->thread();
        $order = $this->order();
        $this->ask($thread, $order, 'Kiểm tra trạng thái đơn hàng này')->assertOk()->assertJsonPath('data.messages.1.payload.mode', 'ACCOUNT')->assertJsonPath('data.messages.1.payload.agent_action', null);
        $this->assertDatabaseCount('assistant_agent_actions', 0);
    }
}
