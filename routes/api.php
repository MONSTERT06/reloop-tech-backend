<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BuyerController;
use App\Http\Controllers\Api\InspectorController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\TradeInController;
use App\Http\Controllers\Api\TradeInRequestController;
use App\Http\Controllers\Api\AssistantController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - ReLoop Tech Circular E-commerce
|--------------------------------------------------------------------------
*/

// ==========================================
// 1. PUBLIC & AUTHENTICATION ROUTES
// ==========================================
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/profile', [AuthController::class, 'profile']);
    });
});

// ==========================================
// 2. PAYMENT GATEWAY WEBHOOK (Public Callback)
// ==========================================
Route::post('/payment/callback', [PaymentController::class, 'callback']);
Route::post('/v1/payment/callback', [PaymentController::class, 'callback']);

// ==========================================
// 3. ADMIN ROLE PROTECTED ROUTES (/api/admin/* & /api/v1/admin/*)
// ==========================================
Route::prefix('admin')
    ->middleware(['auth:sanctum', 'role:ADMIN'])
    ->group(function () {
        Route::get('/dashboard', [AdminController::class, 'dashboard']);
        Route::get('/users', [AdminController::class, 'users']);
        Route::post('/users/assign-role', [AdminController::class, 'assignRole']);
        Route::post('/product-models', [AdminController::class, 'createProductModel']);
        Route::get('/orders', [AdminController::class, 'orders']);
        Route::get('/roles', [AdminController::class, 'roles']);
        Route::get('/payouts', [AdminController::class, 'payouts']);
        Route::post('/payouts/{payoutId}/approve', [AdminController::class, 'approvePayout']);
        Route::post('/listings/publish', [AdminController::class, 'publishListing']);
        Route::post('/listings/{deviceUnitId}/publish', [AdminController::class, 'publishListing']);
    });

Route::prefix('v1/admin')
    ->middleware(['auth:sanctum', 'role:ADMIN'])
    ->group(function () {
        Route::post('/listings/publish', [AdminController::class, 'publishListing']);
        Route::post('/listings/{deviceUnitId}/publish', [AdminController::class, 'publishListing']);
        Route::post('/payouts/{payoutId}/approve', [AdminController::class, 'approvePayout']);
    });

// ==========================================
// 4. INSPECTOR ROLE PROTECTED ROUTES (/api/inspector/*)
// ==========================================
Route::prefix('inspector')
    ->middleware(['auth:sanctum', 'role:INSPECTOR'])
    ->group(function () {
        Route::get('/queue', [InspectorController::class, 'queue']);
        Route::post('/inspections/start', [InspectorController::class, 'startInspection']);
        Route::post('/inspections/{inspectionId}/tests', [InspectorController::class, 'submitTests']);
        Route::post('/inspections/{inspectionId}/grade', [InspectorController::class, 'assessGrade']);
        Route::post('/inspections/{inspectionId}/valuation', [InspectorController::class, 'issueValuation']);
        Route::post('/device-passports/snapshot', [InspectorController::class, 'createPassportSnapshot']);
        Route::get('/grading-policies', [InspectorController::class, 'gradingPolicies']);
        Route::post('/device-units/{deviceUnitId}/second-life', [InspectorController::class, 'startSecondLife']);
    });

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/assistant/chat-passport', [AssistantController::class, 'chatPassport']);
    Route::post('/v1/assistant/chat-passport', [AssistantController::class, 'chatPassport']);
});

// ==========================================
// 5. BUYER ROLE PROTECTED ROUTES (/api/buyer/* & /api/v1/buyer/*)
// ==========================================
Route::prefix('buyer')
    ->middleware(['auth:sanctum', 'role:BUYER'])
    ->group(function () {
        Route::get('/listings', [BuyerController::class, 'listings']);
        Route::get('/listings/{listingId}', [BuyerController::class, 'showListing']);
        Route::get('/cart', [BuyerController::class, 'getCart']);
        Route::post('/cart/add', [BuyerController::class, 'addToCart']);
        Route::post('/cart/remove', [BuyerController::class, 'removeFromCart']);
        Route::post('/listings/{listingId}/reserve', [BuyerController::class, 'reserve']);
        Route::post('/checkout', [BuyerController::class, 'checkout']);
        Route::get('/orders', [BuyerController::class, 'orders']);
        Route::post('/orders/{id}/pay', [BuyerController::class, 'payOrder']);
        Route::post('/trade-in', [BuyerController::class, 'submitTradeIn']);
        Route::post('/trade-in/{id}/respond', [BuyerController::class, 'respondTradeIn']);
    });

Route::prefix('v1/buyer')
    ->middleware(['auth:sanctum', 'role:BUYER'])
    ->group(function () {
        Route::post('/orders/{id}/pay', [PaymentController::class, 'createPaymentUrl']);
        Route::post('/checkout', [BuyerController::class, 'checkout']);
    });

// ==========================================
// 6. C2B TRADE-IN WORKFLOW (/api/v1/trade-in/*)
// ==========================================
Route::prefix('v1/trade-in')
    ->middleware(['auth:sanctum', 'role:BUYER'])
    ->group(function () {
        Route::post('/estimate', [TradeInRequestController::class, 'estimate']);
        Route::post('/submit', [TradeInRequestController::class, 'submit']);
        Route::post('/{id}/respond', [TradeInRequestController::class, 'respond']);
        Route::get('/{id}/tracking', [TradeInRequestController::class, 'tracking']);
        Route::post('/{id}/logistics-status', [TradeInRequestController::class, 'updateLogisticsStatus']);
        Route::get('/{id}', [TradeInRequestController::class, 'show']);
    });

Route::prefix('trade-in')
    ->middleware(['auth:sanctum', 'role:BUYER'])
    ->group(function () {
        Route::post('/estimate', [TradeInRequestController::class, 'estimate']);
        Route::post('/submit', [TradeInRequestController::class, 'submit']);
        Route::post('/{id}/respond', [TradeInRequestController::class, 'respond']);
        Route::get('/{id}/tracking', [TradeInRequestController::class, 'tracking']);
        Route::post('/{id}/logistics-status', [TradeInRequestController::class, 'updateLogisticsStatus']);
        Route::get('/{id}', [TradeInRequestController::class, 'show']);
    });

Route::get('/v1/logistics/tracking/{trackingCode}', [TradeInRequestController::class, 'tracking']);
Route::get('/logistics/tracking/{trackingCode}', [TradeInRequestController::class, 'tracking']);
