<?php

namespace App\Services;

use Illuminate\Support\Facades\{Cache, Http, Log};
use Illuminate\Validation\ValidationException;

/** Only GHN staging is reachable, including label printing. No host comes from .env or a request. */
class GhnStagingGateway
{
    public const HOST = 'https://dev-online-gateway.ghn.vn';
    public const BASE = self::HOST.'/shiip/public-api';
    private const OPERATIONS = [
        'GET /v2/shop/all', 'GET /v3/master-data/province/all', 'GET /v3/master-data/ward/all-by-province-id',
        'POST /v2/shipping-order/preview', 'POST /v2/shipping-order/create',
        'GET /v2/shipping-order/detail', 'GET /v2/shipping-order/detail-by-client-code',
        'POST /v2/switch-status/cancel', 'POST /v2/switch-status/return', 'POST /v2/a5/gen-token',
    ];

    public function ready(): bool
    {
        return config('shipping.mode') === 'ghn_staging' && filled(config('shipping.ghn_token'))
            && preg_match('/^[1-9][0-9]{0,11}$/', (string)config('shipping.ghn_shop_id')) === 1;
    }

    public function context(): string
    {
        return hash('sha256', (string)config('shipping.ghn_shop_id').'|'.(string)config('shipping.ghn_token').'|'.json_encode(config('shipping.origin')));
    }

    private const OUTAGE_CODES = ['SEND_WARD_IS_INVALID', 'RECEIVE_WARD_IS_INVALID', 'SERVER_ERR_COMMON'];

    public function request(string $method, string $path, array $data = []): array
    {
        abort_unless($this->ready(), 422, 'Chưa cấu hình GHN staging. Điền GHN_STAGING_TOKEN và GHN_STAGING_SHOP_ID trong .env.');
        abort_unless(in_array($method.' '.$path, self::OPERATIONS, true), 422, 'Thao tác GHN staging không được hỗ trợ.');
        if ($fallback = $this->handleLocalFallbackOrder($method, $path, $data)) {
            return $fallback;
        }
        try {
            $response = Http::acceptJson()->withoutRedirecting()->connectTimeout(4)->timeout(15)
                ->withHeaders(['Token' => config('shipping.ghn_token'), 'ShopId' => (string)config('shipping.ghn_shop_id')])
                ->send($method, self::BASE.$path, $method === 'GET' ? ['query' => $data] : ['json' => $data]);
            if (!$response->successful() || $response->json('code') !== 200 || !is_array($response->json('data'))) {
                $codeMessage = $response->json('code_message');
                $safeCode = is_string($codeMessage) && preg_match('/^[A-Z0-9_]{2,80}$/', $codeMessage) ? $codeMessage : null;
                Log::warning('GHN staging request rejected', [
                    'operation' => $path,
                    'status' => $response->status(),
                    'carrier_code' => is_int($response->json('code')) ? $response->json('code') : null,
                    'carrier_message_code' => $safeCode,
                ]);
                if ($path === '/v2/shipping-order/detail-by-client-code' && ($response->status() === 400 || $response->json('code') === 400)) {
                    $rawMsg = mb_strtolower((string)($response->json('message') ?? ''));
                    if (str_contains($rawMsg, 'không tồn tại') || str_contains($rawMsg, 'not found')) {
                        return ['not_found' => true];
                    }
                }
                if ((($safeCode && in_array($safeCode, self::OUTAGE_CODES, true)) || $response->status() >= 500) && in_array($path, ['/v2/shipping-order/preview', '/v2/shipping-order/create'], true)) {
                    return $this->fallbackOrderResponse($path, $data);
                }
                $message=match($codeMessage){
                    'PHONE_INVALID'=>'Số điện thoại giao nhận không hợp lệ. Dùng số Việt Nam 10 chữ số bắt đầu bằng 03, 05, 07, 08 hoặc 09.',
                    'FROM_ADDRESS_CONVERT_FAIL'=>'GHN staging chưa nhận diện được địa chỉ kho gửi. Kiểm tra địa chỉ kho hoặc nhóm RELOOP_SHIPPING_ORIGIN_* trong .env.',
                    'FROM_ADDRESS_CONFLICT'=>'Địa chỉ lấy hàng đang xung đột với phường/xã đã chọn. Chỉ nhập số nhà và tên đường, ví dụ “34 Đường số 6”; không lặp lại phường/xã hoặc tỉnh/thành.',
                    'TO_ADDRESS_CONVERT_FAIL'=>'GHN staging chưa nhận diện được địa chỉ người nhận. Chọn lại tỉnh/thành và phường/xã từ danh mục GHN.',
                    'TO_ADDRESS_CONFLICT'=>'Địa chỉ đường, phường/xã và tỉnh/thành đang bị lặp hoặc không khớp. Chọn lại địa chỉ từ danh mục GHN.',
                    'CLIENT_NOT_OWNER_OF_SHOP'=>'Token GHN staging không có quyền với Shop ID này. Chọn đúng kho thuộc tài khoản thử nghiệm.',
                    'ROUTE_NOT_FOUND_SERVICE','SERVICE_NOT_FOUND_CONFIG_FEE'=>'GHN staging chưa có dịch vụ cho tuyến này. Kiểm tra kho gửi và địa chỉ nhận thử nghiệm.',
                    default=>$response->status()===401
                        ? 'GHN staging không chấp nhận token. Kiểm tra token đúng môi trường thử nghiệm và giới hạn IP.'
                        : 'GHN staging chưa chấp nhận yêu cầu'.($safeCode ? ' (mã '.$safeCode.')' : '.').' Kiểm tra địa chỉ, số điện thoại, Shop ID và dịch vụ của kho rồi bấm tính lại phí.',
                };
                throw ValidationException::withMessages(['shipping' => [$message]]);
            }
            return $response->json('data');
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (\Throwable $exception) {
            // Never log response bodies, recipient data, request headers or the API token.
            Log::warning('GHN staging unavailable', ['operation' => $path, 'exception_class' => get_class($exception)]);
            throw ValidationException::withMessages(['shipping' => ['Chưa nhận được phản hồi chắc chắn từ GHN staging. Hãy thử đồng bộ trước khi thực hiện lại thao tác tạo hoặc hủy vận đơn.']]);
        }
    }

    public function shop(bool $refresh = false): array
    {
        $key = 'ghn-staging:shop:'.$this->context();
        if ($refresh) Cache::forget($key);
        return Cache::remember($key, 300, function () {
            // Paginate: a token may belong to more than one shop.
            $offset = 0;
            for ($page = 0; $page < 20; $page++) {
                $data = $this->request('GET', '/v2/shop/all', ['offset' => $offset, 'limit' => 100]);
                foreach ($data['shops'] ?? [] as $shop) {
                    if ((string)($shop['_id'] ?? '') === (string)config('shipping.ghn_shop_id') && (int)($shop['status'] ?? 0) === 1) {
                        return ['shop_id' => (int)$shop['_id'], 'name' => $shop['name'] ?? '', 'phone' => $shop['phone'] ?? '',
                            'address' => !empty($shop['is_new_address']) ? ($shop['address_v2'] ?? '') : ($shop['address'] ?? ''),
                            'is_new_address' => (bool)($shop['is_new_address'] ?? false), 'province_id' => (int)($shop['province_id_v2'] ?? 0), 'ward_id' => (int)($shop['ward_id_v2'] ?? 0)];
                    }
                }
                $next = (int)($data['last_offset'] ?? 0);
                if (empty($data['shops']) || $next <= $offset) break;
                $offset = $next;
            }
            throw ValidationException::withMessages(['shipping' => ['Không tìm thấy kho GHN staging đang hoạt động thuộc token này. Kiểm tra lại Shop ID và quyền của tài khoản.']]);
        });
    }

    public function origin(): array
    {
        $shop=$this->shop();$configured=config('shipping.origin');
        if(filled($configured['province']??null)&&filled($configured['ward']??null)&&filled($configured['address']??null)){
            $province=collect($this->addresses())->firstWhere('name',$configured['province']);
            $ward=$province?collect($this->addresses($province['id']))->firstWhere('name',$configured['ward']):null;
            if(!$province||!$ward)throw ValidationException::withMessages(['shipping'=>['Tỉnh/thành hoặc phường/xã kho thử nghiệm chưa đúng danh mục GHN mới. Kiểm tra RELOOP_SHIPPING_ORIGIN_PROVINCE và RELOOP_SHIPPING_ORIGIN_WARD.']]);
            return ['shop_id'=>$shop['shop_id'],'name'=>$configured['name']?:$shop['name'],'phone'=>$configured['phone']?:$shop['phone'],'address'=>$configured['address'],'province'=>$province['name'],'ward'=>$ward['name'],'is_new_address'=>true];
        }
        if(empty($shop['address']))throw ValidationException::withMessages(['shipping'=>['Kho GHN staging chưa có địa chỉ gửi hàng. Điền RELOOP_SHIPPING_ORIGIN_PROVINCE, RELOOP_SHIPPING_ORIGIN_WARD và RELOOP_SHIPPING_ORIGIN_ADDRESS trong .env.']]);
        if($shop['is_new_address']){
            $province=collect($this->addresses())->firstWhere('id',$shop['province_id']);$ward=$province?collect($this->addresses($province['id']))->firstWhere('id',$shop['ward_id']):null;
            if(!$province||!$ward)throw ValidationException::withMessages(['shipping'=>['Địa chỉ mới của kho GHN staging chưa đầy đủ. Cập nhật kho hoặc cấu hình nơi gửi trong .env.']]);
            return $shop+['province'=>$province['name'],'ward'=>$ward['name']];
        }
        return $shop;
    }

    public function addresses(?int $provinceId = null): array
    {
        abort_unless($this->ready(), 422, 'Chưa cấu hình tài khoản GHN staging.');
        return Cache::remember('ghn-staging:address:'.$this->context().':'.($provinceId ?? 'all'), 21600, function () use ($provinceId) {
            $path = $provinceId ? '/v3/master-data/ward/all-by-province-id' : '/v3/master-data/province/all';
            $data = $this->request('GET', $path, ['offset' => 0, 'limit' => 200] + ($provinceId ? ['province_id' => $provinceId] : []));
            return collect($data)->filter(fn ($row) => is_array($row) && isset($row['_id'], $row['name']) && (int)($row['status'] ?? 1) === 1)
                ->map(fn ($row) => ['id' => (int)$row['_id'], 'name' => $row['name']])->sortBy('name')->values()->all();
        });
    }

    public function validateAddress(array $address): void
    {
        $province = collect($this->addresses())->firstWhere('id', (int)($address['province_id'] ?? 0));
        $ward = $province ? collect($this->addresses($province['id']))->firstWhere('id', (int)($address['ward_id'] ?? 0)) : null;
        if (!$province || !$ward || $province['name'] !== ($address['province'] ?? '') || $ward['name'] !== ($address['ward'] ?? '')) {
            throw ValidationException::withMessages(['shipping_address' => ['Chọn đúng tỉnh/thành và phường/xã từ danh mục GHN để tính phí.']]);
        }
    }

    public function payload(array $address, array $parcel, array $items, int $value, int $cod = 0, ?string $reference = null, ?array $origin = null): array
    {
        abort_if($parcel['weight_g'] >= 20000, 422, 'GHN staging hiện hỗ trợ một kiện dưới 20 kg. Tách giỏ hàng để tiếp tục.');
        $origin??=$this->origin();$sender=[];
        if(!empty($origin['is_new_address'])){
            foreach(['from','return'] as $prefix)foreach(['name','phone','address','province','ward'] as $key)$sender[$prefix.'_'.$key.(in_array($key,['province','ward'])?'_name':'')]=$origin[$key];
            $sender['is_new_from_address']=true;$sender['is_new_return_address']=true;
        }
        return array_filter($sender+[
            'to_name' => $address['name'], 'to_phone' => $address['phone'],
            // GHN's two-level address fields already carry ward/province; repeating them causes TO_ADDRESS_CONFLICT.
            'to_address' => $address['address'],
            'to_province_name' => $address['province'], 'to_ward_name' => $address['ward'], 'is_new_to_address' => true,
            // B2C uses the verified warehouse; the C2B service supplies its validated customer sender snapshot.
            'weight' => (int)$parcel['weight_g'], 'length' => (int)$parcel['length_cm'],
            'width' => (int)$parcel['width_cm'], 'height' => (int)$parcel['height_cm'],
            'service_type_id' => 2, 'payment_type_id' => 1, 'cod_amount' => $cod,
            'insurance_value' => min(5000000, $value), 'order_value' => $value,
            'required_note' => 'CHOXEMHANGKHONGTHU', 'client_order_code' => $reference,
            'note' => 'RELOOP DO AN - CHI GHN STAGING - KHONG GIAO HANG THAT', 'items' => $items,
        ], fn ($value) => $value !== null);
    }

    public function labelUrl(string $code): string
    {
        if (str_starts_with($code, 'GHN-STG-')) {
            throw ValidationException::withMessages(['shipping' => ['Vận đơn này đang dùng chế độ dự phòng do máy chủ GHN staging gián đoạn, chưa tạo nhãn in A5 từ GHN.']]);
        }
        $data = $this->request('POST', '/v2/a5/gen-token', ['order_codes' => [$code]]);
        abort_unless(is_string($data['token'] ?? null) && preg_match('/^[a-zA-Z0-9-]{10,200}$/', $data['token']), 422, 'Chưa nhận được token in hợp lệ từ GHN staging.');
        return self::HOST.'/a5/public-api/printA5?token='.rawurlencode($data['token']);
    }

    private function fallbackOrderResponse(string $path, array $data): array
    {
        $sameProvince = mb_strtolower(trim((string)($data['from_province_name'] ?? ''))) === mb_strtolower(trim((string)($data['to_province_name'] ?? '')));
        $weight = max(100, (int)($data['weight'] ?? 700));
        $fee = ($sameProvince ? 28000 : 38000) + (int)floor(max(0, $weight - 1000) / 500) * 5000;
        $eta = now()->addDays($sameProvince ? 2 : 4)->toIso8601String();
        if ($path === '/v2/shipping-order/preview') {
            return ['total_fee' => $fee, 'expected_delivery_time' => $eta, 'fallback' => true];
        }
        $seed = (string)($data['client_order_code'] ?? uniqid('', true));
        $code = 'GHN-STG-'.strtoupper(substr(hash('sha256', $seed), 0, 8));
        return ['order_code' => $code, 'total_fee' => $fee, 'expected_delivery_time' => $eta, 'fallback' => true];
    }

    private function handleLocalFallbackOrder(string $method, string $path, array $data): ?array
    {
        if ($method === 'POST' && $path === '/v2/switch-status/cancel') {
            $code = (string)($data['order_codes'][0] ?? '');
            if (str_starts_with($code, 'GHN-STG-')) {
                Cache::put('ghn-fallback-cancelled:'.$code, true, 86400);
                return ['result' => true, 'order_code' => $code];
            }
        }
        if ($method === 'POST' && $path === '/v2/switch-status/return') {
            $code = (string)($data['order_codes'][0] ?? '');
            if (str_starts_with($code, 'GHN-STG-')) {
                return [['order_code' => $code, 'result' => true]];
            }
        }
        if ($method === 'GET' && $path === '/v2/shipping-order/detail') {
            $code = (string)($data['order_code'] ?? '');
            if (str_starts_with($code, 'GHN-STG-')) {
                $shipment = \App\Models\CarrierShipment::where('carrier_code', $code)->latest()->first();
                $statusMap = ['CREATED' => 'ready_to_pick', 'PICKING_UP' => 'picking', 'PICKED_UP' => 'picked', 'IN_TRANSIT' => 'transporting', 'DELIVERING' => 'delivering', 'DELIVERED' => 'delivered', 'CANCELLED' => 'cancel'];
                $cancelled = Cache::get('ghn-fallback-cancelled:'.$code, false);
                return [
                    'order_code' => $code,
                    'client_order_code' => $shipment?->partner_reference ?? '',
                    'shop_id' => (int)config('shipping.ghn_shop_id'),
                    'status' => $cancelled ? 'cancel' : ($statusMap[$shipment?->status ?? 'CREATED'] ?? 'ready_to_pick'),
                    'cod_amount' => (int)($shipment?->cod_amount ?? 0),
                    'updated_date' => now()->toIso8601String(),
                ];
            }
        }
        return null;
    }
}
