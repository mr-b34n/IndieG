import { useRef, useState } from "react";
import type { ProfileTab } from "../types";
import type { TranslateFn } from "@/shared/hooks/useTranslate";
import { AppIcon } from "@/shared/components/ui/Icon";
import { TabBar } from "@/shared/components/ui/TabBar";
import { ShareNetwork, DotsThreeVertical, Link as LinkIcon, Flag } from "@phosphor-icons/react";
import { toast } from "@/shared/store/useToastStore";
import { useClickOutside } from "../hooks/useClickOutside";

interface ProfileTabBarProps {
    activeTab: ProfileTab;
    onChange: (tab: ProfileTab) => void;
    showBookmarks?: boolean;
    isOwnProfile?: boolean;
    t: TranslateFn;
}

export const ProfileTabBar = ({
    activeTab,
    onChange,
    showBookmarks = true,
    isOwnProfile = false,
    t,
}: ProfileTabBarProps) => {
    const tabs: { id: ProfileTab; label: string }[] = [
        { id: "posts", label: t("profile.tabs.posts") },
        { id: "games", label: t("profile.tabs.library") },
        { id: "communities", label: t("profile.tabs.communities") },
        { id: "friends", label: t("profile.friendsWidgetTitle") },
        { id: "achievements", label: t("profile.tabs.achievements") },
        { id: "guestbook", label: t("profile.guestbookTitle") },
        ...(showBookmarks ? [{ id: "bookmarks" as ProfileTab, label: t("common.bookmark") }] : []),
    ];

    const [showOverflowMenu, setShowOverflowMenu] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    useClickOutside(menuRef, () => setShowOverflowMenu(false), showOverflowMenu);

    const handleShare = async () => {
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

    return (
        <div className="sticky top-3 z-30 flex items-center justify-between gap-2 w-full">
            <TabBar
                items={tabs}
                value={activeTab}
                onChange={onChange}
                ariaLabel={t("profile.title", { defaultValue: "Profile sections" })}
                variant="pill"
                layout="scroll"
                elevated
            />

            {/* Single Utility Button */}
            <div className="shrink-0">
                {isOwnProfile ? (
                    <button
                        type="button"
                        onClick={handleShare}
                        className="w-9 h-9 rounded-full bg-surface/95 backdrop-blur-md shadow-md flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
                        title={t("profile.shareProfile")}
                        aria-label={t("profile.shareProfile")}
                    >
                        <AppIcon icon={ShareNetwork} className="text-sm" />
                    </button>
                ) : (
                    <div className="relative" ref={menuRef}>
                        <button
                            type="button"
                            onClick={() => setShowOverflowMenu((v) => !v)}
                            aria-label={t("profile.moreOptions")}
                            className="w-9 h-9 rounded-full bg-surface/95 backdrop-blur-md shadow-md flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
                        >
                            <AppIcon icon={DotsThreeVertical} className="text-sm" />
                        </button>

                        {showOverflowMenu && (
                            <div className="absolute right-0 top-full mt-2 w-48 bg-surface ring-1 ring-border-subtle rounded-xl p-1.5 z-50 animate-fade-in flex flex-col gap-0.5 shadow-2xl">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowOverflowMenu(false);
                                        handleShare();
                                    }}
                                    className="flex items-center gap-2.5 px-3 py-2 w-full text-left text-xs font-semibold text-text hover:bg-surface-hover rounded-lg transition-colors cursor-pointer"
                                >
                                    <AppIcon icon={LinkIcon} className="text-text-muted w-4" />
                                    <span>{t("profile.copyProfileLink")}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowOverflowMenu(false);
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
    );
};
