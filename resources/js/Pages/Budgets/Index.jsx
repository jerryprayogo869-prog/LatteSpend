import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import Modal from '../../Components/Modal';
import MascotCard from '../../Components/MascotCard';
import useTranslation from '../../hooks/useTranslation';
import { formatCurrency, formatMonthLong, toNumeric } from '../../utils/format';

export default function BudgetsIndex({ budgets = [], summary, expenseCategories = [], filters = {} }) {
    const { locale, t } = useTranslation();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingBudget, setEditingBudget] = useState(null);

    const month = filters.month || new Date().getMonth() + 1;
    const year = filters.year || new Date().getFullYear();
    const currency = filters.currency_code || 'IDR';

    const form = useForm({
        category_id: expenseCategories[0]?.id ? String(expenseCategories[0].id) : '',
        amount: '',
        currency_code: currency,
        month,
        year,
    });

    const hasWarningOrOver = budgets.some((b) => b.status === 'warning' || b.status === 'overbudget');

    function changePeriod(nextMonth, nextYear, nextCurrency = currency) {
        router.get(
            '/budgets',
            { month: nextMonth, year: nextYear, currency: nextCurrency },
            { preserveState: true, replace: true },
        );
    }

    function openCreateModal() {
        setEditingBudget(null);
        form.clearErrors();
        form.setData({
            category_id: expenseCategories[0]?.id ? String(expenseCategories[0].id) : '',
            amount: '',
            currency_code: currency,
            month,
            year,
        });
        setModalOpen(true);
    }

    function openEditModal(budget) {
        setEditingBudget(budget);
        form.clearErrors();
        form.setData({
            category_id: String(budget.category_id),
            amount: String(Number(budget.limit)),
            currency_code: budget.currency_code,
            month: budget.month,
            year: budget.year,
        });
        setModalOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();
        if (editingBudget) {
            form.put(`/budgets/${editingBudget.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/budgets', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleDelete(budget) {
        if (window.confirm(t('budgets.confirm_delete', { name: budget.category?.name || '' }))) {
            router.delete(`/budgets/${budget.id}`, { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title={t('nav.budgets')} />

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('budgets.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('budgets.subtitle')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={month}
                        onChange={(e) => changePeriod(Number(e.target.value), year)}
                        className="rounded border border-espresso-border bg-espresso-surface px-3 py-2 text-xs text-espresso-text"
                    >
                        {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                            <option key={m} value={m}>
                                {formatMonthLong(m, locale)}
                            </option>
                        ))}
                    </select>
                    <input
                        type="number"
                        value={year}
                        onChange={(e) => changePeriod(month, Number(e.target.value) || year)}
                        className="w-24 rounded border border-espresso-border bg-espresso-surface px-3 py-2 font-mono text-xs text-espresso-text"
                    />
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover"
                    >
                        {t('budgets.add_button')}
                    </button>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                    <span className="text-xs text-espresso-muted">{t('budgets.total_allocated')}</span>
                    <p className="mt-1 font-mono text-xl font-bold text-espresso-text">
                        {formatCurrency(summary?.total_limit, currency, locale)}
                    </p>
                </div>
                <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                    <span className="text-xs text-espresso-muted">{t('budgets.total_spent')}</span>
                    <p className="mt-1 font-mono text-xl font-bold text-espresso-accent">
                        {formatCurrency(summary?.total_spent, currency, locale)}
                    </p>
                </div>
                <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                    <span className="text-xs text-espresso-muted">{t('budgets.total_remaining')}</span>
                    <p
                        className={`mt-1 font-mono text-xl font-bold ${
                            toNumeric(summary?.total_remaining) < 0 ? 'text-espresso-danger' : 'text-espresso-success'
                        }`}
                    >
                        {formatCurrency(summary?.total_remaining, currency, locale)}
                    </p>
                </div>
            </div>

            <MascotCard
                image={hasWarningOrOver ? '/images/mascots/angry-latte.jpeg' : '/images/mascots/calm-latte.jpeg'}
                title={hasWarningOrOver ? t('budgets.mascot_warn_title') : t('budgets.mascot_safe_title')}
                description={hasWarningOrOver ? t('budgets.mascot_warn_desc') : t('budgets.mascot_safe_desc')}
            />

            {budgets.length === 0 ? (
                <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                    {t('budgets.empty')}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {budgets.map((budget) => {
                        const pct = Math.min(100, Math.round(budget.usage_percent));
                        const badgeClass =
                            budget.status === 'overbudget'
                                ? 'border-espresso-danger/40 bg-espresso-danger/15 text-espresso-danger'
                                : budget.status === 'warning'
                                  ? 'border-espresso-warning/40 bg-espresso-warning/15 text-espresso-warning'
                                  : 'border-espresso-success/40 bg-espresso-success/15 text-espresso-success';

                        const barClass =
                            budget.status === 'overbudget'
                                ? 'bg-espresso-danger'
                                : budget.status === 'warning'
                                  ? 'bg-espresso-warning'
                                  : 'bg-espresso-accent';

                        return (
                            <div
                                key={budget.id}
                                className="flex flex-col gap-3 rounded border border-espresso-border bg-espresso-surface p-5"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-9 w-9 items-center justify-center rounded border border-espresso-border bg-espresso-bg text-base">
                                            {budget.category?.icon || '💰'}
                                        </div>
                                        <div>
                                            <h2 className="text-sm font-semibold text-espresso-text">
                                                {budget.category?.name}
                                            </h2>
                                            <p className="font-mono text-[11px] text-espresso-muted">
                                                {t('budgets.limit_label', {
                                                    amount: formatCurrency(budget.limit, currency, locale),
                                                })}
                                            </p>
                                        </div>
                                    </div>

                                    <span className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${badgeClass}`}>
                                        {t(`budgets.status_${budget.status}`)} • {budget.usage_percent}%
                                    </span>
                                </div>

                                <div className="h-3 w-full overflow-hidden rounded-full border border-espresso-border bg-espresso-bg">
                                    <div className={`h-full rounded-full transition-all ${barClass}`} style={{ width: `${pct}%` }} />
                                </div>

                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-espresso-muted">
                                        {t('budgets.spent_label')}:{' '}
                                        <strong className="font-mono text-espresso-text">
                                            {formatCurrency(budget.spent, currency, locale)}
                                        </strong>
                                    </span>
                                    <span className="text-espresso-muted">
                                        {t('budgets.remaining_label')}:{' '}
                                        <strong
                                            className={`font-mono ${
                                                toNumeric(budget.remaining) < 0 ? 'text-espresso-danger' : 'text-espresso-success'
                                            }`}
                                        >
                                            {formatCurrency(budget.remaining, currency, locale)}
                                        </strong>
                                    </span>
                                </div>

                                <div className="flex justify-end gap-2 border-t border-espresso-border pt-2.5">
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(budget)}
                                        className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-text"
                                    >
                                        {t('common.edit')}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(budget)}
                                        className="cursor-pointer rounded border border-espresso-danger/40 bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-danger"
                                    >
                                        {t('common.delete')}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingBudget ? t('budgets.modal_edit_title') : t('budgets.modal_create_title')}
            >
                <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
                    {!editingBudget && (
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.category')}</label>
                            <select
                                value={form.data.category_id}
                                onChange={(e) => form.setData('category_id', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                            >
                                {expenseCategories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.icon ? `${cat.icon} ` : ''}
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                            {form.errors.category_id && <p className="mt-1 text-espresso-danger">{form.errors.category_id}</p>}
                        </div>
                    )}

                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.amount')}</label>
                        <input
                            type="number"
                            min="1"
                            step="any"
                            value={form.data.amount}
                            onChange={(e) => form.setData('amount', e.target.value)}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                        />
                        {form.errors.amount && <p className="mt-1 text-espresso-danger">{form.errors.amount}</p>}
                    </div>

                    <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg disabled:opacity-50"
                        >
                            {form.processing ? t('common.processing') : t('common.save')}
                        </button>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
