import type { SquadDto, SquadStatus } from "@/shared/api/types";

export const SQUAD_REGIONS = ["ALL", "SEA", "VN", "ASIA", "NA", "EU"] as const;
export type SquadRegion = (typeof SQUAD_REGIONS)[number];

export interface GameCatalogEntry {
    slug: string;
    name: string;
    artworkUrl?: string | null;
    logoUrl?: string | null;
}

export interface SquadGameVisual {
    artworkUrl: string | null;
    gradientClass: string;
    accentClass: string;
    glowClass: string;
}

export interface GameRailItem {
    key: string;
    label: string;
    gameQuery: string;
    count: number;
    artworkUrl: string | null;
    accentClass: string;
    gradientClass: string;
}

export interface SlotTelemetry {
    mode: "pips" | "bar";
    filled: number;
    total: number;
    fillPercent: number;
    isFull: boolean;
    isClosed: boolean;
}

export interface SquadClientFilters {
    game?: string | null;
    status?: "" | SquadStatus;
    region?: string;
    query?: string;
}

interface GamePalette {
    gradientClass: string;
    accentClass: string;
    glowClass: string;
}

const GAME_PALETTES: readonly GamePalette[] = [
    {
        gradientClass: "from-[#12386b] via-[#0e2242] to-[#0a101d]",
        accentClass: "bg-sky-400",
        glowClass: "from-sky-400/30 via-blue-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#0e473f] via-[#0d2b29] to-[#0a1216]",
        accentClass: "bg-emerald-400",
        glowClass: "from-emerald-400/30 via-teal-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#571932] via-[#311323] to-[#110d16]",
        accentClass: "bg-rose-400",
        glowClass: "from-rose-400/30 via-pink-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#3d1f6e] via-[#241542] to-[#0f0d1c]",
        accentClass: "bg-violet-400",
        glowClass: "from-violet-400/35 via-purple-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#59370e] via-[#31200f] to-[#121014]",
        accentClass: "bg-amber-400",
        glowClass: "from-amber-400/30 via-orange-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#0c4259] via-[#0d2638] to-[#0a1018]",
        accentClass: "bg-cyan-400",
        glowClass: "from-cyan-400/30 via-sky-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#272f6e] via-[#191f47] to-[#0d0f1d]",
        accentClass: "bg-indigo-400",
        glowClass: "from-indigo-400/30 via-blue-600/10 to-transparent",
    },
    {
        gradientClass: "from-[#124538] via-[#0e2924] to-[#0a1114]",
        accentClass: "bg-teal-400",
        glowClass: "from-teal-400/30 via-emerald-600/10 to-transparent",
    },
];

export function normalizeGameKey(value: string): string {
    return value.trim().toLowerCase();
}

export function toGameSlug(name: string): string {
    return name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function hashString(input: string): number {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
        hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
    }
    return hash;
}

export function buildGameCatalogMap(games: readonly GameCatalogEntry[]): Map<string, GameCatalogEntry> {
    const map = new Map<string, GameCatalogEntry>();
    for (const game of games) {
        const slugKey = normalizeGameKey(game.slug);
        const nameKey = normalizeGameKey(game.name);
        if (slugKey) map.set(slugKey, game);
        if (nameKey) map.set(nameKey, game);
    }
    return map;
}

export function resolveSquadGameVisual(
    gameName: string,
    gameSlug: string | null | undefined,
    catalogMap: Map<string, GameCatalogEntry>
): SquadGameVisual {
    const slugKey = gameSlug ? normalizeGameKey(gameSlug) : "";
    const nameKey = normalizeGameKey(gameName);
    const derivedSlug = toGameSlug(gameName);

    const match =
        (slugKey ? catalogMap.get(slugKey) : undefined) ??
        catalogMap.get(nameKey) ??
        (derivedSlug ? catalogMap.get(derivedSlug) : undefined);

    const paletteIndex = hashString(slugKey || nameKey || "ludon") % GAME_PALETTES.length;
    const palette = GAME_PALETTES[paletteIndex];

    return {
        artworkUrl: match?.artworkUrl || match?.logoUrl || null,
        gradientClass: palette.gradientClass,
        accentClass: palette.accentClass,
        glowClass: palette.glowClass,
    };
}

export function extractGameRailItems(
    squads: readonly SquadDto[],
    catalogMap: Map<string, GameCatalogEntry>
): GameRailItem[] {
    const grouped = new Map<string, GameRailItem>();

    for (const squad of squads) {
        const key = normalizeGameKey(squad.gameSlug || squad.gameName);
        if (!key) continue;

        const existing = grouped.get(key);
        if (existing) {
            existing.count += 1;
            continue;
        }

        const visual = resolveSquadGameVisual(squad.gameName, squad.gameSlug, catalogMap);
        grouped.set(key, {
            key,
            label: squad.gameName.trim(),
            gameQuery: squad.gameSlug?.trim() || squad.gameName.trim(),
            count: 1,
            artworkUrl: visual.artworkUrl,
            accentClass: visual.accentClass,
            gradientClass: visual.gradientClass,
        });
    }

    return Array.from(grouped.values()).sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return a.label.localeCompare(b.label);
    });
}

export function buildSlotTelemetry(
    memberCount: number,
    maxMembers: number,
    status: SquadStatus
): SlotTelemetry {
    const total = Math.max(1, maxMembers);
    const filled = Math.max(0, Math.min(total, memberCount));
    const fillPercent = Math.min(100, Math.round((filled / total) * 100));

    return {
        mode: total <= 8 ? "pips" : "bar",
        filled,
        total,
        fillPercent,
        isFull: status === "full" || filled >= total,
        isClosed: status === "closed",
    };
}

export function filterSquadsClientSide(
    squads: readonly SquadDto[],
    filters: SquadClientFilters
): SquadDto[] {
    const gameNeedle = filters.game ? normalizeGameKey(filters.game) : "";
    const queryNeedle = filters.query ? filters.query.trim().toLowerCase() : "";
    const regionFilter = filters.region && filters.region !== "ALL" ? filters.region : "";
    const statusFilter = filters.status || "";

    return squads.filter((squad) => {
        if (gameNeedle) {
            const slugMatch = squad.gameSlug && normalizeGameKey(squad.gameSlug) === gameNeedle;
            const nameMatch = normalizeGameKey(squad.gameName) === gameNeedle;
            if (!slugMatch && !nameMatch) return false;
        }
        if (statusFilter && squad.status !== statusFilter) return false;
        if (regionFilter && squad.region !== regionFilter) return false;
        if (queryNeedle) {
            const haystack = `${squad.gameName} ${squad.title} ${squad.description ?? ""} ${squad.rankRequirement ?? ""}`.toLowerCase();
            if (!haystack.includes(queryNeedle)) return false;
        }
        return true;
    });
}

export function countActiveSecondaryFilters(filters: {
    status: "" | SquadStatus;
    region: string;
}): number {
    let count = 0;
    if (filters.status) count += 1;
    if (filters.region && filters.region !== "ALL") count += 1;
    return count;
}
