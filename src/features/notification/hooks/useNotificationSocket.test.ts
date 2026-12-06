import { describe, it, expect } from "vitest";
import { resolveNotificationSocketUrl } from "./useNotificationSocket";

describe("resolveNotificationSocketUrl", () => {
  it("uses root /notifications namespace when API base URL is a relative proxy path like /api", () => {
    expect(resolveNotificationSocketUrl("/api")).toBe("/notifications");
    expect(resolveNotificationSocketUrl("/api/")).toBe("/notifications");
    expect(resolveNotificationSocketUrl("/")).toBe("/notifications");
  });

  it("extracts origin and appends /notifications for full HTTP(S) URLs", () => {
    expect(resolveNotificationSocketUrl("http://localhost:3636")).toBe(
      "http://localhost:3636/notifications"
    );
    expect(resolveNotificationSocketUrl("https://api.ludon.gg/api")).toBe(
      "https://api.ludon.gg/notifications"
    );
  });

  it("returns empty string when baseUrl is empty", () => {
    expect(resolveNotificationSocketUrl("")).toBe("");
  });
});
