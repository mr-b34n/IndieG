import { Compass as faCompass, Fire as faFire, Stack as faLayerGroup } from "@phosphor-icons/react";
import { translate } from "@/shared/hooks/useTranslate";
import { type CommunityData, type CommunityTabKey } from "./types";

export const TAG_CLASSES = [
    "bg-surface-hover/70 text-text-muted border border-border/50 hover:bg-surface-hover transition-colors",
];

export const BANNER_GRADIENTS = [
    "from-brand-500/60 via-brand-400/20 to-transparent",
    "from-accent-500/60 via-accent-400/20 to-transparent",
    "from-success-500/60 via-success-400/20 to-transparent",
    "from-tag-5/60 via-tag-5/20 to-transparent",
];

export const COMMUNITY_TABS: { key: CommunityTabKey; label: string; icon: typeof faCompass }[] = [
    { key: "discover", get label() { return translate("community.tabDiscover"); }, icon: faCompass },
    { key: "trending", get label() { return translate("community.tabTrending"); }, icon: faFire },
    { key: "joined", get label() { return translate("community.tabJoined"); }, icon: faLayerGroup },
];

export const INITIAL_COMMUNITIES: CommunityData[] = [];

export const formatCompactNumber = (num?: number | null | string): string => {
    if (num === null || num === undefined) {
        return "0";
    }
    const val = typeof num === "number" ? num : Number(num);
    if (isNaN(val)) {
        return "0";
    }
    if (val >= 1_000_000) {
        return (val / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'M';
    }
    if (val >= 1_000) {
        return (val / 1_000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'k';
    }
    return val.toString();
};

