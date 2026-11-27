import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { useHotkeys } from "@/shared/hooks/useHotkeys";
import { useAuthStore } from "@/features/auth";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { usePostsStore, getCurrentAuthor } from "@/features/post";
import { AppIcon as FontAwesomeIcon } from "@/shared/components/ui/Icon";
import { CheckCircle as faCheckCircle, CircleNotch as faSpinner, Warning as faExclamationTriangle } from "@phosphor-icons/react";

import { ImageCropperModal } from "./ImageCropperModal";
import { ProfileHero } from "./ProfileHero";
import { ProfileTabBar } from "./ProfileTabBar";

import {
    DEFAULT_COVER,
    COMMUNITY_REPUTATIONS, RECENT_ACTIVITIES, getBadgeCatalogue,
} from "../constants";
import type { ProfileTab, ProfileIdentity } from "../types";
import { useProfileIdentity } from "../hooks/useProfileIdentity";
import { useProfileFriendships } from "../hooks/useProfileFriendships";
import { useProfileGuestbookAndLibrary } from "../hooks/useProfileGuestbookAndLibrary";
import { OverviewTab } from "./tabs/OverviewTab";
import { GamesTab } from "./tabs/GamesTab";
import { CommunitiesTab } from "./tabs/CommunitiesTab";
import { PostsTab } from "./tabs/PostsTab";
import { FriendsTab } from "./tabs/FriendsTab";
import { AchievementsTab } from "./tabs/AchievementsTab";
import { GuestbookTab } from "./tabs/GuestbookTab";
import { BadgeSelectorModal } from "./BadgeSelectorModal";
import { BookmarkList } from "@/features/bookmark";
import { useQueryClient } from "@tanstack/react-query";
import {
    useMyProfileQuery,
    useUserProfileQuery,
    useUpdateProfileMutation,
    usePostsQuery,
    useCommunitiesQuery,
} from "@/shared/api/useQueries";
import type { UpdateProfileDto, CommunityDto } from "@/shared/api/types";
import { extractPostList, extractCommunityList, extractUserProfile, mapPostDtoToPostData } from "@/shared/api";
import type { PostData } from "@/features/post";
import { uploadImageToR2 } from "@/shared/services/upload-service";

function dataUrlToFile(dataUrl: string, filename: string): File {
    const arr = dataUrl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

interface UserProfileProps {
    userId: string;
}

export const UserProfile = ({ userId }: UserProfileProps) => {
    const { t, language } = useTranslation();
    const user = useAuthStore((state) => state.user);
    const updateUser = useAuthStore((state) => state.updateUser);
    const customAvatar = useAuthStore((state) => state.customAvatar);
    const setCustomAvatar = useAuthStore((state) => state.setCustomAvatar);
    const isLoggedIn = !!user;
    const currentAuthor = getCurrentAuthor();

    const isOwnProfile = Boolean(
        isLoggedIn &&
        (!userId || userId === "me" || userId === user?.id ||
        (user?.username && (userId === `@${user.username}` || userId === user.username)))
    );

    // TanStack Query hooks for profile data
    const cleanUsername = userId?.replace(/^@/, "");
    const { data: rawMyProfileData, isLoading: isMyProfileLoading } = useMyProfileQuery(
        isOwnProfile && isLoggedIn
    );
    const { data: rawOtherUserProfileData, isLoading: isOtherProfileLoading } = useUserProfileQuery(!isOwnProfile && !!cleanUsername && cleanUsername !== "me" ? cleanUsername : "");
    const myProfileData = useMemo(() => extractUserProfile(rawMyProfileData), [rawMyProfileData]);
    const otherUserProfileData = useMemo(() => extractUserProfile(rawOtherUserProfileData), [rawOtherUserProfileData]);
    const updateProfileMutation = useUpdateProfileMutation();

    useEffect(() => {
        if (!isOwnProfile || !myProfileData) return;
        const currentUser = useAuthStore.getState().user;
        if (!currentUser) return;

        const isMatchingUser =
            !currentUser.id || !myProfileData.id ||
            currentUser.id === myProfileData.id ||
            (currentUser.username && myProfileData.username && currentUser.username === myProfileData.username);

        if (!isMatchingUser) return;

        const nextName = myProfileData.name || myProfileData.username;
        const nextUsername = myProfileData.username;
        const nextAvatar = myProfileData.avatarUrl || undefined;
        const nextVerified = myProfileData.isVerified === true || (myProfileData as { isEmailVerified?: boolean }).isEmailVerified === true;

        const needsUpdate =
            (myProfileData.id && currentUser.id !== myProfileData.id) ||
            (nextName && currentUser.name !== nextName) ||
            (nextUsername && currentUser.username !== nextUsername) ||
            (nextAvatar && (currentUser.avatarUrl !== nextAvatar || currentUser.avatar_url !== nextAvatar)) ||
            (currentUser.isVerified !== nextVerified);

        if (!needsUpdate) return;

        updateUser({
            id: myProfileData.id,
            name: nextName,
            username: nextUsername,
            avatarUrl: nextAvatar,
            avatar_url: nextAvatar,
            isVerified: nextVerified,
        });
    }, [isOwnProfile, myProfileData, updateUser]);

    const queryClient = useQueryClient();
    const [uploadFeedback, setUploadFeedback] = useState<{ type: 'loading' | 'success' | 'error'; message: string } | null>(null);

    const handleUploadAvatar = async (file: File) => {
        setUploadFeedback({ type: 'loading', message: t("profile.uploading") });
        try {
            const result = await uploadImageToR2({ file, type: 'avatar' });
            const newUrl = result.avatarUrl || (result.url as string) || (result.imageUrl as string);
            if (newUrl) {
                setIdentity((prev: ProfileIdentity) => ({ ...prev, avatarUrl: newUrl }));
                updateUser({ avatarUrl: newUrl });
                setCustomAvatar(newUrl);
            }
            queryClient.invalidateQueries({ queryKey: ["user-profile"] });
            queryClient.invalidateQueries({ queryKey: ["my-profile"] });
            queryClient.invalidateQueries({ queryKey: ["profiles"] });
            setUploadFeedback({ type: 'success', message: t("profile.uploadSuccess") });
            setTimeout(() => setUploadFeedback(null), 3500);
        } catch {
            setUploadFeedback({ type: 'error', message: t("profile.uploadFailed") });
            setTimeout(() => setUploadFeedback(null), 6000);
        }
    };

    const handleUploadCover = async (file: File) => {
        setUploadFeedback({ type: 'loading', message: t("profile.uploading") });
        try {
            const result = await uploadImageToR2({ file, type: 'cover' });
            const newUrl = result.coverUrl || (result.url as string) || (result.imageUrl as string);
            if (newUrl) {
                setIdentity((prev: ProfileIdentity) => ({ ...prev, coverUrl: newUrl }));
                setCustomBg(newUrl);
            }
            queryClient.invalidateQueries({ queryKey: ["user-profile"] });
            queryClient.invalidateQueries({ queryKey: ["my-profile"] });
            queryClient.invalidateQueries({ queryKey: ["profiles"] });
            setUploadFeedback({ type: 'success', message: t("profile.uploadSuccess") });
            setTimeout(() => setUploadFeedback(null), 3500);
        } catch {
            setUploadFeedback({ type: 'error', message: t("profile.uploadFailed") });
            setTimeout(() => setUploadFeedback(null), 6000);
        }
    };

    const handleSelectAvatarFile = (file: File) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setRawAvatarSrc(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleSaveCroppedAvatar = async (croppedDataUrl: string, croppedFile?: File) => {
        setRawAvatarSrc(null);
        setCustomAvatar(croppedDataUrl);
        setIdentity((prev: ProfileIdentity) => ({ ...prev, avatarUrl: croppedDataUrl }));

        const fileToUpload = croppedFile || dataUrlToFile(croppedDataUrl, "avatar.jpg");
        await handleUploadAvatar(fileToUpload);
    };

    const handleSelectCoverFile = (file: File) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setRawCoverSrc(reader.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleSaveCroppedCover = async (croppedDataUrl: string, croppedFile?: File) => {
        setRawCoverSrc(null);
        setCustomBg(croppedDataUrl);
        setIdentity((prev: ProfileIdentity) => ({ ...prev, coverUrl: croppedDataUrl }));

        const fileToUpload = croppedFile || dataUrlToFile(croppedDataUrl, "cover.jpg");
        await handleUploadCover(fileToUpload);
    };

    const showBookmarks = isOwnProfile && isLoggedIn;

    const isMatchingMyProfile = Boolean(
        myProfileData && user && (
            !user.id || !myProfileData.id ||
            user.id === myProfileData.id ||
            (user.username && myProfileData.username && user.username === myProfileData.username)
        )
    );
    const remoteProfile = isOwnProfile ? (isMatchingMyProfile ? myProfileData : null) : otherUserProfileData;
    const { identity, setIdentity } = useProfileIdentity({ userId, isOwnProfile, currentAuthor, remoteProfile });

    const profilePageTitle = useMemo(() => {
        if (identity.name && identity.name.trim()) return identity.name.trim();
        if (identity.handle && identity.handle.trim()) return identity.handle.trim();
        return isOwnProfile
            ? t('common.viewProfile', { defaultValue: 'Trang cá nhân' })
            : t('common.profile', { defaultValue: 'Hồ sơ người dùng' });
    }, [identity.name, identity.handle, isOwnProfile, t]);

    useDocumentTitle(profilePageTitle);

    const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
    const [warnCustomizeToast, setWarnCustomizeToast] = useState(false);
    const [rawAvatarSrc, setRawAvatarSrc] = useState<string | null>(null);
    const [rawCoverSrc, setRawCoverSrc] = useState<string | null>(null);
    const [customBg, setCustomBg] = useState<string>(DEFAULT_COVER);
    const [isBadgeSelectorOpen, setIsBadgeSelectorOpen] = useState(false);
    const [selectedBadgeId, setSelectedBadgeId] = useState<string>("founder");
    const badges = useMemo(() => getBadgeCatalogue(t), [t]);
    const equippedBadge = useMemo(() => badges.find((b) => b.id === selectedBadgeId) || badges[0], [badges, selectedBadgeId]);
    const profileLocation = "";

    const effectiveCover = identity.coverUrl || customBg;

    const isLoading = (isOwnProfile && isMyProfileLoading) || (!isOwnProfile && isOtherProfileLoading);
    const isError = userId === "error" || userId === "not-found";

    // Computer specs / gear data loaded exclusively from API (remoteProfile)
    const remoteGear = useMemo(() => {
        const unwrapped = (extractUserProfile(remoteProfile) || remoteProfile) as unknown as Record<string, unknown> | null;
        const raw = unwrapped?.specs || unwrapped?.gear || unwrapped?.hardware;
        return (raw && typeof raw === "object") ? (raw as Record<string, string>) : {};
    }, [remoteProfile]);

    const [customGear, setCustomGear] = useState<Record<string, string> | null>(null);
    const gearData = customGear ?? remoteGear;

    const handleGearChange = (key: string, val: string) => {
        setCustomGear((prev) => ({ ...(prev ?? remoteGear), [key]: val }));
    };

    // Hidden sections configuration for customize mode
    const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>(() => {
        try {
            const saved = localStorage.getItem(`profile_hidden_sections_${userId || "me"}`);
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    const [isCustomizeMode, setIsCustomizeMode] = useState(false);
    const [snapshotIdentity, setSnapshotIdentity] = useState<ProfileIdentity | null>(null);
    const [snapshotGear, setSnapshotGear] = useState<Record<string, string> | null>(null);
    const [snapshotHiddenSections, setSnapshotHiddenSections] = useState<Record<string, boolean> | null>(null);

    const handleStartEditMode = () => {
        setSnapshotIdentity({ ...identity });
        setSnapshotGear({ ...gearData });
        setSnapshotHiddenSections({ ...hiddenSections });
        setIsCustomizeMode(true);
        setActiveTab("overview");
    };

    const handleSaveEdit = () => {
        try {
            localStorage.setItem(`profile_hidden_sections_${userId || "me"}`, JSON.stringify(hiddenSections));
        } catch {
            // Ignore storage error
        }
        if (isOwnProfile) {
            const payload: UpdateProfileDto = {};

            const trimmedBio = identity.bio !== undefined ? identity.bio.trim() : undefined;
            const originalBio = snapshotIdentity?.bio !== undefined
                ? snapshotIdentity.bio.trim()
                : (typeof remoteProfile?.bio === "string" ? remoteProfile.bio : "").trim();

            if (trimmedBio !== undefined && trimmedBio !== originalBio) {
                if ((trimmedBio.startsWith("{") && trimmedBio.endsWith("}")) || (trimmedBio.startsWith("[") && trimmedBio.endsWith("]"))) {
                    try {
                        payload.bio = JSON.parse(trimmedBio);
                    } catch {
                        payload.bio = trimmedBio;
                    }
                } else {
                    payload.bio = trimmedBio;
                }
            }

            const trimmedName = identity.name?.trim();
            const originalName = (snapshotIdentity?.name || remoteProfile?.name || remoteProfile?.username || currentAuthor || "").trim();

            if (trimmedName && trimmedName !== originalName) {
                payload.name = trimmedName;
            }

            const rawUsername = identity.username?.trim() || "";
            const cleanUsername = rawUsername.replace(/^@+/, "");
            const originalUsername = (snapshotIdentity?.username || remoteProfile?.username || "").trim().replace(/^@+/, "");
            const restoredDisplayUsername = cleanUsername ? `@${cleanUsername}` : (originalUsername ? `@${originalUsername}` : (rawUsername ? `@${rawUsername.replace(/^@+/, "")}` : ""));

            if (cleanUsername && cleanUsername !== originalUsername) {
                payload.username = cleanUsername;
            }

            // Ensure local identity always has '@' restored even if user omitted or deleted it during editing
            if (restoredDisplayUsername && identity.username !== restoredDisplayUsername) {
                setIdentity((prev: ProfileIdentity) => ({
                    ...prev,
                    username: restoredDisplayUsername,
                }));
            }

            if (identity.avatarUrl && identity.avatarUrl !== snapshotIdentity?.avatarUrl) {
                payload.avatarUrl = identity.avatarUrl;
            }
            if (identity.coverUrl && identity.coverUrl !== snapshotIdentity?.coverUrl) {
                payload.coverUrl = identity.coverUrl;
            }
            if (customGear && JSON.stringify(customGear) !== JSON.stringify(remoteGear)) {
                payload.gear = customGear;
            }

            if (Object.keys(payload).length > 0) {
                updateProfileMutation.mutate(
                    payload,
                    {
                        onSuccess: (updatedProfile) => {
                            const finalCleanUsername = updatedProfile?.username || (payload.username ? cleanUsername : undefined);
                            const finalDisplayUsername = finalCleanUsername ? `@${finalCleanUsername.replace(/^@+/, "")}` : restoredDisplayUsername;
                            if (finalDisplayUsername) {
                                setIdentity((prev: ProfileIdentity) => ({
                                    ...prev,
                                    username: finalDisplayUsername,
                                }));
                            }
                            updateUser({
                                name: updatedProfile?.name || (payload.name ? identity.name?.trim() : undefined),
                                username: finalCleanUsername,
                                bio: updatedProfile?.bio ?? (payload.bio !== undefined ? identity.bio?.trim() : undefined),
                                avatarUrl: updatedProfile?.avatarUrl,
                            });
                            triggerToast();
                        },
                        onError: () => {
                            triggerToast();
                        },
                    }
                );
            } else {
                triggerToast();
            }
        } else {
            triggerToast();
        }
        setIsCustomizeMode(false);
        setSnapshotIdentity(null);
        setSnapshotGear(null);
        setSnapshotHiddenSections(null);
    };

    const handleDiscardEdit = () => {
        if (snapshotIdentity) setIdentity(snapshotIdentity);
        if (snapshotGear) setCustomGear(snapshotGear);
        if (snapshotHiddenSections) setHiddenSections(snapshotHiddenSections);
        setIsCustomizeMode(false);
        setSnapshotIdentity(null);
        setSnapshotGear(null);
        setSnapshotHiddenSections(null);
    };

    const handleToggleHideSection = (sectionId: string) => {
        setHiddenSections((prev) => {
            const next = { ...prev, [sectionId]: !prev[sectionId] };
            try {
                localStorage.setItem(`profile_hidden_sections_${userId || "me"}`, JSON.stringify(next));
            } catch {
                // Ignore storage error
            }
            return next;
        });
    };

    const handleToggleCustomizeMode = () => {
        if (!isCustomizeMode) {
            handleStartEditMode();
        } else {
            handleSaveEdit();
        }
    };

    const handleTabChange = (tab: ProfileTab) => {
        if (isCustomizeMode && tab !== "overview") {
            setWarnCustomizeToast(true);
            setTimeout(() => setWarnCustomizeToast(false), 4000);
            return;
        }
        setActiveTab(tab);
    };

    // Quick tab switching: 1 - 7
    useHotkeys(["1"], () => handleTabChange("overview"));
    useHotkeys(["2"], () => handleTabChange("games"));
    useHotkeys(["3"], () => handleTabChange("posts"));
    useHotkeys(["4"], () => handleTabChange("communities"));
    useHotkeys(["5"], () => handleTabChange("friends"));
    useHotkeys(["6"], () => {
        if (showBookmarks) handleTabChange("bookmarks");
        else handleTabChange("guestbook");
    });
    useHotkeys(["7"], () => handleTabChange("guestbook"));

    const isUuid = (val?: string): boolean =>
        Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    // Target user ID for API calls
    const resolvedProfileUserId = isOwnProfile
        ? (myProfileData?.id || user?.id)
        : (otherUserProfileData?.id || remoteProfile?.id);
    const profileUserId = isUuid(resolvedProfileUserId) ? resolvedProfileUserId : undefined;

    // Real API Queries for Posts & Communities (Lazy loaded by tab & reusing joined communities cache)
    const { data: remoteUserPostsData, isLoading: isPostsLoading } = usePostsQuery(
        profileUserId ? { authorId: profileUserId } : undefined,
        { enabled: activeTab === "posts" }
    );

    const { data: remoteCommunitiesData, isLoading: isCommunitiesLoading } = useCommunitiesQuery(
        isOwnProfile ? { type: "joined", limit: 50 } : undefined,
        { enabled: isOwnProfile || activeTab === "communities" || activeTab === "overview" }
    );

    // User's posts (combining API posts with local posts)
    const allPosts = usePostsStore((state) => state.posts);
    const displayPosts = useMemo(() => {
        const remotePostsList = extractPostList(remoteUserPostsData);
        const mappedRemotePosts = remotePostsList.map((dto) => mapPostDtoToPostData(dto));

        const combinedMap = new Map<string, PostData>();

        mappedRemotePosts.forEach((p) => {
            if (p.id !== undefined && p.id !== null) {
                combinedMap.set(String(p.id), p);
            }
        });

        allPosts.forEach((p) => {
            if (p.id !== undefined && p.id !== null && !combinedMap.has(String(p.id))) {
                combinedMap.set(String(p.id), p);
            }
        });

        const combinedList = Array.from(combinedMap.values());

        return combinedList.filter((p) => {
            const pName = typeof p.author === "string" ? p.author : (p.author?.name || p.author?.username || "");
            const pUsername = typeof p.author === "object" ? p.author?.username : "";
            const pId = typeof p.author === "object" ? p.author?.id : "";

            if (isOwnProfile) {
                if (pName === identity.name || pName === "Bạn" || pName === currentAuthor) return true;
                if (user?.id && pId === user.id) return true;
                if (user?.username && (pUsername === user.username || pName === user.username)) return true;
                return false;
            }

            const targetName = identity.name;
            const targetUsername = cleanUsername || "";

            if (pId && (pId === profileUserId || pId === cleanUsername || pId === userId)) return true;
            if (pName && (pName === targetName || pName === targetUsername)) return true;
            if (pUsername && (pUsername === targetUsername || pUsername === targetName)) return true;

            if (pName && targetName && pName.toLowerCase() === targetName.toLowerCase()) return true;
            if (pUsername && targetUsername && pUsername.toLowerCase() === targetUsername.toLowerCase()) return true;

            return false;
        });
    }, [remoteUserPostsData, allPosts, isOwnProfile, identity.name, currentAuthor, user, cleanUsername, profileUserId, userId]);

    // Communities list from API
    const displayCommunities = useMemo<CommunityDto[]>(() => {
        return extractCommunityList(remoteCommunitiesData);
    }, [remoteCommunitiesData]);

    const [toastState, setToastState] = useState<{ isError?: boolean; message?: string } | null>(null);

    const triggerToast = (isSuccess = true, customMsg?: string) => {
        const message = customMsg || (isSuccess ? t("profile.editSuccess") : t("profile.editError"));
        setToastState({ isError: !isSuccess, message });
        setTimeout(() => setToastState(null), 2500);
    };

    const rawTargetUserId = isOwnProfile
        ? (myProfileData?.id || user?.id)
        : (otherUserProfileData?.id || remoteProfile?.id);

    const {
        friendsList,
        friendRequestsList,
        outgoingRequestsList,
        blockedUsersList,
        isFriendsLoading,
        isIncomingLoading,
        isOutgoingLoading,
        isBlockedLoading,
        isFriend,
        isPendingOutgoing,
        isPendingIncoming,
        isBlocked,
        isFriendActionLoading,
        handleAddFriend,
        handleUnfriend,
        handleAcceptRequest,
        handleDeclineRequest,
        handleCancelOutgoingRequest,
        handleBlockFriend,
        handleUnblockUser,
    } = useProfileFriendships({
        isLoggedIn,
        currentUserId: user?.id,
        isOwnProfile,
        isFriendsTabActive: activeTab === "friends",
        rawTargetUserId,
        targetUserHandle: identity.handle?.replace(/^@/, "").toLowerCase() || "",
        targetUserName: identity.name.toLowerCase(),
        triggerToast,
    });

    const {
        isGuestbookLoading,
        displayedGuestbookComments,
        newCommentText,
        setNewCommentText,
        isSendingGuestbook,
        handleAddGuestbook,
        handleDeleteGuestbook,
        toggleLikeComment,
        isLibraryGamesLoading,
        isAddingLibraryGame,
        displayedLibraryGames,
        handleAddLibraryGame,
        handleDeleteLibraryGame,
    } = useProfileGuestbookAndLibrary({
        rawTargetProfileId: rawTargetUserId,
        currentUserId: user?.id,
        isOwnProfile,
        isLoggedIn,
        isGuestbookTabActive: activeTab === "guestbook",
        isGamesOrOverviewTab: activeTab === "overview" || activeTab === "games",
        language,
        t,
        triggerToast,
    });

    const avatarUrl = (isOwnProfile && customAvatar)
        ? customAvatar
        : (identity.avatarUrl || ((identity as unknown as Record<string, unknown>).avatar as string | undefined) || "");

    const forumRankNode = null;

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-text-muted">
                <FontAwesomeIcon icon={faSpinner} className="text-3xl animate-spin text-primary" />
                <span className="text-sm font-semibold">{t("profile.loadingProfile", { defaultValue: "Đang tải hồ sơ..." })}</span>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="w-full max-w-lg mx-auto my-12 p-8 rounded-3xl bg-surface flex flex-col items-center text-center gap-4 animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center text-3xl">
                    <FontAwesomeIcon icon={faExclamationTriangle} />
                </div>
                <h3 className="text-xl font-extrabold text-text">{t("profile.notFoundTitle", { defaultValue: "Không tìm thấy hồ sơ người dùng" })}</h3>
                <p className="text-sm text-text-muted">{t("profile.notFoundDesc", { defaultValue: "Hồ sơ người dùng này không tồn tại, đã bị xóa hoặc đường dẫn không chính xác." })}</p>
            </div>
        );
    }

    return (
        <div className="w-full max-w-7xl mx-auto flex flex-col pb-20 animate-fade-in">
            {toastState && (
                <div className={`fixed top-20 right-6 z-50 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-slide-left font-semibold text-sm ${
                    toastState.isError ? 'bg-[#FF4D4D]' : 'bg-[#24C58A]'
                }`}>
                    <FontAwesomeIcon icon={toastState.isError ? faExclamationTriangle : faCheckCircle} className="text-lg" />
                    <span>{toastState.message}</span>
                </div>
            )}

            {warnCustomizeToast && (
                <div className="fixed top-20 right-6 z-50 bg-[#E5A93D] text-black px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-slide-left font-bold text-sm">
                    <FontAwesomeIcon icon={faExclamationTriangle} className="text-base" />
                    <span>{t("profile.warnCustomize")}</span>
                </div>
            )}

            {uploadFeedback && (
                <div className={`fixed top-20 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-slide-left font-semibold text-sm text-white ${
                    uploadFeedback.type === 'loading'
                        ? 'bg-[#1597FF]'
                        : uploadFeedback.type === 'success'
                        ? 'bg-[#24C58A]'
                        : 'bg-[#FF4D4D]'
                }`}>
                    {uploadFeedback.type === 'loading' && (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    {uploadFeedback.type === 'success' && <FontAwesomeIcon icon={faCheckCircle} className="text-lg" />}
                    {uploadFeedback.type === 'error' && <FontAwesomeIcon icon={faExclamationTriangle} className="text-lg" />}
                    <span>{uploadFeedback.message}</span>
                </div>
            )}

            {/* Gamer Hero Header */}
            <ProfileHero
                coverSrc={effectiveCover}
                avatarUrl={avatarUrl}
                isOwnProfile={isOwnProfile}
                identity={identity}
                originalUsername={snapshotIdentity?.username || remoteProfile?.username || user?.username}
                onIdentityChange={(next) => setIdentity((prev: ProfileIdentity) => ({ ...prev, ...next }))}
                forumRankNode={forumRankNode}
                isFriend={isFriend}
                isBlocked={isBlocked}
                isPendingOutgoing={isPendingOutgoing}
                isPendingIncoming={isPendingIncoming}
                isFriendActionLoading={isFriendActionLoading}
                onCancelRequest={handleCancelOutgoingRequest}
                onAcceptRequest={handleAcceptRequest}
                onSelectCoverFile={handleSelectCoverFile}
                onSelectAvatarFile={handleSelectAvatarFile}
                onSaveIdentity={triggerToast}
                isCustomizeMode={isCustomizeMode}
                onToggleCustomizeMode={handleToggleCustomizeMode}
                isEditMode={isCustomizeMode}
                onStartEditMode={handleStartEditMode}
                onSaveEdit={handleSaveEdit}
                onDiscardEdit={handleDiscardEdit}
                onAddFriend={() => handleAddFriend()}
                onUnfriend={() => handleUnfriend()}
                onBlock={() => handleBlockFriend()}
                onUnblock={() => handleUnblockUser()}
                location={profileLocation}
                joinedDate={identity.createdAt ? new Date(identity.createdAt).toLocaleDateString("vi-VN", { month: "long", year: "numeric" }) : undefined}
                followersCount={friendsList.length}
                followingCount={friendsList.length}
                postsCount={displayPosts.length}
                communitiesCount={displayCommunities.length > 0 ? displayCommunities.length : COMMUNITY_REPUTATIONS.length}
                equippedBadge={equippedBadge}
                onOpenBadgeSelector={() => setIsBadgeSelectorOpen(true)}
                t={t}
            />

            {rawCoverSrc && (
                <ImageCropperModal
                    rawImageSrc={rawCoverSrc}
                    onClose={() => setRawCoverSrc(null)}
                    onSave={handleSaveCroppedCover}
                    aspectRatio={4.5}
                    title={t("profile.uploadCover", { defaultValue: "Căn chỉnh ảnh bìa" })}
                    outputWidth={1200}
                />
            )}

            {rawAvatarSrc && (
                <ImageCropperModal
                    rawImageSrc={rawAvatarSrc}
                    onClose={() => setRawAvatarSrc(null)}
                    onSave={handleSaveCroppedAvatar}
                    aspectRatio={1}
                    title={t("profile.changeAvatar", { defaultValue: "Căn chỉnh ảnh đại diện" })}
                    outputWidth={400}
                />
            )}

            {/* Profile Tab Navigation Bar */}
            <ProfileTabBar
                activeTab={activeTab}
                onChange={handleTabChange}
                friendsCount={friendsList.length}
                showBookmarks={showBookmarks}
                isCustomizeMode={isCustomizeMode}
                isOwnProfile={isOwnProfile}
                onStartEditMode={handleStartEditMode}
                onToggleCustomizeMode={handleToggleCustomizeMode}
                t={t}
            />

            {/* Tab Views */}
            <div key={activeTab} className="w-full min-h-[480px] animate-fade-in">
                {activeTab === "overview" && (
                    <OverviewTab
                        identity={identity}
                        games={displayedLibraryGames}
                        isLoadingGames={isLibraryGamesLoading}
                        reputations={COMMUNITY_REPUTATIONS}
                        communities={displayCommunities}
                        isLoadingCommunities={isCommunitiesLoading}
                        activities={RECENT_ACTIVITIES}
                        gearData={gearData}
                        isOwnProfile={isOwnProfile}
                        isCustomizeMode={isCustomizeMode}
                        hiddenSections={hiddenSections}
                        onToggleHideSection={handleToggleHideSection}
                        onCloseCustomizeMode={() => setIsCustomizeMode(false)}
                        onGearChange={handleGearChange}
                        onSaveGear={triggerToast}
                        onIdentityChange={(next) => setIdentity((prev: ProfileIdentity) => ({ ...prev, ...next }))}
                        onSaveIdentity={triggerToast}
                        onNavigateToGames={() => handleTabChange("games")}
                        onOpenBadgeSelector={() => setIsBadgeSelectorOpen(true)}
                        t={t}
                    />
                )}

                {activeTab === "games" && (
                    <GamesTab
                        games={displayedLibraryGames}
                        isLoading={isLibraryGamesLoading}
                        isOwnProfile={isOwnProfile}
                        onAddGame={handleAddLibraryGame}
                        onDeleteGame={handleDeleteLibraryGame}
                        isSubmitting={isAddingLibraryGame}
                        t={t}
                    />
                )}

                {activeTab === "communities" && (
                    <CommunitiesTab
                        reputations={COMMUNITY_REPUTATIONS}
                        communities={displayCommunities}
                        isLoading={isCommunitiesLoading}
                        t={t}
                    />
                )}

                {activeTab === "achievements" && (
                    <AchievementsTab badges={badges} t={t} />
                )}

                {activeTab === "posts" && <PostsTab posts={displayPosts} isLoading={isPostsLoading} t={t} />}

                {activeTab === "friends" && (
                    <FriendsTab
                        friends={friendsList}
                        requests={friendRequestsList}
                        outgoingRequests={outgoingRequestsList}
                        blockedUsers={blockedUsersList}
                        isLoading={isFriendsLoading || isIncomingLoading || isOutgoingLoading || isBlockedLoading}
                        isOwnProfile={isOwnProfile}
                        onToggleFriend={(friend) => {
                            if (typeof friend === "object" && friend.isFriend) {
                                handleUnfriend(friend);
                            } else {
                                handleAddFriend(friend);
                            }
                        }}
                        onBlockFriend={handleBlockFriend}
                        onAcceptRequest={handleAcceptRequest}
                        onDeclineRequest={handleDeclineRequest}
                        onCancelOutgoingRequest={handleCancelOutgoingRequest}
                        onUnblockUser={handleUnblockUser}
                        t={t}
                    />
                )}

                {activeTab === "bookmarks" && showBookmarks && <BookmarkList />}

                {activeTab === "guestbook" && (
                    <GuestbookTab
                        comments={displayedGuestbookComments}
                        newCommentText={newCommentText}
                        onChangeNewComment={setNewCommentText}
                        onSubmit={handleAddGuestbook}
                        onToggleLike={toggleLikeComment}
                        onDeleteComment={handleDeleteGuestbook}
                        isLoading={isGuestbookLoading}
                        isSubmitting={isSendingGuestbook}
                        displayName={identity.name}
                        t={t}
                    />
                )}
            </div>

            {isBadgeSelectorOpen && (
                <BadgeSelectorModal
                    badges={badges}
                    selectedBadgeId={selectedBadgeId}
                    onSelect={(id) => {
                        setSelectedBadgeId(id);
                        setIsBadgeSelectorOpen(false);
                    }}
                    onClose={() => setIsBadgeSelectorOpen(false)}
                    t={t}
                />
            )}
        </div>
    );
};
