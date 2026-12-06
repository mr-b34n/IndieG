import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "@/shared/hooks/useTranslate";
import { useHotkeys } from "@/shared/hooks/useHotkeys";
import { useAuthStore } from "@/features/auth";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { usePostsStore, getCurrentAuthor } from "@/features/post";
import { AppIcon } from "@/shared/components/ui/Icon";
import { TabBar } from "@/shared/components/ui/TabBar";
import {
    Warning,
    User,
    Monitor,
    Eye,
    EyeSlash,
    Check,
    X,
    CircleNotch,
    ShareNetwork,
    DotsThreeVertical,
    Link as LinkIcon,
    Flag,
} from "@phosphor-icons/react";
import { toast } from "@/shared/store/useToastStore";
import { FEATURE_FLAGS } from "@/shared/config/featureFlags";

import { ImageCropperModal } from "./ImageCropperModal";
import { ProfileHero } from "./ProfileHero";
import { ProfileIdentityRail } from "./ProfileIdentityRail";
import { ProfileTabBar } from "./ProfileTabBar";
import { ProfileSkeleton } from "./ProfileSkeleton";

import { DEFAULT_COVER, COMMUNITY_REPUTATIONS, getBadgeCatalogue, getGearCategories } from "../constants";
import type { ProfileTab, ProfileIdentity, ProfileStatus } from "../types";
import { MAX_BIO_CHAR_LIMIT } from "../bio/constants";
import { getBioCharacterCount, parseBio, isBioEmpty } from "../bio/bioDocument";
import { BioEditor, BioRenderer } from "../bio";
import { getDisplayNameError } from "../utils/profileHelpers";
import { useProfileIdentity } from "../hooks/useProfileIdentity";
import { useProfileFriendships } from "../hooks/useProfileFriendships";
import { useProfileGuestbookAndLibrary } from "../hooks/useProfileGuestbookAndLibrary";
import { useClickOutside } from "../hooks/useClickOutside";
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
import { validateImageFile } from "@/shared/utils/image-processor";

function extractPlainBioText(rawBio?: string | null): string {
    if (!rawBio || typeof rawBio !== "string") return "";
    const trimmed = rawBio.trim();
    if (!trimmed) return "";
    if (!trimmed.startsWith("{")) return rawBio;
    const doc = parseBio(rawBio);
    return doc.blocks.map((block) => block.spans.map((span) => span.text).join("")).join("\n");
}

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
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const updateUser = useAuthStore((state) => state.updateUser);
    const customAvatar = useAuthStore((state) => state.customAvatar);
    const setCustomAvatar = useAuthStore((state) => state.setCustomAvatar);
    const isLoggedIn = !!user;
    const currentAuthor = getCurrentAuthor();

    const isOwnProfile = Boolean(
        isLoggedIn &&
            (!userId ||
                userId === "me" ||
                userId === user?.id ||
                (user?.username && (userId === `@${user.username}` || userId === user.username)))
    );

    const cleanUsername = userId?.replace(/^@/, "");
    const isUnauthMeRoute = !isLoggedIn && (!userId || cleanUsername === "me");
    const {
        data: rawMyProfileData,
        isLoading: isMyProfileLoading,
        isError: isMyProfileError,
    } = useMyProfileQuery(isOwnProfile && isLoggedIn);
    const {
        data: rawOtherUserProfileData,
        isLoading: isOtherProfileLoading,
        isError: isOtherProfileError,
    } = useUserProfileQuery(
        !isOwnProfile && !!cleanUsername && cleanUsername !== "me" ? cleanUsername : ""
    );
    const myProfileData = useMemo(() => extractUserProfile(rawMyProfileData), [rawMyProfileData]);
    const otherUserProfileData = useMemo(() => extractUserProfile(rawOtherUserProfileData), [rawOtherUserProfileData]);
    const updateProfileMutation = useUpdateProfileMutation();

    useEffect(() => {
        if (!isOwnProfile || !myProfileData) return;
        const currentUser = useAuthStore.getState().user;
        if (!currentUser) return;

        const isMatchingUser =
            !currentUser.id ||
            !myProfileData.id ||
            currentUser.id === myProfileData.id ||
            (currentUser.username && myProfileData.username && currentUser.username === myProfileData.username);

        if (!isMatchingUser) return;

        const nextName = myProfileData.name || myProfileData.username;
        const nextUsername = myProfileData.username;
        const nextAvatar = myProfileData.avatarUrl || undefined;
        const nextVerified =
            myProfileData.isVerified === true ||
            (myProfileData as { isEmailVerified?: boolean }).isEmailVerified === true;

        const needsUpdate =
            (myProfileData.id && currentUser.id !== myProfileData.id) ||
            (nextName && currentUser.name !== nextName) ||
            (nextUsername && currentUser.username !== nextUsername) ||
            (nextAvatar && (currentUser.avatarUrl !== nextAvatar || currentUser.avatar_url !== nextAvatar)) ||
            currentUser.isVerified !== nextVerified;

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

    const triggerToast = (isSuccess = true, customMsg?: string) => {
        const message = customMsg || (isSuccess ? t("profile.editSuccess") : t("profile.editError"));
        if (isSuccess) {
            toast.success(message);
        } else {
            toast.error(message);
        }
    };

    const handleUploadAvatar = async (file: File, previousState: { avatarUrl?: string; customAvatar: string | null }) => {
        toast.info(t("profile.uploading"));
        try {
            const result = await uploadImageToR2({ file, type: "avatar" });
            const newUrl = result.avatarUrl || (result.url as string) || (result.imageUrl as string);
            if (newUrl) {
                setIdentity((prev: ProfileIdentity) => ({ ...prev, avatarUrl: newUrl }));
                updateUser({ avatarUrl: newUrl });
                setCustomAvatar(newUrl);
            }
            queryClient.invalidateQueries({ queryKey: ["user-profile"] });
            queryClient.invalidateQueries({ queryKey: ["my-profile"] });
            queryClient.invalidateQueries({ queryKey: ["profiles"] });
            toast.success(t("profile.uploadSuccess"));
        } catch (err: unknown) {
            setCustomAvatar(previousState.customAvatar);
            setIdentity((prev: ProfileIdentity) => ({ ...prev, avatarUrl: previousState.avatarUrl }));
            const msg = (err as { message?: string })?.message || t("profile.uploadFailed");
            toast.error(msg);
        }
    };

    const handleUploadCover = async (file: File, previousState: { coverUrl?: string; customBg: string }) => {
        toast.info(t("profile.uploading"));
        try {
            const result = await uploadImageToR2({ file, type: "cover" });
            const newUrl = result.coverUrl || (result.url as string) || (result.imageUrl as string);
            if (newUrl) {
                setIdentity((prev: ProfileIdentity) => ({ ...prev, coverUrl: newUrl }));
                setCustomBg(newUrl);
            }
            queryClient.invalidateQueries({ queryKey: ["user-profile"] });
            queryClient.invalidateQueries({ queryKey: ["my-profile"] });
            queryClient.invalidateQueries({ queryKey: ["profiles"] });
            toast.success(t("profile.uploadSuccess"));
        } catch (err: unknown) {
            setCustomBg(previousState.customBg);
            setIdentity((prev: ProfileIdentity) => ({ ...prev, coverUrl: previousState.coverUrl }));
            const msg = (err as { message?: string })?.message || t("profile.uploadFailed");
            toast.error(msg);
        }
    };

    const handleSelectAvatarFile = (file: File) => {
        try {
            validateImageFile(file, "avatar");
        } catch (err: unknown) {
            toast.error((err as { message?: string })?.message || t("upload.errInvalidFormat"));
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setRawAvatarSrc(reader.result);
            }
        };
        reader.onerror = () => {
            toast.error(t("upload.errCorruptedImage", { defaultValue: "Không thể đọc tệp ảnh này." }));
        };
        reader.readAsDataURL(file);
    };

    const handleSaveCroppedAvatar = async (croppedDataUrl: string, croppedFile?: File) => {
        const previousState = { avatarUrl: identity.avatarUrl, customAvatar };
        setRawAvatarSrc(null);
        setCustomAvatar(croppedDataUrl);
        setIdentity((prev: ProfileIdentity) => ({ ...prev, avatarUrl: croppedDataUrl }));
        const fileToUpload = croppedFile || dataUrlToFile(croppedDataUrl, "avatar.jpg");
        await handleUploadAvatar(fileToUpload, previousState);
    };

    const handleSelectCoverFile = (file: File) => {
        try {
            validateImageFile(file, "cover");
        } catch (err: unknown) {
            toast.error((err as { message?: string })?.message || t("upload.errInvalidFormat"));
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setRawCoverSrc(reader.result);
            }
        };
        reader.onerror = () => {
            toast.error(t("upload.errCorruptedImage", { defaultValue: "Không thể đọc tệp ảnh này." }));
        };
        reader.readAsDataURL(file);
    };

    const handleSaveCroppedCover = async (croppedDataUrl: string, croppedFile?: File) => {
        const previousState = { coverUrl: identity.coverUrl, customBg };
        setRawCoverSrc(null);
        setCustomBg(croppedDataUrl);
        setIdentity((prev: ProfileIdentity) => ({ ...prev, coverUrl: croppedDataUrl }));
        const fileToUpload = croppedFile || dataUrlToFile(croppedDataUrl, "cover.jpg");
        await handleUploadCover(fileToUpload, previousState);
    };

    const showBookmarks = isOwnProfile && isLoggedIn;

    const isMatchingMyProfile = Boolean(
        myProfileData &&
            user &&
            (!user.id ||
                !myProfileData.id ||
                user.id === myProfileData.id ||
                (user.username && myProfileData.username && user.username === myProfileData.username))
    );
    const remoteProfile = isOwnProfile ? (isMatchingMyProfile ? myProfileData : null) : otherUserProfileData;
    const { identity, setIdentity } = useProfileIdentity({ userId, isOwnProfile, currentAuthor, remoteProfile });

    const profilePageTitle =
        identity.name && identity.name.trim()
            ? identity.name.trim()
            : identity.handle && identity.handle.trim()
            ? identity.handle.trim()
            : isOwnProfile
            ? t("common.viewProfile")
            : t("profile.title");

    useDocumentTitle(profilePageTitle);

    const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
    const [rawAvatarSrc, setRawAvatarSrc] = useState<string | null>(null);
    const [rawCoverSrc, setRawCoverSrc] = useState<string | null>(null);
    const [customBg, setCustomBg] = useState<string>(DEFAULT_COVER);
    const [isBadgeSelectorOpen, setIsBadgeSelectorOpen] = useState(false);
    const badgeStorageKey = isOwnProfile && user?.id ? `profile_equipped_badge_${user.id}` : null;
    const [selectedBadgeId, setSelectedBadgeId] = useState<string>(() => {
        if (!badgeStorageKey) return "founder";
        try {
            return localStorage.getItem(badgeStorageKey) || "founder";
        } catch {
            return "founder";
        }
    });
    const badges = useMemo(() => getBadgeCatalogue(t), [t]);
    const equippedBadge = useMemo(
        () => badges.find((b) => b.id === selectedBadgeId) || badges[0],
        [badges, selectedBadgeId]
    );
    const profileLocation = "";
    const effectiveCover = identity.coverUrl || customBg;

    const isLoading = (isOwnProfile && isMyProfileLoading) || (!isOwnProfile && isOtherProfileLoading);
    const isError =
        userId === "error" ||
        userId === "not-found" ||
        (isOwnProfile && isMyProfileError) ||
        (!isOwnProfile && !isUnauthMeRoute && isOtherProfileError);

    const remoteGear = useMemo(() => {
        const unwrapped = (extractUserProfile(remoteProfile) || remoteProfile) as unknown as Record<string, unknown> | null;
        const raw = unwrapped?.specs || unwrapped?.gear || unwrapped?.hardware;
        return raw && typeof raw === "object" ? (raw as Record<string, string>) : {};
    }, [remoteProfile]);

    const [customGear, setCustomGear] = useState<Record<string, string> | null>(null);
    const gearData = customGear ?? remoteGear;

    const handleGearChange = (key: string, val: string) => {
        setCustomGear((prev) => ({ ...(prev ?? remoteGear), [key]: val }));
    };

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
    const [showTabOverflowMenu, setShowTabOverflowMenu] = useState(false);
    const tabOverflowRef = useRef<HTMLDivElement>(null);
    useClickOutside(tabOverflowRef, () => setShowTabOverflowMenu(false), showTabOverflowMenu);

    // Reset profile-scoped local UI state whenever switching to a different profile
    const profileScopeKey = `${userId || "me"}::${cleanUsername || ""}`;
    const [prevProfileScopeKey, setPrevProfileScopeKey] = useState(profileScopeKey);
    if (prevProfileScopeKey !== profileScopeKey) {
        setPrevProfileScopeKey(profileScopeKey);
        setCustomGear(null);
        setActiveTab("posts");
        setIsCustomizeMode(false);
        setSnapshotIdentity(null);
        setSnapshotGear(null);
        setSnapshotHiddenSections(null);
        setCustomBg(DEFAULT_COVER);
        setRawAvatarSrc(null);
        setRawCoverSrc(null);
        setIsBadgeSelectorOpen(false);
        setShowTabOverflowMenu(false);
        try {
            const saved = localStorage.getItem(`profile_hidden_sections_${userId || "me"}`);
            setHiddenSections(saved ? JSON.parse(saved) : {});
        } catch {
            setHiddenSections({});
        }
    }

    const [prevBadgeStorageKey, setPrevBadgeStorageKey] = useState(badgeStorageKey);
    if (prevBadgeStorageKey !== badgeStorageKey) {
        setPrevBadgeStorageKey(badgeStorageKey);
        if (!badgeStorageKey) {
            setSelectedBadgeId("founder");
        } else {
            try {
                setSelectedBadgeId(localStorage.getItem(badgeStorageKey) || "founder");
            } catch {
                setSelectedBadgeId("founder");
            }
        }
    }

    const bioValidationError = useMemo(() => {
        if (!isCustomizeMode) return null;
        const doc = parseBio(identity.bio);
        const count = getBioCharacterCount(doc);
        if (count > MAX_BIO_CHAR_LIMIT) {
            return t("profile.bio.overLimit", { defaultValue: "Bio vượt quá 300 ký tự" });
        }
        if (count > 0 && count < 3) {
            return t("profile.bio.tooShort", { defaultValue: "Bio tối thiểu 3 ký tự (hoặc xóa trắng)" });
        }
        if (doc.blocks.length > 20) {
            return t("profile.bio.tooManyLines", { defaultValue: "Bio tối đa 20 dòng" });
        }
        return null;
    }, [isCustomizeMode, identity.bio, t]);

    const cleanEditableUsername = (identity.username || "").trim().replace(/^@+/, "");
    const displayNameError = isCustomizeMode ? getDisplayNameError(identity.name || "") : null;
    const isEditSaveDisabled = Boolean(
        updateProfileMutation.isPending ||
        bioValidationError ||
        displayNameError ||
        !cleanEditableUsername ||
        cleanEditableUsername.length < 3 ||
        cleanEditableUsername.length > 16 ||
        !/^[a-zA-Z0-9_]+$/.test(cleanEditableUsername)
    );

    useEffect(() => {
        if (!isCustomizeMode) return;
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isCustomizeMode]);

    const handleStartEditMode = () => {
        setSnapshotIdentity({ ...identity });
        setSnapshotGear({ ...gearData });
        setSnapshotHiddenSections({ ...hiddenSections });
        setIsCustomizeMode(true);
    };

    const closeEditMode = () => {
        setIsCustomizeMode(false);
        setSnapshotIdentity(null);
        setSnapshotGear(null);
        setSnapshotHiddenSections(null);
    };

    const handleSaveEdit = () => {
        if (bioValidationError) {
            triggerToast(false, bioValidationError);
            return;
        }
        if (displayNameError) {
            triggerToast(false, t("profile.displayNameInvalidChars", { defaultValue: "Tên hiển thị phải dài 3-30 ký tự, không dấu và không ký tự đặc biệt." }));
            return;
        }

        try {
            localStorage.setItem(`profile_hidden_sections_${userId || "me"}`, JSON.stringify(hiddenSections));
        } catch {
            // Ignore storage error
        }

        if (isOwnProfile) {
            const payload: UpdateProfileDto = {};

            const trimmedBio = identity.bio !== undefined ? identity.bio.trim() : undefined;
            const originalBio =
                snapshotIdentity?.bio !== undefined
                    ? snapshotIdentity.bio.trim()
                    : (typeof remoteProfile?.bio === "string"
                          ? remoteProfile.bio
                          : remoteProfile?.bio && typeof remoteProfile.bio === "object"
                          ? JSON.stringify(remoteProfile.bio)
                          : ""
                      ).trim();

            if (trimmedBio !== undefined && trimmedBio !== originalBio) {
                const parsedBio = parseBio(trimmedBio);
                const charLen = getBioCharacterCount(parsedBio);
                if (charLen === 0) {
                    payload.bio = null;
                } else {
                    payload.bio = parsedBio as unknown as Record<string, unknown>;
                }
            }

            const trimmedName = identity.name?.trim();
            const originalName = (
                snapshotIdentity?.name ||
                remoteProfile?.name ||
                remoteProfile?.username ||
                currentAuthor ||
                ""
            ).trim();

            if (trimmedName && trimmedName !== originalName) {
                payload.name = trimmedName;
            }

            const rawUsername = identity.username?.trim() || "";
            const nextCleanUsername = rawUsername.replace(/^@+/, "");
            const originalUsername = (snapshotIdentity?.username || remoteProfile?.username || "")
                .trim()
                .replace(/^@+/, "");
            const restoredDisplayUsername = nextCleanUsername
                ? `@${nextCleanUsername}`
                : originalUsername
                ? `@${originalUsername}`
                : rawUsername
                ? `@${rawUsername.replace(/^@+/, "")}`
                : "";

            if (nextCleanUsername && nextCleanUsername !== originalUsername) {
                payload.username = nextCleanUsername;
            }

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
            if (FEATURE_FLAGS.profileGear && customGear && JSON.stringify(customGear) !== JSON.stringify(remoteGear)) {
                payload.gear = customGear;
            }

            if (Object.keys(payload).length > 0) {
                updateProfileMutation.mutate(payload, {
                    onSuccess: (updatedProfile) => {
                        const finalCleanUsername =
                            updatedProfile?.username || (payload.username ? nextCleanUsername : undefined);
                        const finalDisplayUsername = finalCleanUsername
                            ? `@${finalCleanUsername.replace(/^@+/, "")}`
                            : restoredDisplayUsername;
                        if (finalDisplayUsername) {
                            setIdentity((prev: ProfileIdentity) => ({
                                ...prev,
                                username: finalDisplayUsername,
                            }));
                        }
                        updateUser({
                            name: updatedProfile?.name || (payload.name ? identity.name?.trim() : undefined),
                            username: finalCleanUsername,
                            bio:
                                updatedProfile?.bio ??
                                (payload.bio === null
                                    ? ""
                                    : payload.bio !== undefined
                                    ? identity.bio?.trim()
                                    : undefined),
                            avatarUrl: updatedProfile?.avatarUrl,
                        });
                        triggerToast(true);
                        closeEditMode();
                    },
                    onError: (err: unknown) => {
                        const msg =
                            err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
                                ? (err as { message: string }).message
                                : undefined;
                        triggerToast(false, msg);
                    },
                });
                return;
            }
            triggerToast(true);
            closeEditMode();
        } else {
            triggerToast(true);
            closeEditMode();
        }
    };

    const handleSaveStatus = (nextStatus?: ProfileStatus) => {
        if (!isOwnProfile || !nextStatus) return;
        const previousStatus = identity.status;
        updateProfileMutation.mutate(
            { status: nextStatus },
            {
                onSuccess: () => {
                    triggerToast(true);
                },
                onError: (err: unknown) => {
                    setIdentity((prev: ProfileIdentity) => ({ ...prev, status: previousStatus }));
                    const msg =
                        err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
                            ? (err as { message: string }).message
                            : undefined;
                    triggerToast(false, msg);
                },
            }
        );
    };

    const handleDiscardEdit = () => {
        if (snapshotIdentity) setIdentity(snapshotIdentity);
        if (snapshotGear) setCustomGear(snapshotGear);
        if (snapshotHiddenSections) setHiddenSections(snapshotHiddenSections);
        closeEditMode();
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
        if (!isCustomizeMode) handleStartEditMode();
        else handleSaveEdit();
    };

    const switchTabIfNoModal = (tab: ProfileTab) => {
        if (typeof document !== "undefined" && document.querySelector('[role="dialog"]')) return;
        setActiveTab(tab);
    };

    // Quick tab switching: 1 - 7
    useHotkeys(["1"], () => switchTabIfNoModal("posts"));
    useHotkeys(["2"], () => switchTabIfNoModal("games"));
    useHotkeys(["3"], () => {
        if (isOwnProfile) switchTabIfNoModal("communities");
    });
    useHotkeys(["4"], () => switchTabIfNoModal("friends"));
    useHotkeys(["5"], () => {
        if (FEATURE_FLAGS.profileBadges) switchTabIfNoModal("achievements");
    });
    useHotkeys(["6"], () => {
        if (FEATURE_FLAGS.profileGuestbook) switchTabIfNoModal("guestbook");
    });
    useHotkeys(["7"], () => {
        if (showBookmarks) switchTabIfNoModal("bookmarks");
    });

    const isUuid = (val?: string): boolean =>
        Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val));

    const resolvedProfileUserId = isOwnProfile
        ? myProfileData?.id || user?.id
        : otherUserProfileData?.id || remoteProfile?.id;
    const profileUserId = isUuid(resolvedProfileUserId) ? resolvedProfileUserId : undefined;

    const { data: remoteUserPostsData, isLoading: isPostsLoading } = usePostsQuery(
        profileUserId ? { authorId: profileUserId } : undefined,
        { enabled: activeTab === "posts" || Boolean(profileUserId) }
    );

    const { data: remoteCommunitiesData, isLoading: isCommunitiesLoading } = useCommunitiesQuery(
        { type: "joined", limit: 50 },
        { enabled: isOwnProfile }
    );

    const allPosts = usePostsStore((state) => state.posts);
    const displayPosts = useMemo(() => {
        const remotePostsList = extractPostList(remoteUserPostsData);
        const mappedRemotePosts = remotePostsList.map((dto) => mapPostDtoToPostData(dto));

        const combinedMap = new Map<string, PostData>();
        mappedRemotePosts.forEach((p) => {
            if (p.id !== undefined && p.id !== null) combinedMap.set(String(p.id), p);
        });
        allPosts.forEach((p) => {
            if (p.id !== undefined && p.id !== null && !combinedMap.has(String(p.id))) {
                combinedMap.set(String(p.id), p);
            }
        });

        const combinedList = Array.from(combinedMap.values());
        return combinedList.filter((p) => {
            const pName = typeof p.author === "string" ? p.author : p.author?.name || p.author?.username || "";
            const pUsername = typeof p.author === "object" ? p.author?.username : "";
            const pId = typeof p.author === "object" ? p.author?.id : "";

            if (isOwnProfile) {
                if (pName === identity.name || pName === "Bạn" || pName === "You" || pName === currentAuthor) return true;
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

    const displayCommunities = useMemo<CommunityDto[]>(() => {
        return extractCommunityList(remoteCommunitiesData);
    }, [remoteCommunitiesData]);

    const rawTargetUserId = isOwnProfile
        ? myProfileData?.id || user?.id
        : otherUserProfileData?.id || remoteProfile?.id;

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
        deletingCommentId,
        handleAddGuestbook,
        handleDeleteGuestbook,
        toggleLikeComment,
        isLibraryGamesLoading,
        isAddingLibraryGame,
        deletingGameId,
        rawLibraryGames,
        displayedLibraryGames,
        handleSaveLibraryGame,
        handleAddLibraryGame,
        handleDeleteLibraryGame,
    } = useProfileGuestbookAndLibrary({
        rawTargetProfileId: rawTargetUserId,
        currentUserId: user?.id,
        isOwnProfile,
        isLoggedIn,
        isGuestbookTabActive: FEATURE_FLAGS.profileGuestbook && activeTab === "guestbook",
        isGamesOrOverviewTab: true,
        language,
        t,
        triggerToast,
    });

    const avatarUrl =
        isOwnProfile && customAvatar
            ? customAvatar
            : identity.avatarUrl || ((identity as unknown as Record<string, unknown>).avatar as string | undefined) || "";

    const handleMessageUser = () => {
        const targetId = rawTargetUserId || cleanUsername;
        if (!targetId) return;
        navigate({
            to: "/messages",
            search: { userId: targetId } as Record<string, unknown>,
        });
    };

    if (isLoading) {
        return <ProfileSkeleton />;
    }

    if (isUnauthMeRoute) {
        return (
            <div className="w-full max-w-lg mx-auto my-12 p-8 rounded-2xl bg-surface flex flex-col items-center text-center gap-4 animate-fade-in">
                <div className="w-16 h-16 rounded-2xl bg-primary-soft text-primary flex items-center justify-center text-3xl">
                    <AppIcon icon={Warning} />
                </div>
                <h3 className="text-xl font-extrabold text-text">
                    {t("auth.loginRequiredTitle", { defaultValue: "Vui lòng đăng nhập" })}
                </h3>
                <p className="text-sm text-text-muted">
                    {t("auth.loginRequiredDesc", {
                        defaultValue: "Bạn cần đăng nhập để xem và tùy chỉnh hồ sơ cá nhân của mình.",
                    })}
                </p>
                <button
                    type="button"
                    onClick={() => navigate({ to: "/auth" })}
                    className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
                >
                    {t("authenticate.loginNow", { defaultValue: "Đăng nhập ngay" })}
                </button>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="w-full max-w-lg mx-auto my-12 p-8 rounded-2xl bg-surface flex flex-col items-center text-center gap-4 animate-fade-in">
                <div className="w-16 h-16 rounded-2xl bg-accent-500/12 text-accent-400 flex items-center justify-center text-3xl">
                    <AppIcon icon={Warning} />
                </div>
                <h3 className="text-xl font-extrabold text-text">
                    {t("profile.notFoundTitle", { defaultValue: "Không tìm thấy hồ sơ người dùng" })}
                </h3>
                <p className="text-sm text-text-muted">
                    {t("profile.notFoundDesc", {
                        defaultValue: "Hồ sơ người dùng này không tồn tại, đã bị xóa hoặc đường dẫn không chính xác.",
                    })}
                </p>
            </div>
        );
    }

    const effectiveActiveTab: ProfileTab =
        (!FEATURE_FLAGS.profileBadges && activeTab === "achievements") ||
        (!FEATURE_FLAGS.profileGuestbook && activeTab === "guestbook") ||
        (!isOwnProfile && activeTab === "communities")
            ? "posts"
            : activeTab;

    const handleShareProfileLink = async () => {
        const url = window.location.href;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(url);
                toast.success(t("profile.urlCopied", { defaultValue: "Đã sao chép liên kết hồ sơ" }));
                return;
            }
            const textarea = document.createElement("textarea");
            textarea.value = url;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";
            document.body.appendChild(textarea);
            textarea.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(textarea);
            if (ok) {
                toast.success(t("profile.urlCopied", { defaultValue: "Đã sao chép liên kết hồ sơ" }));
            } else {
                toast.error(t("profile.urlCopyFailed", { defaultValue: "Không thể sao chép liên kết" }));
            }
        } catch {
            toast.error(t("profile.urlCopyFailed", { defaultValue: "Không thể sao chép liên kết" }));
        }
    };

    const filteredTabs: { id: ProfileTab; label: string }[] = [
        { id: "posts", label: t("profile.tabs.posts") },
        { id: "games", label: t("profile.tabs.library") },
        ...(isOwnProfile
            ? [{ id: "communities" as ProfileTab, label: t("profile.tabs.communities") }]
            : []),
        { id: "friends", label: t("profile.friendsWidgetTitle") },
        ...(FEATURE_FLAGS.profileBadges
            ? [{ id: "achievements" as ProfileTab, label: t("profile.tabs.achievements") }]
            : []),
        ...(FEATURE_FLAGS.profileGuestbook
            ? [{ id: "guestbook" as ProfileTab, label: t("profile.guestbookTitle") }]
            : []),
        ...(showBookmarks ? [{ id: "bookmarks" as ProfileTab, label: t("common.bookmark") }] : []),
    ];

    const useFullIdentityRail = FEATURE_FLAGS.profileGear && FEATURE_FLAGS.profileRichBio;
    const useFullTabBar = FEATURE_FLAGS.profileBadges && FEATURE_FLAGS.profileGuestbook && isOwnProfile;

    const gearCategories = getGearCategories(t);
    const filledGear = gearCategories.filter((cat) => gearData[cat.value]?.trim());
    const parsedBioDoc = parseBio(identity.bio);
    const isBioBlank = isBioEmpty(parsedBioDoc);
    const plainBioText = extractPlainBioText(identity.bio);
    const isBioSectionHidden = Boolean(hiddenSections.playerIdentity);
    const showBioSection = isCustomizeMode || !isBioSectionHidden;
    const isGearSectionHidden = Boolean(hiddenSections.connectedAccounts);
    const showGearSection =
        FEATURE_FLAGS.profileGear &&
        (isCustomizeMode || !isGearSectionHidden) &&
        (filledGear.length > 0 || isCustomizeMode || isOwnProfile);

    return (
        <div className="w-full max-w-7xl mx-auto flex flex-col gap-5 pb-20 animate-fade-in">
            {/* Atmospheric Gamer Hero */}
            <ProfileHero
                coverSrc={effectiveCover}
                avatarUrl={avatarUrl}
                isOwnProfile={isOwnProfile}
                identity={identity}
                originalUsername={snapshotIdentity?.username || remoteProfile?.username || user?.username}
                onIdentityChange={(next) => setIdentity((prev: ProfileIdentity) => ({ ...prev, ...next }))}
                isFriend={isFriend}
                isBlocked={isBlocked}
                isPendingOutgoing={isPendingOutgoing}
                isPendingIncoming={isPendingIncoming}
                isFriendActionLoading={isFriendActionLoading}
                onCancelRequest={handleCancelOutgoingRequest}
                onAcceptRequest={handleAcceptRequest}
                onSelectCoverFile={handleSelectCoverFile}
                onSelectAvatarFile={handleSelectAvatarFile}
                onSaveIdentity={handleSaveStatus}
                isCustomizeMode={isCustomizeMode}
                onToggleCustomizeMode={handleToggleCustomizeMode}
                isEditMode={isCustomizeMode}
                isSavingEdit={updateProfileMutation.isPending}
                bioError={bioValidationError}
                onStartEditMode={handleStartEditMode}
                onSaveEdit={handleSaveEdit}
                onDiscardEdit={handleDiscardEdit}
                onAddFriend={() => handleAddFriend()}
                onUnfriend={() => handleUnfriend()}
                onBlock={() => handleBlockFriend()}
                onUnblock={() => handleUnblockUser()}
                onMessage={handleMessageUser}
                location={profileLocation}
                joinedDate={
                    identity.createdAt
                        ? new Date(identity.createdAt).toLocaleDateString(
                              language === "vi" ? "vi-VN" : "en-US",
                              { month: "long", year: "numeric" }
                          )
                        : undefined
                }
                equippedBadge={FEATURE_FLAGS.profileBadges ? equippedBadge : undefined}
                onOpenBadgeSelector={FEATURE_FLAGS.profileBadges ? () => setIsBadgeSelectorOpen(true) : undefined}
                t={t}
            />

            {/* 2-Column Gamer Dossier Body */}
            <div className="flex flex-col lg:flex-row items-start gap-5 w-full">
                {/* Left Sticky Identity Rail */}
                {useFullIdentityRail ? (
                    <ProfileIdentityRail
                        identity={identity}
                        gearData={gearData}
                        isOwnProfile={isOwnProfile}
                        isCustomizeMode={isCustomizeMode}
                        isSavingEdit={updateProfileMutation.isPending}
                        isSaveDisabled={isEditSaveDisabled}
                        onSaveEdit={handleSaveEdit}
                        onDiscardEdit={handleDiscardEdit}
                        hiddenSections={hiddenSections}
                        onToggleHideSection={handleToggleHideSection}
                        onGearChange={handleGearChange}
                        onIdentityChange={(next) => setIdentity((prev: ProfileIdentity) => ({ ...prev, ...next }))}
                        t={t}
                    />
                ) : (
                    <aside className="w-full lg:w-[360px] shrink-0 flex flex-col gap-4 lg:sticky lg:top-3">
                        {/* Bio Card */}
                        {showBioSection && (
                            <div
                                className={`bg-surface rounded-2xl p-5 flex flex-col gap-3 transition-all ${
                                    isCustomizeMode && isBioSectionHidden
                                        ? "opacity-55 ring-1 ring-dashed ring-accent-400/60"
                                        : ""
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <AppIcon icon={User} className="text-primary text-sm" />
                                        <h2 className="text-sm font-bold text-text">
                                            {t("profile.playerIdentityTitle", { defaultValue: "Giới thiệu" })}
                                        </h2>
                                    </div>
                                    {isCustomizeMode && (
                                        <button
                                            type="button"
                                            onClick={() => handleToggleHideSection("playerIdentity")}
                                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                                                isBioSectionHidden
                                                    ? "bg-accent-500/12 text-accent-400 hover:bg-accent-500/20"
                                                    : "bg-surface-inner text-text-muted hover:text-primary hover:bg-surface-hover"
                                            }`}
                                            title={
                                                isBioSectionHidden
                                                    ? t("profile.toggleHidden", { defaultValue: "Đã ẩn (Nhấn để hiện)" })
                                                    : t("profile.toggleVisible", { defaultValue: "Đang hiện (Nhấn để ẩn)" })
                                            }
                                        >
                                            <AppIcon icon={isBioSectionHidden ? EyeSlash : Eye} className="text-xs" />
                                        </button>
                                    )}
                                </div>

                                {FEATURE_FLAGS.profileRichBio ? (
                                    isCustomizeMode ? (
                                        <BioEditor
                                            value={identity.bio}
                                            onChange={(serialized) => setIdentity((prev: ProfileIdentity) => ({ ...prev, bio: serialized }))}
                                        />
                                    ) : isBioBlank ? (
                                        <div className="py-4 px-3 rounded-xl bg-surface-inner flex flex-col items-center justify-center text-center gap-1">
                                            <p className="text-xs text-text-muted">{t("profile.empty.bioDetail")}</p>
                                            {isOwnProfile && (
                                                <p className="text-[11px] text-text-faint">{t("profile.empty.bioEditPrompt")}</p>
                                            )}
                                        </div>
                                    ) : (
                                        <BioRenderer bio={identity.bio} />
                                    )
                                ) : isCustomizeMode ? (
                                    <div className="flex flex-col gap-1.5">
                                        <textarea
                                            rows={4}
                                            maxLength={MAX_BIO_CHAR_LIMIT}
                                            value={plainBioText}
                                            onChange={(e) =>
                                                setIdentity((prev: ProfileIdentity) => ({
                                                    ...prev,
                                                    bio: e.target.value,
                                                }))
                                            }
                                            placeholder={t("profile.empty.bioEditPrompt", {
                                                defaultValue: "Viết vài dòng giới thiệu về bạn và tựa game yêu thích...",
                                            })}
                                            className="w-full rounded-xl bg-surface-inner border border-border/60 focus:border-primary focus:outline-none px-3 py-2.5 text-xs text-text placeholder:text-text-faint resize-none leading-relaxed transition-colors"
                                        />
                                        <div className="flex items-center justify-end text-[11px] text-text-faint tabular-nums">
                                            <span className={plainBioText.length > MAX_BIO_CHAR_LIMIT ? "text-accent-400 font-semibold" : ""}>
                                                {plainBioText.length}/{MAX_BIO_CHAR_LIMIT}
                                            </span>
                                        </div>
                                    </div>
                                ) : isBioBlank ? (
                                    <div className="py-4 px-3 rounded-xl bg-surface-inner flex flex-col items-center justify-center text-center gap-1">
                                        <p className="text-xs text-text-muted">{t("profile.empty.bioDetail")}</p>
                                        {isOwnProfile && (
                                            <p className="text-[11px] text-text-faint">{t("profile.empty.bioEditPrompt")}</p>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-xs text-text-muted leading-relaxed whitespace-pre-line break-words">
                                        {plainBioText}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Battlestation Gear Card (guarded by FEATURE_FLAGS.profileGear) */}
                        {showGearSection && (
                            <div
                                className={`bg-surface rounded-2xl p-5 flex flex-col gap-3 transition-all ${
                                    isCustomizeMode && isGearSectionHidden
                                        ? "opacity-55 ring-1 ring-dashed ring-accent-400/60"
                                        : ""
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <AppIcon icon={Monitor} className="text-primary text-sm" />
                                        <h2 className="text-sm font-bold text-text">
                                            {t("profile.battlestationLoadoutTitle", { defaultValue: "Góc máy & Thiết bị" })}
                                        </h2>
                                    </div>
                                    {isCustomizeMode && (
                                        <button
                                            type="button"
                                            onClick={() => handleToggleHideSection("connectedAccounts")}
                                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                                                isGearSectionHidden
                                                    ? "bg-accent-500/12 text-accent-400 hover:bg-accent-500/20"
                                                    : "bg-surface-inner text-text-muted hover:text-primary hover:bg-surface-hover"
                                            }`}
                                        >
                                            <AppIcon icon={isGearSectionHidden ? EyeSlash : Eye} className="text-xs" />
                                        </button>
                                    )}
                                </div>
                                {isCustomizeMode ? (
                                    <div className="flex flex-col gap-2.5">
                                        {gearCategories.map((cat) => (
                                            <div key={cat.value} className="flex flex-col gap-1">
                                                <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1.5">
                                                    <AppIcon icon={cat.icon} className={`${cat.color} text-xs`} />
                                                    <span>{cat.label}</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    maxLength={200}
                                                    value={gearData[cat.value] || ""}
                                                    onChange={(e) => handleGearChange(cat.value, e.target.value)}
                                                    placeholder={t("profile.battlestationPlaceholder", {
                                                        item: cat.value,
                                                        defaultValue: `Nhập ${cat.value}...`,
                                                    })}
                                                    className="w-full bg-surface-inner rounded-xl px-3 py-2 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : filledGear.length === 0 ? (
                                    <div className="py-5 px-3 rounded-xl bg-surface-inner text-text-muted text-xs text-center">
                                        {t("profile.battlestationEmpty", { defaultValue: "Chưa có thông tin thiết bị." })}
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-1.5">
                                        {filledGear.map((cat) => (
                                            <div
                                                key={cat.value}
                                                className="px-3 py-2 rounded-xl bg-surface-inner flex items-center justify-between gap-3 text-xs"
                                            >
                                                <div className="flex items-center gap-2 shrink-0 text-text-muted">
                                                    <AppIcon icon={cat.icon} className={`${cat.color} text-xs w-4`} />
                                                    <span className="font-semibold">{cat.value}</span>
                                                </div>
                                                <span className="font-semibold text-text truncate text-right" title={gearData[cat.value]}>
                                                    {gearData[cat.value]}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Quick Save / Cancel Bar inside Sticky Rail while Editing */}
                        {isCustomizeMode && (
                            <div className="bg-surface rounded-2xl p-3 flex items-center justify-end gap-2 shadow-md">
                                <button
                                    type="button"
                                    disabled={updateProfileMutation.isPending}
                                    onClick={handleDiscardEdit}
                                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface-inner hover:bg-surface-hover disabled:opacity-50 text-text-muted hover:text-text text-xs font-semibold transition-colors cursor-pointer"
                                >
                                    <X className="size-3.5" />
                                    <span>{t("profile.cancel", { defaultValue: "Hủy" })}</span>
                                </button>
                                <button
                                    type="button"
                                    disabled={isEditSaveDisabled || updateProfileMutation.isPending}
                                    onClick={() => {
                                        if (!isEditSaveDisabled && !updateProfileMutation.isPending) handleSaveEdit();
                                    }}
                                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                    {updateProfileMutation.isPending ? (
                                        <CircleNotch className="size-3.5 animate-spin" />
                                    ) : (
                                        <Check className="size-3.5" />
                                    )}
                                    <span>{t("profile.saveChanges", { defaultValue: "Lưu thay đổi" })}</span>
                                </button>
                            </div>
                        )}
                    </aside>
                )}

                {/* Right Content Stage */}
                <div className="flex-1 min-w-0 w-full flex flex-col gap-4">
                    {useFullTabBar ? (
                        <ProfileTabBar
                            activeTab={effectiveActiveTab}
                            onChange={setActiveTab}
                            showBookmarks={showBookmarks}
                            isOwnProfile={isOwnProfile}
                            t={t}
                        />
                    ) : (
                        <div className="sticky top-3 z-30 flex items-center justify-between gap-2 w-full">
                            <TabBar
                                items={filteredTabs}
                                value={effectiveActiveTab}
                                onChange={setActiveTab}
                                ariaLabel={t("profile.title", { defaultValue: "Profile sections" })}
                                variant="pill"
                                layout="scroll"
                                elevated
                            />

                            <div className="shrink-0">
                                {isOwnProfile ? (
                                    <button
                                        type="button"
                                        onClick={handleShareProfileLink}
                                        className="w-9 h-9 rounded-full bg-surface/95 backdrop-blur-md shadow-md flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
                                        title={t("profile.shareProfile")}
                                        aria-label={t("profile.shareProfile")}
                                    >
                                        <AppIcon icon={ShareNetwork} className="text-sm" />
                                    </button>
                                ) : (
                                    <div className="relative" ref={tabOverflowRef}>
                                        <button
                                            type="button"
                                            onClick={() => setShowTabOverflowMenu((v) => !v)}
                                            aria-label={t("profile.moreOptions")}
                                            className="w-9 h-9 rounded-full bg-surface/95 backdrop-blur-md shadow-md flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
                                        >
                                            <AppIcon icon={DotsThreeVertical} className="text-sm" />
                                        </button>
                                        {showTabOverflowMenu && (
                                            <div className="absolute right-0 top-full mt-2 w-48 bg-surface ring-1 ring-border-subtle rounded-xl p-1.5 z-50 animate-fade-in flex flex-col gap-0.5 shadow-2xl">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShowTabOverflowMenu(false);
                                                        void handleShareProfileLink();
                                                    }}
                                                    className="flex items-center gap-2.5 px-3 py-2 w-full text-left text-xs font-semibold text-text hover:bg-surface-hover rounded-lg transition-colors cursor-pointer"
                                                >
                                                    <AppIcon icon={LinkIcon} className="text-text-muted w-4" />
                                                    <span>{t("profile.copyProfileLink")}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShowTabOverflowMenu(false);
                                                        toast.info(t("profile.reportUser", { defaultValue: "Báo cáo người dùng" }));
                                                    }}
                                                    className="flex items-center gap-2.5 px-3 py-2 w-full text-left text-xs font-semibold text-accent-400 hover:bg-accent-500/12 rounded-lg transition-colors cursor-pointer"
                                                >
                                                    <AppIcon icon={Flag} className="w-4" />
                                                    <span>{t("profile.reportUser")}</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div key={effectiveActiveTab} className="w-full min-h-[420px] animate-tab-enter">
                        {effectiveActiveTab === "posts" && (
                            <PostsTab posts={displayPosts} isLoading={isPostsLoading} t={t} />
                        )}

                        {effectiveActiveTab === "games" && (
                            <GamesTab
                                games={displayedLibraryGames}
                                rawLibraryGames={rawLibraryGames}
                                isLoading={isLibraryGamesLoading}
                                isOwnProfile={isOwnProfile}
                                onSaveGame={handleSaveLibraryGame}
                                onAddGame={handleAddLibraryGame}
                                onDeleteGame={handleDeleteLibraryGame}
                                deletingGameId={deletingGameId}
                                isSubmitting={isAddingLibraryGame}
                                t={t}
                            />
                        )}

                        {isOwnProfile && effectiveActiveTab === "communities" && (
                            <CommunitiesTab
                                reputations={COMMUNITY_REPUTATIONS}
                                communities={displayCommunities}
                                isLoading={isCommunitiesLoading}
                                isOwnProfile={isOwnProfile}
                                t={t}
                            />
                        )}

                        {FEATURE_FLAGS.profileBadges && effectiveActiveTab === "achievements" && (
                            <AchievementsTab badges={badges} t={t} />
                        )}

                        {effectiveActiveTab === "friends" && (
                            <FriendsTab
                                friends={friendsList}
                                requests={friendRequestsList}
                                outgoingRequests={outgoingRequestsList}
                                blockedUsers={blockedUsersList}
                                currentUserId={user?.id}
                                isActionLoading={isFriendActionLoading}
                                isLoading={
                                    isFriendsLoading || isIncomingLoading || isOutgoingLoading || isBlockedLoading
                                }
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

                        {effectiveActiveTab === "bookmarks" && showBookmarks && <BookmarkList />}

                        {FEATURE_FLAGS.profileGuestbook && effectiveActiveTab === "guestbook" && (
                            <GuestbookTab
                                comments={displayedGuestbookComments}
                                newCommentText={newCommentText}
                                onChangeNewComment={setNewCommentText}
                                onSubmit={handleAddGuestbook}
                                onToggleLike={toggleLikeComment}
                                onDeleteComment={handleDeleteGuestbook}
                                deletingCommentId={deletingCommentId}
                                isLoading={isGuestbookLoading}
                                isSubmitting={isSendingGuestbook}
                                isLoggedIn={isLoggedIn}
                                onRequireLogin={() => navigate({ to: "/auth" })}
                                displayName={identity.name}
                                t={t}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Modals */}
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

            {FEATURE_FLAGS.profileBadges && isBadgeSelectorOpen && (
                <BadgeSelectorModal
                    badges={badges}
                    selectedBadgeId={selectedBadgeId}
                    onSelect={(id) => {
                        setSelectedBadgeId(id);
                        if (badgeStorageKey) {
                            try {
                                localStorage.setItem(badgeStorageKey, id);
                            } catch {
                                // Ignore storage error
                            }
                        }
                        setIsBadgeSelectorOpen(false);
                    }}
                    onClose={() => setIsBadgeSelectorOpen(false)}
                    t={t}
                />
            )}
        </div>
    );
};
