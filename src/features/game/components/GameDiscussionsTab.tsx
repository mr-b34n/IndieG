import React from "react";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { ArrowClockwise, ArrowRight as faArrowRight, Plus as faPlus, Chats as faComments, WarningCircle } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { Post, type PostData } from "@/features/post";
import { type GameData } from "../types";

interface GameDiscussionsTabProps {
    game: GameData;
    posts: PostData[];
    communityId?: string | number | null;
    isLoading?: boolean;
    isError?: boolean;
    onRetry?: () => void;
    onCreatePost?: () => void;
    onViewCommunityFeed?: () => void;
}

export const GameDiscussionsTab: React.FC<GameDiscussionsTabProps> = ({
    game,
    posts,
    communityId,
    isLoading = false,
    isError = false,
    onRetry,
    onCreatePost,
    onViewCommunityFeed,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const targetCommId = communityId || game.communityId;

    const handleNewPostClick = () => {
        if (onCreatePost) {
            onCreatePost();
            return;
        }
        if (targetCommId) {
            navigate({ to: "/community/$communityId", params: { communityId: String(targetCommId) } });
        }
    };

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-text">
                        {t("game.communityDiscussionsTitle")}
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5">
                        {t("game.communityDiscussionsSub", { name: game.name })}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {(onCreatePost || targetCommId) && (
                        <button
                            type="button"
                            onClick={handleNewPostClick}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-primary text-white hover:bg-primary-hover transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                            <FontAwesomeIcon icon={faPlus} className="text-[11px]" />
                            <span>{t("game.createPost")}</span>
                        </button>
                    )}

                    {targetCommId && onViewCommunityFeed && (
                        <button
                            type="button"
                            onClick={onViewCommunityFeed}
                            className="text-xs font-semibold text-primary hover:text-primary-hover transition-colors inline-flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg hover:bg-surface/50"
                        >
                            <span>{t("game.communityHub")}</span>
                            <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
                        </button>
                    )}
                </div>
            </div>

            {/* Posts list */}
            {isLoading && posts.length === 0 ? (
                <div className="flex flex-col gap-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-32 rounded-xl bg-surface/30 animate-pulse border border-border/10" />
                    ))}
                </div>
            ) : isError && posts.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center justify-center gap-3 border border-dashed border-border/30 rounded-2xl bg-surface/10 p-6">
                    <WarningCircle className="w-8 h-8 text-rose-400" />
                    <p className="text-sm font-semibold text-text">{t("game.myGames.loadErrorTitle")}</p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface hover:bg-surface-hover text-xs font-semibold text-text border border-border/30 transition-colors cursor-pointer"
                        >
                            <ArrowClockwise className="w-3.5 h-3.5" />
                            <span>{t("game.myGames.retry")}</span>
                        </button>
                    )}
                </div>
            ) : posts.length > 0 ? (
                <div className="flex flex-col">
                    {posts.map((post, index) => (
                        <div key={post.id} className="flex flex-col">
                            {index > 0 && <div className="w-full h-px bg-divider-primary my-1" />}
                            <Post post={post} />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="py-16 text-center flex flex-col items-center justify-center gap-3 border border-dashed border-border/30 rounded-2xl bg-surface/10 p-6">
                    <div className="w-12 h-12 rounded-full bg-surface/50 border border-border/30 flex items-center justify-center text-text-muted text-lg">
                        <FontAwesomeIcon icon={faComments} />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-text">
                            {t("game.noDiscussionsTitle")}
                        </p>
                        <p className="text-xs text-text-muted max-w-sm mt-1">
                            {t("game.noDiscussionsDesc")}
                        </p>
                    </div>
                    {(onCreatePost || targetCommId) && (
                        <button
                            type="button"
                            onClick={handleNewPostClick}
                            className="mt-2 px-4 py-2 rounded-xl font-semibold bg-primary text-white hover:bg-primary-hover transition-all text-xs cursor-pointer inline-flex items-center gap-1.5 shadow-sm active:scale-98"
                        >
                            <FontAwesomeIcon icon={faPlus} />
                            <span>{t("game.postInCommunity")}</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
