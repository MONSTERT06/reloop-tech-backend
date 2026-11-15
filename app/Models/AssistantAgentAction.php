<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class AssistantAgentAction extends Model
{
    use HasUuids;

    protected $primaryKey = 'action_id';
    protected $keyType = 'string';
    public $incrementing = false;
    protected $guarded = [];

    protected $casts = [
        'arguments' => 'array',
        'result' => 'array',
        'expires_at' => 'datetime',
        'confirmed_at' => 'datetime',
        'executed_at' => 'datetime',
    ];

    public function thread() { return $this->belongsTo(AssistantThread::class, 'thread_id'); }
    public function message() { return $this->belongsTo(AssistantMessage::class, 'assistant_message_id'); }
}
