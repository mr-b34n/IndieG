import { apiRequest } from "../client";
import { sanitizePaginationParams, type ApiPaginationMeta } from "../extractors";
import type { CreateFeedbackDto, FeedbackDto, FeedbackStatus, FeedbackType, SystemAnnouncementDto } from "../types/auth.types";
import type { CreateNotificationDto, NotificationDto, SearchParams } from "../types/social.types";

// =========================================================================
// 18. SEARCH API (/search)
// =========================================================================
export const searchApi = {
    search: <T = unknown>(params: SearchParams) =>
        apiRequest<T>("/search", { method: "GET", params: sanitizePaginationParams(params, 50) }),

    searchGames: (query: string, page?: number, limit?: number) =>
        searchApi.search({ q: query, type: "game", page, limit }),

    searchCommunities: (query: string, page?: number, limit?: number) =>
        searchApi.search({ q: query, type: "community", page, limit }),

    searchProfiles: (query: string, page?: number, limit?: number) =>
        searchApi.search({ q: query, type: "profile", page, limit }),

    searchPosts: (query: string, page?: number, limit?: number) =>
        searchApi.search({ q: query, type: "post", page, limit }),

    globalSearch: (query: string, limit = 5) =>
        searchApi.search({ q: query, limit }),
};

// =========================================================================
// 19. NOTIFICATIONS API (/notifications/*)
// =========================================================================
export const notificationsApi = {
    getAll: (params?: { userId?: string; page?: number; limit?: number }) =>
        apiRequest<NotificationDto[] | { items: NotificationDto[]; total?: number }>("/notifications", { method: "GET", params }),

    create: (data: CreateNotificationDto) =>
        apiRequest<NotificationDto>("/notifications", { method: "POST", body: data }),

    markAsRead: (id: string) =>
        apiRequest<void>(`/notifications/${encodeURIComponent(id)}/read`, { method: "PUT" }),

    markAllAsRead: () =>
        apiRequest<void>("/notifications/read-all", { method: "PUT" }),

    delete: (id: string) =>
        apiRequest<void>(`/notifications/${encodeURIComponent(id)}`, { method: "DELETE" }),

    getUnreadCount: () =>
        apiRequest<{ count: number }>("/notifications/unread-count", { method: "GET" }),

    createSystemAnnouncement: (data: SystemAnnouncementDto) =>
        apiRequest<{ success: boolean; deliveredCount: number }>("/notifications/system-announcement", {
            method: "POST",
            body: data,
        }),
};

import { uploadImageToR2, type UploadOptions } from "../../services/upload-service";

// =========================================================================
// 20. STORAGE SERVICES (/storage/*)
// =========================================================================
export const storageApi = {
    getPresignedUrl: (data: { type: import("../../utils/image-processor").UploadType; originalSize: number; originalMimeType: string; postId?: string }) =>
        apiRequest<{ presignedUrl: string; fileKey: string }>("/storage/presigned-url", { method: "POST", body: data }),

    deleteFile: (fileKey: string) =>
        apiRequest<{ message?: string; success?: boolean }>(`/storage/file/${encodeURIComponent(fileKey)}`, { method: "DELETE" }),

    confirmUpload: (data: { fileKey: string; type?: string; entityId?: string }) =>
        apiRequest<{ message?: string; success?: boolean; url?: string }>("/storage/confirm", { method: "POST", body: data }),

    uploadImageToR2: (options: UploadOptions) => uploadImageToR2(options),
};

// =========================================================================
// 21. FEEDBACK SERVICES (/feedback/*)
// =========================================================================
export const feedbackApi = {
    create: (data: CreateFeedbackDto) =>
        apiRequest<FeedbackDto>("/feedback", { method: "POST", body: data }),

    getMine: (params?: { page?: number; limit?: number }) =>
        apiRequest<{ data: FeedbackDto[]; meta: ApiPaginationMeta }>("/feedback/me", {
            method: "GET",
            params: sanitizePaginationParams(params, 50),
        }),

    getAll: (params?: { page?: number; limit?: number; type?: FeedbackType; status?: FeedbackStatus }) =>
        apiRequest<{ data: FeedbackDto[]; meta: ApiPaginationMeta }>("/feedback", {
            method: "GET",
            params: sanitizePaginationParams(params, 50),
        }),

    updateStatus: (id: string, data: { status: FeedbackStatus; adminNote?: string }) =>
        apiRequest<FeedbackDto>(`/feedback/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            body: data,
        }),
};
