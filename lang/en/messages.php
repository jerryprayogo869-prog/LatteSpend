<?php

return [
    // Accounts
    'account_created' => 'Account created successfully.',
    'account_updated' => 'Account updated successfully.',
    'account_archived' => 'Account archived successfully.',
    'account_unarchived' => 'Account restored successfully.',
    'account_deleted' => 'Account deleted successfully.',
    'account_currency_locked' => 'Account currency cannot be changed after transactions exist.',
    'account_archive_nonzero' => 'Only accounts with an exact zero balance can be archived.',
    'account_delete_has_transactions' => 'Cannot delete an account with linked transactions. Archive it once its balance is zero.',
    'account_required' => 'An account is required for this transaction type.',
    'account_is_archived' => 'This account is archived and cannot be used for new transactions.',
    'invalid_account' => 'The selected account is invalid or does not belong to you.',
    'opening_balance_description' => 'Opening balance for :account',

    // Categories
    'category_created' => 'Category created successfully.',
    'category_updated' => 'Category updated successfully.',
    'category_deleted' => 'Category deleted successfully.',
    'category_type_locked' => 'Category type cannot be changed while used by transactions or budgets.',
    'category_delete_in_use' => 'Cannot delete a category that is referenced by transactions.',
    'invalid_category' => 'The selected category is invalid or does not belong to you.',
    'category_type_mismatch' => 'Category type must match the transaction classification.',

    // Transactions & Transfers
    'transaction_created' => 'Transaction recorded successfully.',
    'transaction_updated' => 'Transaction updated successfully.',
    'transaction_deleted' => 'Transaction deleted successfully.',
    'transfer_created' => 'Internal transfer recorded successfully.',
    'transaction_invalid_classification' => 'Invalid transaction classification.',
    'transaction_total_mismatch' => 'Subtotal plus tax and service must equal the transaction total.',
    'transaction_currency_mismatch' => 'Transaction currency must match the selected account currency.',
    'transaction_protected_update' => 'Transactions linked to split bills, opening balances, or debt settlements cannot be edited directly.',
    'transaction_protected_delete' => 'Transactions linked to split bills, debts, or settlements cannot be deleted directly.',
    'transfer_same_account' => 'Source and destination accounts must be different.',
    'transfer_currency_mismatch' => 'Internal transfers are only supported between accounts sharing the same currency.',
    'amount_must_be_positive' => 'Amount must be greater than zero.',
    'item_subtotal_mismatch' => 'Item subtotal must equal quantity multiplied by unit price.',

    // Split Bill
    'split_bill_created' => 'Split bill transaction and receivables saved successfully.',
    'split_expense_only' => 'Only expense transactions can be split.',
    'split_already_exists' => 'This transaction already has split-bill data or linked financial records.',
    'split_requires_items' => 'Split bill requires at least one receipt item.',
    'split_requires_allocation' => 'Assign at least one item share to a friend to create a split bill.',
    'split_bill_debt_description' => 'Split bill: :description',
    'split_bill_debt_default' => 'Receipt split bill',

    // Budgets
    'budget_created' => 'Monthly budget created successfully.',
    'budget_updated' => 'Monthly budget updated successfully.',
    'budget_deleted' => 'Monthly budget deleted successfully.',
    'budget_expense_category_only' => 'Budgets can only be created for expense categories you own.',
    'budget_already_exists' => 'A budget for that category, period, and currency already exists.',

    // People
    'person_created' => 'Contact added successfully.',
    'person_updated' => 'Contact updated successfully.',
    'person_deleted' => 'Contact deleted successfully.',
    'person_delete_in_use' => 'Cannot delete a contact linked to debts, transactions, or split bills.',
    'invalid_person' => 'The selected contact is invalid or does not belong to you.',

    // Debts & Settlements
    'debt_created' => 'Debt/receivable record created successfully.',
    'debt_settled' => 'Settlement recorded successfully.',
    'debt_closed' => 'Record closed without further payment.',
    'debt_deleted' => 'Debt/receivable record deleted successfully.',
    'debt_already_resolved' => 'This debt/receivable record is already settled or closed.',
    'settlement_exceeds_remaining' => 'Settlement amount exceeds the remaining balance.',
    'debt_settlement_description' => 'Debt/receivable settlement',
    'debt_delete_protected' => 'Records sourced from split bills or with settlements/closures cannot be deleted.',

    // Quick Templates
    'template_created' => 'Quick template created successfully.',
    'template_updated' => 'Quick template updated successfully.',
    'template_deleted' => 'Quick template deleted successfully.',
    'template_executed' => 'Transaction recorded from template.',
];
