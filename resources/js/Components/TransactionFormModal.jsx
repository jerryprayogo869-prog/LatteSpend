import { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from './Modal';
import useTranslation from '../hooks/useTranslation';
import { formatCurrency, round2, todayIso, toNumeric } from '../utils/format';

/**
 * Reusable modal for recording a new income/expense transaction or editing an existing one.
 */
export default function TransactionFormModal({
    open,
    onClose,
    accounts = [],
    categories = [],
    transaction = null,
    defaultClassification = 'expense',
}) {
    const { locale, t } = useTranslation();

    const form = useForm({
        classification: defaultClassification,
        account_id: accounts[0]?.id ? String(accounts[0].id) : '',
        category_id: '',
        person_id: '',
        subtotal_amount: '',
        tax_amount: '0',
        service_amount: '0',
        total_amount: '',
        currency_code: accounts[0]?.currency_code || 'IDR',
        description: '',
        date: todayIso(),
    });

    // Reset and populate form state whenever the modal opens or switches between create and edit mode.
    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();

        if (transaction) {
            form.setData({
                classification: transaction.classification,
                account_id: transaction.account_id ? String(transaction.account_id) : '',
                category_id: transaction.category_id ? String(transaction.category_id) : '',
                person_id: transaction.person_id ? String(transaction.person_id) : '',
                subtotal_amount: String(Number(transaction.subtotal_amount)),
                tax_amount: String(Number(transaction.tax_amount)),
                service_amount: String(Number(transaction.service_amount)),
                total_amount: String(Number(transaction.total_amount)),
                currency_code: transaction.currency_code,
                description: transaction.description || '',
                date: transaction.date,
            });
        } else {
            const firstAccount = accounts[0];
            form.setData({
                classification: defaultClassification,
                account_id: firstAccount?.id ? String(firstAccount.id) : '',
                category_id: '',
                person_id: '',
                subtotal_amount: '',
                tax_amount: '0',
                service_amount: '0',
                total_amount: '',
                currency_code: firstAccount?.currency_code || 'IDR',
                description: '',
                date: todayIso(),
            });
        }
    }, [open, transaction, defaultClassification]);

    const filteredCategories = useMemo(
        () => categories.filter((c) => c.type === form.data.classification),
        [categories, form.data.classification],
    );

    function handleAccountChange(nextId) {
        const account = accounts.find((acc) => String(acc.id) === String(nextId));
        form.setData((prev) => ({
            ...prev,
            account_id: nextId,
            currency_code: account ? account.currency_code : prev.currency_code,
        }));
    }

    function handleSubmit(event) {
        event.preventDefault();
        const sub = toNumeric(form.data.subtotal_amount || form.data.total_amount);
        const tax = toNumeric(form.data.tax_amount);
        const service = toNumeric(form.data.service_amount);
        const total = round2(sub + tax + service);

        form.transform((data) => ({
            ...data,
            account_id: data.account_id ? Number(data.account_id) : null,
            category_id: data.category_id ? Number(data.category_id) : null,
            person_id: data.person_id ? Number(data.person_id) : null,
            subtotal_amount: sub,
            tax_amount: tax,
            service_amount: service,
            total_amount: total,
        }));

        if (transaction) {
            form.put(`/transactions/${transaction.id}`, {
                preserveScroll: true,
                onSuccess: () => onClose?.(),
            });
        } else {
            form.post('/transactions', {
                preserveScroll: true,
                onSuccess: () => onClose?.(),
            });
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={transaction ? t('transactions.modal_edit_title') : t('transactions.modal_create_title')}
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
                {!transaction && (
                    <div className="grid grid-cols-2 gap-1 rounded border border-espresso-border bg-espresso-bg p-1">
                        {['expense', 'income'].map((type) => (
                            <button
                                key={type}
                                type="button"
                                onClick={() => form.setData({ ...form.data, classification: type, category_id: '' })}
                                className={`cursor-pointer rounded py-2 font-semibold transition ${
                                    form.data.classification === type
                                        ? 'bg-espresso-accent text-espresso-bg'
                                        : 'text-espresso-muted hover:text-espresso-text'
                                }`}
                            >
                                {t(`transactions.classifications.${type}`)}
                            </button>
                        ))}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.account')}</label>
                        <select
                            value={form.data.account_id}
                            onChange={(e) => handleAccountChange(e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        >
                            <option value="">{t('transactions.optional_account')}</option>
                            {accounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                    {acc.name} ({acc.currency_code})
                                </option>
                            ))}
                        </select>
                        {form.errors.account_id && (
                            <p className="mt-1 text-espresso-danger">{form.errors.account_id}</p>
                        )}
                    </div>
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.category')}</label>
                        <select
                            value={form.data.category_id}
                            onChange={(e) => form.setData('category_id', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        >
                            <option value="">{t('transactions.optional_category')}</option>
                            {filteredCategories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.icon ? `${cat.icon} ` : ''}
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                        {form.errors.category_id && (
                            <p className="mt-1 text-espresso-danger">{form.errors.category_id}</p>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('transactions.subtotal')}</label>
                        <input
                            type="number"
                            min="0"
                            step="any"
                            value={form.data.subtotal_amount}
                            onChange={(e) => form.setData('subtotal_amount', e.target.value)}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('transactions.tax')}</label>
                        <input
                            type="number"
                            min="0"
                            step="any"
                            value={form.data.tax_amount}
                            onChange={(e) => form.setData('tax_amount', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('transactions.service')}</label>
                        <input
                            type="number"
                            min="0"
                            step="any"
                            value={form.data.service_amount}
                            onChange={(e) => form.setData('service_amount', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.date')}</label>
                        <input
                            type="date"
                            value={form.data.date}
                            onChange={(e) => form.setData('date', e.target.value)}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.currency')}</label>
                        <input
                            type="text"
                            maxLength={3}
                            value={form.data.currency_code}
                            onChange={(e) => form.setData('currency_code', e.target.value.toUpperCase())}
                            disabled={Boolean(form.data.account_id)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono uppercase text-espresso-text disabled:opacity-60"
                        />
                    </div>
                </div>

                <div>
                    <label className="mb-1 block text-espresso-muted">{t('common.description')}</label>
                    <input
                        type="text"
                        value={form.data.description}
                        onChange={(e) => form.setData('description', e.target.value)}
                        className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                    />
                </div>

                <div className="flex justify-between rounded border border-espresso-border bg-espresso-bg p-3 font-mono text-xs">
                    <span className="text-espresso-muted">{t('transactions.total')}</span>
                    <span className="font-bold text-espresso-accent">
                        {formatCurrency(
                            round2(
                                toNumeric(form.data.subtotal_amount) +
                                    toNumeric(form.data.tax_amount) +
                                    toNumeric(form.data.service_amount),
                            ),
                            form.data.currency_code,
                            locale,
                        )}
                    </span>
                </div>

                {Object.values(form.errors).length > 0 && (
                    <div className="rounded border border-espresso-danger/40 bg-espresso-danger/10 p-2.5 text-espresso-danger">
                        {Object.values(form.errors).map((err, i) => (
                            <p key={i}>{err}</p>
                        ))}
                    </div>
                )}

                <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                    <button
                        type="button"
                        onClick={onClose}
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
    );
}
