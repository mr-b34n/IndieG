import { useCallback } from "react";
import type { CreateLibraryGameDto, UpdateLibraryGameDto } from "@/shared/api/types";
import {
    useCreateLibraryGameMutation,
    useSyncLibraryGameMutation,
    useUpdateLibraryGameMutation,
} from "@/shared/api/useQueries";

/**
 * Unified library-game save hook: routes edits to PATCH, entries with gameAppid
 * to idempotent /library-games/sync upsert, and manual entries to POST /library-games.
 */
export function useUpsertLibraryGame() {
    const createMutation = useCreateLibraryGameMutation();
    const syncMutation = useSyncLibraryGameMutation();
    const updateMutation = useUpdateLibraryGameMutation();

    const saveLibraryGame = useCallback(
        async ({
            id,
            dto,
        }: {
            id?: string;
            dto: CreateLibraryGameDto | UpdateLibraryGameDto;
        }) => {
            if (id) {
                return updateMutation.mutateAsync({ id, data: dto });
            }
            const createDto = dto as CreateLibraryGameDto;
            if (createDto.gameAppid) {
                return syncMutation.mutateAsync(createDto);
            }
            return createMutation.mutateAsync(createDto);
        },
        [createMutation, syncMutation, updateMutation]
    );

    return {
        saveLibraryGame,
        isSaving:
            createMutation.isPending ||
            syncMutation.isPending ||
            updateMutation.isPending,
    };
}
