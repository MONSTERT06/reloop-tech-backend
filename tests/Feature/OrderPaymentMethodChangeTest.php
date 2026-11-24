<?php

namespace Tests\Feature;

use App\Models\{DevicePassport, DeviceUnit, Listing, PassportVersion, ProductModel, User};
use Database\Seeders\InitMasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderPaymentMethodChangeTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitMasterDataSeeder::class);
        Mail::fake();
        $this->buyer = User::where('email', 'buyer@reloop.vn')->firstOrFail();
        Sanctum::actingAs($this->buyer);
        config([
            'checkout.bank_bin' => '970415',
            'checkout.bank_account' => '113366668888',
            'checkout.bank_account_name' => 'RELOOP TECH',
        ]);
    }

    private function listing(): Listing
    {
        $device = DeviceUnit::create(['model_id' => ProductModel::firstOrFail()->model_id, 'ownership_status' => 'COMPANY', 'physical_status' => 'AVAILABLE']);
        $passport = DevicePassport::create(['device_unit_id' => $device->device_unit_id, 'current_version' => 1, 'status' => 'VERIFIED']);
        $version = PassportVersion::create(['passport_id' => $passport->passport_id, 'version_number' => 1, 'snapshot_data' => ['grade_code' => 'GRADE_A']]);
        return Listing::create(['device_unit_id' => $device->device_unit_id, 'passport_version_id' => $version->version_id, 'title' => 'Thiết bị đổi thanh toán', 'price' => 8900000, 'status' => 'ACTIVE']);
    }

    public function test_pending_bank_order_changes_to_cod_without_reordering_or_repricing(): void
    {
        $listing = $this->listing();
        $input = array_replace($this->checkoutDetails(), [
            'listing_ids' => [$listing->listing_id],
            'payment_method' => 'BANKING',
            'customer_note' => 'Giữ nguyên ghi chú',
        ]);
        $order = $this->postJson('/api/buyer/checkout', $input)->assertCreated()->json('data');
        $payment = $this->postJson('/api/buyer/orders/'.$order['order_id'].'/pay')->assertCreated()->json('data');

        $changed = $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', [
            'payment_method' => 'COD',
            'confirmed' => true,
        ])->assertOk()
            ->assertJsonPath('data.order_id', $order['order_id'])
            ->assertJsonPath('data.payment_method', 'COD')
            ->assertJsonPath('data.status', 'CONFIRMED')
            ->assertJsonPath('data.total_amount', $order['total_amount'])
            ->assertJsonPath('data.shipping_fee', $order['shipping_fee'])
            ->assertJsonPath('data.customer_note', 'Giữ nguyên ghi chú')
            ->json('data');

        $this->assertNull($changed['payment_expires_at']);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseHas('reservations', ['order_id' => $order['order_id'], 'status' => 'CONFIRMED']);
        $this->assertDatabaseHas('payment_transactions', ['transaction_id' => $payment['transaction_id'], 'status' => 'CANCELLED']);
        $this->assertSame('RESERVED', $listing->fresh()->status);

        $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', [
            'payment_method' => 'COD',
            'confirmed' => true,
        ])->assertOk()->assertJsonPath('data.order_id', $order['order_id']);
    }

    public function test_cod_order_changes_to_banking_and_gets_a_new_vietqr_window(): void
    {
        $listing = $this->listing();
        $input = array_replace($this->checkoutDetails(), [
            'listing_ids' => [$listing->listing_id],
            'payment_method' => 'COD',
            'customer_note' => 'Giữ nguyên đơn COD',
        ]);
        $order = $this->postJson('/api/buyer/checkout', $input)
            ->assertCreated()
            ->assertJsonPath('data.status', 'CONFIRMED')
            ->json('data');

        $changed = $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', [
            'payment_method' => 'BANKING',
            'confirmed' => true,
        ])->assertOk()
            ->assertJsonPath('data.order_id', $order['order_id'])
            ->assertJsonPath('data.payment_method', 'BANKING')
            ->assertJsonPath('data.status', 'PENDING_PAYMENT')
            ->assertJsonPath('data.total_amount', $order['total_amount'])
            ->assertJsonPath('data.shipping_fee', $order['shipping_fee'])
            ->assertJsonPath('data.customer_note', 'Giữ nguyên đơn COD')
            ->json('data');

        $this->assertNotNull($changed['payment_expires_at']);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseHas('reservations', ['order_id' => $order['order_id'], 'status' => 'ACTIVE']);

        $payment = $this->postJson('/api/buyer/orders/'.$order['order_id'].'/pay')
            ->assertCreated()
            ->assertJsonPath('data.provider', 'BANKING')
            ->assertJsonPath('data.bank.account', '113366668888')
            ->json('data');
        $this->assertNotEmpty($payment['qr_code']);
        $this->assertNotEmpty($payment['transfer_reference']);
        $this->assertDatabaseHas('payment_transactions', ['transaction_id' => $payment['transaction_id'], 'provider' => 'BANKING', 'status' => 'PENDING']);

        $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', [
            'payment_method' => 'BANKING',
            'confirmed' => true,
        ])->assertOk()->assertJsonPath('data.order_id', $order['order_id']);
    }

    public function test_cod_cannot_change_after_fulfillment_has_started(): void
    {
        $listing = $this->listing();
        $input = array_replace($this->checkoutDetails(), ['listing_ids' => [$listing->listing_id], 'payment_method' => 'COD']);
        $order = $this->postJson('/api/buyer/checkout', $input)->assertCreated()->json('data');
        \App\Models\OrderFulfillment::create(['order_id' => $order['order_id'], 'status' => 'PENDING', 'events' => []]);

        $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', [
            'payment_method' => 'BANKING',
            'confirmed' => true,
        ])->assertUnprocessable();
        $this->assertDatabaseHas('orders', ['order_id' => $order['order_id'], 'payment_method' => 'COD', 'status' => 'CONFIRMED']);
    }

    public function test_paid_or_expired_order_and_other_buyer_cannot_change_payment_method(): void
    {
        $listing = $this->listing();
        $input = array_replace($this->checkoutDetails(), ['listing_ids' => [$listing->listing_id], 'payment_method' => 'BANKING']);
        $order = $this->postJson('/api/buyer/checkout', $input)->assertCreated()->json('data');

        $other = User::create(['full_name' => 'Other buyer', 'email' => 'other-payment-method@example.invalid', 'password_hash' => bcrypt('testing-password'), 'status' => 'ACTIVE']);
        \App\Models\UserRole::create(['user_id' => $other->user_id, 'role_id' => \App\Models\Role::where('role_code', 'BUYER')->firstOrFail()->role_id]);
        Sanctum::actingAs($other);
        $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', ['payment_method' => 'COD', 'confirmed' => true])->assertForbidden();

        Sanctum::actingAs($this->buyer);
        $this->travel(11)->minutes();
        $this->putJson('/api/buyer/orders/'.$order['order_id'].'/payment-method', ['payment_method' => 'COD', 'confirmed' => true])->assertUnprocessable();
        $this->assertDatabaseHas('orders', ['order_id' => $order['order_id'], 'payment_method' => 'BANKING']);
    }
}
