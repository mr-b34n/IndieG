import { translate as defaultTranslate } from "@/shared/hooks/useTranslate";

export function formatTimeAgo(
    timeAgo: string | undefined | null,
    t?: (key: string, options?: Record<string, unknown>) => string
): string {
    const tr = t || defaultTranslate;

    if (!timeAgo) return tr("time.justNow");

    // Try parsing as ISO date
    const date = new Date(timeAgo);
    if (!isNaN(date.getTime()) && timeAgo.includes('T') && timeAgo.includes('Z')) {
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diffInSeconds < 60) {
            return tr("time.justNow");
        } else if (diffInSeconds < 3600) {
            const minutes = Math.floor(diffInSeconds / 60);
            return tr("time.minutesAgo", { count: minutes });
        } else if (diffInSeconds < 86400) {
            const hours = Math.floor(diffInSeconds / 3600);
            return tr("time.hoursAgo", { count: hours });
        } else if (diffInSeconds < 2592000) {
            const days = Math.floor(diffInSeconds / 86400);
            return tr("time.daysAgo", { count: days });
        } else if (diffInSeconds < 31536000) {
            const months = Math.floor(diffInSeconds / 2592000);
            return tr("time.monthsAgo", { count: months });
        } else {
            const years = Math.floor(diffInSeconds / 31536000);
            return tr("time.yearsAgo", { count: years });
        }
    }

    const lower = timeAgo.toLowerCase().trim();

    if (lower === 'vừa xong' || lower === 'just now' || lower.includes('vừa xong') || lower.includes('just now')) {
        return tr("time.justNow");
    }

    // Match numbers and units (minute, hour, day, month, year)
    const match = timeAgo.match(/(\d+)\s*(giờ|giờ|hours|hour|phút|phút|minutes|minute|mins|min|ngày|ngày|days|day|tháng|tháng|months|month|năm|years|year)\s*(trước|ago)?/i);
    if (match) {
        const num = parseInt(match[1], 10);
        const unit = match[2].toLowerCase();

        if (unit.startsWith('giờ') || unit.startsWith('giờ') || unit.startsWith('hour')) {
            return tr("time.hoursAgo", { count: num });
        }
        if (unit.startsWith('phút') || unit.startsWith('phút') || unit.startsWith('min')) {
            return tr("time.minutesAgo", { count: num });
        }
        if (unit.startsWith('ngày') || unit.startsWith('ngày') || unit.startsWith('day')) {
            return tr("time.daysAgo", { count: num });
        }
        if (unit.startsWith('tháng') || unit.startsWith('tháng') || unit.startsWith('month')) {
            return tr("time.monthsAgo", { count: num });
        }
        if (unit.startsWith('năm') || unit.startsWith('year')) {
            return tr("time.yearsAgo", { count: num });
        }
    }

    return timeAgo;
}
