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

    public function getMarketplaceListings(): Collection
    {
        $this->orderRepository->releaseExpiredReservations();

        return $this->catalogRepository->getActiveListings();
    }

    public function getListingDetails(string $listingId): Listing
    {
        $listing = $this->catalogRepository->findListingById($listingId);
        if (! $listing) {
            throw ValidationException::withMessages(['listing' => ['Sản phẩm niêm yết không tồn tại.']]);
        }

        return $listing;
    }

    public function getCart(string $userId): Cart
    {
        return $this->orderRepository->getOrCreateCart($userId);
    }

    public function addToCart(string $userId, string $listingId): void
    {
        $cart = $this->orderRepository->getOrCreateCart($userId);
        $listing = Listing::findOrFail($listingId);

        if ($listing->status !== 'ACTIVE') {
            throw ValidationException::withMessages(['listing' => ['Sản phẩm hiện không khả dụng để thêm vào giỏ hàng.']]);
        }

        $this->orderRepository->addItemToCart($cart->cart_id, $listingId);
    }

    public function removeFromCart(string $userId, string $listingId): void
    {
        $cart = $this->orderRepository->getOrCreateCart($userId);
        $this->orderRepository->removeItemFromCart($cart->cart_id, $listingId);
    }

    public function reserveDevice(string $userId, string $listingId): Reservation
    {
        return $this->orderRepository->reserveListing($listingId, $userId, 10);
    }

    public function checkout(string $userId, array $listingIds): Order
    {
        $this->orderRepository->releaseExpiredReservations();
        $listings = Listing::whereIn('listing_id', $listingIds)->get();

        if ($listings->isEmpty()) {
            throw ValidationException::withMessages(['listings' => ['Danh sách sản phẩm thanh toán trống.']]);
        }

        $totalAmount = $listings->sum('price');
        $order = $this->orderRepository->createOrder($userId, $listingIds, (float) $totalAmount);

        $cart = $this->orderRepository->getOrCreateCart($userId);
        foreach ($listingIds as $id) {
            $this->orderRepository->removeItemFromCart($cart->cart_id, $id);
        }

        return $order;
    }

    public function getOrders(string $userId): Collection
    {
        return $this->orderRepository->getUserOrders($userId);
    }

    public function createTradeInRequest(string $userId, array $data): TradeInRequest
    {
        $request = TradeInRequest::create([
            'user_id' => $userId,
            'model_id' => $data['model_id'],
            'status' => 'SUBMITTED',
            'preliminary_price' => $data['preliminary_price'] ?? 0,
        ]);

        if (! empty($data['evidences']) && is_array($data['evidences'])) {
            foreach ($data['evidences'] as $evidence) {
                $request->evidences()->create([
                    'media_url' => $evidence['media_url'],
                    'evidence_type' => $evidence['evidence_type'] ?? 'PHOTO',
                ]);
            }
        }

        return $request->load('evidences');
    }
}
