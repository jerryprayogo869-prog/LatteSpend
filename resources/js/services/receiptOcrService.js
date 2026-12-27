/**
 * Client-side OCR helper and Indonesian/English receipt text parser (SF-08).
 *
 * Preprocesses receipt images strictly in the browser canvas so raw receipt photos
 * never need to be uploaded to the backend server.
 */

export const SAMPLE_RECEIPTS = [
    {
        id: 'kopitiam-split',
        label: 'Kopitiam Nongkrong (Split Bill)',
        text: `KOPITIAM NUSANTARA
Tanggal: 2026-12-21
1x Kopi Susu Gula Aren        40.000
1x Nasi Goreng Spesial         60.000
Subtotal                      100.000
PPN (10%)                      10.000
Service Charge (5%)             5.000
TOTAL                         115.000`,
    },
    {
        id: 'coffee-bakery',
        label: 'Fore Coffee & Bakery',
        text: `FORE COFFEE & BAKERY
2x Iced Aren Latte             76.000
1x Almond Croissant            30.000
1x Tisu & Totebag              14.000
Subtotal                      120.000
Tax PB1                        12.000
TOTAL                         132.000`,
    },
];

/**
 * Parse a localized numeric token (e.g., "40.000", "40,000", "115.000,00") into a number.
 */
function parseAmountToken(raw) {
    if (!raw) {
        return 0;
    }

    let cleaned = String(raw).replace(/[^\d.,]/g, '');

    if (!cleaned) {
        return 0;
    }

    const hasDot = cleaned.includes('.');
    const hasComma = cleaned.includes(',');

    if (hasDot && hasComma) {
        // Choose whichever separator appears last as the decimal mark.
        if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
            cleaned = cleaned.replace(/\./g, '').replace(',', '.');
        } else {
            cleaned = cleaned.replace(/,/g, '');
        }
    } else if (hasDot) {
        const parts = cleaned.split('.');
        if (parts.length > 1 && parts[parts.length - 1].length === 3) {
            cleaned = cleaned.replace(/\./g, '');
        }
    } else if (hasComma) {
        const parts = cleaned.split(',');
        if (parts.length > 1 && parts[parts.length - 1].length === 3) {
            cleaned = cleaned.replace(/,/g, '');
        } else {
            cleaned = cleaned.replace(',', '.');
        }
    }

    const parsed = Number.parseFloat(cleaned);

    return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Parse raw OCR or pasted receipt text into editable draft line items and totals.
 */
export function parseReceiptText(rawText) {
    const lines = String(rawText || '')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

    let merchant = '';
    let date = '';
    let taxAmount = 0;
    let serviceAmount = 0;
    let detectedTotal = 0;
    const items = [];

    const amountRegex = /((?:Rp\.?\s*)?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*$/i;
    const isoDateRegex = /(\d{4}-\d{2}-\d{2})/;
    const qtyPrefixRegex = /^(\d+)\s*[x×]\s*(.+)$/i;

    for (const line of lines) {
        const lower = line.toLowerCase();

        const isoMatch = line.match(isoDateRegex);
        if (isoMatch && !date) {
            date = isoMatch[1];
            continue;
        }

        const amountMatch = line.match(amountRegex);
        const amountValue = amountMatch ? parseAmountToken(amountMatch[1]) : 0;

        if (/(subtotal|sub total|sub-total)/i.test(lower)) {
            continue;
        }

        if (/(ppn|pb1|tax|pajak|vat)/i.test(lower) && amountValue > 0) {
            taxAmount += amountValue;
            continue;
        }

        if (/(service|servis|layanan|biaya layanan|charge)/i.test(lower) && amountValue > 0) {
            serviceAmount += amountValue;
            continue;
        }

        if (/\b(grand\s*total|total|jumlah|bayar)\b/i.test(lower) && amountValue > 0) {
            detectedTotal = amountValue;
            continue;
        }

        if (amountMatch && amountValue > 0) {
            let labelPart = line.slice(0, amountMatch.index).trim();
            let quantity = 1;

            const qtyMatch = labelPart.match(qtyPrefixRegex);
            if (qtyMatch) {
                quantity = Math.max(1, Number.parseInt(qtyMatch[1], 10) || 1);
                labelPart = qtyMatch[2].trim();
            }

            if (labelPart.length >= 2) {
                const unitPrice = quantity > 1 ? Math.round((amountValue / quantity) * 100) / 100 : amountValue;
                items.push({
                    item_name: labelPart,
                    quantity,
                    price: unitPrice,
                    subtotal: Math.round(unitPrice * quantity * 100) / 100,
                });
                continue;
            }
        }

        if (!merchant && !/^tanggal|^date|^alamat|^telp/i.test(lower) && line.length >= 3) {
            merchant = line;
        }
    }

    const computedSubtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const computedTotal = Math.round((computedSubtotal + taxAmount + serviceAmount) * 100) / 100;
    const totalAmount = detectedTotal > 0 ? detectedTotal : computedTotal;

    return {
        merchant,
        date,
        items,
        subtotal_amount: Math.round(computedSubtotal * 100) / 100,
        tax_amount: Math.round(taxAmount * 100) / 100,
        service_amount: Math.round(serviceAmount * 100) / 100,
        total_amount: totalAmount,
        isBalanced: Math.abs(computedTotal - totalAmount) < 0.01,
    };
}

/**
 * Preprocess a receipt photo on an offscreen canvas and attempt native browser text detection.
 *
 * Returns `engine: 'native'` when text is extracted directly or `engine: 'manual'` when the
 * browser does not expose the experimental TextDetector API.
 */
export async function extractTextFromImage(file) {
    if (!file) {
        return { text: '', engine: 'manual', supported: false };
    }

    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const maxDimension = 1600;
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));

    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        return { text: '', engine: 'manual', supported: false };
    }

    // Apply light grayscale + contrast enhancement on-device to sharpen receipt ink.
    ctx.filter = 'grayscale(100%) contrast(135%)';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    if (typeof window !== 'undefined' && 'TextDetector' in window) {
        try {
            const detector = new window.TextDetector();
            const blocks = await detector.detect(canvas);
            const text = blocks.map((block) => block.rawValue).filter(Boolean).join('\n');

            if (text.trim() !== '') {
                return { text, engine: 'native', supported: true };
            }
        } catch {
            // Fall through to manual text paste / sample mode if TextDetector fails on this device.
        }
    }

    return { text: '', engine: 'manual', supported: false };
}
