import type { BioDocument, BioBlock, BioSpan, BioFont, BioColor, BioAlign } from "./types";
import { VALID_FONTS, VALID_COLORS, VALID_ALIGNS, createDefaultBioDocument, getBioFontClass, getBioColorClass } from "./bioDocument";

/**
 * Escapes HTML characters for safe innerHTML generation
 */
export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Converts a validated BioDocument into an editable HTML structure
 * that exactly mimics the rendered profile and supports contentEditable.
 */
export function bioDocumentToHtml(doc: BioDocument): string {
    if (!doc.blocks || doc.blocks.length === 0) {
        return `<div data-block="true" data-block-idx="0" data-align="left" class="min-h-[1.35rem] leading-relaxed break-words text-left"><span data-font="inter" data-color="default" data-bold="false" data-italic="false" data-strike="false" class="font-bio-inter text-bio-default font-normal"><br></span></div>`;
    }

    return doc.blocks
        .map((block, bIdx) => {
            const align = VALID_ALIGNS.has(block.align as BioAlign) ? (block.align as BioAlign) : "left";
            const alignCls =
                align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left";

            const spans = block.spans && block.spans.length > 0
                ? block.spans
                : [{ text: "", font: "inter" as BioFont, color: "default" as BioColor }];

            const spansHtml = spans
                .map((span) => {
                    const font = VALID_FONTS.has(span.font as BioFont) ? (span.font as BioFont) : "inter";
                    const color = VALID_COLORS.has(span.color as BioColor) ? (span.color as BioColor) : "default";
                    const fontCls = getBioFontClass(font);
                    const colorCls = getBioColorClass(color);
                    const boldCls = span.bold ? "font-bold" : "font-normal";
                    const italicCls = span.italic ? "italic" : "";
                    const strikeCls = span.strikethrough ? "line-through" : "";

                    const escaped = escapeHtml(span.text);
                    const inner = escaped || (spans.length === 1 ? "<br>" : "");

                    return `<span data-font="${font}" data-color="${color}" data-bold="${Boolean(span.bold)}" data-italic="${Boolean(span.italic)}" data-strike="${Boolean(span.strikethrough)}" class="${fontCls} ${colorCls} ${boldCls} ${italicCls} ${strikeCls} transition-colors">${inner}</span>`;
                })
                .join("");

            return `<div data-block="true" data-block-idx="${bIdx}" data-align="${align}" class="min-h-[1.35rem] leading-relaxed break-words ${alignCls}">${spansHtml || "<br>"}</div>`;
        })
        .join("");
}

/**
 * Parses the contentEditable DOM structure back into a validated BioDocument
 */
export function domToBioDocument(container: HTMLElement): BioDocument {
    const blocks: BioBlock[] = [];
    const childNodes = Array.from(container.childNodes);
    const blockElements: HTMLElement[] = [];

    for (const node of childNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
            blockElements.push(node as HTMLElement);
        } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
            const div = document.createElement("div");
            div.textContent = node.textContent;
            blockElements.push(div);
        }
    }

    if (blockElements.length === 0) {
        return createDefaultBioDocument();
    }

    for (const el of blockElements) {
        let align: BioAlign = "left";
        const dataAlign = el.getAttribute("data-align");
        if (dataAlign && VALID_ALIGNS.has(dataAlign as BioAlign)) {
            align = dataAlign as BioAlign;
        } else if (el.classList.contains("text-center") || el.style.textAlign === "center") {
            align = "center";
        } else if (el.classList.contains("text-right") || el.style.textAlign === "right") {
            align = "right";
        }

        const spans: BioSpan[] = [];
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let currentTextNode: Node | null = walker.nextNode();

        while (currentTextNode) {
            const rawText = currentTextNode.textContent || "";
            if (rawText) {
                let font: BioFont = "inter";
                let color: BioColor = "default";
                let bold = false;
                let italic = false;
                let strikethrough = false;

                let curr: HTMLElement | null = currentTextNode.parentElement;
                while (curr && curr !== el && el.contains(curr)) {
                    const dFont = curr.getAttribute("data-font");
                    if (dFont && VALID_FONTS.has(dFont as BioFont)) {
                        font = dFont as BioFont;
                    } else {
                        for (const f of VALID_FONTS) {
                            if (curr.classList.contains(`font-bio-${f}`)) font = f;
                        }
                    }

                    const dColor = curr.getAttribute("data-color");
                    if (dColor && VALID_COLORS.has(dColor as BioColor)) {
                        color = dColor as BioColor;
                    } else {
                        for (const c of VALID_COLORS) {
                            if (curr.classList.contains(`text-bio-${c}`)) color = c;
                        }
                    }

                    if (
                        curr.getAttribute("data-bold") === "true" ||
                        curr.classList.contains("font-bold") ||
                        curr.tagName === "B" ||
                        curr.tagName === "STRONG"
                    ) {
                        bold = true;
                    }

                    if (
                        curr.getAttribute("data-italic") === "true" ||
                        curr.classList.contains("italic") ||
                        curr.tagName === "I" ||
                        curr.tagName === "EM"
                    ) {
                        italic = true;
                    }

                    if (
                        curr.getAttribute("data-strike") === "true" ||
                        curr.classList.contains("line-through") ||
                        curr.tagName === "S" ||
                        curr.tagName === "STRIKE" ||
                        curr.tagName === "DEL"
                    ) {
                        strikethrough = true;
                    }

                    curr = curr.parentElement;
                }

                spans.push({
                    text: rawText.replace(/\u00a0/g, " "),
                    font,
                    color,
                    bold,
                    italic,
                    strikethrough,
                });
            }
            currentTextNode = walker.nextNode();
        }

        // Merge adjacent spans with identical formatting
        const mergedSpans: BioSpan[] = [];
        for (const span of spans) {
            const prev = mergedSpans[mergedSpans.length - 1];
            if (
                prev &&
                prev.font === span.font &&
                prev.color === span.color &&
                Boolean(prev.bold) === Boolean(span.bold) &&
                Boolean(prev.italic) === Boolean(span.italic) &&
                Boolean(prev.strikethrough) === Boolean(span.strikethrough)
            ) {
                prev.text += span.text;
            } else {
                mergedSpans.push({ ...span });
            }
        }

        if (mergedSpans.length === 0) {
            mergedSpans.push({
                text: "",
                font: "inter",
                color: "default",
            });
        }

        blocks.push({
            type: "paragraph",
            align,
            spans: mergedSpans,
        });
    }

    return {
        version: 1,
        blocks: blocks.length > 0 ? blocks : createDefaultBioDocument().blocks,
    };
}
