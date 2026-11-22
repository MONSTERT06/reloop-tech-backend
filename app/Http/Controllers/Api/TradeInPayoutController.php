<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TradeInPayoutService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TradeInPayoutController extends Controller
{
    public function banks() { return $this->successResponse(array_values(config('payouts.banks'))); }
    public function show(Request $r,string $id,TradeInPayoutService $s) { return $this->successResponse($s->seller($r->user(),$id)); }
    public function received(Request $r,string $id,TradeInPayoutService $s) { return $this->successResponse($s->confirmReceived($r->user(),$id),'Đã xác nhận bạn nhận đủ giá trị thu mua.'); }
    public function save(Request $r,string $id,TradeInPayoutService $s)
    {
        // Legacy forms only collected bank fields; treat those submissions as bank transfer.
        $r->merge(['method'=>$r->input('method','BANK_TRANSFER')]);
        $data=$r->validate(['expected_version'=>'required|integer|min:0','method'=>'required|in:BANK_TRANSFER,RELOOP_CREDIT',
            'bank_bin'=>['nullable','required_if:method,BANK_TRANSFER','string',Rule::in(array_map('strval',array_keys(config('payouts.banks'))))],
            'account_number'=>['nullable','required_if:method,BANK_TRANSFER','string','regex:/^[0-9]{6,19}$/'],
            'account_name'=>['nullable','required_if:method,BANK_TRANSFER','string','min:3','max:100','regex:/^[\p{L} ]+$/u'],'confirmed'=>'required|accepted']);
        if ($data['method']==='BANK_TRANSFER') $data['account_name']=mb_strtoupper(trim(preg_replace('/\s+/u',' ',$data['account_name'])));
        return $this->successResponse($s->save($r->user(),$id,$data),'Đã lưu phương thức nhận giá trị thu mua.');
    }
    public function detail(Request $r,string $id,TradeInPayoutService $s) { return $this->successResponse($s->admin($r->user(),$id)); }
    public function prepare(Request $r,string $id,TradeInPayoutService $s)
    {
        $data=$r->validate(['details_version'=>'required|integer|min:1','amount'=>'required|integer|min:1','confirmed'=>'required|accepted']);
        return $this->successResponse($s->prepare($r->user(),$id,$data));
    }
    public function cancel(Request $r,string $id,TradeInPayoutService $s)
    {
        $data=$r->validate(['preparation_token'=>'required|uuid','note'=>'required|string|min:10|max:700','confirmed_no_transfer'=>'required|accepted']);
        return $this->successResponse($s->cancelPreparation($r->user(),$id,$data));
    }
}
