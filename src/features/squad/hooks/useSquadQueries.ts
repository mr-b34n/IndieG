import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { squadsApi, isApiEnabled } from "@/shared/api";
import type { CreateSquadDto, SquadDto, SquadStatus } from "@/shared/api/types";
import { toast } from "@/shared/store/useToastStore";

export interface SquadBrowseParams {
    page: number;
    limit: number;
    game?: string;
    region?: string;
    q?: string;
    status?: SquadStatus;
}

export const SQUAD_QUERY_KEYS = {
    all: ["squads"] as const,
    browse: (params: SquadBrowseParams) => ["squads", "browse", params] as const,
    rail: ["squads", "rail"] as const,
    mine: ["squads", "mine"] as const,
};

export function useSquadsQuery(params: SquadBrowseParams, enabled = true) {
    return useQuery({
        queryKey: SQUAD_QUERY_KEYS.browse(params),
        queryFn: () => squadsApi.getAll(params),
        enabled: enabled && isApiEnabled(),
        placeholderData: keepPreviousData,
        staleTime: 15_000,
    });
}

export function useSquadGameRailQuery(enabled = true) {
    return useQuery({
        queryKey: SQUAD_QUERY_KEYS.rail,
        queryFn: () => squadsApi.getAll({ page: 1, limit: 50 }),
        enabled: enabled && isApiEnabled(),
        staleTime: 30_000,
    });
}

export function useMySquadsQuery(enabled: boolean) {
    return useQuery({
        queryKey: SQUAD_QUERY_KEYS.mine,
        queryFn: () => squadsApi.getMine(),
        enabled: enabled && isApiEnabled(),
        staleTime: 15_000,
    });
}

function getErrorMessage(err: unknown, fallback: string): string {
    return err instanceof Error && err.message ? err.message : fallback;
}

export function useSquadMutations() {
    const queryClient = useQueryClient();

    const invalidateAll = () => {
        void queryClient.invalidateQueries({ queryKey: SQUAD_QUERY_KEYS.all });
    };

    const createMutation = useMutation({
        mutationFn: (payload: CreateSquadDto) => squadsApi.create(payload),
        onSuccess: () => {
            invalidateAll();
            toast.success("Đã tạo phòng tìm đội.");
        },
        onError: (err) => {
            toast.error(getErrorMessage(err, "Không thể tạo phòng tìm đội."));
        },
    });

    const joinMutation = useMutation({
        mutationFn: (squadId: string) => squadsApi.join(squadId),
        onSuccess: (updated: SquadDto) => {
            invalidateAll();
            toast.success(`Đã vào đội "${updated.title}".`);
        },
        onError: (err) => {
            toast.error(getErrorMessage(err, "Không thể tham gia phòng."));
        },
    });

    const leaveMutation = useMutation({
        mutationFn: (squadId: string) => squadsApi.leave(squadId),
        onSuccess: (res) => {
            invalidateAll();
            toast.info(res.closed ? "Bạn đã rời và phòng đã tự đóng." : "Đã rời khỏi tổ đội.");
        },
        onError: (err) => {
            toast.error(getErrorMessage(err, "Không thể rời phòng."));
        },
    });

    const kickMutation = useMutation({
        mutationFn: ({ squadId, targetUserId }: { squadId: string; targetUserId: string }) =>
            squadsApi.kickMember(squadId, targetUserId),
        onSuccess: () => {
            invalidateAll();
            toast.info("Đã mời thành viên ra khỏi phòng.");
        },
        onError: (err) => {
            toast.error(getErrorMessage(err, "Không thể mời thành viên ra khỏi phòng."));
        },
    });

    const toggleStatusMutation = useMutation({
        mutationFn: ({ squadId, status }: { squadId: string; status: SquadStatus }) =>
            squadsApi.updateStatus(squadId, status),
        onSuccess: (updated: SquadDto) => {
            invalidateAll();
            toast.success(updated.status === "closed" ? "Đã đóng phòng tuyển người." : "Đã mở lại phòng.");
        },
        onError: (err) => {
            toast.error(getErrorMessage(err, "Không thể cập nhật trạng thái phòng."));
        },
    });

    const deleteMutation = useMutation({
        mutationFn: (squadId: string) => squadsApi.remove(squadId),
        onSuccess: () => {
            invalidateAll();
            toast.success("Đã xóa phòng tìm đội.");
        },
        onError: (err) => {
            toast.error(getErrorMessage(err, "Không thể xóa phòng."));
        },
    });

    return {
        createMutation,
        joinMutation,
        leaveMutation,
        kickMutation,
        toggleStatusMutation,
        deleteMutation,
    };
}
