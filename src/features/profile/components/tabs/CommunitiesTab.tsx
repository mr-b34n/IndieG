import { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { AppIcon } from "@/shared/components/ui/Icon";
import { Users, MagnifyingGlass, X, Check } from "@phosphor-icons/react";
import type { CommunityReputation } from "../../types";
import type { CommunityDto } from "@/shared/api/types";
import { DEFAULT_BG } from "@/shared/constants/images";
import { useTranslation, type TranslateFn } from "@/shared/hooks/useTranslate";

interface CommunitiesTabProps {
    reputations?: CommunityReputation[];
    communities?: CommunityDto[];
    isLoading?: boolean;
    isOwnProfile?: boolean;
    t?: TranslateFn;
}

export const CommunitiesTab = ({
    reputations = [],
    communities = [],
    isLoading = false,
    isOwnProfile = true,
    t: propT,
}: CommunitiesTabProps) => {
    const { t: hookT } = useTranslation();
    const t = propT || hookT;
    const navigate = useNavigate();

    const [searchQuery, setSearchQuery] = useState("");
    const [failedBanners, setFailedBanners] = useState<Record<string, boolean>>({});
    const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

    const displayItems = useMemo(() => {
        return communities.length > 0
            ? communities.map((c) => {
                  const membersCount = c.members || c.membersCount || 0;
                  return {
                      id: c.id,
                      name: c.name,
                      icon: c.logo ? c.logo : "🎮",
                      banner: c.backdrop || c.banner || DEFAULT_BG,
                      members: membersCount,
                      online: membersCount > 0 ? Math.floor(membersCount * 0.15) : 0,
                      tier: c.category || t("profile.defaultCommunityTier"),
                      role: (c as { role?: string }).role?.toUpperCase() === "ADMIN" ? "ADMIN" : "MEMBER",
                      joined: isOwnProfile || Boolean((c as { joined?: boolean }).joined),
                  };
              })
            : reputations.map((rep) => {
                  const count = rep.postCount || 0;
                  return {
                      id: rep.id,
                      name: rep.name,
                      icon: rep.icon,
                      banner: DEFAULT_BG,
                      members: count,
                      online: count > 0 ? Math.floor(count * 0.15) : 0,
                      tier: rep.tier,
                      role: "MEMBER",
                      joined: isOwnProfile,
                  };
              });
    }, [communities, reputations, isOwnProfile, t]);

    const filteredItems = useMemo(() => {
        if (!searchQuery.trim()) return displayItems;
        const query = searchQuery.toLowerCase().trim();
        return displayItems.filter(
            (item) =>
                item.name.toLowerCase().includes(query) ||
                item.tier.toLowerCase().includes(query)
        );
    }, [displayItems, searchQuery]);

    return (
        <div className="flex flex-col gap-4 w-full animate-fade-in">
            {/* Search Bar */}
            {displayItems.length > 0 && (
                <div className="relative w-full sm:w-72">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <AppIcon icon={MagnifyingGlass} className="text-text-faint text-xs" />
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t("profile.searchCommunitiesPlaceholder")}
                        className="w-full bg-surface rounded-xl pl-9 pr-8 py-2.5 text-xs text-text placeholder:text-text-faint focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            aria-label={t("common.clear", { defaultValue: "Xóa" })}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-faint hover:text-text cursor-pointer"
                        >
                            <AppIcon icon={X} className="text-xs" />
                        </button>
                    )}
                </div>
            )}

            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-44 rounded-2xl bg-surface overflow-hidden">
                            <div className="h-20 w-full skeleton-fb" />
                            <div className="p-4 flex flex-col gap-2">
                                <div className="h-4 w-36 rounded-lg skeleton-fb" />
                                <div className="h-3 w-24 rounded-lg skeleton-fb" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : displayItems.length === 0 ? (
                <div className="w-full bg-surface rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-2xl">
                        <AppIcon icon={Users} />
                    </div>
                    <h4 className="text-base font-bold text-text">{t("profile.empty.communitiesTitle")}</h4>
                    <p className="text-xs text-text-muted max-w-sm leading-relaxed">
                        {t("profile.empty.communitiesDesc")}
                    </p>
                </div>
            ) : filteredItems.length === 0 ? (
                <div className="w-full bg-surface rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-surface-inner flex items-center justify-center text-text-faint text-xl">
                        <AppIcon icon={MagnifyingGlass} />
                    </div>
                    <h4 className="text-sm font-bold text-text">{t("profile.noCommunitiesMatchedTitle")}</h4>
                    <p className="text-xs text-text-muted max-w-sm">
                        {t("profile.noCommunitiesMatchedDesc", { query: searchQuery })}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredItems.map((item) => (
                        <div
                            key={item.id}
                            onClick={() =>
                                navigate({ to: "/community/$communityId", params: { communityId: String(item.id) } })
                            }
                            className="flex flex-col rounded-2xl bg-surface hover:bg-surface-hover/40 overflow-hidden group transition-colors cursor-pointer"
                        >
                            {/* Atmospheric Mini Banner */}
                            <div className="h-20 w-full relative overflow-hidden bg-surface-inner">
                                <img
                                    src={failedBanners[String(item.id)] ? DEFAULT_BG : item.banner}
                                    alt={item.name}
                                    onError={() =>
                                        setFailedBanners((prev) => ({ ...prev, [String(item.id)]: true }))
                                    }
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                                {item.role === "ADMIN" && (
                                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-gold-500/20 text-gold-400 text-[10px] font-bold backdrop-blur-sm">
                                        {t("profile.communityRoleAdmin")}
                                    </span>
                                )}
                            </div>

                            <div className="p-4 pt-0 relative flex flex-col flex-1">
                                <div className="w-12 h-12 rounded-xl bg-surface-inner ring-4 ring-surface -mt-6 mb-2.5 flex items-center justify-center overflow-hidden z-10 shrink-0">
                                    {typeof item.icon === "string" && item.icon.startsWith("http") && !failedLogos[String(item.id)] ? (
                                        <img
                                            src={item.icon}
                                            alt={item.name}
                                            onError={() =>
                                                setFailedLogos((prev) => ({ ...prev, [String(item.id)]: true }))
                                            }
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <span className="text-xl">{typeof item.icon === "string" && !item.icon.startsWith("http") ? item.icon : "🎮"}</span>
                                    )}
                                </div>

                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex flex-col min-w-0">
                                        <h4 className="font-bold text-text text-sm truncate group-hover:text-primary transition-colors">
                                            {item.name}
                                        </h4>
                                        <div className="flex items-center gap-2.5 text-xs text-text-muted mt-1 tabular-nums">
                                            <span className="truncate">
                                                {t("profile.communityMembersCount", {
                                                    count:
                                                        typeof item.members === "number"
                                                            ? item.members.toLocaleString()
                                                            : item.members,
                                                })}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 truncate">
                                                <span className="w-1.5 h-1.5 rounded-full bg-success-500 shrink-0" />
                                                {t("profile.communityOnlineCount", {
                                                    count: item.online.toLocaleString(),
                                                })}
                                            </span>
                                        </div>
                                    </div>

                                    {item.joined && (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate({
                                                    to: "/community/$communityId",
                                                    params: { communityId: String(item.id) },
                                                });
                                            }}
                                            className="shrink-0 px-3 py-1.5 rounded-xl bg-primary-soft text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                            <AppIcon icon={Check} className="text-[11px]" />
                                            <span>{t("profile.joinedBadge")}</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
