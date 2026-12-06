import { createLazyFileRoute, useParams, useSearch } from '@tanstack/react-router';
import { GameDetail } from '@/features/game/components/GameDetail';
import type { GameTabType } from '@/features/game/types';

const GamePage = () => {
    const params = useParams({ strict: false });
    const search = useSearch({ strict: false }) as { tab?: GameTabType };
    const gameSlug = params?.gameSlug || '';

    return <GameDetail slug={gameSlug} initialTab={search?.tab} />;
};

export const Route = createLazyFileRoute('/_layout/game/$gameSlug')({
    component: GamePage,
});
