<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Carbon;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reverse_shipments', function (Blueprint $table) {
            $table->string('receipt_status', 40)->default('WAITING_DELIVERY')->after('status');
            $table->timestamp('confirmation_due_at')->nullable()->after('delivered_at');
            $table->timestamp('recipient_confirmed_at')->nullable()->after('confirmation_due_at');
            $table->timestamp('disputed_at')->nullable()->after('recipient_confirmed_at');
        });

        DB::table('reverse_shipments')->where('status', 'RETURNED')->orderBy('created_at')->each(function ($shipment) {
            $deliveredAt = $shipment->delivered_at ?: $shipment->updated_at;
            DB::table('reverse_shipments')->where('shipment_id', $shipment->shipment_id)->update([
                'receipt_status' => 'AWAITING_CONFIRMATION',
                'confirmation_due_at' => Carbon::parse($deliveredAt)->addDays(3),
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('reverse_shipments', function (Blueprint $table) {
            $table->dropColumn(['receipt_status', 'confirmation_due_at', 'recipient_confirmed_at', 'disputed_at']);
        });
    }
};
