<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\PassportAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssistantController extends Controller
{
    public function __construct(
        protected PassportAssistantService $assistantService
    ) {}

    public function chatPassport(Request $request): JsonResponse
    {
        $data = $request->validate([
            'device_passport_id' => 'required|uuid|exists:device_passports,passport_id',
            'question' => 'required|string|min:3|max:1000',
        ]);

        return $this->successResponse(
            $this->assistantService->answer($data['device_passport_id'], $data['question']),
            'Đã đọc hồ sơ Device Passport và tạo câu trả lời.'
        );
    }
}
