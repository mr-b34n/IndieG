import { createFileRoute } from '@tanstack/react-router';
import { normalizeTabCategory } from '@/features/search/types';

function parseTab(val: unknown): 'all' | 'games' | 'communities' | 'posts' | 'users' {
    return typeof val === 'string' ? normalizeTabCategory(val) : 'all';
}

function parsePositiveInt(val: unknown, fallback: number, max?: number): number {
    const num = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(num) || num < 1) return fallback;
    const floored = Math.floor(num);
    return max ? Math.min(max, floored) : floored;
}

export const Route = createFileRoute('/_layout/search')({
    validateSearch: (search: Record<string, unknown>) => {
        const resolvedTab = parseTab(search.type ?? search.tab);
        return {
            q: typeof search.q === 'string' ? search.q : '',
            tab: resolvedTab,
            type: resolvedTab,
            page: parsePositiveInt(search.page, 1),
            size: parsePositiveInt(search.size, 10, 50),
        };
    },
});
