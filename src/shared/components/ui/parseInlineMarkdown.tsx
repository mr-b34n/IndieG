import React from "react";
import { Link } from "@tanstack/react-router";
import { sanitizeUrl } from "@/shared/utils/sanitizeHtml";

interface InlineMatch {
    type: "bold" | "italic" | "strike" | "code" | "link" | "mention" | "hashtag";
    index: number;
    length: number;
    text: string;
    extra?: string;
}

/**
 * Searches for the earliest inline token in a substring.
 */
function findNextInlineToken(str: string): InlineMatch | null {
    let earliest: InlineMatch | null = null;

    const consider = (match: InlineMatch | null) => {
        if (!match) return;
        if (!earliest || match.index < earliest.index) {
            earliest = match;
        }
    };

    // 1. Inline Code: `code`
    const codeMatch = str.match(/`([^`\n]+)`/);
    if (codeMatch && codeMatch.index !== undefined) {
        consider({
            type: "code",
            index: codeMatch.index,
            length: codeMatch[0].length,
            text: codeMatch[1],
        });
    }

    // 2. Links: [title](url)
    const linkMatch = str.match(/\[([^\]\n]+)\]\(([^)\s\n]+)\)/);
    if (linkMatch && linkMatch.index !== undefined) {
        consider({
            type: "link",
            index: linkMatch.index,
            length: linkMatch[0].length,
            text: linkMatch[1],
            extra: linkMatch[2],
        });
    }

    // 3. Bold: **text** or __text__
    const boldMatch = str.match(/(\*\*|__)([^*\n]+?)\1/);
    if (boldMatch && boldMatch.index !== undefined) {
        consider({
            type: "bold",
            index: boldMatch.index,
            length: boldMatch[0].length,
            text: boldMatch[2],
        });
    }

    // 4. Strikethrough: ~~text~~
    const strikeMatch = str.match(/~~([^~\n]+?)~~/);
    if (strikeMatch && strikeMatch.index !== undefined) {
        consider({
            type: "strike",
            index: strikeMatch.index,
            length: strikeMatch[0].length,
            text: strikeMatch[1],
        });
    }

    // 5. Italic: *text* (not surrounded by *) or _text_ (not surrounded by _)
    const italicMatch = str.match(/(?:^|[^*_])(\*([^*\s\n][^*\n]*?)\*|_([^_\s\n][^_\n]*?)_)(?:[^*_]|$)/);
    if (italicMatch && italicMatch.index !== undefined) {
        const full = italicMatch[0];
        const inner = italicMatch[2] || italicMatch[3];
        const leadingCharLength = full.startsWith("*") || full.startsWith("_") ? 0 : 1;
        const actualIndex = italicMatch.index + leadingCharLength;
        const targetLen = (inner?.length ?? 0) + 2;
        consider({
            type: "italic",
            index: actualIndex,
            length: targetLen,
            text: inner,
        });
    }

    // 6. Mention: @username
    const mentionMatch = str.match(/(?:^|[\s(])(@[a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/);
    if (mentionMatch && mentionMatch.index !== undefined) {
        const full = mentionMatch[0];
        const tag = mentionMatch[1];
        const offset = full.indexOf(tag);
        consider({
            type: "mention",
            index: mentionMatch.index + offset,
            length: tag.length,
            text: tag,
        });
    }

    // 7. Hashtag: #tag
    const hashMatch = str.match(/(?:^|[\s(])(#[a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/);
    if (hashMatch && hashMatch.index !== undefined) {
        const full = hashMatch[0];
        const tag = hashMatch[1];
        const offset = full.indexOf(tag);
        consider({
            type: "hashtag",
            index: hashMatch.index + offset,
            length: tag.length,
            text: tag,
        });
    }

    return earliest;
}

/**
 * Parses inline formatting tags into safe React elements.
 */
export function parseInlineMarkdown(text: string, keyPrefix = "inline"): React.ReactNode[] {
    if (!text) return [];

    const nodes: React.ReactNode[] = [];
    let remaining = text;
    let nodeIndex = 0;

    while (remaining.length > 0) {
        const match = findNextInlineToken(remaining);
        if (!match) {
            nodes.push(remaining);
            break;
        }

        if (match.index > 0) {
            nodes.push(remaining.slice(0, match.index));
        }

        const key = `${keyPrefix}-${nodeIndex++}`;

        switch (match.type) {
            case "bold":
                nodes.push(
                    <strong key={key} className="font-bold text-text">
                        {parseInlineMarkdown(match.text, `${key}-b`)}
                    </strong>
                );
                break;
            case "italic":
                nodes.push(
                    <em key={key} className="italic text-text/95">
                        {parseInlineMarkdown(match.text, `${key}-i`)}
                    </em>
                );
                break;
            case "strike":
                nodes.push(
                    <del key={key} className="line-through text-text-muted/80">
                        {parseInlineMarkdown(match.text, `${key}-s`)}
                    </del>
                );
                break;
            case "code":
                nodes.push(
                    <code
                        key={key}
                        className="bg-surface-hover/80 px-1.5 py-0.5 rounded text-xs font-mono text-primary border border-border/40"
                    >
                        {match.text}
                    </code>
                );
                break;
            case "link": {
                const safeHref = sanitizeUrl(match.extra, true);
                const url = safeHref ?? "#";

                nodes.push(
                    <a
                        key={key}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                            if (!safeHref || url === "https://" || url === "#" || url === "http://") {
                                e.preventDefault();
                            }
                            e.stopPropagation();
                        }}
                        className="text-primary hover:underline font-semibold transition-colors break-all"
                    >
                        {parseInlineMarkdown(match.text, `${key}-a`)}
                    </a>
                );
                break;
            }
            case "mention":
                nodes.push(
                    <Link
                        key={key}
                        to="/profile/$userId"
                        params={{ userId: match.text }}
                        className="text-primary font-semibold hover:underline cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {match.text}
                    </Link>
                );
                break;
            case "hashtag":
                nodes.push(
                    <Link
                        key={key}
                        to="/search"
                        search={{ q: match.text, tab: "all", type: "all", page: 1, size: 10 }}
                        className="text-primary font-semibold hover:underline cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {match.text}
                    </Link>
                );
                break;
        }

        remaining = remaining.slice(match.index + match.length);
    }

    return nodes;
}
