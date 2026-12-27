<?php

return [
    // Accounts
    'account_created' => 'Akun berhasil ditambahkan.',
    'account_updated' => 'Akun berhasil diperbarui.',
    'account_archived' => 'Akun berhasil diarsipkan.',
    'account_unarchived' => 'Akun berhasil dipulihkan.',
    'account_deleted' => 'Akun berhasil dihapus.',
    'account_currency_locked' => 'Mata uang akun tidak dapat diubah karena sudah memiliki riwayat transaksi.',
    'account_archive_nonzero' => 'Akun hanya dapat diarsipkan saat saldonya tepat nol.',
    'account_delete_has_transactions' => 'Akun tidak dapat dihapus karena masih memiliki transaksi terkait. Arsipkan setelah saldo nol.',
    'account_required' => 'Akun wajib dipilih untuk jenis transaksi ini.',
    'account_is_archived' => 'Akun ini sedang diarsipkan dan tidak dapat digunakan untuk transaksi baru.',
    'invalid_account' => 'Akun yang dipilih tidak valid atau bukan milik Anda.',
    'opening_balance_description' => 'Saldo awal :account',

    // Categories
    'category_created' => 'Kategori berhasil ditambahkan.',
    'category_updated' => 'Kategori berhasil diperbarui.',
    'category_deleted' => 'Kategori berhasil dihapus.',
    'category_type_locked' => 'Tipe kategori tidak dapat diubah karena sudah digunakan pada transaksi atau anggaran.',
    'category_delete_in_use' => 'Kategori tidak dapat dihapus karena masih digunakan pada transaksi.',
    'invalid_category' => 'Kategori yang dipilih tidak valid atau bukan milik Anda.',
    'category_type_mismatch' => 'Tipe kategori harus sesuai dengan jenis transaksi.',

    // Transactions & Transfers
    'transaction_created' => 'Transaksi berhasil dicatat.',
    'transaction_updated' => 'Transaksi berhasil diperbarui.',
    'transaction_deleted' => 'Transaksi berhasil dihapus.',
    'transfer_created' => 'Transfer internal berhasil dicatat.',
    'transaction_invalid_classification' => 'Klasifikasi transaksi tidak valid.',
    'transaction_total_mismatch' => 'Subtotal ditambah pajak dan layanan harus tepat sama dengan total transaksi.',
    'transaction_currency_mismatch' => 'Mata uang transaksi harus sesuai dengan mata uang akun yang dipilih.',
    'transaction_protected_update' => 'Transaksi yang terkait split bill, saldo awal, atau pelunasan utang tidak dapat diedit langsung.',
    'transaction_protected_delete' => 'Transaksi yang terkait split bill, utang, atau pelunasan tidak dapat dihapus langsung.',
    'transfer_same_account' => 'Akun asal dan akun tujuan transfer harus berbeda.',
    'transfer_currency_mismatch' => 'Transfer internal hanya didukung antar akun dengan mata uang yang sama.',
    'amount_must_be_positive' => 'Nominal harus lebih besar dari nol.',
    'item_subtotal_mismatch' => 'Subtotal item harus sama dengan jumlah dikalikan harga satuan.',

    // Split Bill
    'split_bill_created' => 'Transaksi dan tagihan split bill berhasil disimpan.',
    'split_expense_only' => 'Split bill hanya dapat dilakukan pada transaksi pengeluaran.',
    'split_already_exists' => 'Transaksi ini sudah memiliki data split bill atau dependensi keuangan.',
    'split_requires_items' => 'Split bill membutuhkan minimal satu rincian item.',
    'split_requires_allocation' => 'Alokasikan minimal satu porsi item ke teman untuk membuat split bill.',
    'split_bill_debt_description' => 'Split bill: :description',
    'split_bill_debt_default' => 'Split bill dari struk',

    // Budgets
    'budget_created' => 'Anggaran bulanan berhasil dibuat.',
    'budget_updated' => 'Anggaran bulanan berhasil diperbarui.',
    'budget_deleted' => 'Anggaran bulanan berhasil dihapus.',
    'budget_expense_category_only' => 'Anggaran hanya dapat dibuat untuk kategori pengeluaran milik Anda.',
    'budget_already_exists' => 'Anggaran untuk kategori, periode, dan mata uang tersebut sudah ada.',

    // People
    'person_created' => 'Kontak berhasil ditambahkan.',
    'person_updated' => 'Kontak berhasil diperbarui.',
    'person_deleted' => 'Kontak berhasil dihapus.',
    'person_delete_in_use' => 'Kontak tidak dapat dihapus karena masih terkait dengan utang, transaksi, atau split bill.',
    'invalid_person' => 'Kontak yang dipilih tidak valid atau bukan milik Anda.',

    // Debts & Settlements
    'debt_created' => 'Catatan utang/piutang berhasil ditambahkan.',
    'debt_settled' => 'Pelunasan berhasil dicatat.',
    'debt_closed' => 'Catatan berhasil ditutup tanpa pembayaran lanjutan.',
    'debt_deleted' => 'Catatan utang/piutang berhasil dihapus.',
    'debt_already_resolved' => 'Catatan utang/piutang ini sudah lunas atau ditutup.',
    'settlement_exceeds_remaining' => 'Nominal pelunasan melebihi sisa tagihan.',
    'debt_settlement_description' => 'Pelunasan utang/piutang',
    'debt_delete_protected' => 'Catatan yang berasal dari split bill atau sudah memiliki riwayat pelunasan/penutupan tidak dapat dihapus.',

    // Quick Templates
    'template_created' => 'Template cepat berhasil ditambahkan.',
    'template_updated' => 'Template cepat berhasil diperbarui.',
    'template_deleted' => 'Template cepat berhasil dihapus.',
    'template_executed' => 'Transaksi berhasil dicatat dari template.',
];
