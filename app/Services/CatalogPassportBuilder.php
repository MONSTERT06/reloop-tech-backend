<?php

namespace App\Services;

final class CatalogPassportBuilder
{
    public static function checklist(
        ?string $category,
        ?string $condition,
        array $sourceSpecs = [],
        array $normalizedSpecs = [],
        ?string $accessories = null,
    ): array {
        $row = fn (string $name, string $status, string $note) => [
            'component_name' => $name,
            'status' => $status,
            'pass_status' => null,
            'is_original' => null,
            'note' => $note,
        ];
        $observed = fn (?string $value, string $fallback) => $value
            ? ['OBSERVED', 'Theo dữ liệu model/nguồn: '.$value.'.']
            : ['UNKNOWN', $fallback];

        $rows = [$row(
            'Ngoại hình',
            $condition ? 'OBSERVED' : 'UNKNOWN',
            $condition ? 'Nhãn tình trạng từ nguồn: '.$condition.'. Xem ảnh để đối chiếu ngoại hình.' : 'Sẽ cập nhật khi thiết bị được tiếp nhận và kiểm định.',
        )];

        $configuration = collect([
            isset($normalizedSpecs['ram_gb']) && $normalizedSpecs['ram_gb'] !== null ? self::number($normalizedSpecs['ram_gb']).' GB RAM' : null,
            isset($normalizedSpecs['storage_gb']) && $normalizedSpecs['storage_gb'] !== null ? self::number($normalizedSpecs['storage_gb']).' GB lưu trữ' : null,
            !empty($normalizedSpecs['color']) ? 'Màu '.$normalizedSpecs['color'] : null,
        ])->filter()->implode(' · ');
        [$status, $note] = $observed($configuration ?: null, 'Cấu hình sẽ được xác nhận theo đúng biến thể khi nhập kho.');
        $rows[] = $row($category === 'Laptop' ? 'RAM & lưu trữ' : 'Cấu hình thiết bị', $status, $note);

        $screen = self::find($sourceSpecs, ['kích thước màn hình', 'màn hình', 'độ phân giải']);
        [$status, $note] = $observed($screen, 'Màn hình và cảm ứng sẽ được kiểm tra khi thiết bị nhập kho.');
        $rows[] = $row($category === 'Laptop' ? 'Màn hình' : 'Màn hình & cảm ứng', $status, $note);

        $battery = self::find($sourceSpecs, ['dung lượng pin', 'pin', 'công suất pin']);
        $batteryNote = $battery
            ? 'Thông số thiết kế theo nguồn: '.$battery.'. Sức khỏe pin thực tế sẽ được đo khi kiểm định.'
            : 'Sức khỏe pin và khả năng sạc sẽ được đo khi kiểm định.';
        $rows[] = $row('Pin & bộ sạc', $battery ? 'OBSERVED' : 'UNKNOWN', $batteryNote);

        if ($category === 'Laptop') {
            $ports = self::find($sourceSpecs, ['cổng giao tiếp', 'cổng kết nối', 'kết nối']);
            $rows[] = $row('Bàn phím, trackpad & cổng kết nối', 'UNKNOWN', $ports
                ? 'Nguồn công bố: '.$ports.'. Chức năng từng cổng và thao tác nhập liệu sẽ được kiểm tra khi nhập kho.'
                : 'Bàn phím, trackpad và từng cổng kết nối sẽ được kiểm tra khi nhập kho.');
        } elseif ($category === 'Đồng hồ') {
            $connectivity = self::find($sourceSpecs, ['kết nối', 'bluetooth', 'gps', 'chống nước']);
            $rows[] = $row('Cảm biến sức khỏe, Bluetooth & chống nước', $connectivity ? 'OBSERVED' : 'UNKNOWN', $connectivity
                ? 'Theo thông số model: '.$connectivity.'. Cảm biến nhịp tim, ghép đôi và nút bấm sẽ được kiểm tra khi nhập kho.'
                : 'Cảm biến sức khỏe, Bluetooth, GPS và nút bấm vật lý sẽ được kiểm tra khi nhập kho.');
            $rows[] = $row('Tài khoản & khóa kích hoạt', 'UNKNOWN',
                'Tình trạng gỡ iCloud / tài khoản hãng và khóa kích hoạt sẽ được xác nhận trước khi sản phẩm được phép bán.');
        } else {
            $camera = self::find($sourceSpecs, ['camera sau', 'camera trước', 'camera']);
            $connectivity = self::find($sourceSpecs, ['hỗ trợ mạng', 'kết nối', 'sim']);
            $summary = collect([$camera, $connectivity])->filter()->unique()->implode(' · ');
            $rows[] = $row('Camera, loa & kết nối', $summary ? 'OBSERVED' : 'UNKNOWN', $summary
                ? 'Theo thông số model: '.$summary.'. Chức năng thực tế sẽ được kiểm tra khi nhập kho.'
                : 'Camera, loa, micro và kết nối sẽ được kiểm tra khi nhập kho.');
            $rows[] = $row($category === 'Máy tính bảng' ? 'Tài khoản & khóa kích hoạt' : 'IMEI, tài khoản & sinh trắc học', 'UNKNOWN',
                'Thông tin định danh, khóa tài khoản và bảo mật sẽ được xác nhận trước khi sản phẩm được phép bán.');
        }

        $rows[] = $row('Phụ kiện đi kèm', $accessories ? 'OBSERVED' : 'UNKNOWN', $accessories
            ? 'Theo nguồn: '.$accessories.'. Phụ kiện thực nhận sẽ được đối chiếu khi nhập kho.'
            : 'Phụ kiện thực nhận sẽ được ghi rõ sau khi nhập kho.');

        return $rows;
    }

    private static function find(array $specs, array $needles): ?string
    {
        foreach ($specs as $key => $value) {
            $key = mb_strtolower((string) $key);
            if (collect($needles)->contains(fn ($needle) => str_contains($key, $needle))) {
                $value = self::value($value);
                if ($value !== '') return $value;
            }
        }

        return null;
    }

    private static function value(mixed $value): string
    {
        if (is_bool($value)) return $value ? 'Có' : 'Không';
        if (is_scalar($value)) return trim((string) $value);
        if (is_array($value)) return collect($value)->map(fn ($item) => self::value($item))->filter()->implode(', ');

        return '';
    }

    private static function number(mixed $value): string
    {
        $number = (float) $value;
        return fmod($number, 1.0) === 0.0 ? (string) (int) $number : rtrim(rtrim(number_format($number, 4, '.', ''), '0'), '.');
    }
}
