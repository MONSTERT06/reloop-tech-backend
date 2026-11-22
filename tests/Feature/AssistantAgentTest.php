<?php

namespace Tests\Feature;

use App\Models\{AssistantAgentAction, AssistantMessage, CartItem, DevicePassport, DeviceUnit, Listing, Order, PassportVersion, ProductModel, User};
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

    private function listing(string $title = 'iPhone Agent kiểm thử'): Listing
    {
        $device = DeviceUnit::create(['model_id' => ProductModel::firstOrFail()->model_id, 'ownership_status' => 'COMPANY', 'physical_status' => 'AVAILABLE']);
        $passport = DevicePassport::create(['device_unit_id' => $device->device_unit_id, 'current_version' => 1, 'status' => 'VERIFIED']);
        $version = PassportVersion::create(['passport_id' => $passport->passport_id, 'version_number' => 1, 'status' => 'ACTIVE', 'snapshot_data' => ['grade_code' => 'GRADE_A']]);
        return Listing::create(['device_unit_id' => $device->device_unit_id, 'passport_version_id' => $version->version_id, 'title' => $title, 'price' => 8900000, 'status' => 'ACTIVE']);
    }

    private function askShopping(array $thread, string $body, array $extra = [])
    {
        return $this->postJson('/api/assistant/threads/'.$thread['id'].'/messages', $extra + [
            'body' => $body,
            'client_key' => (string) Str::uuid(),
        ]);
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
        $this->assertSame('CONFIRMATION_REQUIRED', $tools->firstWhere('name', 'cart.add')['access']);
        $this->assertSame('CONFIRMATION_REQUIRED', $tools->firstWhere('name', 'checkout.prepare')['access']);
        $this->assertContains('So sánh điện thoại dưới 10 triệu', $response->json('data.quick_replies'));
        $response->assertJsonMissingPath('data.api_key');
    }

    public function test_agent_adds_exact_active_listing_only_after_confirmation(): void
    {
        $listing = $this->listing();
        $thread = $this->thread();
        $payload = $this->askShopping($thread, 'Thêm chiếc máy này vào giỏ', ['listing_id' => $listing->listing_id])
            ->assertOk()->assertJsonPath('data.messages.1.payload.mode', 'AGENT')->json('data.messages.1.payload');

        $action = $payload['agent_action'];
        $this->assertSame('cart.add', $action['tool']);
        $this->assertSame('PENDING_CONFIRMATION', $action['status']);
        $this->assertDatabaseMissing('cart_items', ['listing_id' => $listing->listing_id]);
        $this->assertDatabaseCount('orders', 0);

        $key = (string) Str::uuid();
        $path = '/api/assistant/threads/'.$thread['id'].'/actions/'.$action['id'].'/execute';
        $result = $this->postJson($path, ['confirmed' => true, 'client_key' => $key])->assertOk();
        $this->assertDatabaseHas('cart_items', ['listing_id' => $listing->listing_id]);
        $this->assertSame('/cart', $result->json('data.messages.1.payload.agent_action.result_url'));
        $messages = $result->json('data.messages');
        $this->assertSame('cart.add', collect($messages)->last()['payload']['agent_trace'][0]['tool']);
        $this->assertDatabaseCount('orders', 0);

        $this->postJson($path, ['confirmed' => true, 'client_key' => $key])->assertOk();
        $this->assertSame(1, CartItem::where('listing_id', $listing->listing_id)->count());
    }

    public function test_agent_prepares_checkout_but_never_creates_order_or_payment(): void
    {
        $listing = $this->listing();
        $this->postJson('/api/buyer/cart/add', ['listing_id' => $listing->listing_id])->assertOk();
        $thread = $this->thread();
        $payload = $this->askShopping($thread, 'Chuẩn bị thanh toán các sản phẩm trong giỏ')
            ->assertOk()->assertJsonPath('data.messages.1.payload.mode', 'AGENT')->json('data.messages.1.payload');

        $action = $payload['agent_action'];
        $this->assertSame('checkout.prepare', $action['tool']);
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);

        $result = $this->postJson('/api/assistant/threads/'.$thread['id'].'/actions/'.$action['id'].'/execute', [
            'confirmed' => true,
            'client_key' => (string) Str::uuid(),
        ])->assertOk();
        $this->assertSame('/checkout?source=assistant', $result->json('data.messages.1.payload.agent_action.result_url'));
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_checkout_preparation_stops_when_cart_changes_after_confirmation_card(): void
    {
        $first = $this->listing('Máy thứ nhất');
        $second = $this->listing('Máy thứ hai');
        $this->postJson('/api/buyer/cart/add', ['listing_id' => $first->listing_id])->assertOk();
        $thread = $this->thread();
        $actionId = $this->askShopping($thread, 'Chuẩn bị checkout')->assertOk()->json('data.messages.1.payload.agent_action.id');
        $this->postJson('/api/buyer/cart/add', ['listing_id' => $second->listing_id])->assertOk();

        $this->postJson('/api/assistant/threads/'.$thread['id'].'/actions/'.$actionId.'/execute', [
            'confirmed' => true,
            'client_key' => (string) Str::uuid(),
        ])->assertUnprocessable()->assertJsonValidationErrors('cart');
        $this->assertDatabaseHas('assistant_agent_actions', ['action_id' => $actionId, 'status' => 'FAILED']);
        $this->assertDatabaseCount('orders', 0);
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
