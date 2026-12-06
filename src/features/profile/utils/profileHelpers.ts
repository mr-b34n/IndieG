import type { ProfileStatus, ProfileTab } from "../types";

const COVER_GRADIENTS = [
    "from-sky-950 via-blue-950 to-slate-950",
    "from-indigo-950 via-violet-950 to-slate-950",
    "from-emerald-950 via-teal-950 to-slate-950",
    "from-rose-950 via-red-950 to-slate-950",
    "from-cyan-950 via-sky-950 to-slate-950",
    "from-amber-950 via-orange-950 to-slate-950",
] as const;

export function getProfileCoverGradient(seed?: string | null): string {
    const normalized = (seed || "ludon").trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < normalized.length; i++) {
        hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
    }
    return COVER_GRADIENTS[hash % COVER_GRADIENTS.length];
}

export function getStatusDotClass(status?: ProfileStatus | string | null): string {
    switch (status) {
        case "online":
            return "bg-success-500";
        case "in-game":
            return "bg-primary";
        default:
            return "bg-text-faint";
    }
}

export function getDisplayNameError(rawName: string): "empty" | "too_short" | "too_long" | "invalid_chars" | null {
    const trimmed = rawName.trim();
    if (!trimmed) return "empty";
    if (trimmed.length < 3) return "too_short";
    if (trimmed.length > 30) return "too_long";
    if (!/^[a-zA-Z0-9 ]+$/.test(trimmed)) return "invalid_chars";
    return null;
}

export interface ProfileQuickStat {
    id: ProfileTab;
    labelKey: string;
    defaultLabel: string;
    value: number;
}

export function buildProfileStats(counts: {
    postsCount: number;
    friendsCount: number;
    gamesCount: number;
    communitiesCount: number;
}): ProfileQuickStat[] {
    return [
        {
            id: "posts",
            labelKey: "profile.tabs.posts",
            defaultLabel: "Bài viết",
            value: Math.max(0, counts.postsCount),
        },
        {
            id: "friends",
            labelKey: "profile.friendsWidgetTitle",
            defaultLabel: "Bạn bè",
            value: Math.max(0, counts.friendsCount),
        },
        {
            id: "games",
            labelKey: "profile.tabs.library",
            defaultLabel: "Game",
            value: Math.max(0, counts.gamesCount),
        },
        {
            id: "communities",
            labelKey: "profile.tabs.communities",
            defaultLabel: "Cộng đồng",
            value: Math.max(0, counts.communitiesCount),
        },
    ];
}
