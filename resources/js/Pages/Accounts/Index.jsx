import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import Modal from '../../Components/Modal';
import useTranslation from '../../hooks/useTranslation';
import { formatCurrency, todayIso, toNumeric } from '../../utils/format';

const ACCOUNT_TYPES = ['bank', 'e_wallet', 'cash', 'credit', 'investment', 'other'];

export default function AccountsIndex({ accounts = [], netWorthByCurrency = {}, filters = {} }) {
    const { locale, t } = useTranslation();
    const [tab, setTab] = useState('active');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState(null);

    const form = useForm({
        name: '',
        type: 'bank',
        currency_code: 'IDR',
        opening_balance: '',
        opening_date: todayIso(),
    });

    const visibleAccounts = accounts.filter((account) =>
        tab === 'active' ? !account.archived_at : Boolean(account.archived_at),
    );

    function openCreateModal() {
        setEditingAccount(null);
        form.reset();
        form.clearErrors();
        form.setData({
            name: '',
            type: 'bank',
            currency_code: 'IDR',
            opening_balance: '',
            opening_date: todayIso(),
        });
        setModalOpen(true);
    }

    function openEditModal(account) {
        setEditingAccount(account);
        form.clearErrors();
        form.setData({
            name: account.name,
            type: account.type,
            currency_code: account.currency_code,
            opening_balance: '',
            opening_date: todayIso(),
        });
        setModalOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (editingAccount) {
            form.put(`/accounts/${editingAccount.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/accounts', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleArchive(account) {
        if (window.confirm(t('accounts.confirm_archive', { name: account.name }))) {
            router.post(`/accounts/${account.id}/archive`, {}, { preserveScroll: true });
        }
    }

    function handleUnarchive(account) {
        router.post(`/accounts/${account.id}/unarchive`, {}, { preserveScroll: true });
    }

    function handleDelete(account) {
        if (window.confirm(t('accounts.confirm_delete', { name: account.name }))) {
            router.delete(`/accounts/${account.id}`, { preserveScroll: true });
        }
    }

    function handleAsOfChange(value) {
        router.get('/accounts', value ? { as_of_date: value } : {}, { preserveState: true, replace: true });
    }

    return (
        <AppLayout>
            <Head title={t('nav.accounts')} />

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('accounts.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('accounts.subtitle')}</p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover"
                >
                    {t('accounts.add_button')}
                </button>
            </div>

            {/* Net Worth Summary + As-of Date Filter */}
            <div className="flex flex-col justify-between gap-4 rounded border border-espresso-border bg-espresso-surface p-5 sm:flex-row sm:items-center">
                <div>
                    <p className="text-xs font-medium text-espresso-muted">{t('accounts.net_worth_title')}</p>
                    <div className="mt-1.5 flex flex-wrap gap-4">
                        {Object.keys(netWorthByCurrency).length === 0 ? (
                            <span className="font-mono text-xl font-bold text-espresso-text">
                                {formatCurrency(0, 'IDR', locale)}
                            </span>
                        ) : (
                            Object.entries(netWorthByCurrency).map(([code, amount]) => (
                                <span key={code} className="font-mono text-xl font-bold text-espresso-accent">
                                    {formatCurrency(amount, code, locale)}
                                </span>
                            ))
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-espresso-muted">{t('accounts.as_of_date')}</label>
                    <input
                        type="date"
                        value={filters.as_of_date || ''}
                        onChange={(e) => handleAsOfChange(e.target.value)}
                        className="rounded border border-espresso-border bg-espresso-bg px-3 py-1.5 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                    />
                    {filters.as_of_date && (
                        <button
                            type="button"
                            onClick={() => handleAsOfChange('')}
                            className="cursor-pointer text-xs text-espresso-accent hover:underline"
                        >
                            {t('accounts.clear_filter')}
                        </button>
                    )}
                </div>
            </div>

            {/* Active / Archived Tabs */}
            <div className="inline-flex w-fit rounded border border-espresso-border bg-espresso-surface p-1 text-xs">
                <button
                    type="button"
                    onClick={() => setTab('active')}
                    className={`cursor-pointer rounded px-4 py-1.5 font-semibold transition ${
                        tab === 'active' ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted hover:text-espresso-text'
                    }`}
                >
                    {t('accounts.active_tab')}
                </button>
                <button
                    type="button"
                    onClick={() => setTab('archived')}
                    className={`cursor-pointer rounded px-4 py-1.5 font-semibold transition ${
                        tab === 'archived' ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted hover:text-espresso-text'
                    }`}
                >
                    {t('accounts.archived_tab')}
                </button>
            </div>

            {visibleAccounts.length === 0 ? (
                <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                    {tab === 'active' ? t('accounts.empty_active') : t('accounts.empty_archived')}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {visibleAccounts.map((account) => {
                        const isZero = Math.abs(toNumeric(account.balance)) < 0.0001;

                        return (
                            <div
                                key={account.id}
                                className="flex flex-col justify-between gap-4 rounded border border-espresso-border bg-espresso-surface p-5"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 font-mono text-[11px] text-espresso-accent">
                                        {t(`accounts.types.${account.type}`)}
                                    </span>
                                    <span className="font-mono text-[11px] text-espresso-muted">{account.currency_code}</span>
                                </div>

                                <div>
                                    <h2 className="text-base font-bold text-espresso-text">{account.name}</h2>
                                    <p className="mt-0.5 text-[11px] text-espresso-muted">
                                        {t('accounts.transactions_count', { count: account.transactions_count })}
                                    </p>
                                </div>

                                <div className="flex flex-col gap-3 border-t border-espresso-border pt-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-espresso-muted">{t('accounts.balance_label')}</span>
                                        <span className="font-mono text-base font-bold text-espresso-text">
                                            {formatCurrency(account.balance, account.currency_code, locale)}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(account)}
                                            className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 text-[11px] font-medium text-espresso-text hover:border-espresso-accent/60"
                                        >
                                            {t('common.edit')}
                                        </button>

                                        {!account.archived_at ? (
                                            <button
                                                type="button"
                                                onClick={() => handleArchive(account)}
                                                disabled={!isZero}
                                                title={t('accounts.archive_hint')}
                                                className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 text-[11px] font-medium text-espresso-warning hover:border-espresso-warning/60 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {t('accounts.archive_btn')}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleUnarchive(account)}
                                                className="cursor-pointer rounded border border-espresso-success/40 bg-espresso-bg px-2.5 py-1 text-[11px] font-medium text-espresso-success"
                                            >
                                                {t('accounts.unarchive_btn')}
                                            </button>
                                        )}

                                        {account.transactions_count === 0 && (
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(account)}
                                                className="cursor-pointer rounded border border-espresso-danger/40 bg-espresso-bg px-2.5 py-1 text-[11px] font-medium text-espresso-danger"
                                            >
                                                {t('common.delete')}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingAccount ? t('accounts.modal_edit_title') : t('accounts.modal_create_title')}
            >
                <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('accounts.name_label')}</label>
                        <input
                            type="text"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder={t('accounts.name_placeholder')}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                        {form.errors.name && <p className="mt-1 text-espresso-danger">{form.errors.name}</p>}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.type')}</label>
                            <select
                                value={form.data.type}
                                onChange={(e) => form.setData('type', e.target.value)}
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                            >
                                {ACCOUNT_TYPES.map((type) => (
                                    <option key={type} value={type}>
                                        {t(`accounts.types.${type}`)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.currency')}</label>
                            <input
                                type="text"
                                maxLength={3}
                                value={form.data.currency_code}
                                onChange={(e) => form.setData('currency_code', e.target.value.toUpperCase())}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono uppercase text-espresso-text focus:border-espresso-accent focus:outline-none"
                            />
                            {form.errors.currency_code && (
                                <p className="mt-1 text-espresso-danger">{form.errors.currency_code}</p>
                            )}
                        </div>
                    </div>

                    {!editingAccount && (
                        <div className="grid grid-cols-1 gap-3 rounded border border-espresso-border bg-espresso-bg/60 p-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-espresso-muted">{t('accounts.opening_balance')}</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={form.data.opening_balance}
                                    onChange={(e) => form.setData('opening_balance', e.target.value)}
                                    placeholder="0"
                                    className="w-full rounded border border-espresso-border bg-espresso-surface px-3 py-2 font-mono text-espresso-text focus:border-espresso-accent focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-espresso-muted">{t('accounts.opening_date')}</label>
                                <input
                                    type="date"
                                    value={form.data.opening_date}
                                    onChange={(e) => form.setData('opening_date', e.target.value)}
                                    className="w-full rounded border border-espresso-border bg-espresso-surface px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                                />
                            </div>
                            <p className="text-[11px] text-espresso-muted sm:col-span-2">
                                {t('accounts.opening_balance_hint')}
                            </p>
                        </div>
                    )}

                    <div className="mt-2 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted hover:text-espresso-text"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg hover:bg-espresso-accent-hover disabled:opacity-50"
                        >
                            {form.processing ? t('common.processing') : t('common.save')}
                        </button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
