import { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import Modal from '../../Components/Modal';
import ReceiptOcrModal from '../../Components/ReceiptOcrModal';
import TransactionFormModal from '../../Components/TransactionFormModal';
import useTranslation from '../../hooks/useTranslation';
import { formatCurrency, formatDate, formatMonthLong, todayIso, toNumeric } from '../../utils/format';

const CLASSIFICATIONS = ['all', 'income', 'expense', 'transfer', 'opening_balance', 'other'];

export default function TransactionsIndex({
    transactions,
    accounts = [],
    allAccounts = [],
    categories = [],
    people = [],
    filters = {},
}) {
    const { locale, t } = useTranslation();

    const [ocrOpen, setOcrOpen] = useState(false);
    const [txModalOpen, setTxModalOpen] = useState(false);
    const [transferModalOpen, setTransferModalOpen] = useState(false);
    const [editingTx, setEditingTx] = useState(null);
    const [splitTargetTx, setSplitTargetTx] = useState(null);
    const [splitAllocations, setSplitAllocations] = useState({});

    const [searchText, setSearchText] = useState(filters.search || '');

    const transferForm = useForm({
        account_id: accounts[0]?.id ? String(accounts[0].id) : '',
        destination_account_id: accounts[1]?.id ? String(accounts[1].id) : '',
        amount: '',
        date: todayIso(),
        description: '',
    });

    function applyFilter(overrides = {}) {
        const params = {
            search: searchText,
            classification: filters.classification || 'all',
            account_id: filters.account_id || '',
            category_id: filters.category_id || '',
            month: filters.month || '',
            year: filters.year || '',
            ...overrides,
        };

        Object.keys(params).forEach((key) => {
            if (params[key] === '' || params[key] === 'all' || params[key] === null || params[key] === undefined) {
                delete params[key];
            }
        });

        router.get('/transactions', params, { preserveState: true, replace: true });
    }

    function openCreateTxModal() {
        setEditingTx(null);
        setTxModalOpen(true);
    }

    function openEditTxModal(tx) {
        if (tx.classification === 'transfer') {
            return;
        }
        setEditingTx(tx);
        setTxModalOpen(true);
    }

    function handleTransferSubmit(event) {
        event.preventDefault();
        transferForm.post('/transactions/transfer', {
            preserveScroll: true,
            onSuccess: () => {
                setTransferModalOpen(false);
                transferForm.reset('amount', 'description');
            },
        });
    }

    function handleDelete(tx) {
        if (window.confirm(t('transactions.confirm_delete'))) {
            router.delete(`/transactions/${tx.id}`, { preserveScroll: true });
        }
    }

    function openSplitExisting(tx) {
        const initial = {};
        tx.items.forEach((item) => {
            initial[item.id] = [];
        });
        setSplitAllocations(initial);
        setSplitTargetTx(tx);
    }

    function addExistingAlloc(item) {
        if (people.length === 0) {
            return;
        }
        setSplitAllocations((prev) => ({
            ...prev,
            [item.id]: [
                ...(prev[item.id] || []),
                { person_id: String(people[0].id), allocated_amount: String(Number(item.subtotal)) },
            ],
        }));
    }

    function updateExistingAlloc(itemId, idx, field, value) {
        setSplitAllocations((prev) => {
            const list = [...(prev[itemId] || [])];
            list[idx] = { ...list[idx], [field]: value };
            return { ...prev, [itemId]: list };
        });
    }

    function removeExistingAlloc(itemId, idx) {
        setSplitAllocations((prev) => ({
            ...prev,
            [itemId]: (prev[itemId] || []).filter((_, i) => i !== idx),
        }));
    }

    function submitSplitExisting(event) {
        event.preventDefault();
        if (!splitTargetTx) {
            return;
        }

        const payload = {
            items: splitTargetTx.items.map((item) => ({
                transaction_item_id: item.id,
                allocations: (splitAllocations[item.id] || [])
                    .filter((a) => a.person_id && toNumeric(a.allocated_amount) > 0)
                    .map((a) => ({
                        person_id: Number(a.person_id),
                        allocated_amount: toNumeric(a.allocated_amount),
                    })),
            })),
        };

        router.post(`/transactions/${splitTargetTx.id}/split`, payload, {
            preserveScroll: true,
            onSuccess: () => setSplitTargetTx(null),
        });
    }

    const txRows = transactions?.data || [];

    return (
        <AppLayout>
            <Head title={t('nav.transactions')} />

            {/* Header */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('transactions.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('transactions.subtitle')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setOcrOpen(true)}
                        className="cursor-pointer rounded border border-espresso-accent/50 bg-espresso-surface px-3.5 py-2 text-xs font-medium text-espresso-accent transition hover:bg-espresso-elevated"
                    >
                        {t('transactions.scan_ocr')}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            transferForm.clearErrors();
                            setTransferModalOpen(true);
                        }}
                        disabled={accounts.length < 2}
                        className="cursor-pointer rounded border border-espresso-border bg-espresso-surface px-3.5 py-2 text-xs font-medium text-espresso-text transition hover:bg-espresso-elevated disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {t('transactions.add_transfer')}
                    </button>
                    <button
                        type="button"
                        onClick={() => openCreateTxModal('expense')}
                        className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover"
                    >
                        {t('transactions.add_transaction')}
                    </button>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col gap-3 rounded border border-espresso-border bg-espresso-surface p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                    {CLASSIFICATIONS.map((cls) => (
                        <button
                            key={cls}
                            type="button"
                            onClick={() => applyFilter({ classification: cls })}
                            className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
                                (filters.classification || 'all') === cls
                                    ? 'bg-espresso-accent font-semibold text-espresso-bg'
                                    : 'border border-espresso-border bg-espresso-bg text-espresso-muted hover:text-espresso-text'
                            }`}
                        >
                            {t(`transactions.classifications.${cls}`)}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ search: searchText });
                        }}
                        className="sm:col-span-2"
                    >
                        <input
                            type="text"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder={t('transactions.search_placeholder')}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                    </form>

                    <select
                        value={filters.account_id || ''}
                        onChange={(e) => applyFilter({ account_id: e.target.value })}
                        className="rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                    >
                        <option value="">{t('transactions.filter_account')}: {t('common.all')}</option>
                        <option value="none">{t('common.none')}</option>
                        {allAccounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                                {acc.name} ({acc.currency_code})
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.category_id || ''}
                        onChange={(e) => applyFilter({ category_id: e.target.value })}
                        className="rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                    >
                        <option value="">{t('transactions.filter_category')}: {t('common.all')}</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.icon ? `${cat.icon} ` : ''}
                                {cat.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.month || ''}
                        onChange={(e) => applyFilter({ month: e.target.value })}
                        className="rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                    >
                        <option value="">{t('common.month')}: {t('common.all')}</option>
                        {Array.from({ length: 12 }, (_, idx) => idx + 1).map((month) => (
                            <option key={month} value={month}>
                                {formatMonthLong(month, locale)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Transactions List */}
            {txRows.length === 0 ? (
                <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                    {t('transactions.empty')}
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {txRows.map((tx) => {
                        const isInflow = tx.direction === 'inflow';
                        const isTransfer = tx.classification === 'transfer';

                        return (
                            <div
                                key={tx.id}
                                className="flex flex-col gap-3 rounded border border-espresso-border bg-espresso-surface p-4 sm:p-5"
                            >
                                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-espresso-border bg-espresso-bg text-sm font-semibold text-espresso-accent">
                                            {tx.category?.icon || (isTransfer ? '⇄' : isInflow ? '↓' : '↑')}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="text-sm font-semibold text-espresso-text">
                                                    {tx.description || tx.category?.name || t(`transactions.classifications.${tx.classification}`)}
                                                </h2>
                                                <span className="rounded border border-espresso-border bg-espresso-bg px-1.5 py-0.5 font-mono text-[10px] text-espresso-muted">
                                                    {t(`transactions.classifications.${tx.classification}`)}
                                                </span>
                                                {tx.source?.includes('ocr') && (
                                                    <span className="rounded border border-espresso-accent/30 bg-espresso-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-espresso-accent">
                                                        {t('transactions.ocr_badge')}
                                                    </span>
                                                )}
                                                {tx.source === 'quick_add' && (
                                                    <span className="rounded border border-espresso-success/30 bg-espresso-success/10 px-1.5 py-0.5 font-mono text-[10px] text-espresso-success">
                                                        {t('transactions.quick_add_badge')}
                                                    </span>
                                                )}
                                                {tx.is_protected && (
                                                    <span className="rounded border border-espresso-warning/30 bg-espresso-warning/10 px-1.5 py-0.5 font-mono text-[10px] text-espresso-warning">
                                                        {t('transactions.protected_badge')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-0.5 text-xs text-espresso-muted">
                                                {formatDate(tx.date, locale)} •{' '}
                                                {isTransfer
                                                    ? `${tx.account?.name ?? '-'} → ${tx.destination_account?.name ?? '-'}`
                                                    : tx.account?.name || t('common.no_account_badge')}
                                                {tx.person ? ` • ${tx.person.name}` : ''}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                                        <span
                                            className={`font-mono text-base font-bold ${
                                                isTransfer
                                                    ? 'text-espresso-muted'
                                                    : isInflow
                                                      ? 'text-espresso-success'
                                                      : 'text-espresso-accent'
                                            }`}
                                        >
                                            {isTransfer ? '' : isInflow ? '+ ' : '- '}
                                            {formatCurrency(tx.total_amount, tx.currency_code, locale)}
                                        </span>

                                        <div className="flex items-center gap-1.5">
                                            {tx.can_split && (
                                                <button
                                                    type="button"
                                                    onClick={() => openSplitExisting(tx)}
                                                    className="cursor-pointer rounded border border-espresso-accent/40 bg-espresso-bg px-2.5 py-1 text-[11px] font-medium text-espresso-accent"
                                                >
                                                    {t('transactions.split_btn')}
                                                </button>
                                            )}
                                            {!tx.is_protected && !isTransfer && (
                                                <button
                                                    type="button"
                                                    onClick={() => openEditTxModal(tx)}
                                                    className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-text"
                                                >
                                                    {t('common.edit')}
                                                </button>
                                            )}
                                            {!tx.is_protected && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(tx)}
                                                    className="cursor-pointer rounded border border-espresso-danger/40 bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-danger"
                                                >
                                                    {t('common.delete')}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {tx.items.length > 0 && (
                                    <div className="flex flex-col gap-2 rounded border border-espresso-border bg-espresso-bg p-3 text-xs">
                                        <p className="font-mono text-[10px] uppercase tracking-wider text-espresso-muted">
                                            {t('transactions.item_details')}
                                        </p>
                                        {tx.items.map((item) => (
                                            <div key={item.id} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-espresso-accent" />
                                                    <span className="text-espresso-text">
                                                        {item.quantity > 1 ? `${item.quantity}x ` : ''}
                                                        {item.item_name}
                                                    </span>
                                                    {item.category && (
                                                        <span className="rounded border border-espresso-border bg-espresso-surface px-1.5 py-0.5 text-[10px] text-espresso-muted">
                                                            {item.category.icon ? `${item.category.icon} ` : ''}
                                                            {item.category.name}
                                                        </span>
                                                    )}
                                                    {item.allocations.map((alloc) => (
                                                        <span
                                                            key={alloc.id}
                                                            className="rounded border border-espresso-accent/30 bg-espresso-accent/10 px-1.5 py-0.5 font-mono text-[10px] text-espresso-accent"
                                                        >
                                                            {alloc.person_name}: {formatCurrency(alloc.allocated_amount, tx.currency_code, locale)}
                                                        </span>
                                                    ))}
                                                </div>
                                                <span className="font-mono text-espresso-muted">
                                                    {formatCurrency(item.subtotal, tx.currency_code, locale)}
                                                </span>
                                            </div>
                                        ))}
                                        {(toNumeric(tx.tax_amount) > 0 || toNumeric(tx.service_amount) > 0) && (
                                            <div className="flex flex-wrap justify-end gap-4 border-t border-espresso-border pt-2 font-mono text-[11px] text-espresso-muted">
                                                <span>
                                                    {t('transactions.subtotal')}: {formatCurrency(tx.subtotal_amount, tx.currency_code, locale)}
                                                </span>
                                                {toNumeric(tx.tax_amount) > 0 && (
                                                    <span>
                                                        {t('transactions.tax')}: {formatCurrency(tx.tax_amount, tx.currency_code, locale)}
                                                    </span>
                                                )}
                                                {toNumeric(tx.service_amount) > 0 && (
                                                    <span>
                                                        {t('transactions.service')}: {formatCurrency(tx.service_amount, tx.currency_code, locale)}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Pagination */}
            {transactions?.last_page > 1 && (
                <div className="flex items-center justify-between rounded border border-espresso-border bg-espresso-surface px-4 py-3 text-xs">
                    <span className="text-espresso-muted">
                        {t('common.page_of', { current: transactions.current_page, last: transactions.last_page })}
                    </span>
                    <div className="flex items-center gap-2">
                        {transactions.prev_page_url && (
                            <Link
                                href={transactions.prev_page_url}
                                preserveScroll
                                className="rounded border border-espresso-border bg-espresso-bg px-3 py-1.5 text-espresso-text hover:border-espresso-accent/60"
                            >
                                {t('common.previous')}
                            </Link>
                        )}
                        {transactions.next_page_url && (
                            <Link
                                href={transactions.next_page_url}
                                preserveScroll
                                className="rounded border border-espresso-border bg-espresso-bg px-3 py-1.5 text-espresso-text hover:border-espresso-accent/60"
                            >
                                {t('common.next')}
                            </Link>
                        )}
                    </div>
                </div>
            )}

            {/* Add / Edit Transaction Modal */}
            <TransactionFormModal
                open={txModalOpen}
                onClose={() => setTxModalOpen(false)}
                accounts={accounts}
                categories={categories}
                transaction={editingTx}
            />

            {/* Internal Transfer Modal */}
            <Modal
                open={transferModalOpen}
                onClose={() => setTransferModalOpen(false)}
                title={t('transactions.modal_transfer_title')}
                subtitle={t('transactions.transfer_note')}
            >
                <form onSubmit={handleTransferSubmit} className="flex flex-col gap-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('transactions.source_account')}</label>
                            <select
                                value={transferForm.data.account_id}
                                onChange={(e) => transferForm.setData('account_id', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                            >
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({acc.currency_code})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('transactions.destination_account')}</label>
                            <select
                                value={transferForm.data.destination_account_id}
                                onChange={(e) => transferForm.setData('destination_account_id', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                            >
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({acc.currency_code})
                                    </option>
                                ))}
                            </select>
                            {transferForm.errors.destination_account_id && (
                                <p className="mt-1 text-espresso-danger">{transferForm.errors.destination_account_id}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.amount')}</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={transferForm.data.amount}
                                onChange={(e) => transferForm.setData('amount', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.date')}</label>
                            <input
                                type="date"
                                value={transferForm.data.date}
                                onChange={(e) => transferForm.setData('date', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.description')}</label>
                        <input
                            type="text"
                            value={transferForm.data.description}
                            onChange={(e) => transferForm.setData('description', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        />
                    </div>

                    <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setTransferModalOpen(false)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={transferForm.processing}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg disabled:opacity-50"
                        >
                            {transferForm.processing ? t('common.processing') : t('common.save')}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Split Existing Transaction Modal */}
            <Modal
                open={Boolean(splitTargetTx)}
                onClose={() => setSplitTargetTx(null)}
                title={t('transactions.split_existing_title')}
                subtitle={t('ocr.split_hint')}
            >
                {splitTargetTx && (
                    <form onSubmit={submitSplitExisting} className="flex flex-col gap-3 text-xs">
                        {splitTargetTx.items.map((item) => (
                            <div key={item.id} className="rounded border border-espresso-border bg-espresso-bg p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-espresso-text">
                                        {item.item_name} ({formatCurrency(item.subtotal, splitTargetTx.currency_code, locale)})
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => addExistingAlloc(item)}
                                        className="cursor-pointer text-[11px] font-medium text-espresso-accent hover:underline"
                                    >
                                        {t('ocr.add_allocation')}
                                    </button>
                                </div>

                                <div className="mt-2 flex flex-col gap-1.5">
                                    {(splitAllocations[item.id] || []).map((alloc, idx) => (
                                        <div key={idx} className="flex items-center gap-2">
                                            <select
                                                value={alloc.person_id}
                                                onChange={(e) => updateExistingAlloc(item.id, idx, 'person_id', e.target.value)}
                                                className="flex-1 rounded border border-espresso-border bg-espresso-surface px-2 py-1 text-espresso-text"
                                            >
                                                {people.map((person) => (
                                                    <option key={person.id} value={person.id}>
                                                        {person.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <input
                                                type="number"
                                                min="0"
                                                step="any"
                                                value={alloc.allocated_amount}
                                                onChange={(e) => updateExistingAlloc(item.id, idx, 'allocated_amount', e.target.value)}
                                                className="w-28 rounded border border-espresso-border bg-espresso-surface px-2 py-1 text-right font-mono text-espresso-text"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeExistingAlloc(item.id, idx)}
                                                className="cursor-pointer text-espresso-danger"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}

                        <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                            <button
                                type="button"
                                onClick={() => setSplitTargetTx(null)}
                                className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                type="submit"
                                className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg"
                            >
                                {t('ocr.save_split')}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>

            <ReceiptOcrModal
                open={ocrOpen}
                onClose={() => setOcrOpen(false)}
                accounts={accounts}
                categories={categories}
                people={people}
            />
        </AppLayout>
    );
}
