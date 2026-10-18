<?php

namespace App\Repositories\Eloquent;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Listing;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Reservation;
use App\Repositories\Contracts\OrderRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class OrderRepository implements OrderRepositoryInterface
{
    public function getOrCreateCart(string $userId): Cart
    {
        return Cart::with(['items.listing.deviceUnit.productModel'])->firstOrCreate(['user_id' => $userId]);
    }

    public function addItemToCart(string $cartId, string $listingId): void
    {
        CartItem::firstOrCreate([
            'cart_id' => $cartId,
            'listing_id' => $listingId,
        ], [
            'added_at' => now(),
        ]);
    }

    public function removeItemFromCart(string $cartId, string $listingId): void
    {
        CartItem::where('cart_id', $cartId)->where('listing_id', $listingId)->delete();
    }

    public function reserveListing(string $listingId, string $buyerId, int $minutes = 10): Reservation
    {
        return Reservation::create([
            'listing_id' => $listingId,
            'buyer_id' => $buyerId,
            'expires_at' => now()->addMinutes($minutes),
            'status' => 'ACTIVE',
        ]);
    }

    public function createOrder(string $buyerId, array $listingIds, float $totalAmount): Order
    {
        return DB::transaction(function () use ($buyerId, $listingIds, $totalAmount) {
            $order = Order::create([
                'buyer_id' => $buyerId,
                'total_amount' => $totalAmount,
                'status' => 'PENDING_PAYMENT',
            ]);

            foreach ($listingIds as $listingId) {
                $listing = Listing::findOrFail($listingId);

                OrderItem::create([
                    'order_id' => $order->order_id,
                    'listing_id' => $listing->listing_id,
                    'price_at_purchase' => $listing->price,
                    'passport_version_id' => $listing->passport_version_id,
                ]);

                // Update listing status
                $listing->update(['status' => 'RESERVED']);
            }

            // Create initial payment record
            Payment::create([
                'order_id' => $order->order_id,
                'total_amount' => $totalAmount,
                'status' => 'PENDING',
            ]);

            return $order->load(['items.listing', 'payments']);
        });
    }

    public function getUserOrders(string $buyerId): Collection
    {
        return Order::with(['items.listing.deviceUnit.productModel', 'payments.transactions'])
            ->where('buyer_id', $buyerId)
            ->latest()
            ->get();
    }

    public function getAllOrders(): Collection
    {
        return Order::with(['buyer', 'items.listing.deviceUnit.productModel', 'payments'])
            ->latest()
            ->get();
    }
}
