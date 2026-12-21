<?php

namespace Tests\Feature;

use App\Models\{Order, OrderFulfillment, Payment, PaymentCallback, PaymentTransaction, User};
use Database\Seeders\InitMasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderReceiptTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitMasterDataSeeder::class);
        Sanctum::actingAs(User::where('email','buyer@reloop.vn')->firstOrFail());
    }

    public function test_buyer_confirms_delivery_and_sees_authoritative_payment_evidence(): void
    {
        $buyer=User::where('email','buyer@reloop.vn')->firstOrFail();
        $order=Order::create(['buyer_id'=>$buyer->user_id,'status'=>'PAID','subtotal'=>14000000,'shipping_fee'=>30000,'total_amount'=>14030000,'payment_method'=>'BANKING']);
        $payment=Payment::create(['order_id'=>$order->order_id,'total_amount'=>14030000,'status'=>'PAID']);
        $transaction=PaymentTransaction::create(['payment_id'=>$payment->payment_id,'transaction_code'=>'RL-PAYMENT-EVIDENCE','provider'=>'SEPAY','amount'=>14030000,'status'=>'SUCCESS']);
        PaymentCallback::create(['transaction_id'=>$transaction->transaction_id,'idempotency_key'=>'sepay:test:receipt','payload'=>['bank_reference'=>'BANK-REFERENCE-001'],'processed_at'=>now(),'status'=>'PROCESSED']);
        OrderFulfillment::create(['order_id'=>$order->order_id,'status'=>'UNFULFILLED']);

        $this->postJson('/api/buyer/orders/'.$order->order_id.'/received')->assertUnprocessable();
        $delivered=now()->subHour();
        $order->fulfillment()->update(['status'=>'DELIVERED','events'=>[['status'=>'DELIVERED','at'=>$delivered->toIso8601String()]]]);

        $this->getJson('/api/buyer/orders/'.$order->order_id)->assertOk()
            ->assertJsonPath('data.return_policy.request_days',15)
            ->assertJsonPath('data.return_policy.can_confirm_received',true)
            ->assertJsonPath('data.payment_evidence.reference','BANK-REFERENCE-001');
        $first=$this->postJson('/api/buyer/orders/'.$order->order_id.'/received')->assertOk()
            ->assertJsonPath('data.status','COMPLETED')
            ->assertJsonPath('data.return_policy.can_confirm_received',false)
            ->assertJsonPath('data.return_policy.can_return',true)
            ->json('data.buyer_received_at');
        $this->postJson('/api/buyer/orders/'.$order->order_id.'/received')->assertOk()->assertJsonPath('data.buyer_received_at',$first);

        $order->fulfillment()->update(['events'=>[['status'=>'DELIVERED','at'=>now()->subDays(16)->toIso8601String()]]]);
        $this->getJson('/api/buyer/orders/'.$order->order_id)->assertOk()->assertJsonPath('data.return_policy.can_return',false);
    }
}
