import type { PostDto } from "@/shared/api";
import type { CommunityFeedPost, PostType } from "./CommunityHubFeed";

export function mapPostDtoToCommunityFeedPost(dto: PostDto): CommunityFeedPost {
    const matchedTag = dto.tags
        ?.map((t) => t.toLowerCase())
        .find((t) => ["guide", "question", "showcase", "poll", "event"].includes(t));
    const rawType = (matchedTag || "discussion") as PostType;
    const upvotes = dto.upvotes ?? dto.likes ?? 0;
    const downvotes = dto.downvotes ?? 0;

    const authorName =
        dto.user?.name ||
        dto.user?.displayName ||
        dto.user?.username ||
        (dto.authorId ? `User_${dto.authorId.slice(0, 5)}` : "Thành viên");
    const authorHandle = dto.user?.username
        ? `@${dto.user.username}`
        : dto.user?.name
          ? `@${dto.user.name}`
          : dto.authorId
            ? `@user_${dto.authorId.slice(0, 5)}`
            : "@member";
    const authorAvatar = dto.user?.avatar || dto.user?.avatarUrl || "";

    return {
        id: String(dto.id),
        type: rawType,
        title: dto.title || "Bài viết",
        content: dto.content || "",
        authorName,
        authorHandle,
        authorAvatar,
        authorRank: "Member",
        isPinned: !!dto.pinned,
        createdAt: dto.createdAt ? new Date(dto.createdAt).toLocaleDateString("vi-VN") : "Vừa xong",
        repliesCount: dto.commentsCount ?? 0,
        viewsCount: 1,
        likesCount: upvotes,
        upvotes,
        downvotes,
        score: dto.score ?? upvotes - downvotes,
        repostsCount: 0,
        isLiked: dto.currentUserVoteType === 1,
        currentUserVoteType: typeof dto.currentUserVoteType === "number" ? dto.currentUserVoteType : 0,
        images: dto.images && dto.images.length > 0 ? dto.images : undefined,
        tags: dto.tags || [],
        isSpoiler: (dto as unknown as { isSpoiler?: boolean }).isSpoiler || dto.tags?.includes("spoiler"),
        isNsfw: (dto as unknown as { isNsfw?: boolean }).isNsfw || dto.tags?.includes("nsfw"),
    };
}
