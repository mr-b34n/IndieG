export type CommunityTabKey = "discover" | "trending" | "joined";

export interface CommunityMember {
    username: string;
    displayName: string;
    avatar?: string;
    role: "owner" | "admin" | "mod" | "member";
    joinedAt: string;
}

export interface CommunityData {
    id: string | number;
    name: string;
    slug?: string;
    logo: string;
    avatarUrl?: string;
    backdrop: string;
    bannerUrl?: string;
    category: string;
    description: string;
    members: number;
    membersCount?: number;
    onlineNow: number;
    onlineCount?: number;
    game?: string | { name: string; slug?: string; id?: string | number };
    gameSlug?: string;
    gameName?: string;
    gameId?: string;
    tags: string[];
    tag?: string;
    privacy?: string;
    joined: boolean;
    isJoined?: boolean;
    featured?: boolean;
    isLocked?: boolean;
    autoApprovePosts?: boolean;
    announcement?: string;
    isNsfw?: boolean;
    owner?: string;
    admins?: string[];
    mods?: string[];
    rules?: string | Array<{ id?: string; num?: string; title?: string; text?: string; description?: string } | string>;
    memberList?: CommunityMember[];
}

import type { GetCommunitiesParams } from "@/shared/api";

export interface CommunitiesState {
    communities: CommunityData[];
    joinedCommunityIds: string[];
    isLoading: boolean;
    error: string | null;
    fetchCommunities: (params?: GetCommunitiesParams) => Promise<void>;
    syncJoinedCommunities: (items: unknown) => void;
    mergeCommunities: (items: unknown, isJoinedList?: boolean) => void;
    toggleJoin: (id: string | number) => Promise<boolean>;
    toggleJoinCommunity: (id: string | number) => Promise<boolean>;
    getCommunityById: (id: string | number) => CommunityData | undefined;
    addCommunity: (community: CommunityData) => void;
    createCommunity?: (dto: { name: string; category?: string; description?: string; logo?: string; backdrop?: string; tags?: string[] }) => Promise<CommunityData | null>;
    updateCommunity: (id: string | number, data: Partial<CommunityData>) => void;
    deleteCommunity: (id: string | number) => void;
}
