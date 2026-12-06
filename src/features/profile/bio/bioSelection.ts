export interface SelectionOffsets {
    startBlockIdx: number;
    startOffset: number;
    endBlockIdx: number;
    endOffset: number;
}

/**
 * Calculates block indices and character offsets from current window.getSelection()
 */
export function getSelectionOffsets(container: HTMLElement): SelectionOffsets | null {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);

    if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
        return null;
    }

    const blocks = Array.from(container.querySelectorAll<HTMLElement>("[data-block='true']"));
    if (blocks.length === 0) return null;

    const findBlockAndOffset = (node: Node, offset: number) => {
        let blockEl: HTMLElement | null = null;
        let curr: Node | null = node;
        while (curr && curr !== container) {
            if (curr.nodeType === Node.ELEMENT_NODE && (curr as HTMLElement).getAttribute("data-block") === "true") {
                blockEl = curr as HTMLElement;
                break;
            }
            curr = curr.parentNode;
        }

        if (!blockEl) {
            blockEl = blocks[0];
        }

        const blockIdx = Math.max(0, blocks.indexOf(blockEl));

        // Compute char offset within this block element
        let charOffset = 0;
        const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT);
        let textNode: Node | null = walker.nextNode();
        while (textNode) {
            if (textNode === node) {
                return { blockIdx, charOffset: charOffset + offset };
            }
            charOffset += textNode.textContent?.length || 0;
            textNode = walker.nextNode();
        }

        return { blockIdx, charOffset };
    };

    const start = findBlockAndOffset(range.startContainer, range.startOffset);
    const end = findBlockAndOffset(range.endContainer, range.endOffset);

    // Normalize so start <= end
    if (start.blockIdx > end.blockIdx || (start.blockIdx === end.blockIdx && start.charOffset > end.charOffset)) {
        return {
            startBlockIdx: end.blockIdx,
            startOffset: end.charOffset,
            endBlockIdx: start.blockIdx,
            endOffset: start.charOffset,
        };
    }

    return {
        startBlockIdx: start.blockIdx,
        startOffset: start.charOffset,
        endBlockIdx: end.blockIdx,
        endOffset: end.charOffset,
    };
}

/**
 * Restores selection in container based on block index and character offset
 */
export function restoreSelectionInContainer(container: HTMLElement, offsets: SelectionOffsets) {
    const blocks = Array.from(container.querySelectorAll<HTMLElement>("[data-block='true']"));
    const startBlock = blocks[offsets.startBlockIdx];
    const endBlock = blocks[offsets.endBlockIdx];
    if (!startBlock || !endBlock) return;

    const findTextNodeAtOffset = (blockEl: HTMLElement, targetOffset: number) => {
        let current = 0;
        const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT);
        let textNode: Node | null = walker.nextNode();
        let lastNode: Node | null = null;
        while (textNode) {
            lastNode = textNode;
            const len = textNode.textContent?.length || 0;
            if (current + len >= targetOffset) {
                return { node: textNode, offset: Math.max(0, targetOffset - current) };
            }
            current += len;
            textNode = walker.nextNode();
        }
        if (lastNode) {
            return { node: lastNode, offset: lastNode.textContent?.length || 0 };
        }
        const spanOrBr = blockEl.querySelector("span") || blockEl;
        return { node: spanOrBr, offset: 0 };
    };

    const startPos = findTextNodeAtOffset(startBlock, offsets.startOffset);
    const endPos = findTextNodeAtOffset(endBlock, offsets.endOffset);

    const sel = window.getSelection();
    if (sel && startPos && endPos) {
        sel.removeAllRanges();
        const newRange = document.createRange();
        try {
            newRange.setStart(startPos.node, startPos.offset);
            newRange.setEnd(endPos.node, endPos.offset);
            sel.addRange(newRange);
        } catch {
            // Fallback safety
        }
    }
}
