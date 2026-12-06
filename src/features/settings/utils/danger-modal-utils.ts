export const DEACTIVATE_PHRASES = ['TAM NGUNG', 'DEACTIVATE'] as const;
export const DELETE_PHRASES = ['XOA TAI KHOAN', 'DELETE ACCOUNT'] as const;

/**
 * Normalizes confirmation input: trims, collapses internal whitespace,
 * strips Vietnamese diacritics, and converts to uppercase.
 */
function normalizeConfirmationInput(inputText: string): string {
    return inputText
        .trim()
        .replace(/\s+/g, ' ')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toUpperCase();
}

/**
 * Validates whether the user's input confirmation text matches either
 * the Vietnamese or English confirmation phrase (case-insensitive, diacritic-insensitive, trimmed).
 */
export function isDangerConfirmationValid(
    type: 'deactivate' | 'delete' | null,
    inputText: string
): boolean {
    if (!type) return false;
    const normalized = normalizeConfirmationInput(inputText);
    if (type === 'deactivate') {
        return DEACTIVATE_PHRASES.some((phrase) => phrase === normalized);
    }
    if (type === 'delete') {
        return DELETE_PHRASES.some((phrase) => phrase === normalized);
    }
    return false;
}

/**
 * Returns the primary confirmation placeholder phrase for the current UI language.
 */
export function getExpectedConfirmationPhrase(
    type: 'deactivate' | 'delete' | null,
    language: string
): string {
    const isEn = language === 'en';
    if (type === 'deactivate') {
        return isEn ? 'DEACTIVATE' : 'TAM NGUNG';
    }
    if (type === 'delete') {
        return isEn ? 'DELETE ACCOUNT' : 'XOA TAI KHOAN';
    }
    return '';
}
