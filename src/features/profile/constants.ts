import { GameController as faGamepad, Crown as faCrown, Shield as faShieldHalved, Trophy as faTrophy, Fire as faFire, Clock as faClock, Medal as faMedal, Monitor as faDesktop, Headphones as faHeadphones, Cpu as faMicrochip, Mouse as faComputerMouse, Keyboard as faKeyboard, Microphone as faMicrophone, Stack as faLayerGroup, SpeakerHigh as faVolumeHigh, Television as faTv } from "@phosphor-icons/react";
import type {
    Badge, GearCategory, LibraryGame, FriendEntry, FriendRequest,
    GuestbookComment, ProfileIdentity, ProfileStatus, CommunityReputation, RecentActivityItem,
} from "./types";
import type { TranslateFn } from "@/shared/hooks/useTranslate";

export const DEFAULT_COVER = "";

/** Badge catalogue. Titles/descriptions are translated at call time via getBadgeCatalogue(t). */
export const getBadgeCatalogue = (t: TranslateFn): Badge[] => [
    { id: "clutch", title: t("profile.badges.clutchTitle"), desc: t("profile.badges.clutchDesc"), icon: faTrophy, color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30", badgeText: t("profile.badges.clutchBadgeText"), earnedDate: "18/06/2026", category: "FPS", unlocked: true },
    { id: "leader", title: t("profile.badges.leaderTitle"), desc: t("profile.badges.leaderDesc"), icon: faShieldHalved, color: "text-primary bg-primary/10 border-primary/30", badgeText: t("profile.badges.leaderBadgeText"), earnedDate: "05/05/2026", category: "Competitive", unlocked: true },
    { id: "outlaw", title: t("profile.badges.outlawTitle"), desc: t("profile.badges.outlawDesc"), icon: faFire, color: "text-rose-400 bg-rose-400/10 border-rose-400/30", badgeText: t("profile.badges.outlawBadgeText"), earnedDate: "12/04/2026", category: "Open World", unlocked: true },
    { id: "founder", title: t("profile.badges.founderTitle"), desc: t("profile.badges.founderDesc"), icon: faCrown, color: "text-amber-400 bg-amber-400/10 border-amber-400/30", badgeText: t("profile.badges.founderBadgeText"), earnedDate: "01/01/2026", category: "Platform", unlocked: true },
    { id: "shark", title: t("profile.badges.sharkTitle"), desc: t("profile.badges.sharkDesc"), icon: faMedal, color: "text-cyan-400 bg-cyan-400/10 border-cyan-400/30", badgeText: t("profile.badges.sharkBadgeText"), earnedDate: "20/03/2026", category: "Survival", unlocked: true },
    { id: "nightowl", title: t("profile.badges.nightOwlTitle"), desc: t("profile.badges.nightOwlDesc"), icon: faClock, color: "text-indigo-400 bg-indigo-400/10 border-indigo-400/30", badgeText: t("profile.badges.nightOwlBadgeText"), earnedDate: "14/02/2026", category: "Community", unlocked: true },
];

export const getGearCategories = (t: TranslateFn): GearCategory[] => [
    { value: "CPU", label: t("profile.gear.cpu"), icon: faMicrochip, color: "text-sky-400" },
    { value: "GPU", label: t("profile.gear.gpu"), icon: faTv, color: "text-emerald-400" },
    { value: "Monitor", label: t("profile.gear.monitor"), icon: faDesktop, color: "text-amber-400" },
    { value: "Mouse", label: t("profile.gear.mouse"), icon: faComputerMouse, color: "text-rose-400" },
    { value: "Keyboard", label: t("profile.gear.keyboard"), icon: faKeyboard, color: "text-purple-400" },
    { value: "Headphones", label: t("profile.gear.headphones"), icon: faHeadphones, color: "text-cyan-400" },
    { value: "Microphone", label: t("profile.gear.microphone"), icon: faMicrophone, color: "text-teal-300" },
    { value: "Mousepad", label: t("profile.gear.mousepad"), icon: faLayerGroup, color: "text-indigo-400" },
    { value: "Audio / DAC", label: t("profile.gear.audioDac"), icon: faVolumeHigh, color: "text-pink-400" },
    { value: "Controller / Other", label: t("profile.gear.controllerOther"), icon: faGamepad, color: "text-amber-300" },
];

export const GEAR_CATEGORIES: GearCategory[] = [
    { value: "CPU", label: "CPU (Processor)", icon: faMicrochip, color: "text-sky-400" },
    { value: "GPU", label: "GPU (Graphics Card)", icon: faTv, color: "text-emerald-400" },
    { value: "Monitor", label: "Monitor (Display)", icon: faDesktop, color: "text-amber-400" },
    { value: "Mouse", label: "Mouse (Gaming Mouse)", icon: faComputerMouse, color: "text-rose-400" },
    { value: "Keyboard", label: "Keyboard", icon: faKeyboard, color: "text-purple-400" },
    { value: "Headphones", label: "Headphones", icon: faHeadphones, color: "text-cyan-400" },
    { value: "Microphone", label: "Microphone", icon: faMicrophone, color: "text-teal-300" },
    { value: "Mousepad", label: "Mousepad", icon: faLayerGroup, color: "text-indigo-400" },
    { value: "Audio / DAC", label: "Audio / Soundcard", icon: faVolumeHigh, color: "text-pink-400" },
    { value: "Controller / Other", label: "Controller / Other", icon: faGamepad, color: "text-amber-300" },
];

export const DEFAULT_GEAR: Record<string, string> = {};

export const LIBRARY_GAMES: LibraryGame[] = [];

export const COMMUNITY_REPUTATIONS: CommunityReputation[] = [];

export const RECENT_ACTIVITIES: RecentActivityItem[] = [];

export const INITIAL_FRIENDS: FriendEntry[] = [];

export const INITIAL_FRIEND_REQUESTS: FriendRequest[] = [];

export const INITIAL_GUESTBOOK: GuestbookComment[] = [];

export const FRIEND_PROFILES: Record<string, ProfileIdentity> = {};

export const DEFAULT_STRANGER_STATUS: ProfileStatus = "online";
