import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import Modal from '../../Components/Modal';
import useTranslation from '../../hooks/useTranslation';

const COLOR_PRESETS = ['#eab07d', '#7ec49b', '#e8c468', '#a89b8c', '#c792ea', '#e07a6c', '#82aaff'];
const ICON_PRESETS = ['☕', '🍜', '🛵', '💡', '🛒', '🎬', '💊', '🏠', '💼', '✨', '📈', '🎁'];

export default function CategoriesIndex({ categories = [] }) {
    const { t } = useTranslation();
    const [tab, setTab] = useState('expense');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);

    const form = useForm({
        name: '',
        type: 'expense',
        icon: '☕',
        color: '#eab07d',
    });

    const visibleCategories = categories.filter((cat) => cat.type === tab);

    function openCreateModal() {
        setEditingCategory(null);
        form.clearErrors();
        form.setData({
            name: '',
            type: tab,
            icon: tab === 'income' ? '💼' : '☕',
            color: tab === 'income' ? '#7ec49b' : '#eab07d',
        });
        setModalOpen(true);
    }

    function openEditModal(category) {
        setEditingCategory(category);
        form.clearErrors();
        form.setData({
            name: category.name,
            type: category.type,
            icon: category.icon || '',
            color: category.color || '#eab07d',
        });
        setModalOpen(true);
    }

    function handleSubmit(event) {
        event.preventDefault();
        if (editingCategory) {
            form.put(`/categories/${editingCategory.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/categories', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    function handleDelete(category) {
        if (window.confirm(t('common.confirm_delete'))) {
            router.delete(`/categories/${category.id}`, { preserveScroll: true });
        }
    }

    return (
        <AppLayout>
            <Head title={t('nav.categories')} />

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('categories.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('categories.subtitle')}</p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover"
                >
                    {t('categories.add_button')}
                </button>
            </div>

            <div className="inline-flex w-fit rounded border border-espresso-border bg-espresso-surface p-1 text-xs">
                <button
                    type="button"
                    onClick={() => setTab('expense')}
                    className={`cursor-pointer rounded px-4 py-1.5 font-semibold transition ${
                        tab === 'expense' ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted hover:text-espresso-text'
                    }`}
                >
                    {t('categories.expense_tab')}
                </button>
                <button
                    type="button"
                    onClick={() => setTab('income')}
                    className={`cursor-pointer rounded px-4 py-1.5 font-semibold transition ${
                        tab === 'income' ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted hover:text-espresso-text'
                    }`}
                >
                    {t('categories.income_tab')}
                </button>
            </div>

            {visibleCategories.length === 0 ? (
                <div className="rounded border border-espresso-border bg-espresso-surface p-8 text-center text-xs text-espresso-muted">
                    {t('categories.empty')}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleCategories.map((category) => (
                        <div
                            key={category.id}
                            className="flex items-center justify-between gap-3 rounded border border-espresso-border bg-espresso-surface p-4"
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <div
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-espresso-border bg-espresso-bg text-lg"
                                    style={{ boxShadow: `inset 0 0 0 2px ${category.color || '#eab07d'}44` }}
                                >
                                    {category.icon || '🏷️'}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-espresso-text">{category.name}</p>
                                    <p className="text-[11px] text-espresso-muted">
                                        {t('categories.usage_count', { count: category.usage_count })}
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => openEditModal(category)}
                                    className="cursor-pointer rounded border border-espresso-border bg-espresso-bg px-2.5 py-1 text-[11px] text-espresso-text hover:border-espresso-accent/60"
                                >
                                    {t('common.edit')}
                                </button>
                                {category.is_deletable && (
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(category)}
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

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingCategory ? t('categories.modal_edit_title') : t('categories.modal_create_title')}
            >
                <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 text-xs">
                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('categories.name_label')}</label>
                        <input
                            type="text"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder={t('categories.name_placeholder')}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                        {form.errors.name && <p className="mt-1 text-espresso-danger">{form.errors.name}</p>}
                    </div>

                    <div>
                        <label className="mb-1 block text-espresso-muted">{t('common.type')}</label>
                        <select
                            value={form.data.type}
                            disabled={editingCategory && editingCategory.usage_count > 0}
                            onChange={(e) => form.setData('type', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none disabled:opacity-60"
                        >
                            <option value="expense">{t('categories.expense_tab')}</option>
                            <option value="income">{t('categories.income_tab')}</option>
                        </select>
                        {editingCategory && editingCategory.usage_count > 0 && (
                            <p className="mt-1 text-[11px] text-espresso-muted">{t('categories.in_use_hint')}</p>
                        )}
                        {form.errors.type && <p className="mt-1 text-espresso-danger">{form.errors.type}</p>}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-espresso-muted">{t('categories.icon_label')}</label>
                        <div className="mb-2 flex flex-wrap gap-1.5">
                            {ICON_PRESETS.map((icon) => (
                                <button
                                    key={icon}
                                    type="button"
                                    onClick={() => form.setData('icon', icon)}
                                    className={`cursor-pointer rounded border px-2 py-1 text-base ${
                                        form.data.icon === icon
                                            ? 'border-espresso-accent bg-espresso-accent/15'
                                            : 'border-espresso-border bg-espresso-bg'
                                    }`}
                                >
                                    {icon}
                                </button>
                            ))}
                        </div>
                        <input
                            type="text"
                            value={form.data.icon}
                            onChange={(e) => form.setData('icon', e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-espresso-muted">{t('categories.color_label')}</label>
                        <div className="flex flex-wrap items-center gap-2">
                            {COLOR_PRESETS.map((hex) => (
                                <button
                                    key={hex}
                                    type="button"
                                    onClick={() => form.setData('color', hex)}
                                    className={`h-7 w-7 cursor-pointer rounded-full border-2 transition ${
                                        form.data.color === hex ? 'scale-110 border-espresso-text' : 'border-transparent'
                                    }`}
                                    style={{ backgroundColor: hex }}
                                    aria-label={hex}
                                />
                            ))}
                        </div>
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
