import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import Modal from '../../Components/Modal';
import ReceiptOcrModal from '../../Components/ReceiptOcrModal';
import useTranslation from '../../hooks/useTranslation';
import { formatCurrency, formatDate, todayIso, toNumeric } from '../../utils/format';

export default function DebtsIndex({ debts = [], people = [], accounts = [], categories = [] }) {
    const { locale, t } = useTranslation();

    const [tab, setTab] = useState('receivable');
    const [ocrSplitOpen, setOcrSplitOpen] = useState(false);
    const [debtModalOpen, setDebtModalOpen] = useState(false);
    const [settleTarget, setSettleTarget] = useState(null);
    const [closeTarget, setCloseTarget] = useState(null);
    const [personModalOpen, setPersonModalOpen] = useState(false);
    const [editingPerson, setEditingPerson] = useState(null);

    const debtForm = useForm({
        person_id: people[0]?.id ? String(people[0].id) : '',
        type: 'receivable',
        amount: '',
        currency_code: 'IDR',
        debt_date: todayIso(),
        description: '',
    });

    const settleForm = useForm({
        amount: '',
        account_id: '',
        date: todayIso(),
        description: '',
    });

    const closeForm = useForm({
        reason: '',
    });

    const personForm = useForm({
        name: '',
        notes: '',
    });

    const visibleDebts = debts.filter((debt) => debt.type === tab);
    const totalOpen = visibleDebts
        .filter((d) => d.status === 'open' || d.status === 'partial')
        .reduce((sum, d) => sum + toNumeric(d.remaining_amount), 0);

    function openDebtModal() {
        debtForm.clearErrors();
        debtForm.setData({
            person_id: people[0]?.id ? String(people[0].id) : '',
            type: tab === 'payable' ? 'payable' : 'receivable',
            amount: '',
            currency_code: 'IDR',
            debt_date: todayIso(),
            description: '',
        });
        setDebtModalOpen(true);
    }

    function openSettleModal(debt) {
        settleForm.clearErrors();
        const matchingAccount = accounts.find((a) => a.currency_code === debt.currency_code);
        settleForm.setData({
            amount: String(Number(debt.remaining_amount)),
            account_id: matchingAccount?.id ? String(matchingAccount.id) : '',
            date: todayIso(),
            description: '',
        });
        setSettleTarget(debt);
    }

    function openCloseModal(debt) {
        closeForm.clearErrors();
        closeForm.setData({ reason: '' });
        setCloseTarget(debt);
    }

    function openPersonCreate() {
        setEditingPerson(null);
        personForm.clearErrors();
        personForm.setData({ name: '', notes: '' });
        setPersonModalOpen(true);
    }

    function openPersonEdit(person) {
        setEditingPerson(person);
        personForm.clearErrors();
        personForm.setData({ name: person.name, notes: person.notes || '' });
        setPersonModalOpen(true);
    }

    function handleDebtSubmit(event) {
        event.preventDefault();
        debtForm.post('/debts', {
            preserveScroll: true,
            onSuccess: () => setDebtModalOpen(false),
        });
    }

    function handleSettleSubmit(event) {
        event.preventDefault();
        if (!settleTarget) {
            return;
        }
        settleForm.post(`/debts/${settleTarget.id}/settle`, {
            preserveScroll: true,
            onSuccess: () => setSettleTarget(null),
        });
    }

    function handleCloseSubmit(event) {
        event.preventDefault();
        if (!closeTarget) {
            return;
        }
        closeForm.post(`/debts/${closeTarget.id}/close`, {
            preserveScroll: true,
            onSuccess: () => setCloseTarget(null),
        });
    }

    function handlePersonSubmit(event) {
        event.preventDefault();
        if (editingPerson) {
            personForm.put(`/people/${editingPerson.id}`, {
                preserveScroll: true,
                onSuccess: () => setPersonModalOpen(false),
            });
        } else {
            personForm.post('/people', {
                preserveScroll: true,
                onSuccess: () => setPersonModalOpen(false),
            });
        }
    }

    function statusBadgeClass(status) {
        if (status === 'settled') {
            return 'border-espresso-success/40 bg-espresso-success/15 text-espresso-success';
        }
        if (status === 'closed') {
            return 'border-espresso-border bg-espresso-bg text-espresso-muted';
        }
        if (status === 'partial') {
            return 'border-espresso-accent/40 bg-espresso-accent/15 text-espresso-accent';
        }
        return 'border-espresso-warning/40 bg-espresso-warning/15 text-espresso-warning';
    }

    return (
        <AppLayout>
            <Head title={t('nav.debts')} />

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('debts.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('debts.subtitle')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setOcrSplitOpen(true)}
                        className="cursor-pointer rounded border border-espresso-accent/50 bg-espresso-surface px-3.5 py-2 text-xs font-medium text-espresso-accent hover:bg-espresso-elevated"
                    >
                        {t('debts.split_from_receipt')}
                    </button>
                    {tab === 'people' ? (
                        <button
                            type="button"
                            onClick={openPersonCreate}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow"
                        >
                            {t('debts.add_person')}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={openDebtModal}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow"
                        >
                            {t('debts.add_manual')}
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded border border-espresso-border bg-espresso-surface p-1.5 text-xs sm:w-fit">
                {[
                    { key: 'receivable', label: t('debts.tab_receivables') },
                    { key: 'payable', label: t('debts.tab_payables') },
                    { key: 'people', label: t('debts.tab_people') },
                ].map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => setTab(item.key)}
                        className={`cursor-pointer rounded px-4 py-2 font-semibold transition ${
                            tab === item.key ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted hover:text-espresso-text'
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab !== 'people' ? (
                <>
                    <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                        <p className="text-xs text-espresso-muted">
                            {tab === 'receivable' ? t('debts.total_open_receivables') : t('debts.total_open_payables')}
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-espresso-accent">
                            {formatCurrency(totalOpen, 'IDR', locale)}
                        </p>
                    </div>

                    {visibleDebts.length === 0 ? (
                        <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                            {t('debts.empty_debts')}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {visibleDebts.map((debt) => {
                                const isActive = debt.status === 'open' || debt.status === 'partial';

                                return (
                                    <div
                                        key={debt.id}
                                        className="flex flex-col gap-3 rounded border border-espresso-border bg-espresso-surface p-4 sm:p-5"
                                    >
                                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-espresso-border bg-espresso-bg text-xs font-bold text-espresso-accent">
                                                    {(debt.person?.name || '?').slice(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h2 className="text-sm font-semibold text-espresso-text">
                                                            {debt.person?.name}
                                                        </h2>
                                                        <span
                                                            className={`rounded border px-2 py-0.5 font-mono text-[10px] ${statusBadgeClass(debt.status)}`}
                                                        >
                                                            {t(`debts.status_${debt.status}`)}
                                                        </span>
                                                        {debt.is_from_split && (
                                                            <span className="rounded border border-espresso-accent/30 bg-espresso-accent/10 px-1.5 py-0.5 font-mono text-[10px] text-espresso-accent">
                                                                {t('debts.from_split_badge')}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-0.5 text-xs text-espresso-muted">
                                                        {debt.description || '-'} • {formatDate(debt.debt_date, locale)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-start gap-2 sm:items-end">
                                                <div className="sm:text-right">
                                                    <span className="block font-mono text-base font-bold text-espresso-text">
                                                        {t('debts.remaining_label')}:{' '}
                                                        {formatCurrency(debt.remaining_amount, debt.currency_code, locale)}
                                                    </span>
                                                    <span className="font-mono text-[11px] text-espresso-muted">
                                                        {t('debts.original_amount', {
                                                            amount: formatCurrency(debt.amount, debt.currency_code, locale),
                                                        })}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap gap-1.5">
                                                    {isActive && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openSettleModal(debt)}
                                                                className="cursor-pointer rounded bg-espresso-accent px-3 py-1.5 text-xs font-semibold text-espresso-bg"
                                                            >
                                                                {t('debts.settle_btn')}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => openCloseModal(debt)}
                                                                className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-3 py-1.5 text-xs text-espresso-muted hover:text-espresso-text"
                                                            >
                                                                {t('debts.close_btn')}
                                                            </button>
                                                        </>
                                                    )}
                                                    {debt.can_delete && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm(t('debts.confirm_delete_debt'))) {
                                                                    router.delete(`/debts/${debt.id}`, { preserveScroll: true });
                                                                }
                                                            }}
                                                            className="cursor-pointer rounded border border-espresso-danger/40 bg-espresso-bg px-3 py-1.5 text-xs text-espresso-danger"
                                                        >
                                                            {t('common.delete')}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {(debt.settlements.length > 0 || debt.closure) && (
                                            <div className="flex flex-col gap-1.5 rounded border border-espresso-border bg-espresso-bg p-3 text-xs">
                                                {debt.settlements.length > 0 && (
                                                    <>
                                                        <p className="font-mono text-[10px] uppercase tracking-wider text-espresso-muted">
                                                            {t('debts.settlement_history')}
                                                        </p>
                                                        {debt.settlements.map((s) => (
                                                            <div key={s.id} className="flex justify-between gap-2 text-espresso-muted">
                                                                <span>
                                                                    {formatDate(s.date, locale)} •{' '}
                                                                    {s.account_name || t('common.no_account_badge')}
                                                                </span>
                                                                <span className="font-mono text-espresso-success">
                                                                    {formatCurrency(s.amount, debt.currency_code, locale)}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </>
                                                )}
                                                {debt.closure && (
                                                    <p className="text-espresso-muted">
                                                        {t('debts.written_off_note', {
                                                            amount: formatCurrency(
                                                                debt.closure.amount_written_off,
                                                                debt.currency_code,
                                                                locale,
                                                            ),
                                                        })}
                                                        {debt.closure.reason ? ` — ${debt.closure.reason}` : ''}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            ) : people.length === 0 ? (
                <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                    {t('debts.empty_people')}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {people.map((person) => (
                        <div
                            key={person.id}
                            className="flex items-center justify-between gap-3 rounded border border-espresso-border bg-espresso-surface p-4"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-espresso-text">{person.name}</p>
                                <p className="truncate text-xs text-espresso-muted">{person.notes || '-'}</p>
                            </div>
                            <div className="flex shrink-0 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => openPersonEdit(person)}
                                    className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-text"
                                >
                                    {t('common.edit')}
                                </button>
                                {person.is_deletable && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (window.confirm(t('debts.confirm_delete_person', { name: person.name }))) {
                                                router.delete(`/people/${person.id}`, { preserveScroll: true });
                                            }
                                        }}
                                        className="cursor-pointer rounded border border-espresso-danger/40 bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-danger"
                                    >
                                        {t('common.delete')}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Manual Debt Modal */}
            <Modal open={debtModalOpen} onClose={() => setDebtModalOpen(false)} title={t('debts.modal_debt_title')}>
                <form onSubmit={handleDebtSubmit} className="flex flex-col gap-3.5 text-xs">
                    {people.length === 0 ? (
                        <p className="text-espresso-warning">{t('ocr.no_people_hint')}</p>
                    ) : (
                        <>
                            <div>
                                <label className="mb-1 block text-espresso-muted">{t('debts.person_name')}</label>
                                <select
                                    value={debtForm.data.person_id}
                                    onChange={(e) => debtForm.setData('person_id', e.target.value)}
                                    required
                                    className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                                >
                                    {people.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-espresso-muted">{t('common.type')}</label>
                                    <select
                                        value={debtForm.data.type}
                                        onChange={(e) => debtForm.setData('type', e.target.value)}
                                        className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                                    >
                                        <option value="receivable">{t('debts.tab_receivables')}</option>
                                        <option value="payable">{t('debts.tab_payables')}</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-espresso-muted">{t('common.currency')}</label>
                                    <input
                                        type="text"
                                        maxLength={3}
                                        value={debtForm.data.currency_code}
                                        onChange={(e) => debtForm.setData('currency_code', e.target.value.toUpperCase())}
                                        className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono uppercase text-espresso-text"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-espresso-muted">{t('common.amount')}</label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="any"
                                        value={debtForm.data.amount}
                                        onChange={(e) => debtForm.setData('amount', e.target.value)}
                                        required
                                        className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-espresso-muted">{t('common.date')}</label>
                                    <input
                                        type="date"
                                        value={debtForm.data.debt_date}
                                        onChange={(e) => debtForm.setData('debt_date', e.target.value)}
                                        required
                                        className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-espresso-muted">{t('common.description')}</label>
                                <input
                                    type="text"
                                    value={debtForm.data.description}
                                    onChange={(e) => debtForm.setData('description', e.target.value)}
                                    className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                                />
                            </div>
                        </>
                    )}

                    <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setDebtModalOpen(false)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                        >
                            {t('common.cancel')}
                        </button>
                        {people.length > 0 && (
                            <button
                                type="submit"
                                disabled={debtForm.processing}
                                className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg disabled:opacity-50"
                            >
                                {debtForm.processing ? t('common.processing') : t('common.save')}
                            </button>
                        )}
                    </div>
                </form>
            </Modal>

            {/* Settlement Modal */}
            <Modal
                open={Boolean(settleTarget)}
                onClose={() => setSettleTarget(null)}
                title={t('debts.modal_settle_title')}
                subtitle={settleTarget ? `${settleTarget.person?.name} • ${t('debts.remaining_label')}: ${formatCurrency(settleTarget.remaining_amount, settleTarget.currency_code, locale)}` : null}
            >
                <form onSubmit={handleSettleSubmit} className="flex flex-col gap-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.amount')}</label>
                            <input
                                type="number"
                                min="1"
                                step="any"
                                value={settleForm.data.amount}
                                onChange={(e) => settleForm.setData('amount', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text"
                            />
                            {settleForm.errors.amount && <p className="mt-1 text-espresso-danger">{settleForm.errors.amount}</p>}
                        </div>
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.date')}</label>
                            <input
                                type="date"
                                value={settleForm.data.date}
                                onChange={(e) => settleForm.setData('date', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.account')}</label>
                        <select
                            value={settleForm.data.account_id}
                            onChange={(e) => settleForm.setData('account_id', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        >
                            <option value="">{t('transactions.optional_account')}</option>
                            {accounts
                                .filter((a) => !settleTarget || a.currency_code === settleTarget.currency_code)
                                .map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name} ({a.currency_code})
                                    </option>
                                ))}
                        </select>
                        {settleForm.errors.account_id && (
                            <p className="mt-1 text-espresso-danger">{settleForm.errors.account_id}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.description')}</label>
                        <input
                            type="text"
                            value={settleForm.data.description}
                            onChange={(e) => settleForm.setData('description', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        />
                    </div>

                    <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setSettleTarget(null)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={settleForm.processing}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg disabled:opacity-50"
                        >
                            {settleForm.processing ? t('common.processing') : t('debts.settle_btn')}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Write-off Close Modal */}
            <Modal open={Boolean(closeTarget)} onClose={() => setCloseTarget(null)} title={t('debts.modal_close_title')}>
                <form onSubmit={handleCloseSubmit} className="flex flex-col gap-3.5 text-xs">
                    {closeTarget && (
                        <div className="rounded border border-espresso-warning/40 bg-espresso-warning/10 p-3 text-espresso-warning">
                            {t('debts.close_warning', {
                                amount: formatCurrency(closeTarget.remaining_amount, closeTarget.currency_code, locale),
                            })}
                        </div>
                    )}
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('debts.reason_label')}</label>
                        <input
                            type="text"
                            value={closeForm.data.reason}
                            onChange={(e) => closeForm.setData('reason', e.target.value)}
                            placeholder={t('debts.reason_placeholder')}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        />
                    </div>
                    <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setCloseTarget(null)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={closeForm.processing}
                            className="cursor-pointer rounded bg-espresso-warning px-4 py-2 font-semibold text-espresso-bg disabled:opacity-50"
                        >
                            {closeForm.processing ? t('common.processing') : t('debts.close_btn')}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Person Modal */}
            <Modal
                open={personModalOpen}
                onClose={() => setPersonModalOpen(false)}
                title={editingPerson ? t('debts.modal_person_edit') : t('debts.modal_person_create')}
            >
                <form onSubmit={handlePersonSubmit} className="flex flex-col gap-3.5 text-xs">
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('debts.person_name')}</label>
                        <input
                            type="text"
                            value={personForm.data.name}
                            onChange={(e) => personForm.setData('name', e.target.value)}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        />
                        {personForm.errors.name && <p className="mt-1 text-espresso-danger">{personForm.errors.name}</p>}
                    </div>
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('debts.person_notes')}</label>
                        <textarea
                            rows={2}
                            value={personForm.data.notes}
                            onChange={(e) => personForm.setData('notes', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text"
                        />
                    </div>
                    <div className="mt-1 flex justify-end gap-2 border-t border-espresso-border pt-3">
                        <button
                            type="button"
                            onClick={() => setPersonModalOpen(false)}
                            className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-espresso-muted"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={personForm.processing}
                            className="cursor-pointer rounded bg-espresso-accent px-4 py-2 font-semibold text-espresso-bg disabled:opacity-50"
                        >
                            {personForm.processing ? t('common.processing') : t('common.save')}
                        </button>
                    </div>
                </form>
            </Modal>

            <ReceiptOcrModal
                open={ocrSplitOpen}
                onClose={() => setOcrSplitOpen(false)}
                accounts={accounts}
                categories={categories}
                people={people}
                defaultEnableSplit={true}
            />
        </AppLayout>
    );
}
