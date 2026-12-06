import type { AuthLoginResponse } from "@/shared/api/types";
import type { AuthUser } from "../../types";

export interface ExtractedAuthPayload {
    accessToken?: string;
    refreshToken?: string;
    userProfile: Record<string, unknown> | null;
}

export function extractAuthPayload(res: AuthLoginResponse): ExtractedAuthPayload {
    const anyRes = res as unknown as Record<string, unknown>;
    const nestedData = anyRes.data as Record<string, unknown> | undefined;

    const accessToken =
        res.accessToken ||
        res.token ||
        (anyRes.access_token as string | undefined) ||
        (nestedData?.accessToken as string | undefined) ||
        (nestedData?.token as string | undefined);

    const refreshToken =
        (res as { refreshToken?: string; refresh_token?: string }).refreshToken ||
        (res as { refreshToken?: string; refresh_token?: string }).refresh_token ||
        (anyRes.refreshToken as string | undefined) ||
        (anyRes.refresh_token as string | undefined) ||
        (nestedData?.refreshToken as string | undefined) ||
        (nestedData?.refresh_token as string | undefined);

    const userProfile =
        (res.user as unknown as Record<string, unknown>) ||
        (nestedData?.user as Record<string, unknown>) ||
        (anyRes.userProfile as Record<string, unknown>) ||
        nestedData ||
        (res.id ? anyRes : null);

    return { accessToken, refreshToken, userProfile };
}

export function persistAuthTokens(accessToken?: string, refreshToken?: string): void {
    if (!accessToken) return;
    try {
        localStorage.setItem("ludon_access_token", accessToken);
        localStorage.setItem("indieg_access_token", accessToken);
        localStorage.setItem("access_token", accessToken);
        if (refreshToken) {
            localStorage.setItem("ludon_refresh_token", refreshToken);
            localStorage.setItem("indieg_refresh_token", refreshToken);
            localStorage.setItem("refresh_token", refreshToken);
        }
    } catch {
        // Ignore storage errors (private browsing / quota)
    }
}

export function buildAuthUserFromProfile(
    profile: Record<string, unknown>,
    fallback: AuthUser
): AuthUser {
    const avatar =
        (profile.avatarUrl as string | undefined) ||
        (profile.avatar_url as string | undefined) ||
        fallback.avatarUrl;

    return {
        id: (profile.id as string) || fallback.id,
        email: (profile.email as string) || fallback.email,
        username: (profile.username as string) || (profile.name as string) || fallback.username,
        name: (profile.name as string) || (profile.username as string) || fallback.name,
        avatar_url: avatar,
        avatarUrl: avatar,
        role: (profile.role as "admin" | "moderator" | "user") || "user",
        isVerified: profile.isVerified === true || profile.isEmailVerified === true,
    };
}

export function extractAuthErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof Error && err.message) return err.message;
    if (err && typeof err === "object" && "message" in err && (err as { message: unknown }).message) {
        return String((err as { message: unknown }).message);
    }
    return fallback;
}
