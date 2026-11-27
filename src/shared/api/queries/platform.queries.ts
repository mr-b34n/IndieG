import { notificationsApi, searchApi } from "../endpoints/platform.api";
import type { CreateNotificationDto, SearchParams } from "../types/social.types";
import { QUERY_KEYS } from "./queryKeys";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// -------------------------------------------------------------
// 10. Hooks for Search (GET /search)
// -------------------------------------------------------------
export function useSearchQuery(params: SearchParams, options?: { enabled?: boolean }) {
    return useQuery({
        queryKey: QUERY_KEYS.search(params),
        queryFn: () => searchApi.search(params),
        enabled: (options?.enabled ?? true) && !!params.q && params.q.trim().length >= 2,
        staleTime: 1000 * 30, // 30s cache
        placeholderData: keepPreviousData,
    });
}

// -------------------------------------------------------------
// 15. Notifications Hooks
// -------------------------------------------------------------
export function useNotificationsQuery(params?: { userId?: string; page?: number; limit?: number }) {
    return useQuery({
        queryKey: QUERY_KEYS.notifications(params),
        queryFn: () => notificationsApi.getAll(params),
    });
}

export function useNotificationUnreadCountQuery(_userId?: string) {
    return useQuery({
        queryKey: QUERY_KEYS.notificationsUnreadCount,
        queryFn: () => notificationsApi.getUnreadCount(),
        refetchInterval: 30_000,
    });
}

export function useMarkNotificationReadMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => notificationsApi.markAsRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });
}

export function useMarkAllNotificationsReadMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (_userId?: string) => notificationsApi.markAllAsRead(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });
}

export function useDeleteNotificationMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => notificationsApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });
}

export function useCreateNotificationMutation() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateNotificationDto) => notificationsApi.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
    });
}
