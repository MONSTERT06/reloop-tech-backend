<?php

namespace Tests\Feature;

use App\Models\{Dispute, ProductModel, ReverseShipment, TradeInRequest, User};
use App\Services\TradeInReturnReceiptService;
use Database\Seeders\InitMasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TradeInReturnReceiptTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(InitMasterDataSeeder::class);
    }

    private function delivered(bool $expired = false): array
    {
        $buyer = User::where('email', 'buyer@reloop.vn')->firstOrFail();
        $trade = TradeInRequest::create([
            'user_id' => $buyer->user_id,
            'model_id' => ProductModel::firstOrFail()->model_id,
            'status' => 'REJECTED',
            'preliminary_price' => 5000000,
            'tracking_code' => 'RLT-RETURN-'.strtoupper(fake()->bothify('####??')),
            'logistics_status' => 'RETURNED',
        ]);
        $shipment = ReverseShipment::create([
            'request_id' => $trade->request_id,
            'tracking_code' => 'RLT-REV-'.strtoupper(fake()->bothify('######')),
            'recipient_name' => 'Người bán ReLoop',
            'recipient_phone' => '0901234567',
            'return_address' => '20 Nguyễn Huệ, TP.HCM',
            'status' => 'RETURNED',
            'receipt_status' => 'AWAITING_CONFIRMATION',
            'delivered_at' => now(),
            'confirmation_due_at' => $expired ? now()->subMinute() : now()->addDays(3),
        ]);
        return [$buyer, $trade, $shipment];
    }

    public function test_owner_can_confirm_returned_device_but_not_before_carrier_delivery(): void
    {
        [$buyer, $trade, $shipment] = $this->delivered();
        Sanctum::actingAs($buyer);
        $this->postJson('/api/v1/trade-in/'.$trade->request_id.'/return-receipt/confirm')
            ->assertOk()->assertJsonPath('data.receipt_status', 'CONFIRMED');
        $this->assertNotNull($shipment->fresh()->recipient_confirmed_at);
        $this->assertDatabaseHas('trade_in_trackings', ['request_id' => $trade->request_id, 'status' => 'RETURN_CONFIRMED']);

        [$buyer, $trade, $shipment] = $this->delivered();
        $shipment->update(['status' => 'RETURN_IN_TRANSIT', 'receipt_status' => 'WAITING_DELIVERY']);
        Sanctum::actingAs($buyer);
        $this->postJson('/api/v1/trade-in/'.$trade->request_id.'/return-receipt/confirm')->assertUnprocessable();
    }

    public function test_c2b_dispute_pauses_auto_completion_and_resolution_closes_the_receipt_issue(): void
    {
        [$buyer, $trade, $shipment] = $this->delivered(true);
        Sanctum::actingAs($buyer);
        $caseId = $this->postJson('/api/buyer/disputes', [
            'kind' => 'C2B', 'request_id' => $trade->request_id, 'reason' => 'OTHER',
            'title' => 'Thiết bị hoàn trả có vấn đề',
            'description' => 'Tôi cần ReLoop kiểm tra lại thiết bị và phụ kiện vừa hoàn trả.',
        ])->assertCreated()->json('data.dispute_id');
        $this->assertSame('DISPUTED', $shipment->fresh()->receipt_status);
        $this->assertSame(0, app(TradeInReturnReceiptService::class)->autoComplete());

        Sanctum::actingAs(User::where('email', 'admin@reloop.vn')->firstOrFail());
        $this->postJson('/api/admin/disputes/'.$caseId.'/resolve', [
            'resolution' => 'EXPLANATION',
            'note' => 'Đã đối chiếu vận đơn, biên bản đóng gói và thống nhất kết quả với khách hàng.',
        ])->assertOk();
        $this->assertSame('DISPUTE_RESOLVED', $shipment->fresh()->receipt_status);
    }

    public function test_expired_receipt_without_open_dispute_is_auto_completed(): void
    {
        [, $trade, $shipment] = $this->delivered(true);
        $this->assertSame(1, app(TradeInReturnReceiptService::class)->autoComplete());
        $this->assertSame('AUTO_CONFIRMED', $shipment->fresh()->receipt_status);
        $this->assertDatabaseHas('trade_in_trackings', ['request_id' => $trade->request_id, 'status' => 'RETURN_AUTO_COMPLETED']);
    }
}
