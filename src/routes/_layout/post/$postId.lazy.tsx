import { createLazyFileRoute, useCanGoBack, useNavigate, useRouter, Link } from '@tanstack/react-router';
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { CircleNotch as faSpinner, ArrowLeft as faArrowLeft } from "@phosphor-icons/react";
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { CommentSection, Post, usePostsStore, useFeedNavigationStore } from '@/features/post';
import { usePostDetailQuery } from '@/shared/api/useQueries';
import { mapPostDtoToPostData } from '@/shared/api';
import { useCallback, useEffect, useMemo } from 'react';
import { useRegisterOverlay } from '@/shared/utils/overlayManager';
import { useTranslation } from '@/shared/hooks/useTranslate';

export const Route = createLazyFileRoute('/_layout/post/$postId')({
    component: PostDetail,
});

function PostDetail() {
    const { t } = useTranslation();

    const { postId } = Route.useParams();
    const navigate = useNavigate();
    const router = useRouter();
    const canGoBack = useCanGoBack();

    const { data: postDto, isLoading: isQueryLoading, error: postError } = usePostDetailQuery(postId);

    const localPost = usePostsStore((state) => state.getPostById(postId));
    const postOverride = usePostsStore((state) => state.overrides[String(postId)]);
    const addPost = usePostsStore((state) => state.addPost);

    useEffect(() => {
        if (postDto) {
            addPost(mapPostDtoToPostData(postDto));
        }
    }, [postDto, addPost]);

    const post = useMemo(() => {
        if (postDto) {
            const mapped = mapPostDtoToPostData(postDto);
            return postOverride ? { ...mapped, ...postOverride } : mapped;
        }
        return localPost ?? null;
    }, [postDto, postOverride, localPost]);

    const postPageTitle = useMemo(() => {
        if (!post) return null;
        if (post.title && post.title.trim()) return post.title.trim();
        if (post.content && post.content.trim()) {
            const clean = post.content.trim().replace(/\s+/g, ' ');
            return clean.length > 50 ? `${clean.slice(0, 50)}...` : clean;
        }
        const authorName = typeof post.author === "string"
            ? post.author
            : (post.author?.name || post.author?.username);
        if (authorName) return `${t('post.postBy', { defaultValue: 'Bài viết của' })} ${authorName}`;
        return t('post.post', { defaultValue: 'Bài viết' });
    }, [post, t]);

    useDocumentTitle(postPageTitle);

    const handleGoBack = useCallback(() => {
        if (postId) {
            sessionStorage.setItem('returning_from_post_id', String(postId));
        }
        if (canGoBack) {
            router.history.back();
        } else {
            navigate({ to: '/' });
        }
    }, [postId, canGoBack, router, navigate]);

    useEffect(() => {
        useFeedNavigationStore.getState().setFocusedPostId(postId);
        return () => {
            const current = useFeedNavigationStore.getState().focusedPostId;
            if (String(current) === String(postId)) {
                useFeedNavigationStore.getState().setFocusedPostId(null);
            }
        };
    }, [postId]);

    useRegisterOverlay({
        id: `post-detail-${postId}`,
        isOpen: true,
        onClose: handleGoBack,
        priority: 5,
    });

    const handlePostDeleted = useCallback(() => {
        navigate({ to: '/' });
    }, [navigate]);

    if (isQueryLoading && !post) {
        return (
            <div className="flex flex-col items-center justify-center w-full min-h-[60vh] text-text">
                <FontAwesomeIcon icon={faSpinner} spin className="text-3xl text-primary mb-3" />
                <p className="text-text-muted text-sm">{t('post.loading', { defaultValue: 'Đang tải bài viết...' })}</p>
            </div>
        );
    }

    if (!post) {
        const isForbidden = (postError as { status?: number } | null)?.status === 403;
        return (
            <div className="flex flex-col items-center justify-center w-full min-h-[60vh] bg-bg text-text px-4 text-center">
                <p className="text-lg font-semibold mb-2">
                    {isForbidden ? t('post.privateDenied') : t('post.notFound', { defaultValue: 'Không tìm thấy bài viết' })}
                </p>
                <Link to="/" className="text-primary hover:underline text-sm font-medium">
                    {t('common.home', { defaultValue: 'Trang chủ' })}
                </Link>
            </div>
        );
    }

    return (
        <main className="flex-1 min-w-0">
            <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 pb-12 animate-fade-in">
                <div className="w-full flex items-center gap-3 mb-1 px-1">
                    <button
                        type="button"
                        onClick={handleGoBack}
                        className="
                            w-9 h-9 flex items-center justify-center rounded-lg
                            bg-surface hover:bg-surface-hover text-text-muted hover:text-text
                            border border-border/60 transition-colors cursor-pointer shadow-xs
                        "
                        title={t('common.back', { defaultValue: 'Quay lại' })}
                        aria-label={t('common.back', { defaultValue: 'Quay lại' })}
                    >
                        <FontAwesomeIcon icon={faArrowLeft} className="text-sm" />
                    </button>
                    <span className="text-sm font-bold text-text-muted tracking-wide uppercase">
                        {t('post.post', { defaultValue: 'Bài viết' })}
                    </span>
                </div>

                <div className="w-full">
                    <Post
                        post={post}
                        isDetailView
                        onDelete={handlePostDeleted}
                    />
                </div>

                <CommentSection postId={postId} />
            </div>
        </main>
    );
}
