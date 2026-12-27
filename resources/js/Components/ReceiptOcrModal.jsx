import { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import Modal from './Modal';
import useTranslation from '../hooks/useTranslation';
import { extractTextFromImage, parseReceiptText, SAMPLE_RECEIPTS } from '../services/receiptOcrService';
import { formatCurrency, round2, todayIso, toNumeric } from '../utils/format';

/**
 * Compute live proportional tax/service split-bill preview matching SplitBillCalculator.php.
 */
function computeSplitPreview(items, taxAmount, serviceAmount, totalAmount) {
    const tax = toNumeric(taxAmount);
    const service = toNumeric(serviceAmount);
    const total = toNumeric(totalAmount);
    const subtotalAll = items.reduce((sum, item) => sum + toNumeric(item.quantity) * toNumeric(item.price), 0);

    if (subtotalAll <= 0) {
        return { self: { subtotal: 0, tax: 0, service: 0, total: 0 }, people: {}, hasOverAllocation: false };
    }

    let selfSubtotal = 0;
    let hasOverAllocation = false;
    const peopleSubtotals = {};

    for (const item of items) {
        const itemSub = toNumeric(item.quantity) * toNumeric(item.price);
        let allocatedSum = 0;

        for (const alloc of item.allocations || []) {
            const amt = toNumeric(alloc.allocated_amount);
            if (amt > 0 && alloc.person_id) {
                allocatedSum += amt;
                peopleSubtotals[alloc.person_id] = (peopleSubtotals[alloc.person_id] || 0) + amt;
            }
        }

        if (allocatedSum - itemSub > 0.01) {
            hasOverAllocation = true;
        }

        selfSubtotal += Math.max(0, itemSub - allocatedSum);
    }

    const shareFor = (sub) => {
        if (sub <= 0) {
            return { subtotal: 0, tax: 0, service: 0, total: 0 };
        }
        const ratio = sub / subtotalAll;
        const allocTax = round2(ratio * tax);
        const allocService = round2(ratio * service);
        return { subtotal: round2(sub), tax: allocTax, service: allocService, total: round2(sub + allocTax + allocService) };
    };

    const selfShare = shareFor(selfSubtotal);
    const peopleShares = {};
    let allocatedTotal = selfShare.total;

    for (const [personId, sub] of Object.entries(peopleSubtotals)) {
        const share = shareFor(sub);
        peopleShares[personId] = share;
        allocatedTotal += share.total;
    }

    const residual = round2(total - allocatedTotal);
    if (Math.abs(residual) > 0.001) {
        if (selfSubtotal > 0 || Object.keys(peopleShares).length === 0) {
            selfShare.total = round2(selfShare.total + residual);
        } else {
            const largestId = Object.entries(peopleSubtotals).sort((a, b) => b[1] - a[1])[0][0];
            peopleShares[largestId].total = round2(peopleShares[largestId].total + residual);
        }
    }

    return { self: selfShare, people: peopleShares, hasOverAllocation };
}

/**
 * Interactive client-side OCR receipt review and optional split-bill modal (SF-08, SF-09).
 */
export default function ReceiptOcrModal({ open, onClose, accounts = [], categories = [], people = [], defaultEnableSplit = false }) {
    const { locale, t } = useTranslation();
    const expenseCategories = useMemo(
        () => categories.filter((category) => category.type === 'expense'),
        [categories],
    );

    const [scanning, setScanning] = useState(false);
    const [scanNotice, setScanNotice] = useState(null);
    const [rawText, setRawText] = useState('');
    const [previewUrl, setPreviewUrl] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const [merchant, setMerchant] = useState('');
    const [date, setDate] = useState(todayIso());
    const [accountId, setAccountId] = useState(accounts[0]?.id ? String(accounts[0].id) : '');
    const [currencyCode, setCurrencyCode] = useState(accounts[0]?.currency_code || 'IDR');
    const [defaultCategoryId, setDefaultCategoryId] = useState(expenseCategories[0]?.id ? String(expenseCategories[0].id) : '');
    const [taxAmount, setTaxAmount] = useState('0');
    const [serviceAmount, setServiceAmount] = useState('0');
    const [totalAmount, setTotalAmount] = useState('0');
    const [enableSplit, setEnableSplit] = useState(defaultEnableSplit);
    const [items, setItems] = useState([
        { item_name: '', category_id: expenseCategories[0]?.id ? String(expenseCategories[0].id) : '', quantity: 1, price: '', allocations: [] },
    ]);

    const itemsSubtotal = useMemo(
        () => round2(items.reduce((sum, item) => sum + Math.max(1, toNumeric(item.quantity)) * toNumeric(item.price), 0)),
        [items],
    );
    const expectedTotal = round2(itemsSubtotal + toNumeric(taxAmount) + toNumeric(serviceAmount));
    const totalMatches = Math.abs(expectedTotal - toNumeric(totalAmount)) < 0.01;

    const splitPreview = useMemo(
        () => (enableSplit ? computeSplitPreview(items, taxAmount, serviceAmount, totalAmount) : null),
        [enableSplit, items, taxAmount, serviceAmount, totalAmount],
    );

    function applyParsedDraft(parsed) {
        if (parsed.merchant) {
            setMerchant(parsed.merchant);
        }
        if (parsed.date) {
            setDate(parsed.date);
        }
        if (parsed.items.length > 0) {
            setItems(
                parsed.items.map((item) => ({
                    item_name: item.item_name,
                    category_id: defaultCategoryId || (expenseCategories[0]?.id ? String(expenseCategories[0].id) : ''),
                    quantity: item.quantity,
                    price: String(item.price),
                    allocations: [],
                })),
            );
        }
        setTaxAmount(String(parsed.tax_amount));
        setServiceAmount(String(parsed.service_amount));
        setTotalAmount(String(parsed.total_amount));
    }

    async function handleFileChange(event) {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(URL.createObjectURL(file));
        setScanning(true);
        setScanNotice(null);

        try {
            const result = await extractTextFromImage(file);
            if (result.text) {
                setRawText(result.text);
                applyParsedDraft(parseReceiptText(result.text));
                setScanNotice({ type: 'success', text: t('ocr.native_success') });
            } else {
                setScanNotice({ type: 'info', text: t('ocr.manual_fallback') });
            }
        } catch {
            setScanNotice({ type: 'info', text: t('ocr.manual_fallback') });
        } finally {
            setScanning(false);
        }
    }

    function handleParseText() {
        const parsed = parseReceiptText(rawText);
        applyParsedDraft(parsed);
    }

    function handleLoadSample(sample) {
        setRawText(sample.text);
        applyParsedDraft(parseReceiptText(sample.text));
        setScanNotice(null);
    }

    function handleAccountChange(nextId) {
        setAccountId(nextId);
        const found = accounts.find((account) => String(account.id) === String(nextId));
        if (found) {
            setCurrencyCode(found.currency_code);
        }
    }

    function updateItem(index, field, value) {
        setItems((prev) => {
            const next = [...prev];
            next[index] = { ...next[index], [field]: value };
            return next;
        });
    }

    function addItemRow() {
        setItems((prev) => [
            ...prev,
            { item_name: '', category_id: defaultCategoryId || '', quantity: 1, price: '', allocations: [] },
        ]);
    }

    function removeItemRow(index) {
        setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
    }

    function addAllocation(itemIndex) {
        if (people.length === 0) {
            return;
        }
        const item = items[itemIndex];
        const subtotal = Math.max(1, toNumeric(item.quantity)) * toNumeric(item.price);
        setItems((prev) => {
            const next = [...prev];
            const currentAllocs = [...(next[itemIndex].allocations || [])];
            currentAllocs.push({
                person_id: String(people[0].id),
                allocated_amount: subtotal > 0 ? String(round2(subtotal)) : '',
            });
            next[itemIndex] = { ...next[itemIndex], allocations: currentAllocs };
            return next;
        });
    }

    function updateAllocation(itemIndex, allocIndex, field, value) {
        setItems((prev) => {
            const next = [...prev];
            const allocs = [...(next[itemIndex].allocations || [])];
            allocs[allocIndex] = { ...allocs[allocIndex], [field]: value };
            next[itemIndex] = { ...next[itemIndex], allocations: allocs };
            return next;
        });
    }

    function removeAllocation(itemIndex, allocIndex) {
        setItems((prev) => {
            const next = [...prev];
            next[itemIndex] = {
                ...next[itemIndex],
                allocations: (next[itemIndex].allocations || []).filter((_, idx) => idx !== allocIndex),
            };
            return next;
        });
    }

    function syncTotalFromFormula() {
        setTotalAmount(String(expectedTotal));
    }

    function handleSubmit(event) {
        event.preventDefault();
        setErrors({});
        setSubmitting(true);

        const payload = {
            classification: 'expense',
            account_id: accountId ? Number(accountId) : null,
            category_id: defaultCategoryId ? Number(defaultCategoryId) : null,
            tax_amount: toNumeric(taxAmount),
            service_amount: toNumeric(serviceAmount),
            total_amount: toNumeric(totalAmount),
            currency_code: currencyCode,
            description: merchant,
            date,
            source: enableSplit ? 'ocr_split' : 'ocr',
            items: items.map((item) => {
                const qty = Math.max(1, Number.parseInt(item.quantity, 10) || 1);
                const price = toNumeric(item.price);
                return {
                    item_name: item.item_name,
                    category_id: item.category_id ? Number(item.category_id) : null,
                    quantity: qty,
                    price,
                    subtotal: round2(qty * price),
                    ...(enableSplit
                        ? {
                              allocations: (item.allocations || [])
                                  .filter((alloc) => alloc.person_id && toNumeric(alloc.allocated_amount) > 0)
                                  .map((alloc) => ({
                                      person_id: Number(alloc.person_id),
                                      allocated_amount: toNumeric(alloc.allocated_amount),
                                  })),
                          }
                        : {}),
                };
            }),
        };

        const targetUrl = enableSplit ? '/transactions/split-bill' : '/transactions';

        router.post(targetUrl, payload, {
            preserveScroll: true,
            onError: (validationErrors) => setErrors(validationErrors),
            onSuccess: () => {
                onClose?.();
            },
            onFinish: () => setSubmitting(false),
        });
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={t('ocr.title')}
            subtitle={t('ocr.subtitle')}
            maxWidth="max-w-3xl"
        >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs sm:text-sm">
                {/* Image Upload & Quick Samples */}
                <div className="flex flex-col gap-3 rounded border border-dashed border-espresso-accent/50 bg-espresso-bg p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex cursor-pointer items-center gap-2.5">
                            <span className="rounded border border-espresso-border bg-espresso-surface px-3 py-1.5 text-xs font-medium text-espresso-accent transition hover:bg-espresso-elevated">
                                {t('ocr.upload_label')}
                            </span>
                            <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={handleFileChange}
                                className="hidden"
                            />
                            <span className="text-[11px] text-espresso-muted">{t('ocr.upload_hint')}</span>
                        </label>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-espresso-muted">{t('ocr.load_sample')}</span>
                            {SAMPLE_RECEIPTS.map((sample) => (
                                <button
                                    key={sample.id}
                                    type="button"
                                    onClick={() => handleLoadSample(sample)}
                                    className="cursor-pointer rounded border border-espresso-border bg-espresso-surface px-2.5 py-1 text-[11px] text-espresso-text transition hover:border-espresso-accent/60 hover:text-espresso-accent"
                                >
                                    {sample.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {scanning && <p className="text-xs text-espresso-accent">{t('ocr.scanning')}</p>}
                    {scanNotice && (
                        <div
                            className={`rounded border px-3 py-2 text-xs ${
                                scanNotice.type === 'success'
                                    ? 'border-espresso-success/40 bg-espresso-success/10 text-espresso-success'
                                    : 'border-espresso-accent/40 bg-espresso-accent/10 text-espresso-accent'
                            }`}
                        >
                            {scanNotice.text}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        {previewUrl && (
                            <img
                                src={previewUrl}
                                alt="Receipt preview"
                                className="h-24 w-full rounded border border-espresso-border object-cover sm:col-span-3"
                            />
                        )}
                        <div className={`flex flex-col gap-1.5 ${previewUrl ? 'sm:col-span-9' : 'sm:col-span-12'}`}>
                            <label className="text-[11px] text-espresso-muted">{t('ocr.raw_text_label')}</label>
                            <div className="flex gap-2">
                                <textarea
                                    rows={3}
                                    value={rawText}
                                    onChange={(e) => setRawText(e.target.value)}
                                    placeholder={t('ocr.raw_text_placeholder')}
                                    className="w-full rounded border border-espresso-border bg-espresso-surface px-3 py-2 font-mono text-[11px] text-espresso-text focus:border-espresso-accent focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={handleParseText}
                                    className="shrink-0 cursor-pointer self-end rounded border border-espresso-accent/50 bg-espresso-accent/15 px-3 py-2 text-xs font-semibold text-espresso-accent transition hover:bg-espresso-accent hover:text-espresso-bg"
                                >
                                    {t('ocr.parse_btn')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] text-espresso-muted">{t('ocr.merchant_label')}</label>
                        <input
                            type="text"
                            value={merchant}
                            onChange={(e) => setMerchant(e.target.value)}
                            placeholder={t('ocr.merchant_placeholder')}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[11px] text-espresso-muted">{t('common.date')}</label>
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            required
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-[11px] text-espresso-muted">{t('common.account')}</label>
                        <select
                            value={accountId}
                            onChange={(e) => handleAccountChange(e.target.value)}
                            className="w-full rounded border border-espresso-border bg-espresso-bg px-3 py-2 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none"
                        >
                            <option value="">{t('transactions.optional_account')}</option>
                            {accounts.map((account) => (
                                <option key={account.id} value={account.id}>
                                    {account.name} ({account.currency_code})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Line Items */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-espresso-text">{t('ocr.items_title')}</span>
                        <button
                            type="button"
                            onClick={addItemRow}
                            className="cursor-pointer text-xs font-medium text-espresso-accent hover:underline"
                        >
                            {t('ocr.add_item')}
                        </button>
                    </div>

                    <div className="flex flex-col gap-2.5">
                        {items.map((item, idx) => {
                            const lineSubtotal = round2(Math.max(1, toNumeric(item.quantity)) * toNumeric(item.price));
                            return (
                                <div key={idx} className="rounded border border-espresso-border bg-espresso-bg p-3">
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                                        <input
                                            type="text"
                                            value={item.item_name}
                                            onChange={(e) => updateItem(idx, 'item_name', e.target.value)}
                                            placeholder={t('ocr.item_name')}
                                            required
                                            className="rounded border border-espresso-border bg-espresso-surface px-2.5 py-1.5 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none sm:col-span-4"
                                        />
                                        <select
                                            value={item.category_id}
                                            onChange={(e) => updateItem(idx, 'category_id', e.target.value)}
                                            className="rounded border border-espresso-border bg-espresso-surface px-2 py-1.5 text-xs text-espresso-text focus:border-espresso-accent focus:outline-none sm:col-span-3"
                                        >
                                            <option value="">{t('transactions.optional_category')}</option>
                                            {expenseCategories.map((category) => (
                                                <option key={category.id} value={category.id}>
                                                    {category.icon ? `${category.icon} ` : ''}
                                                    {category.name}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={item.quantity}
                                            onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                            className="rounded border border-espresso-border bg-espresso-surface px-2 py-1.5 text-center font-mono text-xs text-espresso-text focus:border-espresso-accent focus:outline-none sm:col-span-1"
                                        />
                                        <input
                                            type="number"
                                            min="0"
                                            step="any"
                                            value={item.price}
                                            onChange={(e) => updateItem(idx, 'price', e.target.value)}
                                            placeholder={t('ocr.unit_price')}
                                            required
                                            className="rounded border border-espresso-border bg-espresso-surface px-2.5 py-1.5 text-right font-mono text-xs text-espresso-text focus:border-espresso-accent focus:outline-none sm:col-span-2"
                                        />
                                        <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                                            <span className="font-mono text-[11px] text-espresso-accent">
                                                {formatCurrency(lineSubtotal, currencyCode, locale)}
                                            </span>
                                            {items.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItemRow(idx)}
                                                    className="cursor-pointer text-xs text-espresso-danger hover:underline"
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {enableSplit && (
                                        <div className="mt-2.5 flex flex-col gap-1.5 border-t border-espresso-border pt-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] text-espresso-muted">{t('ocr.friend_share')}</span>
                                                {people.length > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => addAllocation(idx)}
                                                        className="cursor-pointer text-[11px] font-medium text-espresso-accent hover:underline"
                                                    >
                                                        {t('ocr.add_allocation')}
                                                    </button>
                                                ) : (
                                                    <span className="text-[11px] text-espresso-warning">{t('ocr.no_people_hint')}</span>
                                                )}
                                            </div>

                                            {(item.allocations || []).map((alloc, allocIdx) => (
                                                <div key={allocIdx} className="flex items-center gap-2">
                                                    <select
                                                        value={alloc.person_id}
                                                        onChange={(e) => updateAllocation(idx, allocIdx, 'person_id', e.target.value)}
                                                        className="flex-1 rounded border border-espresso-border bg-espresso-surface px-2 py-1 text-[11px] text-espresso-text"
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
                                                        onChange={(e) =>
                                                            updateAllocation(idx, allocIdx, 'allocated_amount', e.target.value)
                                                        }
                                                        className="w-28 rounded border border-espresso-border bg-espresso-surface px-2 py-1 text-right font-mono text-[11px] text-espresso-text"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeAllocation(idx, allocIdx)}
                                                        className="cursor-pointer text-xs text-espresso-danger"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Totals Reconciliation + Split Toggle */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-2 rounded border border-espresso-border bg-espresso-bg p-3.5 text-xs">
                        <div className="flex justify-between">
                            <span className="text-espresso-muted">{t('ocr.subtotal_items')}</span>
                            <span className="font-mono text-espresso-text">
                                {formatCurrency(itemsSubtotal, currencyCode, locale)}
                            </span>
                        </div>
                        <label className="flex items-center justify-between gap-2">
                            <span className="text-espresso-muted">{t('ocr.tax_label')}</span>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={taxAmount}
                                onChange={(e) => setTaxAmount(e.target.value)}
                                className="w-28 rounded border border-espresso-border bg-espresso-surface px-2 py-1 text-right font-mono text-xs text-espresso-text"
                            />
                        </label>
                        <label className="flex items-center justify-between gap-2">
                            <span className="text-espresso-muted">{t('ocr.service_label')}</span>
                            <input
                                type="number"
                                min="0"
                                step="any"
                                value={serviceAmount}
                                onChange={(e) => setServiceAmount(e.target.value)}
                                className="w-28 rounded border border-espresso-border bg-espresso-surface px-2 py-1 text-right font-mono text-xs text-espresso-text"
                            />
                        </label>
                        <div className="flex items-center justify-between gap-2 border-t border-espresso-border pt-2">
                            <span className="font-semibold text-espresso-text">{t('ocr.grand_total')}</span>
                            <div className="flex items-center gap-1.5">
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={totalAmount}
                                    onChange={(e) => setTotalAmount(e.target.value)}
                                    className="w-28 rounded border border-espresso-accent/60 bg-espresso-surface px-2 py-1 text-right font-mono text-xs font-bold text-espresso-accent"
                                />
                                {!totalMatches && (
                                    <button
                                        type="button"
                                        onClick={syncTotalFromFormula}
                                        className="cursor-pointer rounded bg-espresso-accent/20 px-1.5 py-1 text-[10px] font-semibold text-espresso-accent"
                                        title="Sync total"
                                    >
                                        =
                                    </button>
                                )}
                            </div>
                        </div>

                        {!totalMatches ? (
                            <p className="text-[11px] text-espresso-danger">
                                {t('ocr.mismatch_warning', {
                                    expected: formatCurrency(expectedTotal, currencyCode, locale),
                                    actual: formatCurrency(totalAmount, currencyCode, locale),
                                })}
                            </p>
                        ) : (
                            <p className="text-[11px] text-espresso-success">{t('ocr.balanced_ok')}</p>
                        )}
                    </div>

                    <div className="flex flex-col justify-between gap-3 rounded border border-espresso-border bg-espresso-bg p-3.5 text-xs">
                        <div>
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={enableSplit}
                                    onChange={(e) => setEnableSplit(e.target.checked)}
                                    className="h-4 w-4 accent-[#eab07d]"
                                />
                                <span className="font-semibold text-espresso-text">{t('ocr.split_toggle')}</span>
                            </label>
                            <p className="mt-1 text-[11px] text-espresso-muted">{t('ocr.split_hint')}</p>
                        </div>

                        {enableSplit && splitPreview && (
                            <div className="flex flex-col gap-1.5 border-t border-espresso-border pt-2 text-[11px]">
                                <div className="flex justify-between">
                                    <span className="text-espresso-muted">{t('split_bill.owner_label')}</span>
                                    <span className="font-mono text-espresso-text">
                                        {formatCurrency(splitPreview.self.total, currencyCode, locale)}
                                    </span>
                                </div>
                                {Object.entries(splitPreview.people).map(([personId, share]) => {
                                    const person = people.find((p) => String(p.id) === String(personId));
                                    return (
                                        <div key={personId} className="flex justify-between">
                                            <span className="text-espresso-accent">{person?.name || `#${personId}`}</span>
                                            <span className="font-mono text-espresso-accent">
                                                {formatCurrency(share.total, currencyCode, locale)}
                                            </span>
                                        </div>
                                    );
                                })}
                                {splitPreview.hasOverAllocation && (
                                    <p className="text-espresso-danger">{t('split_bill.over_allocated')}</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {Object.keys(errors).length > 0 && (
                    <div className="rounded border border-espresso-danger/40 bg-espresso-danger/10 p-3 text-xs text-espresso-danger">
                        {Object.values(errors).map((msg, i) => (
                            <p key={i}>{msg}</p>
                        ))}
                    </div>
                )}

                <div className="flex items-center justify-end gap-2.5 border-t border-espresso-border pt-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded border border-espresso-border px-4 py-2 text-xs font-medium text-espresso-muted hover:text-espresso-text"
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={submitting || !totalMatches || splitPreview?.hasOverAllocation}
                        className="cursor-pointer rounded bg-espresso-accent px-4 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting
                            ? t('common.processing')
                            : enableSplit
                              ? t('ocr.save_split')
                              : t('ocr.save_expense')}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
