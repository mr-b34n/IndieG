import { useEffect, useState } from "react";
import { profilesApi } from "@/shared/api";
import type { UserProfileDto } from "@/shared/api/types";

export interface MentionCandidate {
    id: string;
    username: string;
    name: string;
    avatarUrl?: string;
}

const candidateCache = new Map<string, { items: MentionCandidate[]; ts: number }>();
const CACHE_TTL_MS = 60_000;

function mapProfileToCandidate(p: UserProfileDto): MentionCandidate | null {
    const username = (p.username || "").trim().replace(/^@+/, "");
    if (!username) return null;
    return {
        id: p.id,
        username,
        name: p.name || p.displayName || username,
        avatarUrl: p.avatarUrl || p.avatar || p.customAvatar || undefined,
    };
}

export function useMentionCandidates(query: string | null) {
    const [fetchResult, setFetchResult] = useState<{ query: string; items: MentionCandidate[] } | null>(null);

    const normalized = query !== null ? query.trim().toLowerCase() : null;

    useEffect(() => {
        if (normalized === null) {
            return;
        }

        let cancelled = false;
        const cached = candidateCache.get(normalized);
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
            void Promise.resolve().then(() => {
                if (!cancelled) {
                    setFetchResult({ query: normalized, items: cached.items });
                }
            });
            return () => {
                cancelled = true;
            };
        }

        const timer = window.setTimeout(async () => {
            try {
                const rawList =
                    normalized.length > 0
                        ? await profilesApi.search(normalized, 1, 6)
                        : await profilesApi.getAll({ page: 1, limit: 6 });

                if (cancelled) return;
                const mapped = (Array.isArray(rawList) ? rawList : [])
                    .map(mapProfileToCandidate)
                    .filter((item): item is MentionCandidate => item !== null)
                    .slice(0, 6);

                candidateCache.set(normalized, { items: mapped, ts: Date.now() });
                setFetchResult({ query: normalized, items: mapped });
            } catch {
                if (!cancelled) setFetchResult({ query: normalized, items: [] });
            }
        }, normalized.length > 0 ? 180 : 60);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [normalized]);

    if (normalized === null) {
        return { candidates: [] as MentionCandidate[], loading: false };
    }
    const isResolved = fetchResult?.query === normalized;
    return {
        candidates: isResolved ? fetchResult.items : [],
        loading: !isResolved,
    };
}
