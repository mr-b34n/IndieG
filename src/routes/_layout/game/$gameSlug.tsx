import { createFileRoute } from '@tanstack/react-router';
import type { GameTabType } from '@/features/game/types';

export interface GameDetailSearch {
    tab?: GameTabType;
}

const VALID_TABS = new Set<GameTabType>(['overview', 'updates', 'discussions']);

export const Route = createFileRoute('/_layout/game/$gameSlug')({
    validateSearch: (search: Record<string, unknown>): GameDetailSearch => ({
        tab: typeof search.tab === 'string' && VALID_TABS.has(search.tab as GameTabType)
            ? (search.tab as GameTabType)
            : undefined,
    }),
});
