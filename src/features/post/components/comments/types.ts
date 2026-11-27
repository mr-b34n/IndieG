export interface CommentData {
    id: string | number;
    postId?: string;
    authorId?: string;
    author: string;
    authorUsername?: string;
    authorAvatar: string;
    authorBio?: string;
    authorStatus?: string;
    content: string;
    timeAgo: string;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
    score?: number;
    upvotes?: number;
    downvotes?: number;
    likes: number;
    depth?: number;
    parentId?: string | null;
    image?: string;
    replies?: CommentData[];
    replyCount?: number;
    pinned?: boolean;
    userVote?: number | null;
}

export interface CommentSectionProps {
    postId: string;
}

export interface CommentItemProps {
    postId: string | number;
    comment: CommentData;
    isLoggedIn: boolean;
    isCommentsAllowed?: boolean;
    sortBy?: "top" | "newest";
    depth?: number;
    onAddReply: (parentId: string | number, text: string, image?: string) => void;
    onDeleteComment?: (commentId: string | number) => void;
    onEditComment?: (commentId: string | number, newContent: string) => void;
    onTogglePinComment?: (commentId: string | number) => void;
}
