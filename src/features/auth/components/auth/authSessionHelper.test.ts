import { describe, it, expect } from "vitest";
import {
    extractAuthPayload,
    buildAuthUserFromProfile,
    extractAuthErrorMessage,
} from "./authSessionHelper";
import type { AuthLoginResponse } from "@/shared/api/types";
import type { AuthUser } from "../../types";

describe("authSessionHelper", () => {
    it("extracts tokens and user profile from top-level and nested response shapes", () => {
        const res = {
            accessToken: "acc-1",
            refreshToken: "ref-1",
            user: { id: "u1", username: "player1", email: "p1@ludon.gg" },
        } as unknown as AuthLoginResponse;

        const payload = extractAuthPayload(res);
        expect(payload.accessToken).toBe("acc-1");
        expect(payload.refreshToken).toBe("ref-1");
        expect(payload.userProfile?.username).toBe("player1");

        const nested = {
            data: {
                token: "acc-2",
                refresh_token: "ref-2",
                user: { id: "u2", username: "player2" },
            },
        } as unknown as AuthLoginResponse;
        const nestedPayload = extractAuthPayload(nested);
        expect(nestedPayload.accessToken).toBe("acc-2");
        expect(nestedPayload.refreshToken).toBe("ref-2");
        expect(nestedPayload.userProfile?.id).toBe("u2");
    });

    it("maps profile fields onto fallback AuthUser safely", () => {
        const fallback: AuthUser = {
            id: "tmp",
            email: "a@b.com",
            username: "a",
            name: "a",
            role: "user",
            isVerified: false,
        };
        const user = buildAuthUserFromProfile(
            { id: "real-1", username: "vanguard", avatarUrl: "https://cdn/av.webp", isEmailVerified: true, role: "admin" },
            fallback
        );
        expect(user.id).toBe("real-1");
        expect(user.username).toBe("vanguard");
        expect(user.avatarUrl).toBe("https://cdn/av.webp");
        expect(user.isVerified).toBe(true);
        expect(user.role).toBe("admin");
    });

    it("extracts readable error messages from Error, plain objects, and unknown values", () => {
        expect(extractAuthErrorMessage(new Error("Invalid credentials"), "fallback")).toBe("Invalid credentials");
        expect(extractAuthErrorMessage({ message: "Rate limited" }, "fallback")).toBe("Rate limited");
        expect(extractAuthErrorMessage(null, "fallback")).toBe("fallback");
    });
});
