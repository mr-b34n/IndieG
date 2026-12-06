import { LudonLogoIcon } from "@/shared/components/logo/LudonLogo";
import { UserAvatar } from "@/shared/components/ui/UserAvatar";
import type { TranslateFn } from "@/shared/hooks/useTranslate";
import type { AuthMode, AuthUser } from "../../types";

interface AuthSuccessStageProps {
    user: AuthUser;
    mode: AuthMode;
    isExiting: boolean;
    t: TranslateFn;
}

export function AuthSuccessStage({ user, mode, isExiting, t }: AuthSuccessStageProps) {
    const displayName = user.name || user.username;
    return (
        <div
            className={`w-full max-w-md py-12 px-4 flex flex-col items-center text-center select-none transition-all duration-350 ease-out ${
                isExiting
                    ? "opacity-0 scale-95 -translate-y-1 pointer-events-none"
                    : "opacity-100 scale-100 translate-y-0 animate-fade-in"
            }`}
        >
            <div className="relative mb-6">
                <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-full overflow-hidden border-2 border-primary/80 p-0.5 bg-surface shadow-sm">
                    <UserAvatar
                        src={user.avatar_url || user.avatarUrl}
                        name={displayName}
                        className="w-full h-full select-none"
                        textClassName="text-2xl font-sans"
                    />
                </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
                {mode === "register"
                    ? t("auth.welcomeToLudon", { name: displayName })
                    : t("auth.welcomeBackUser", { name: displayName })}
            </h2>

            <p className="text-sm sm:text-base text-text-muted mt-2 font-sans">
                {t("auth.gamingSpaceReady")}
            </p>
        </div>
    );
}

interface AuthLoadingStageProps {
    statusText: string;
    t: TranslateFn;
}

export function AuthLoadingStage({ statusText, t }: AuthLoadingStageProps) {
    return (
        <div className="w-full max-w-md py-12 px-4 flex flex-col items-center text-center select-none animate-fade-in">
            <div className="relative mb-6 flex items-center justify-center">
                <div className="w-14 h-14 sm:w-16 sm:h-16 text-primary flex items-center justify-center animate-pulse">
                    <LudonLogoIcon />
                </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text">
                {t("auth.connectingTitle")}
            </h2>

            <p className="text-sm text-text-muted mt-2 h-5 transition-opacity duration-300 font-sans">
                {statusText}
            </p>

            <div className="w-36 sm:w-44 h-1 rounded-full bg-surface-inner border border-border/40 overflow-hidden mt-6 relative">
                <div className="h-full bg-primary rounded-full animate-indeterminate-line" />
            </div>
        </div>
    );
}
