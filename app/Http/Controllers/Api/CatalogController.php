<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{CatalogImport, CatalogSourceOffer, GradingPolicy, Listing};
use App\Models\ProductModel;
use App\Services\BuyerService;
use App\Services\CatalogPassportBuilder;
use Illuminate\Http\JsonResponse;

class CatalogController extends Controller
{
    public function grading(): JsonResponse
    {
        return $this->successResponse(collect(\App\Models\GradingPolicy::definitions())->map(fn ($definition,$code) => ['code'=>$code,'label'=>$definition['grade_label_vn'],'description'=>$definition['appearance_criteria']])->values());
    }

    public function index(BuyerService $buyerService): JsonResponse
    {
        $listings = $buyerService->getMarketplaceListings();
        $batch = $this->publishedBatch();

        if ($batch) {
            $active = $listings->keyBy('listing_id');
            $usedListingIds = [];
            $batchRows = $batch->rows()->with('offer')->whereIn('status', ['READY', 'REVIEW'])
                ->whereNotNull('offer_id')->orderBy('row_number')->get();
            $seenOfferIds = $batchRows->pluck('offer_id')->filter()->all();
            $products = $batchRows
                ->map(function ($row) use ($active, &$usedListingIds) {
                    $offer = $row->offer;
                    $listing = $offer?->demo_listing_id ? $active->get($offer->demo_listing_id) : null;
                    if ($listing) {
                        $usedListingIds[$listing->listing_id] = true;
                    }

                    return $listing ? $this->present($listing) : ($offer ? $this->presentOffer($offer) : null);
                })->filter()->values();

            $extraWatches = CatalogSourceOffer::where('category', 'Đồng hồ')
                ->where('needs_review', false)
                ->when($seenOfferIds, fn ($q) => $q->whereNotIn('id', $seenOfferIds))
                ->orderBy('created_at')
                ->get()
                ->map(function (CatalogSourceOffer $offer) use ($active, &$usedListingIds) {
                    $listing = $offer->demo_listing_id ? $active->get($offer->demo_listing_id) : null;
                    if ($listing) {
                        $usedListingIds[$listing->listing_id] = true;
                    }

                    return $listing ? $this->present($listing) : $this->presentOffer($offer);
                })->values();

            $inventoryListings = $listings
                ->reject(fn (Listing $listing) => isset($usedListingIds[$listing->listing_id]))
                ->map(fn (Listing $listing) => $this->present($listing))
                ->values();

            return $this->successResponse($inventoryListings->concat($products)->concat($extraWatches)->values());
        }

        return $this->successResponse($listings->map(fn (Listing $listing) => $this->present($listing)));
    }

    public function show(string $listingId): JsonResponse
    {
        $listing = Listing::with(['deviceUnit.productModel.brand', 'deviceUnit.productModel.category', 'passportVersion'])
            ->customerCatalog()->whereIn('status', ['ACTIVE', 'RESERVED'])->find($listingId);

        if ($listing) return $this->successResponse($this->present($listing));

        $batch = $this->publishedBatch();
        $offer = $batch?->rows()->where('offer_id', $listingId)->whereIn('status', ['READY', 'REVIEW'])->first()?->offer
            ?? CatalogSourceOffer::where('category', 'Đồng hồ')->where('needs_review', false)->find($listingId);
        abort_unless($offer && !in_array($offer->category, ['Máy ảnh', 'Camera'], true), 404);

        return $this->successResponse($this->presentOffer($offer));
    }

    public function models(): JsonResponse
    {
        return $this->successResponse(ProductModel::whereHas('category', fn ($query) => $query->whereNotIn('name', ['Máy ảnh', 'Camera']))->orderBy('model_name')->get(['model_id', 'model_name']));
    }

    private function present(Listing $listing): array
    {
        $model = $listing->deviceUnit?->productModel;
        $snapshot = $listing->passportVersion?->snapshot_data ?? [];
        $primary = $listing->image_url ?? $snapshot['image_url'] ?? null;
        $gallery = collect([$primary, ...(is_array($snapshot['gallery_urls'] ?? null) ? $snapshot['gallery_urls'] : [])])
            ->filter(fn ($url) => is_string($url) && preg_match('~^(https?://|/(?:images|storage/product-photos)/)~i', $url))
            ->unique()->values()->all();

        return [
            'listing_id' => $listing->listing_id,
            'product_code' => $this->productCode('RLT', $listing->listing_id),
            'title' => $listing->title,
            'price' => $listing->price,
            'status' => $listing->status,
            'purchasable' => $listing->status === 'ACTIVE',
            'catalog_origin' => 'inventory',
            'availability_source' => 'IN_STOCK',
            'stock_label' => $listing->status === 'ACTIVE' ? 'Còn hàng tại ReLoop' : 'Đang được giữ chỗ',
            'grade_code' => $listing->grade_code,
            'grade_label_vn' => $listing->grade_label_vn,
            'image_url' => $listing->image_url ?? $listing->passportVersion?->snapshot_data['image_url'] ?? null,
            'gallery_urls' => $gallery,
            'description' => $listing->description,
            'is_demo' => (bool) ($listing->passportVersion?->snapshot_data['is_demo'] ?? false),
            'source_condition' => $listing->passportVersion?->snapshot_data['condition_label_source'] ?? null,
            'source_specs' => $listing->passportVersion?->snapshot_data['source_specs'] ?? [],
            'model_id' => $model?->model_id,
            'specs' => collect($listing->passportVersion?->snapshot_data['specs'] ?? [])->only(['ram_gb','storage_gb','color'])->all(),
            'accessories' => is_string($listing->passportVersion?->snapshot_data['accessories'] ?? null) ? $listing->passportVersion->snapshot_data['accessories'] : null,
            'device_passport_tab' => $listing->device_passport_tab,
            'device_unit' => ['product_model' => $model ? [
                'model_name' => $model->model_name,
                'brand' => ['name' => $model->brand?->name],
                'category' => ['name' => $model->category?->name],
            ] : null],
        ];
    }

    private function publishedBatch(): ?CatalogImport
    {
        return CatalogImport::where('status', 'COMMITTED')
            ->where('summary->total', 500)
            ->orderByDesc('committed_at')->orderByDesc('created_at')->first();
    }

    private function presentOffer(CatalogSourceOffer $offer): array
    {
        $data = $offer->payload ?? [];
        $condition = $data['condition_label_source'] ?? null;
        $gradeCode = GradingPolicy::fromSourceCondition($condition) ?? 'UNKNOWN';
        $grade = GradingPolicy::detailsFor($gradeCode);
        $primary = $data['image_url'] ?? null;
        $gallery = collect([$primary, ...(is_array($data['gallery_urls_json'] ?? null) ? $data['gallery_urls_json'] : [])])
            ->filter(fn ($url) => is_string($url) && preg_match('~^https?://~i', $url))->unique()->values()->all();
        $sourceAvailable = $offer->availability === 'IN_STOCK';

        return [
            'listing_id' => $offer->id,
            'product_code' => $this->productCode('CAT', $offer->id),
            'title' => $offer->title,
            'price' => $data['price_vnd'] ?? 0,
            'status' => $sourceAvailable ? 'CATALOG_ONLY' : 'OUT_OF_STOCK',
            'purchasable' => false,
            'catalog_origin' => 'source',
            'availability_source' => $offer->availability,
            'stock_label' => $sourceAvailable ? 'Chưa nhập kho ReLoop' : 'Hết hàng',
            'grade_code' => $gradeCode,
            'grade_label_vn' => $grade['grade_label_vn'] ?? 'Đã qua sử dụng',
            'image_url' => $primary,
            'gallery_urls' => $gallery,
            'description' => $data['description_text'] ?: 'Thông tin catalog tham khảo từ nguồn tại thời điểm thu thập. Sản phẩm chưa có tồn kho ReLoop để đặt hàng.',
            'is_demo' => false,
            'source_condition' => $condition,
            'source_specs' => is_array($data['specs_json'] ?? null) ? $data['specs_json'] : [],
            'model_id' => $offer->model_id,
            'specs' => [
                'ram_gb' => $offer->ram_gb === null ? null : (float) $offer->ram_gb,
                'storage_gb' => $offer->storage_gb === null ? null : (float) $offer->storage_gb,
                'color' => $data['color'] ?: null,
            ],
            'accessories' => $data['accessories_text_source'] ?: null,
            'device_passport_tab' => [
                'grade_badge' => [
                    'grade_code' => $gradeCode,
                    'grade_label_vn' => $grade['grade_label_vn'] ?? 'Đã qua sử dụng',
                    'grade_label_international' => $grade['grade_label_international'] ?? 'Pre-owned',
                    'badge_text' => $grade['grade_label_vn'] ?? 'Đã qua sử dụng',
                    'criteria' => $grade['criteria'] ?? null,
                ],
                'checklist' => CatalogPassportBuilder::checklist($offer->category, $condition, $data['specs_json'] ?? [], [
                    'ram_gb' => $offer->ram_gb,
                    'storage_gb' => $offer->storage_gb,
                    'color' => $data['color'] ?? null,
                ], $data['accessories_text_source'] ?? null),
                'passport_code' => $this->productCode('PASS-CAT', $offer->id),
                'verified_at' => null,
            ],
            'device_unit' => ['product_model' => [
                'model_name' => $data['model_name'] ?? $offer->title,
                'brand' => ['name' => $offer->brand],
                'category' => ['name' => $offer->category],
            ]],
        ];
    }

    private function productCode(string $prefix, string $id): string
    {
        return $prefix.'-'.strtoupper(substr(str_replace('-', '', $id), -8));
    }
}
