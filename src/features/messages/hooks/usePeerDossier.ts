import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { friendshipsApi, profilesApi } from "@/shared/api";
import { translate } from "@/shared/hooks/useTranslate";
import { toast } from "@/shared/store/useToastStore";

export function usePeerDossier(peerId: string | null) {
    const queryClient = useQueryClient();

    const profileQuery = useQuery({
        queryKey: ["messages", "peer-profile", peerId],
        queryFn: () => profilesApi.getById(peerId!),
        enabled: Boolean(peerId),
        staleTime: 2 * 60 * 1000,
        retry: 1,
    });

    const friendshipQuery = useQuery({
        queryKey: ["messages", "peer-friendship", peerId],
        queryFn: () => friendshipsApi.checkStatus(peerId!),
        enabled: Boolean(peerId),
        staleTime: 60 * 1000,
        retry: 1,
    });

    const blockMutation = useMutation({
        mutationFn: (targetUserId: string) => friendshipsApi.block(targetUserId),
        onSuccess: (_, targetUserId) => {
            toast.success(translate("messages.toasts.userBlocked"));
            void queryClient.invalidateQueries({
                queryKey: ["messages", "peer-friendship", targetUserId],
            });
            void queryClient.invalidateQueries({ queryKey: ["friendships"] });
        },
        onError: (err: unknown) => {
            const msg = err instanceof Error ? err.message : translate("messages.toasts.blockError");
            toast.error(msg);
        },
    });

    return {
        profile: profileQuery.data ?? null,
        loadingProfile: profileQuery.isLoading,
        friendshipStatus: friendshipQuery.data?.status ?? null,
        loadingFriendship: friendshipQuery.isLoading,
        blockPeer: blockMutation.mutateAsync,
        blockingPeer: blockMutation.isPending,
    };
}
