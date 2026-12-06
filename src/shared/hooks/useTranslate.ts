import { useCallback, useEffect, useState } from 'react';
import { en } from '../locales/en';
import { ENABLE_LANGUAGE_SWITCH, useThemeStore } from '../store/useThemeStore';

type TranslationDict = Record<string, unknown>;

const loadedDictionaries: Record<string, TranslationDict> = { en };
let viLoadPromise: Promise<TranslationDict> | null = null;

function loadVietnameseDictionary(): Promise<TranslationDict> {
    if (loadedDictionaries.vi) return Promise.resolve(loadedDictionaries.vi);
    if (!viLoadPromise) {
        viLoadPromise = import('../locales/vi').then((mod) => {
            loadedDictionaries.vi = mod.vi;
            return mod.vi;
        });
    }
    return viLoadPromise;
}

function getValueFromDict(dict: TranslationDict | undefined, keys: string[]): string | null {
    let current: unknown = dict;
    for (const key of keys) {
        if (current && typeof current === 'object') {
            const obj = current as Record<string, unknown>;
            if (obj[key] !== undefined) {
                current = obj[key];
            } else {
                const lowerKey = key.toLowerCase();
                const matchedKey = Object.keys(obj).find((k) => k.toLowerCase() === lowerKey);
                if (matchedKey && obj[matchedKey] !== undefined) {
                    current = obj[matchedKey];
                } else {
                    return null;
                }
            }
        } else {
            return null;
        }
    }
    return typeof current === 'string' ? current : null;
}

/** Shared type for the `t()` translation function returned by useTranslation. */
export type TranslateFn = (path: string, params?: Record<string, unknown>) => string;

function resolveTranslation(
    activeDict: TranslationDict,
    path: string,
    params?: Record<string, unknown>,
): string {
    const keys = path.split('.');
    let val = getValueFromDict(activeDict, keys);

    if (val === null && activeDict !== loadedDictionaries.en) {
        val = getValueFromDict(loadedDictionaries.en, keys);
    }

    const fallback = typeof params?.defaultValue === 'string' ? params.defaultValue : path;
    let result = val ?? fallback;

    if (params) {
        for (const [key, paramVal] of Object.entries(params)) {
            if (key !== 'defaultValue') {
                result = result
                    .replaceAll(`{{${key}}}`, String(paramVal))
                    .replaceAll(`{${key}}`, String(paramVal));
            }
        }
    }

    return result;
}

/**
 * Standalone translation function for non-React contexts (stores, mappers, utils).
 */
export const translate: TranslateFn = (path, params) => {
    const language = useThemeStore.getState().language;
    const activeDict =
        ENABLE_LANGUAGE_SWITCH && language === 'vi' && loadedDictionaries.vi
            ? loadedDictionaries.vi
            : loadedDictionaries.en;
    return resolveTranslation(activeDict, path, params);
};

export const useTranslation = () => {
    const language = useThemeStore((state) => state.language);
    const [, setViReady] = useState(() => Boolean(loadedDictionaries.vi));

    useEffect(() => {
        if (ENABLE_LANGUAGE_SWITCH && language === 'vi' && !loadedDictionaries.vi) {
            let active = true;
            void loadVietnameseDictionary().then(() => {
                if (active) setViReady(true);
            });
            return () => {
                active = false;
            };
        }
    }, [language]);

    const activeDict = ENABLE_LANGUAGE_SWITCH && language === 'vi' && loadedDictionaries.vi
        ? loadedDictionaries.vi
        : loadedDictionaries.en;

    const t: TranslateFn = useCallback((path, params) => {
        return resolveTranslation(activeDict, path, params);
    }, [activeDict]);

    return { t, language, lang: language };
};
