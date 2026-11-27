import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { PushPin as faThumbtack } from "@phosphor-icons/react";
import type { CommunityData } from "@/features/community/types";
import { CreatePostBox } from "@/features/feed/components/CreatePostBox";
import { CommunityHubFeed, type CommunityFeedPost } from "./CommunityHubFeed";
import { CommunityHubMembers } from "./CommunityHubMembers";
import { CommunityHubMediaView, type MediaItem } from "./CommunityHubMediaView";
import { CommunityHubEventsView } from "./CommunityHubEventsView";
import { CommunityHubAboutView } from "./CommunityHubAboutView";
import { CommunityHubPinned, type PinnedThreadItem } from "./CommunityHubPinned";
import type { ContributorItem, UpcomingEventTimelineItem } from "./CommunityHubRightRail";
import { CommunityManageOverview } from "./CommunityManageOverview";
import { CommunityManageModeration } from "./CommunityManageModeration";
import { CommunityManageReports } from "./CommunityManageReports";
import { CommunityManageMembers } from "./CommunityManageMembers";
import { CommunityManageRules } from "./CommunityManageRules";
import { CommunityManageSettings } from "./CommunityManageSettings";

interface CommunityViewContentProps {
    activeNav: string;
    community: CommunityData;
    displayMembersCount: number;
    userRole: "owner" | "admin" | "moderator" | "member";
    isUserJoined: boolean;
    isVi: boolean;
    resolvedGameSlug?: string;
    gameName?: string;
    contributorsData: ContributorItem[];
    mediaGalleryData: MediaItem[];
    upcomingEventsData: UpcomingEventTimelineItem[];
    pinnedFeedPosts: CommunityFeedPost[];
    pinnedThreadsData: PinnedThreadItem[];
    filteredFeedPosts: CommunityFeedPost[];
    activeFilter: string;
    sortMode: "hot" | "new" | "unanswered" | "top";
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    onNavigateNav: (navId: string) => void;
    onFilterChange: (filter: string) => void;
    onSortChange: (mode: "hot" | "new") => void;
    onOpenPost: (postId: string) => void;
    onLoadMore: () => void;
}

export function CommunityViewContent({
    activeNav,
    community,
    displayMembersCount,
    userRole,
    isUserJoined,
    isVi,
    resolvedGameSlug,
    gameName,
    contributorsData,
    mediaGalleryData,
    upcomingEventsData,
    pinnedFeedPosts,
    pinnedThreadsData,
    filteredFeedPosts,
    activeFilter,
    sortMode,
    hasNextPage,
    isFetchingNextPage,
    onNavigateNav,
    onFilterChange,
    onSortChange,
    onOpenPost,
    onLoadMore,
}: CommunityViewContentProps) {
    if (activeNav === "manage-overview") {
        return (
            <CommunityManageOverview
                communityId={String(community.id)}
                communityName={community.name}
                totalMembers={community.members}
                userRole={userRole}
                isVi={isVi}
                onNavigate={onNavigateNav}
            />
        );
    }

    if (activeNav === "manage-moderation") {
        return (
            <CommunityManageModeration
                communityId={String(community.id)}
                communityName={community.name}
                initialTab="reports"
                userRole={userRole}
                isVi={isVi}
                onNavigateRules={() => onNavigateNav("manage-rules")}
            />
        );
    }

    if (activeNav === "manage-reports") {
        return (
            <CommunityManageReports
                communityId={String(community.id)}
                communityName={community.name}
                userRole={userRole}
                isVi={isVi}
                onNavigateRules={() => onNavigateNav("manage-rules")}
            />
        );
    }

    if (activeNav === "manage-members") {
        return (
            <CommunityManageMembers
                communityId={String(community.id)}
                communityName={community.name}
                userRole={userRole}
                isVi={isVi}
            />
        );
    }

    if (activeNav === "manage-rules") {
        return (
            <CommunityManageRules
                communityId={String(community.id)}
                communityName={community.name}
                initialRules={Array.isArray(community.rules) ? JSON.stringify(community.rules) : community.rules}
                isVi={isVi}
            />
        );
    }

    if (activeNav === "manage-settings") {
        return (
            <CommunityManageSettings
                communityId={String(community.id)}
                communityName={community.name}
                communityDescription={community.description}
                communitySlug={String(community.slug || community.id)}
                communityTags={community.tags}
                communityPrivacy={community.privacy}
                communityLogo={community.logo}
                communityBackdrop={community.backdrop}
                membersCount={displayMembersCount}
                gameName={gameName || community.gameName}
                userRole={userRole}
                isVi={isVi}
                onNavigateRules={() => onNavigateNav("manage-rules")}
            />
        );
    }

    if (activeNav === "members") {
        return (
            <CommunityHubMembers
                communityId={String(community.id)}
                communityName={community.name}
                contributors={contributorsData}
                isVi={isVi}
            />
        );
    }

    if (activeNav === "media") {
        return (
            <CommunityHubMediaView
                communityName={community.name}
                mediaItems={mediaGalleryData}
                isVi={isVi}
            />
        );
    }

    if (activeNav === "events") {
        return (
            <CommunityHubEventsView
                communityName={community.name}
                events={upcomingEventsData}
                isVi={isVi}
            />
        );
    }

    if (activeNav === "pinned") {
        return (
            <div className="w-full flex flex-col gap-4">
                {pinnedFeedPosts.length > 0 ? (
                    <CommunityHubPinned pinnedThreads={pinnedThreadsData} onThreadClick={onOpenPost} isVi={isVi} />
                ) : (
                    <div className="py-14 text-center text-xs text-text-muted font-mono bg-surface-inner/30 rounded-[6px] border border-dashed border-divider-primary/50 flex flex-col items-center justify-center gap-2">
                        <FontAwesomeIcon icon={faThumbtack} className="text-2xl text-text-faint rotate-45 mb-1" />
                        <p className="font-semibold text-text">
                            {isVi ? "Chưa có bài viết nào được ghim" : "No pinned posts yet"}
                        </p>
                        <p className="text-[11px] text-text-faint">
                            {isVi
                                ? "Các bài viết quan trọng sẽ xuất hiện tại đây khi được ghim."
                                : "Important posts will appear here when pinned."}
                        </p>
                    </div>
                )}
            </div>
        );
    }

    if (activeNav === "rules" || activeNav === "about" || activeNav === "wiki" || activeNav === "links") {
        return (
            <CommunityHubAboutView
                viewType={activeNav}
                communityName={community.name}
                description={community.description}
                customRules={Array.isArray(community.rules) ? JSON.stringify(community.rules) : community.rules}
                isVi={isVi}
                gameSlug={resolvedGameSlug}
                gameName={gameName || community.gameName}
            />
        );
    }

    return (
        <>
            {isUserJoined && (activeNav === "home" || activeNav === "discussions") && (
                <div className="w-full mb-1">
                    <CreatePostBox defaultCommunityId={community.id} hideCommunity />
                </div>
            )}
            <CommunityHubFeed
                posts={filteredFeedPosts}
                activeFilter={activeFilter}
                onFilterChange={onFilterChange}
                sortMode={sortMode}
                onSortChange={onSortChange}
                onPostClick={onOpenPost}
                communityId={String(community.id)}
                communityName={community.name}
                isVi={isVi}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                onLoadMore={onLoadMore}
            />
        </>
    );
}
