<?php

namespace App\Services;

use App\Models\{AssistantAgentAction, AssistantMessage, AssistantThread, Cart, Listing, Order, User};
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AssistantAgentService
{
    public const CANCEL_ORDER = 'orders.request_cancellation';
    public const ADD_TO_CART = 'cart.add';
    public const PREPARE_CHECKOUT = 'checkout.prepare';

    public function tools(): array
    {
        return [
            ['name' => 'catalog.search', 'label' => 'Tìm thiết bị đang bán', 'access' => 'READ_ONLY'],
            ['name' => 'catalog.compare', 'label' => 'So sánh thiết bị', 'access' => 'READ_ONLY'],
            ['name' => self::ADD_TO_CART, 'label' => 'Thêm thiết bị vào giỏ', 'access' => 'CONFIRMATION_REQUIRED'],
            ['name' => self::PREPARE_CHECKOUT, 'label' => 'Chuẩn bị checkout, GHN và voucher', 'access' => 'CONFIRMATION_REQUIRED'],
            ['name' => 'orders.get', 'label' => 'Tra cứu đơn của tôi', 'access' => 'ACCOUNT_READ'],
            ['name' => self::CANCEL_ORDER, 'label' => 'Gửi yêu cầu hủy đơn', 'access' => 'CONFIRMATION_REQUIRED'],
            ['name' => 'support.handoff', 'label' => 'Chuyển nhân viên', 'access' => 'ACCOUNT_WRITE'],
        ];
    }

    public function wantsCancellation(string $body): bool
    {
        $text = Str::lower(Str::ascii($body));
        return (bool) preg_match('/\b(huy|cancel)\b.*\b(don|order)\b|\b(don|order)\b.*\b(huy|cancel)\b/i', $text);
    }

    public function wantsAddToCart(string $body): bool
    {
        $text = Str::lower(Str::ascii($body));
        return (bool) preg_match('/\b(them|bo)\b.*\b(gio|cart)\b|\b(mua|chon)\b.*\b(may|chiec|san pham)\b/i', $text);
    }

    public function wantsCheckout(string $body): bool
    {
        $text = Str::lower(Str::ascii($body));
        return (bool) preg_match('/\b(checkout|thanh toan|dat hang|chot don|tao don)\b/i', $text)
            && ! preg_match('/\b(huy|cancel|trang thai|kiem tra)\b/i', $text);
    }

    public function selectListing(string $body, ?string $contextListing, array $currentProducts, array $previousProducts): ?string
    {
        if ($contextListing) return $contextListing;
        $products = count($currentProducts) ? $currentProducts : $previousProducts;
        if (! count($products)) return null;
        $text = Str::lower(Str::ascii($body));
        $index = match (true) {
            (bool) preg_match('/\b(thu|so)\s*(3|ba)\b|\b(3|ba)\b.*\b(may|chiec)\b/', $text) => 2,
            (bool) preg_match('/\b(thu|so)\s*(2|hai)\b|\b(2|hai)\b.*\b(may|chiec)\b/', $text) => 1,
            (bool) preg_match('/\b(dau tien|thu nhat|so 1|may dau|chiec dau)\b/', $text) => 0,
            count($products) === 1 => 0,
            default => null,
        };
        $id = $index === null ? null : ($products[$index]['id'] ?? null);
        return is_string($id) && Str::isUuid($id) ? $id : null;
    }

    public function trace(array $lookup, bool $privateRecord, ?array $action): array
    {
        $tools = [];
        if ($lookup['shop'] ?? false) $tools[] = ['tool' => 'catalog.search', 'status' => 'COMPLETED'];
        if (count($lookup['products'] ?? []) > 1) $tools[] = ['tool' => 'catalog.compare', 'status' => 'AVAILABLE'];
        if ($privateRecord) $tools[] = ['tool' => 'orders.get', 'status' => 'COMPLETED'];
        if ($action) $tools[] = ['tool' => $action['tool'], 'status' => $action['status']];
        return $tools;
    }

    public function prepareAddToCart(AssistantThread $thread, User $user, string $listingId): array
    {
        $listing = Listing::customerCatalog()->whereKey($listingId)->where('status', 'ACTIVE')->first();
        if (! $listing) return ['answer' => 'Chiếc máy đã chọn không còn sẵn sàng bán. Mình chưa thay đổi giỏ hàng; hãy chọn một máy ACTIVE khác.', 'action' => null];

        $cart = app(BuyerService::class)->getCart($user->user_id);
        if ($cart->items->contains('listing_id', $listing->listing_id)) {
            return ['answer' => 'Chiếc '.$listing->title.' đã có trong giỏ của bạn. Mình không thêm bản ghi trùng; bạn có thể yêu cầu chuẩn bị thanh toán.', 'action' => null];
        }

        $this->cancelPending($thread);
        $row = AssistantAgentAction::create([
            'thread_id' => $thread->id,
            'user_id' => $user->user_id,
            'tool' => self::ADD_TO_CART,
            'status' => 'PENDING_CONFIRMATION',
            'arguments' => ['listing_id' => $listing->listing_id, 'title' => $listing->title, 'price' => (int) $listing->price],
            'expires_at' => now()->addMinutes(10),
        ]);
        return [
            'answer' => 'Mình đã chọn đúng chiếc '.$listing->title.' giá '.number_format((int) $listing->price, 0, ',', '.').'₫. Xác nhận thẻ bên dưới để thêm chiếc máy cụ thể này vào giỏ.',
            'action' => $this->present($row),
        ];
    }

    public function prepareCheckout(AssistantThread $thread, User $user): array
    {
        $cart = Cart::with('items.listing')->where('user_id', $user->user_id)->first();
        $items = $cart?->items ?? collect();
        if ($items->isEmpty()) return ['answer' => 'Giỏ hàng đang trống. Hãy chọn một chiếc máy đang bán rồi yêu cầu mình thêm vào giỏ trước.', 'action' => null];
        if ($items->contains(fn ($item) => ! $item->listing || $item->listing->status !== 'ACTIVE')) {
            return ['answer' => 'Có thiết bị trong giỏ không còn ACTIVE. Mình chưa chuẩn bị checkout; hãy mở giỏ để bỏ máy hết hàng hoặc đang được giữ chỗ.', 'action' => null];
        }

        $snapshot = $items->pluck('listing_id')->sort()->values()->all();
        $total = (int) $items->sum(fn ($item) => (int) $item->listing->price);
        $this->cancelPending($thread);
        $row = AssistantAgentAction::create([
            'thread_id' => $thread->id,
            'user_id' => $user->user_id,
            'tool' => self::PREPARE_CHECKOUT,
            'status' => 'PENDING_CONFIRMATION',
            'arguments' => ['listing_ids' => $snapshot, 'item_count' => count($snapshot), 'subtotal' => $total],
            'expires_at' => now()->addMinutes(10),
        ]);
        return [
            'answer' => 'Mình đã kiểm tra giỏ hiện có. Sau khi xác nhận, hệ thống sẽ mở checkout để bạn kiểm tra địa chỉ, phí GHN, voucher và phương thức thanh toán trước khi tự bấm đặt hàng.',
            'action' => $this->present($row),
        ];
    }

    public function prepareCancellation(AssistantThread $thread, User $user, string $orderId, string $body): array
    {
        $order = Order::with(['fulfillment', 'cancellation'])->where('buyer_id', $user->user_id)->findOrFail($orderId);
        if ($order->cancellation) {
            return ['answer' => 'Đơn này đã có yêu cầu hủy với trạng thái '.$order->cancellation->status.'. Mình không tạo yêu cầu trùng; bạn có thể mở chi tiết đơn để theo dõi.', 'action' => null];
        }

        $mode = OrderCancellationService::mode($order);
        if (! $mode) {
            return ['answer' => 'Đơn này không còn đủ điều kiện hủy. Nếu đã nhận hàng, hãy dùng luồng Trả hàng / Hoàn tiền hoặc chuyển nhân viên để được kiểm tra.', 'action' => null];
        }

        $reason = $this->cancellationReason($body);
        $note = $reason === 'OTHER' ? mb_substr(trim($body), 0, 1000) : null;
        $this->cancelPending($thread);
        $row = AssistantAgentAction::create([
            'thread_id' => $thread->id,
            'user_id' => $user->user_id,
            'tool' => self::CANCEL_ORDER,
            'status' => 'PENDING_CONFIRMATION',
            'arguments' => ['order_id' => $order->order_id, 'reason' => $reason, 'note' => $note, 'mode' => $mode],
            'expires_at' => now()->addMinutes(10),
        ]);

        $effect = $mode === 'IMMEDIATE'
            ? 'Đơn chưa thanh toán đủ điều kiện hủy ngay; sản phẩm giữ chỗ sẽ được giải phóng.'
            : 'Hệ thống sẽ tạo yêu cầu để ReLoop kiểm tra thanh toán và vận chuyển trước khi quyết định.';

        return [
            'answer' => 'Mình đã chuẩn bị yêu cầu hủy cho đơn '.Str::upper(Str::substr($order->order_id, 0, 8)).'. '.$effect.' Hãy kiểm tra thẻ hành động bên dưới và chỉ xác nhận nếu bạn thực sự muốn tiếp tục.',
            'action' => $this->present($row),
        ];
    }

    public function attachMessage(string $actionId, int $messageId): void
    {
        AssistantAgentAction::whereKey($actionId)->whereNull('assistant_message_id')->update(['assistant_message_id' => $messageId]);
    }

    public function execute(AssistantThread $thread, User $user, string $actionId, string $clientKey): array
    {
        $action = AssistantAgentAction::where('thread_id', $thread->id)->where('user_id', $user->user_id)->findOrFail($actionId);
        if ($action->status === 'COMPLETED') return ['action' => $this->present($action), 'message' => $this->resultMessage($action)];

        $expired = false;
        DB::transaction(function () use ($action, $clientKey, &$expired) {
            $locked = AssistantAgentAction::whereKey($action->action_id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'COMPLETED') return;
            if ($locked->status !== 'PENDING_CONFIRMATION') throw ValidationException::withMessages(['action' => ['Hành động không còn chờ xác nhận.']]);
            if ($locked->expires_at->isPast()) {
                $locked->update(['status' => 'EXPIRED', 'failure_code' => 'CONFIRMATION_EXPIRED']);
                $expired = true;
                return;
            }
            $locked->update(['status' => 'EXECUTING', 'execute_key' => $clientKey, 'confirmed_at' => now()]);
        }, 3);

        $action->refresh();
        if ($expired) {
            $this->syncProposal($action, 'EXPIRED');
            throw ValidationException::withMessages(['action' => ['Thẻ xác nhận đã hết hạn. Hãy yêu cầu trợ lý chuẩn bị lại.']]);
        }
        if ($action->status === 'COMPLETED') return ['action' => $this->present($action), 'message' => $this->resultMessage($action)];
        try {
            $result = match ($action->tool) {
                self::CANCEL_ORDER => $this->executeCancellation($user, $action),
                self::ADD_TO_CART => $this->executeAddToCart($user, $action),
                self::PREPARE_CHECKOUT => $this->executePrepareCheckout($user, $action),
                default => throw ValidationException::withMessages(['action' => ['Công cụ chưa được phép thực thi.']]),
            };
            $action->update(['status' => 'COMPLETED', 'result' => $result, 'executed_at' => now(), 'failure_code' => null]);
            $body = $this->resultMessage($action->fresh());
            $this->syncProposal($action, 'COMPLETED');
            AssistantMessage::create(['thread_id' => $thread->id, 'role' => 'ASSISTANT', 'body' => $body, 'status' => 'COMPLETED', 'payload' => ['mode' => 'AGENT_RESULT', 'agent_action' => $this->present($action), 'agent_trace' => [['tool' => $action->tool, 'status' => 'COMPLETED']]]]);
            $thread->touch();
            return ['action' => $this->present($action), 'message' => $body];
        } catch (\Throwable $e) {
            $action->update(['status' => 'FAILED', 'failure_code' => class_basename($e)]);
            $this->syncProposal($action, 'FAILED');
            throw $e;
        }
    }

    public function present(AssistantAgentAction $action): array
    {
        $arguments = $action->arguments;
        $copy = match ($action->tool) {
            self::ADD_TO_CART => [
                'title' => 'Xác nhận thêm thiết bị vào giỏ',
                'summary' => ($arguments['title'] ?? 'Thiết bị').' · '.number_format((int) ($arguments['price'] ?? 0), 0, ',', '.').'₫',
                'risk' => 'Thao tác chỉ thêm đúng listing đang ACTIVE vào giỏ, chưa giữ chỗ, chưa tạo đơn và chưa thanh toán.',
                'confirm_label' => 'Thêm đúng máy này vào giỏ',
            ],
            self::PREPARE_CHECKOUT => [
                'title' => 'Xác nhận chuẩn bị checkout',
                'summary' => (int) ($arguments['item_count'] ?? 0).' thiết bị · tạm tính '.number_format((int) ($arguments['subtotal'] ?? 0), 0, ',', '.').'₫ trước phí và ưu đãi',
                'risk' => 'Bước này chưa tạo đơn. Tại checkout, bạn phải kiểm tra lại địa chỉ, phí GHN, voucher, tổng tiền và tự bấm xác nhận đặt hàng.',
                'confirm_label' => 'Mở bước kiểm tra đơn',
            ],
            default => [
                'title' => 'Xác nhận gửi yêu cầu hủy đơn',
                'summary' => 'Đơn '.Str::upper(Str::substr($arguments['order_id'], 0, 8)).' · '.($arguments['mode'] === 'IMMEDIATE' ? 'Có thể hủy ngay' : 'Cần ReLoop xét duyệt'),
                'risk' => 'Hành động có thể giải phóng sản phẩm đang giữ chỗ và không thể khôi phục đơn cũ. Hệ thống không tự hoàn tiền nếu chưa đối soát.',
                'confirm_label' => 'Xác nhận hủy đơn',
            ],
        };
        return $copy + [
            'id' => $action->action_id,
            'tool' => $action->tool,
            'status' => $action->status,
            'expires_at' => $action->expires_at->toIso8601String(),
            'result_url' => $action->result['url'] ?? null,
        ];
    }

    private function cancellationReason(string $body): string
    {
        $text = Str::lower(Str::ascii($body));
        return match (true) {
            str_contains($text, 'nham'), str_contains($text, 'sai san pham') => 'WRONG_ITEM',
            str_contains($text, 'doi dia chi'), str_contains($text, 'doi thong tin') => 'CHANGE_DETAILS',
            str_contains($text, 'thanh toan') => 'PAYMENT_ISSUE',
            str_contains($text, 'khong mua'), str_contains($text, 'doi y') => 'CHANGE_MIND',
            default => 'OTHER',
        };
    }

    private function syncProposal(AssistantAgentAction $action, string $status): void
    {
        if (! $action->assistant_message_id) return;
        $message = AssistantMessage::find($action->assistant_message_id);
        if (! $message) return;
        $payload = $message->payload ?? [];
        if (isset($payload['agent_action'])) $payload['agent_action'] = $this->present($action->fresh());
        foreach ($payload['agent_trace'] ?? [] as &$trace) if (($trace['tool'] ?? null) === $action->tool) $trace['status'] = $status;
        $message->update(['payload' => $payload]);
    }

    private function resultMessage(AssistantAgentAction $action): string
    {
        return match ($action->tool) {
            self::ADD_TO_CART => 'Đã thêm đúng thiết bị vào giỏ. Chưa có đơn hàng hoặc khoản thanh toán nào được tạo.',
            self::PREPARE_CHECKOUT => 'Bản kiểm tra checkout đã sẵn sàng. Hãy kiểm tra GHN, voucher, tổng tiền và tự xác nhận đặt hàng trên trang checkout.',
            default => ($action->result['status'] ?? null) === 'APPROVED' ? 'Đơn đã được hủy.' : 'Yêu cầu hủy đã được gửi.',
        };
    }

    private function cancelPending(AssistantThread $thread): void
    {
        foreach ($thread->agentActions()->where('status', 'PENDING_CONFIRMATION')->get() as $oldAction) {
            $oldAction->update(['status' => 'CANCELLED']);
            $this->syncProposal($oldAction, 'CANCELLED');
        }
    }

    private function executeCancellation(User $user, AssistantAgentAction $action): array
    {
        $case = app(OrderCancellationService::class)->request($user, $action->arguments['order_id'], [
            'reason' => $action->arguments['reason'],
            'note' => $action->arguments['note'] ?? null,
        ]);
        return ['cancellation_id' => $case->cancellation_id, 'order_id' => $case->order_id, 'status' => $case->status, 'url' => '/orders/'.$case->order_id];
    }

    private function executeAddToCart(User $user, AssistantAgentAction $action): array
    {
        $listingId = (string) ($action->arguments['listing_id'] ?? '');
        $listing = Listing::customerCatalog()->whereKey($listingId)->where('status', 'ACTIVE')->first();
        if (! $listing) throw ValidationException::withMessages(['listing' => ['Thiết bị không còn ACTIVE; giỏ hàng chưa thay đổi.']]);
        app(BuyerService::class)->addToCart($user->user_id, $listingId);
        return ['listing_id' => $listingId, 'title' => $listing->title, 'url' => '/cart'];
    }

    private function executePrepareCheckout(User $user, AssistantAgentAction $action): array
    {
        $cart = Cart::with('items.listing')->where('user_id', $user->user_id)->first();
        $current = $cart?->items->pluck('listing_id')->sort()->values()->all() ?? [];
        $expected = collect($action->arguments['listing_ids'] ?? [])->sort()->values()->all();
        if (! $current || $current !== $expected) throw ValidationException::withMessages(['cart' => ['Giỏ hàng đã thay đổi sau khi chuẩn bị. Hãy yêu cầu Agent kiểm tra lại trước khi checkout.']]);
        if ($cart->items->contains(fn ($item) => ! $item->listing || $item->listing->status !== 'ACTIVE')) {
            throw ValidationException::withMessages(['cart' => ['Có thiết bị không còn ACTIVE; chưa thể tiếp tục checkout.']]);
        }
        return ['listing_ids' => $current, 'url' => '/checkout?source=assistant'];
    }
}
