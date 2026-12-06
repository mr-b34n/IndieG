export function getFacebookSnippet(text: string, maxLen = 220): string {
    const cleanLines = text
        .split(/\r?\n/)
        .map((l) => l.replace(/^#{1,6}\s+/, "").replace(/^>\s?/, "").replace(/^```\w*/, "").replace(/^[-*]\s+/, ""))
        .filter((l) => l.trim().length > 0);

    const firstTwo = cleanLines.slice(0, 2).join(" ");
    if (firstTwo.length <= maxLen && cleanLines.length <= 2) {
        return firstTwo;
    }
    const sliced = firstTwo.slice(0, maxLen);
    const lastSpace = sliced.lastIndexOf(" ");
    return (lastSpace > 140 ? sliced.slice(0, lastSpace) : sliced).trim();
}
