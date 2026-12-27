import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import Modal from '../../Components/Modal';
import useTranslation from '../../hooks/useTranslation';
import { formatCurrency } from '../../utils/format';

export default function TemplatesIndex({ templates = [], accounts = [], categories = [] }) {
    const { locale, t } = useTranslation();
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);

    const form = useForm({
        name: '',
        icon: '☕',
        amount: '',
        currency_code: accounts[0]?.currency_code || 'IDR',
        account_id: accounts[0]?.id ? String(accounts[0].id) : '',
        category_id: categories.find((c) => c.type === 'expense')?.id ? String(categories.find((c) => c.type === 'expense').id) : '',
        description: '',
    });

    function openCreateModal() {
        setEditingTemplate(null);
        form.clearErrors();
        form.setData({
            name: '',
            icon: '☕',
            amount: '',
            currency_code: accounts[0]?.currency_code || 'IDR',
            account_id: accounts[0]?.id ? String(accounts[0].id) : '',
            category_id: categories.find((c) => c.type === 'expense')?.id ? String(categories.find((c) => c.type === 'expense').id) : '',
            description: '',
        });
        setModalOpen(true);
    }

    function openEditModal(template) {
        setEditingTemplate(template);
        form.clearErrors();
        form.setData({
            name: template.name,
            icon: template.icon || '',
            amount: String(Number(template.amount)),
            currency_code: template.currency_code,
            account_id: template.account_id ? String(template.account_id) : '',
            category_id: template.category_id ? String(template.category_id) : '',
            description: template.description || '',
        });
        setModalOpen(true);
    }

    function handleAccountChange(nextAccountId) {
        const account = accounts.find((a) => String(a.id) === String(nextAccountId));
        form.setData((prev) => ({
            ...prev,
            account_id: nextAccountId,
            currency_code: account ? account.currency_code : prev.currency_code,
        }));
    }

    function handleSubmit(event) {
        event.preventDefault();
        if (editingTemplate) {
            form.put(`/templates/${editingTemplate.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/templates', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleExecute(template) {
        router.post(`/templates/${template.id}/execute`, {}, { preserveScroll: true });
    }

    function handleDelete(template) {
        if (window.confirm(t('templates.confirm_delete', { name: template.name }))) {
            router.delete(`/templates/${template.id}`, { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title={t('nav.templates')} />

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('templates.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('templates.subtitle')}</p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover"
                >
                    {t('templates.add_button')}
                </button>
            </div>

            {templates.length === 0 ? (
                <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                    {t('templates.empty')}
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {templates.map((template) => (
                        <div
                            key={template.id}
                            className="flex flex-col justify-between gap-4 rounded border border-espresso-border bg-espresso-surface p-4 sm:flex-row sm:items-center sm:p-5"
                        >
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-espresso-border bg-espresso-bg text-xl">
                                    {template.icon || '⚡'}
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-espresso-text">{template.name}</h2>
                                    <p className="mt-0.5 text-xs text-espresso-muted">
                                        {template.category?.name || '-'} •{' '}
                                        {template.account?.name || t('common.no_account_badge')}
                                        {template.description ? ` • ${template.description}` : ''}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-espresso-border pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                                <span className="font-mono text-sm font-bold text-espresso-accent">
                                    {formatCurrency(template.amount, template.currency_code, locale)}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleExecute(template)}
                                    className="cursor-pointer rounded bg-espresso-accent px-3.5 py-1.5 text-xs font-semibold text-espresso-bg transition hover:bg-espresso-accent-hover"
                                >
                                    {t('templates.record_now')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openEditModal(template)}
                                    className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-3 py-1.5 text-xs text-espresso-text"
                                >
                                    {t('common.edit')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(template)}
                                    className="cursor-pointer rounded border border-espresso-danger/40 bg-espresso-bg px-3 py-1.5 text-xs text-espresso-danger"
                                >
                                    {t('common.delete')}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingTemplate ? t('templates.modal_edit_title') : t('templates.modal_create_title')}
            >
                <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
                    <div className="grid grid-cols-4 gap-3">
                        <div className="col-span-3">
                            <label className="mb-1 block text-espresso-muted">{t('templates.name_label')}</label>
                            <input
                                type="text"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder={t('templates.name_placeholder')}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('templates.icon_label')}</label>
                            <input
                                type="text"
                                value={form.data.icon}
                                onChange={(e) => form.setData('icon', e.target.value)}
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-center text-espresso-text focus:border-espresso-accent focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.amount')}</label>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={form.data.amount}
                                onChange={(e) => form.setData('amount', e.target.value)}
                                required
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 font-mono text-espresso-text focus:border-espresso-accent focus:outline-none"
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

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.account')}</label>
                            <select
                                value={form.data.account_id}
                                onChange={(e) => handleAccountChange(e.target.value)}
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                            >
                                <option value="">{t('transactions.optional_account')}</option>
                                {accounts.map((account) => (
                                    <option key={account.id} value={account.id}>
                                        {account.name} ({account.currency_code})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-espresso-muted">{t('common.category')}</label>
                            <select
                                value={form.data.category_id}
                                onChange={(e) => form.setData('category_id', e.target.value)}
                                className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                            >
                                <option value="">{t('transactions.optional_category')}</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.icon ? `${category.icon} ` : ''}
                                        {category.name} ({category.type})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.description')}</label>
                        <input
                            type="text"
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                    </div>

                    <div className="mt-2 flex justify-end gap-2 border-t border-espresso-border pt-3">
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
