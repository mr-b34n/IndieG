import { describe, it, expect, vi, beforeEach } from "vitest";
import { overlayManager } from "./overlayManager";

describe("overlayManager Escape priority stack", () => {
    beforeEach(() => {
        // Clear any leftover entries
        while (overlayManager.hasOpenOverlays()) {
            overlayManager.handleEscape();
        }
    });

    it("closes higher-priority dropdown/menu (40) or modal (120) before exiting post-detail (5)", () => {
        const closePostDetail = vi.fn();
        const closeMenu = vi.fn();
        const closeReportModal = vi.fn();

        overlayManager.register({
            id: "post-detail-1",
            close: closePostDetail,
            priority: 5,
            createdAt: 1,
        });
        overlayManager.register({
            id: "post-action-menu-1",
            close: closeMenu,
            priority: 40,
            createdAt: 2,
        });
        overlayManager.register({
            id: "report-modal-1",
            close: closeReportModal,
            priority: 120,
            createdAt: 3,
        });

        expect(overlayManager.getTopOverlay()?.id).toBe("report-modal-1");

        overlayManager.handleEscape();
        expect(closeReportModal).toHaveBeenCalledTimes(1);
        expect(closeMenu).not.toHaveBeenCalled();
        expect(closePostDetail).not.toHaveBeenCalled();

        overlayManager.handleEscape();
        expect(closeMenu).toHaveBeenCalledTimes(1);
        expect(closePostDetail).not.toHaveBeenCalled();

        overlayManager.handleEscape();
        expect(closePostDetail).toHaveBeenCalledTimes(1);
        expect(overlayManager.hasOpenOverlays()).toBe(false);
    });
});
