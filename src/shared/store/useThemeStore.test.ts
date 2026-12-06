import { describe, it, expect, beforeEach } from 'vitest';
import {
    DEFAULT_LANGUAGE,
    ENABLE_LANGUAGE_SWITCH,
    useThemeStore,
} from './useThemeStore';

describe('useThemeStore language switching', () => {
    beforeEach(() => {
        if (typeof localStorage !== 'undefined') {
            localStorage.clear();
        }
        useThemeStore.setState({ language: DEFAULT_LANGUAGE });
    });

    it('defaults to English with language switching enabled', () => {
        expect(ENABLE_LANGUAGE_SWITCH).toBe(true);
        expect(DEFAULT_LANGUAGE).toBe('en');
        expect(useThemeStore.getState().language).toBe('en');
    });

    it('switches to Vietnamese when setLanguage("vi") is called', () => {
        useThemeStore.getState().setLanguage('vi');
        expect(useThemeStore.getState().language).toBe('vi');
        if (typeof localStorage !== 'undefined') {
            expect(localStorage.getItem('language')).toBe('vi');
        }
    });

    it('toggles between English and Vietnamese when toggleLanguage() is called', () => {
        useThemeStore.getState().toggleLanguage();
        expect(useThemeStore.getState().language).toBe('vi');

        useThemeStore.getState().toggleLanguage();
        expect(useThemeStore.getState().language).toBe('en');
    });
});
