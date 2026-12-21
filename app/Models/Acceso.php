<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Acceso extends Model
{
    use HasFactory;

    const SUSPENDIDO = 0;
    const ACTIVO = 1;
    const BAJA = 2;

    protected $fillable = [
        'user_id',
        'status',
        'description',
        'date',
    ];

    public $timestamps = false;

    protected $casts = [
        'date' => 'datetime',
        'status' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function access(): bool
    {
        return (int) $this->status === self::ACTIVO;
    }

    public function suspended(): bool
    {
        return (int) $this->status !== self::ACTIVO;
    }

    public static function latestAccess(): ?self
    {
        return self::latest('id')->first();
    }
}
