<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Reservation;
use App\Models\TradeInRequest;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

class BuyerService
{
    public function __construct(
        protected CatalogRepositoryInterface $catalogRepository,
        protected OrderRepositoryInterface $orderRepository
    ) {}

    /**
     * Get active marketplace listings.
     */
    public function getMarketplaceListings(): Collection
    {
        return $this->catalogRepository->getActiveListings();
    }

    /**
     * Get specific listing with its digital passport snapshot.
     */
    public function getListingDetails(string $listingId): Listing
    {
        $listing = $this->catalogRepository->findListingById($listingId);
        if (! $listing) {
            throw ValidationException::withMessages(['listing' => ['Sản phẩm niêm yết không tồn tại.']]);
        }

        return $listing;
    }

    /**
     * Get user cart.
     */
    public function getCart(string $userId): Cart
    {
        return $this->orderRepository->getOrCreateCart($userId);
    }

    /**
     * Add listing to cart.
     */
    public function addToCart(string $userId, string $listingId): void
    {
        $cart = $this->orderRepository->getOrCreateCart($userId);
        $listing = Listing::findOrFail($listingId);

        if ($listing->status !== 'ACTIVE') {
            throw ValidationException::withMessages(['listing' => ['Sản phẩm hiện không khả dụng để thêm vào giỏ hàng.']]);
        }

        $this->orderRepository->addItemToCart($cart->cart_id, $listingId);
    }

    /**
     * Remove listing from cart.
     */
    public function removeFromCart(string $userId, string $listingId): void
    {
        $cart = $this->orderRepository->getOrCreateCart($userId);
        $this->orderRepository->removeItemFromCart($cart->cart_id, $listingId);
    }

    /**
     * Reserve device for 10 minutes.
     */
    public function reserveDevice(string $userId, string $listingId): Reservation
    {
        $listing = Listing::findOrFail($listingId);

        if ($listing->status !== 'ACTIVE') {
            throw ValidationException::withMessages(['listing' => ['Thiết bị này đang được giữ chỗ hoặc đã bán.']]);
        }

        // Check active reservation
        $existing = Reservation::where('listing_id', $listingId)
            ->where('status', 'ACTIVE')
            ->where('expires_at', '>', now())
            ->first();

        if ($existing && $existing->buyer_id !== $userId) {
            throw ValidationException::withMessages(['reservation' => ['Thiết bị đang được người khác giữ chỗ trong 10 phút.']]);
        }

        $listing->update(['status' => 'RESERVED']);

        return $this->orderRepository->reserveListing($listingId, $userId, 10);
    }

    /**
     * Checkout items and generate order.
     */
    public function checkout(string $userId, array $listingIds): Order
    {
        $listings = Listing::whereIn('listing_id', $listingIds)->get();

        if ($listings->isEmpty()) {
            throw ValidationException::withMessages(['listings' => ['Danh sách sản phẩm thanh toán trống.']]);
        }

        $totalAmount = $listings->sum('price');

        $order = $this->orderRepository->createOrder($userId, $listingIds, (float) $totalAmount);

        // Remove ordered items from cart
        $cart = $this->orderRepository->getOrCreateCart($userId);
        foreach ($listingIds as $id) {
            $this->orderRepository->removeItemFromCart($cart->cart_id, $id);
        }

        return $order;
    }

    /**
     * List user orders.
     */
    public function getOrders(string $userId): Collection
    {
        return $this->orderRepository->getUserOrders($userId);
    }

    /**
     * Create a C2B Trade-in request.
     */
    public function createTradeInRequest(string $userId, array $data): TradeInRequest
    {
        $request = TradeInRequest::create([
            'user_id' => $userId,
            'model_id' => $data['model_id'],
            'status' => 'SUBMITTED',
            'preliminary_price' => $data['preliminary_price'] ?? 0,
        ]);

        if (! empty($data['evidences']) && is_array($data['evidences'])) {
            foreach ($data['evidences'] as $ev) {
                $request->evidences()->create([
                    'media_url' => $ev['media_url'],
                    'evidence_type' => $ev['evidence_type'] ?? 'PHOTO',
                ]);
            }
        }

        return $request->load('evidences');
    }
}
