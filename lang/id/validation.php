<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Validation Language Lines
    |--------------------------------------------------------------------------
    */

    'array' => 'Kolom :attribute harus berupa daftar.',
    'between' => [
        'numeric' => 'Kolom :attribute harus bernilai antara :min sampai :max.',
    ],
    'boolean' => 'Kolom :attribute harus bernilai benar atau salah.',
    'confirmed' => 'Konfirmasi :attribute tidak cocok.',
    'date' => 'Kolom :attribute harus berupa tanggal yang valid.',
    'different' => 'Kolom :attribute dan :other harus berbeda.',
    'email' => 'Kolom :attribute harus berupa alamat email yang valid.',
    'exists' => ':attribute yang dipilih tidak valid.',
    'gt' => [
        'numeric' => 'Kolom :attribute harus lebih besar dari :value.',
    ],
    'gte' => [
        'numeric' => 'Kolom :attribute harus minimal :value.',
    ],
    'in' => ':attribute yang dipilih tidak valid.',
    'integer' => 'Kolom :attribute harus berupa bilangan bulat.',
    'max' => [
        'numeric' => 'Kolom :attribute maksimal :max.',
        'string' => 'Kolom :attribute maksimal :max karakter.',
    ],
    'min' => [
        'array' => 'Kolom :attribute minimal memiliki :min item.',
        'numeric' => 'Kolom :attribute minimal :min.',
        'string' => 'Kolom :attribute minimal harus :min karakter.',
    ],
    'numeric' => 'Kolom :attribute harus berupa angka.',
    'required' => 'Kolom :attribute wajib diisi.',
    'size' => [
        'string' => 'Kolom :attribute harus terdiri dari :size karakter.',
    ],
    'string' => 'Kolom :attribute harus berupa teks.',
    'unique' => ':attribute sudah terdaftar.',

    /*
    |--------------------------------------------------------------------------
    | Custom Validation Attributes
    |--------------------------------------------------------------------------
    */

    'attributes' => [
        'name' => 'nama lengkap',
        'email' => 'alamat email',
        'password' => 'kata sandi',
        'password_confirmation' => 'konfirmasi kata sandi',
        'account_id' => 'akun',
        'destination_account_id' => 'akun tujuan',
        'category_id' => 'kategori',
        'person_id' => 'kontak',
        'amount' => 'nominal',
        'opening_balance' => 'saldo awal',
        'subtotal_amount' => 'subtotal',
        'tax_amount' => 'pajak',
        'service_amount' => 'biaya layanan',
        'total_amount' => 'total',
        'currency_code' => 'mata uang',
        'date' => 'tanggal',
        'debt_date' => 'tanggal utang/piutang',
        'description' => 'deskripsi',
        'type' => 'tipe',
        'month' => 'bulan',
        'year' => 'tahun',
        'items' => 'rincian item',
        'reason' => 'alasan',
        'notes' => 'catatan',
    ],
];
