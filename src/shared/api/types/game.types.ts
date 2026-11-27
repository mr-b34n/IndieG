// -------------------------------------------------------------
// Games Types (/games/*)
// -------------------------------------------------------------
export interface GameDto {
    appid: number;
    slug?: string;
    name: string;
    communityId?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export interface PlatformGameInfoDto {
    exists: boolean;
    slug: string | null;
    communityId: string | null;
}

export interface UnifiedGameDetailDto {
    appid: number;
    name: string;
    type?: string;
    shortDescription?: string;
    aboutTheGame?: string;
    headerImage?: string;
    capsuleImage?: string;
    background?: string;
    backgroundRaw?: string;
    screenshots?: { id: number; thumbnail: string; full: string }[];
    developers?: string[];
    publishers?: string[];
    genres?: { id: string; description: string }[];
    categories?: { id: number; description: string }[];
    releaseDate?: { comingSoon: boolean; date: string } | null;
    platforms?: { windows: boolean; mac: boolean; linux: boolean } | null;
    isFree?: boolean;
    metacritic?: { score: number; url: string } | null;
    recommendations?: { total: number } | null;
    achievements?: { total: number } | null;
    platform?: PlatformGameInfoDto;
    steamAvailable?: boolean;
    [key: string]: unknown;
}

export interface SteamSearchResultDto {
    appid: number;
    name: string;
    icon?: string;
    logo?: string;
    thumbnail?: string;
    platform?: PlatformGameInfoDto;
    [key: string]: unknown;
}

export interface ExternalGameDataDto {
    appid: number;
    name?: string;
    headerImage?: string;
    description?: string;
    genres?: string[];
    developers?: string[];
    publishers?: string[];
    releaseDate?: string;
    priceOverview?: {
        currency?: string;
        initial?: number;
        final?: number;
        discountPercent?: number;
    };
    [key: string]: unknown;
}

export interface CreateGameDto {
    appid: number;
    slug?: string;
    name: string;
    communityId?: string;
}

export interface UpdateGameDto {
    slug?: string;
    name?: string;
    communityId?: string;
}

export interface GetGamesParams {
    search?: string;
    communityId?: string;
    page?: number;
    limit?: number;
}

// -------------------------------------------------------------
// Game Patch Notes Types (/games/{appid}/patch-notes/*)
// -------------------------------------------------------------
export type PatchNoteType = "major" | "patch" | "hotfix" | "event";

export interface GamePatchNoteDto {
    id: string;
    appid: number;
    version?: string;
    title?: string;
    titleVi?: string;
    summary?: string;
    summaryVi?: string;
    type?: PatchNoteType;
    postId?: number;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export interface CreateGamePatchNoteDto {
    version?: string;
    title?: string;
    titleVi?: string;
    summary?: string;
    summaryVi?: string;
    type?: PatchNoteType;
    postId?: number;
}

export interface SteamSyncResponse {
    success?: boolean;
    message?: string;
    game?: GameDto;
}

export interface UpdateGamePatchNoteDto {
    version?: string;
    title?: string;
    titleVi?: string;
    summary?: string;
    summaryVi?: string;
    type?: PatchNoteType;
    postId?: number;
}

export interface GetGamePatchNotesParams {
    type?: PatchNoteType;
    page?: number;
    limit?: number;
}

// -------------------------------------------------------------
// Library Games DTOs
// -------------------------------------------------------------
export interface LibraryGameDto {
    id: string;
    userId: string;
    gameAppid?: string;
    name: string;
    logo?: string;
    hours?: number;
    achievements?: number;
    totalAchievements?: number;
    lastPlayed?: string;
    keyStat?: string;
    rank?: string;
    mvpCount?: string;
    kdRatio?: string;
    tagColor?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateLibraryGameDto {
    gameAppid?: string;
    name: string;
    logo?: string;
    hours?: number;
    achievements?: number;
    totalAchievements?: number;
    lastPlayed?: string;
    keyStat?: string;
    rank?: string;
    mvpCount?: string;
    kdRatio?: string;
    tagColor?: string;
}

export type UpdateLibraryGameDto = Partial<CreateLibraryGameDto>;
