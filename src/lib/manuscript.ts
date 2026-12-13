// Helpers for the manuscript HTML that both editors share. Browser-only (uses DOMParser).
export function splitBlocks(html: string): string[] {
  if (!html.trim()) return [];
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const blocks: string[] = [];
  doc.body.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) blocks.push((node as Element).outerHTML);
    else if (node.textContent?.trim()) blocks.push(`<p>${node.textContent}</p>`);
  });
  return blocks;
}

export const joinBlocks = (blocks: string[]) => blocks.join("");

export function wordCount(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").trim();
  return text ? text.split(/\s+/).length : 0;
}
