<?php

namespace App\Services;

use App\Models\{AssistantAgentAction, AssistantMessage, AssistantThread, Order, User};
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AssistantAgentService
{
    public const CANCEL_ORDER = 'orders.request_cancellation';

    public function tools(): array
    {
        return [
            ['name' => 'catalog.search', 'label' => 'Tìm thiết bị đang bán', 'access' => 'READ_ONLY'],
            ['name' => 'catalog.compare', 'label' => 'So sánh thiết bị', 'access' => 'READ_ONLY'],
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

    public function trace(array $lookup, bool $privateRecord, ?array $action): array
    {
        $tools = [];
        if ($lookup['shop'] ?? false) $tools[] = ['tool' => 'catalog.search', 'status' => 'COMPLETED'];
        if (count($lookup['products'] ?? []) > 1) $tools[] = ['tool' => 'catalog.compare', 'status' => 'AVAILABLE'];
        if ($privateRecord) $tools[] = ['tool' => 'orders.get', 'status' => 'COMPLETED'];
        if ($action) $tools[] = ['tool' => $action['tool'], 'status' => $action['status']];
        return $tools;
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
        $oldActions = $thread->agentActions()->where('status', 'PENDING_CONFIRMATION')->get();
        foreach ($oldActions as $oldAction) {
            $oldAction->update(['status' => 'CANCELLED']);
            $this->syncProposal($oldAction, 'CANCELLED');
        }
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
            if ($action->tool !== self::CANCEL_ORDER) throw ValidationException::withMessages(['action' => ['Công cụ chưa được phép thực thi.']]);
            $case = app(OrderCancellationService::class)->request($user, $action->arguments['order_id'], [
                'reason' => $action->arguments['reason'],
                'note' => $action->arguments['note'] ?? null,
            ]);
            $result = ['cancellation_id' => $case->cancellation_id, 'order_id' => $case->order_id, 'status' => $case->status, 'url' => '/orders/'.$case->order_id];
            $action->update(['status' => 'COMPLETED', 'result' => $result, 'executed_at' => now(), 'failure_code' => null]);
            $body = $case->status === 'APPROVED'
                ? 'Đã hủy đơn theo xác nhận của bạn. Bạn có thể mở chi tiết đơn để xem trạng thái mới.'
                : 'Đã gửi yêu cầu hủy theo xác nhận của bạn. ReLoop sẽ kiểm tra thanh toán và vận chuyển trước khi cập nhật kết quả.';
            $this->syncProposal($action, 'COMPLETED');
            AssistantMessage::create(['thread_id' => $thread->id, 'role' => 'ASSISTANT', 'body' => $body, 'status' => 'COMPLETED', 'payload' => ['mode' => 'AGENT_RESULT', 'agent_action' => $this->present($action), 'agent_trace' => [['tool' => self::CANCEL_ORDER, 'status' => 'COMPLETED']]]]);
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
        return [
            'id' => $action->action_id,
            'tool' => $action->tool,
            'status' => $action->status,
            'title' => 'Xác nhận gửi yêu cầu hủy đơn',
            'summary' => 'Đơn '.Str::upper(Str::substr($arguments['order_id'], 0, 8)).' · '.($arguments['mode'] === 'IMMEDIATE' ? 'Có thể hủy ngay' : 'Cần ReLoop xét duyệt'),
            'risk' => 'Hành động có thể giải phóng sản phẩm đang giữ chỗ và không thể khôi phục đơn cũ. Hệ thống không tự hoàn tiền nếu chưa đối soát.',
            'confirm_label' => 'Xác nhận hủy đơn',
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
        return ($action->result['status'] ?? null) === 'APPROVED' ? 'Đơn đã được hủy.' : 'Yêu cầu hủy đã được gửi.';
    }
}
