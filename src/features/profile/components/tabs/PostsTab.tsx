import { useEffect } from "react";
import { AppIcon } from "@/shared/components/ui/Icon";
import { ChatCircle } from "@phosphor-icons/react";
import { Post, useFeedNavigationStore, type PostData } from "@/features/post";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

interface PostsTabProps {
    posts: PostData[];
    isLoading?: boolean;
    t: TranslateFn;
}

export const PostsTab = ({ posts, isLoading = false, t }: PostsTabProps) => {
    const registerPostIds = useFeedNavigationStore((state) => state.registerPostIds);

    useEffect(() => {
        if (posts.length > 0) {
            registerPostIds(posts.map((p) => p.id));
        }
    }, [posts, registerPostIds]);

    if (isLoading) {
        return (
            <div className="flex flex-col gap-4 animate-fade-in">
                {[1, 2].map((i) => (
                    <div key={i} className="bg-surface rounded-2xl p-5 flex flex-col gap-3.5">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full skeleton-fb" />
                            <div className="flex flex-col gap-1.5">
                                <div className="h-3.5 w-32 rounded-lg skeleton-fb" />
                                <div className="h-3 w-20 rounded-lg skeleton-fb" />
                            </div>
                        </div>
                        <div className="h-4 w-full rounded-lg skeleton-fb" />
                        <div className="h-4 w-4/5 rounded-lg skeleton-fb" />
                    </div>
                ))}
            </div>
        );
    }

    if (posts.length === 0) {
        return (
            <div className="bg-surface rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3 animate-fade-in">
                <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center text-2xl">
                    <AppIcon icon={ChatCircle} />
                </div>
                <h4 className="text-base font-bold text-text">{t("profile.emptyPosts")}</h4>
                <p className="text-xs text-text-muted max-w-sm leading-relaxed">
                    {t("profile.createFirstPost")}
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4 animate-fade-in">
            {posts.map((post) => (
                <Post key={post.id} post={post} />
            ))}
        </div>
    );
};
