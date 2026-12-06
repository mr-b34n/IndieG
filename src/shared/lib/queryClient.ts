import { QueryClient, MutationCache } from "@tanstack/react-query";
import { toast } from "@/shared/store/useToastStore";
import { translate } from "@/shared/hooks/useTranslate";

export const queryClient = new QueryClient({
    mutationCache: new MutationCache({
        onError: (error, _variables, _context, mutation) => {
            const meta = mutation.meta as { suppressGlobalToast?: boolean } | undefined;
            if (meta?.suppressGlobalToast) return;

            const errorMessage =
                error instanceof Error
                    ? error.message
                    : typeof error === "string"
                    ? error
                    : translate("errors.actionFailed");

            toast.error(errorMessage);
        },
    }),
    defaultOptions: {
        queries: {
            staleTime: 1000 * 60 * 3, // 3 minutes fresh time
            gcTime: 1000 * 60 * 8, // 8 minutes in-memory cache retention (prevents long-session RAM bloat)
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
                if (error && typeof error === "object" && "status" in error) {
                    const status = (error as { status: number }).status;
                    if (status === 503 || (status >= 400 && status < 500)) {
                        return false;
                    }
                }
                return failureCount < 1;
            },
        },
    },
});
