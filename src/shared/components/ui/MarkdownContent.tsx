import React from "react";
import { parseInlineMarkdown } from "./parseInlineMarkdown";

interface MarkdownContentProps {
    content: string;
    className?: string;
    isClamped?: boolean;
}

type Block =
    | { type: "code"; lang?: string; lines: string[] }
    | { type: "quote"; lines: string[] }
    | { type: "ul"; items: string[] }
    | { type: "ol"; items: string[] }
    | { type: "heading"; level: number; text: string }
    | { type: "hr" }
    | { type: "paragraph"; lines: string[] };

/**
 * Splits lines of text into structured markdown blocks.
 */
function parseBlocks(rawText: string): Block[] {
    const lines = rawText.split(/\r?\n/);
    const blocks: Block[] = [];

    let currentParagraph: string[] = [];
    let currentQuote: string[] = [];
    let currentUl: string[] = [];
    let currentOl: string[] = [];

    const flushParagraph = () => {
        if (currentParagraph.length > 0) {
            blocks.push({ type: "paragraph", lines: [...currentParagraph] });
            currentParagraph = [];
        }
    };

    const flushQuote = () => {
        if (currentQuote.length > 0) {
            blocks.push({ type: "quote", lines: [...currentQuote] });
            currentQuote = [];
        }
    };

    const flushUl = () => {
        if (currentUl.length > 0) {
            blocks.push({ type: "ul", items: [...currentUl] });
            currentUl = [];
        }
    };

    const flushOl = () => {
        if (currentOl.length > 0) {
            blocks.push({ type: "ol", items: [...currentOl] });
            currentOl = [];
        }
    };

    const flushAll = () => {
        flushParagraph();
        flushQuote();
        flushUl();
        flushOl();
    };

    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        // 1. Code Block Fence (```)
        if (trimmed.startsWith("```")) {
            flushAll();
            const lang = trimmed.slice(3).trim();
            const codeLines: string[] = [];
            i++;
            while (i < lines.length && !lines[i].trim().startsWith("```")) {
                codeLines.push(lines[i]);
                i++;
            }
            blocks.push({ type: "code", lang, lines: codeLines });
            i++;
            continue;
        }

        // 2. Empty / Blank Line
        if (trimmed.length === 0) {
            flushAll();
            i++;
            continue;
        }

        // 3. Horizontal Rule
        if (/^(---|___|\*\*\*)$/.test(trimmed)) {
            flushAll();
            blocks.push({ type: "hr" });
            i++;
            continue;
        }

        // 4. Headings (# H1, ## H2, etc.)
        const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
        if (headingMatch) {
            flushAll();
            blocks.push({
                type: "heading",
                level: headingMatch[1].length,
                text: headingMatch[2],
            });
            i++;
            continue;
        }

        // 5. Blockquote (> quote)
        if (/^>\s?/.test(line)) {
            flushParagraph();
            flushUl();
            flushOl();
            currentQuote.push(line.replace(/^>\s?/, ""));
            i++;
            continue;
        } else {
            flushQuote();
        }

        // 6. Unordered List (- item or * item)
        // Make sure it is not bold like **text**
        const ulMatch = line.match(/^[-*]\s+(.+)$/);
        if (ulMatch && !line.startsWith("**") && !line.startsWith("--")) {
            flushParagraph();
            flushQuote();
            flushOl();
            currentUl.push(ulMatch[1]);
            i++;
            continue;
        } else {
            flushUl();
        }

        // 7. Ordered List (1. item)
        const olMatch = line.match(/^\d+\.\s+(.+)$/);
        if (olMatch) {
            flushParagraph();
            flushQuote();
            flushUl();
            currentOl.push(olMatch[1]);
            i++;
            continue;
        } else {
            flushOl();
        }

        // 8. Normal text line -> paragraph
        currentParagraph.push(line);
        i++;
    }

    flushAll();
    return blocks;
}

export const MarkdownContent: React.FC<MarkdownContentProps> = ({
    content,
    className = "",
    isClamped = false,
}) => {
    if (!content) return null;

    const blocks = parseBlocks(content);

    return (
        <div className={`markdown-content flex flex-col ${isClamped ? "gap-1" : "gap-1.5"} ${className}`}>
            {blocks.map((block, index) => {
                const key = `block-${index}`;

                switch (block.type) {
                    case "code":
                        return (
                            <pre
                                key={key}
                                className="bg-surface-hover dark:bg-[#12161f] border border-border/50 rounded-lg p-3 text-xs font-mono overflow-x-auto text-text leading-normal"
                            >
                                <code>{block.lines.join("\n")}</code>
                            </pre>
                        );

                    case "quote":
                        return (
                            <blockquote
                                key={key}
                                className="border-l-3 border-primary/70 pl-3 py-1 italic text-text-muted bg-surface-hover/20 rounded-r text-sm"
                            >
                                {block.lines.map((line, lIdx) => (
                                    <div key={lIdx}>
                                        {parseInlineMarkdown(line, `${key}-q-${lIdx}`)}
                                    </div>
                                ))}
                            </blockquote>
                        );

                    case "ul":
                        return (
                            <ul key={key} className={`flex flex-col ${isClamped ? "gap-0.5" : "gap-1"} pl-1`}>
                                {block.items.map((item, itemIdx) => (
                                    <li key={itemIdx} className="flex items-start gap-2">
                                        <span className="text-primary font-bold select-none shrink-0 text-sm leading-normal">
                                            •
                                        </span>
                                        <span className="flex-1 min-w-0">
                                            {parseInlineMarkdown(item, `${key}-li-${itemIdx}`)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        );

                    case "ol":
                        return (
                            <ol key={key} className={`flex flex-col ${isClamped ? "gap-0.5" : "gap-1"} pl-1`}>
                                {block.items.map((item, itemIdx) => (
                                    <li key={itemIdx} className="flex items-start gap-2">
                                        <span className="text-primary font-semibold select-none shrink-0 text-xs mt-0.5 min-w-[1.2rem]">
                                            {itemIdx + 1}.
                                        </span>
                                        <span className="flex-1 min-w-0">
                                            {parseInlineMarkdown(item, `${key}-oli-${itemIdx}`)}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        );

                    case "heading": {
                        const Tag = (
                            block.level === 1
                                ? "h2"
                                : block.level === 2
                                ? "h3"
                                : block.level === 3
                                ? "h4"
                                : "h5"
                        ) as "h2" | "h3" | "h4" | "h5";

                        const headingClasses =
                            block.level === 1
                                ? "text-lg sm:text-xl font-black text-text mt-1"
                                : block.level === 2
                                ? "text-base sm:text-lg font-bold text-text mt-1"
                                : "text-sm sm:text-base font-bold text-text mt-0.5";

                        return (
                            <Tag key={key} className={headingClasses}>
                                {parseInlineMarkdown(block.text, `${key}-h`)}
                            </Tag>
                        );
                    }

                    case "hr":
                        return <hr key={key} className="border-border/60 my-1" />;

                    case "paragraph":
                        return (
                            <p key={key} className="leading-[1.45]">
                                {block.lines.map((line, lIdx) => (
                                    <React.Fragment key={lIdx}>
                                        {lIdx > 0 && <br />}
                                        {parseInlineMarkdown(line, `${key}-p-${lIdx}`)}
                                    </React.Fragment>
                                ))}
                            </p>
                        );
                }
            })}
        </div>
    );
};
