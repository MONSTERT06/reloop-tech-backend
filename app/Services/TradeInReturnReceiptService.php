<?php

namespace App\Services;

use App\Models\{Dispute, ReverseShipment, TradeInRequest, User};
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TradeInReturnReceiptService
{
    public const WAITING_DELIVERY = 'WAITING_DELIVERY';
    public const AWAITING_CONFIRMATION = 'AWAITING_CONFIRMATION';
    public const CONFIRMED = 'CONFIRMED';
    public const AUTO_CONFIRMED = 'AUTO_CONFIRMED';
    public const DISPUTED = 'DISPUTED';
    public const DISPUTE_RESOLVED = 'DISPUTE_RESOLVED';

    public function delivered(ReverseShipment $shipment): ReverseShipment
    {
        if (in_array($shipment->receipt_status, [self::CONFIRMED, self::AUTO_CONFIRMED, self::DISPUTED, self::DISPUTE_RESOLVED], true)) {
            return $shipment;
        }

        $hasActiveDispute = Dispute::where('request_id', $shipment->request_id)->whereIn('status', ['OPEN', 'IN_REVIEW'])->exists();
        $shipment->update([
            'receipt_status' => $hasActiveDispute ? self::DISPUTED : self::AWAITING_CONFIRMATION,
            'confirmation_due_at' => $shipment->confirmation_due_at ?: now()->addDays(3),
            'disputed_at' => $hasActiveDispute ? now() : null,
        ]);

        return $shipment->fresh();
    }

    public function confirm(User $user, TradeInRequest $trade): ReverseShipment
    {
        return DB::transaction(function () use ($user, $trade) {
            $lockedTrade = TradeInRequest::whereKey($trade->request_id)->lockForUpdate()->firstOrFail();
            abort_unless($lockedTrade->user_id === $user->user_id, 403);
            $shipment = ReverseShipment::where('request_id', $lockedTrade->request_id)->latest('created_at')->lockForUpdate()->firstOrFail();

            if ($shipment->status !== LogisticsService::STATUS_RETURNED) {
                throw ValidationException::withMessages(['return_receipt' => ['Chỉ xác nhận sau khi hãng vận chuyển báo đã giao lại thiết bị.']]);
            }
            if ($shipment->receipt_status === self::DISPUTED) {
                throw ValidationException::withMessages(['return_receipt' => ['Thiết bị đang có khiếu nại mở. Hãy xử lý trong Trung tâm hỗ trợ.']]);
            }
            if (Dispute::where('request_id', $lockedTrade->request_id)->whereIn('status', ['OPEN', 'IN_REVIEW'])->exists()) {
                $shipment->update(['receipt_status' => self::DISPUTED, 'disputed_at' => now()]);
                throw ValidationException::withMessages(['return_receipt' => ['Thiết bị đang có hồ sơ hỗ trợ mở. Hãy xử lý xong khiếu nại trước khi hoàn tất.']]);
            }
            if (in_array($shipment->receipt_status, [self::CONFIRMED, self::AUTO_CONFIRMED, self::DISPUTE_RESOLVED], true)) {
                return $shipment;
            }

            $shipment->update(['receipt_status' => self::CONFIRMED, 'recipient_confirmed_at' => now()]);
            app(LogisticsService::class)->recordTrackingEvent(
                $lockedTrade,
                'RETURN_CONFIRMED',
                'Khách hàng xác nhận đã nhận đúng thiết bị',
                'Người bán đã xác nhận nhận lại thiết bị và phụ kiện, không ghi nhận vấn đề tại thời điểm xác nhận.'
            );

            return $shipment->fresh();
        }, 3);
    }

    public function markDisputed(TradeInRequest $trade): void
    {
        $shipment = $trade->reverseShipment;
        if (! $shipment || $shipment->status !== LogisticsService::STATUS_RETURNED ||
            in_array($shipment->receipt_status, [self::CONFIRMED, self::AUTO_CONFIRMED, self::DISPUTE_RESOLVED], true)) return;

        $shipment->update(['receipt_status' => self::DISPUTED, 'disputed_at' => now()]);
        app(LogisticsService::class)->recordTrackingEvent(
            $trade,
            'RETURN_DISPUTED',
            'Khách hàng đã mở khiếu nại máy hoàn trả',
            'Hồ sơ tự động hoàn tất đã được tạm dừng để ReLoop đối chiếu giao nhận, IMEI/serial, phụ kiện và bằng chứng đóng gói.'
        );
    }

    public function resolveDispute(TradeInRequest $trade): void
    {
        $shipment = $trade->reverseShipment;
        if (! $shipment || $shipment->receipt_status !== self::DISPUTED) return;
        $shipment->update(['receipt_status' => self::DISPUTE_RESOLVED]);
        app(LogisticsService::class)->recordTrackingEvent(
            $trade,
            'RETURN_DISPUTE_RESOLVED',
            'Đã xử lý khiếu nại máy hoàn trả',
            'Hồ sơ khiếu nại liên quan đến thiết bị hoàn trả đã có kết quả xử lý.'
        );
    }

    public function autoComplete(): int
    {
        $count = 0;
        ReverseShipment::where('status', LogisticsService::STATUS_RETURNED)
            ->where('receipt_status', self::AWAITING_CONFIRMATION)
            ->whereNotNull('confirmation_due_at')
            ->where('confirmation_due_at', '<=', now())
            ->orderBy('shipment_id')
            ->chunkById(100, function ($shipments) use (&$count) {
                foreach ($shipments as $shipment) {
                    DB::transaction(function () use ($shipment, &$count) {
                        $locked = ReverseShipment::whereKey($shipment->shipment_id)->lockForUpdate()->firstOrFail();
                        if ($locked->receipt_status !== self::AWAITING_CONFIRMATION || $locked->confirmation_due_at?->isFuture()) return;
                        if (Dispute::where('request_id', $locked->request_id)->whereIn('status', ['OPEN', 'IN_REVIEW'])->exists()) {
                            $locked->update(['receipt_status' => self::DISPUTED, 'disputed_at' => now()]);
                            return;
                        }
                        $locked->update(['receipt_status' => self::AUTO_CONFIRMED, 'recipient_confirmed_at' => now()]);
                        $trade = TradeInRequest::find($locked->request_id);
                        if ($trade) app(LogisticsService::class)->recordTrackingEvent(
                            $trade,
                            'RETURN_AUTO_COMPLETED',
                            'Hoàn trả đã tự động hoàn tất',
                            'Hãng đã giao thiết bị và hết thời hạn phản hồi mà không có khiếu nại mở.'
                        );
                        $count++;
                    }, 3);
                }
            }, 'shipment_id');

        return $count;
    }
}
