export function uniqueStrings(values: Array<string | null | undefined>) {
  return [...new Set(values.map((value) => value?.trim()).filter(Boolean) as string[])];
}

export function compactText(value: string, maxLength = 240) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1).trimEnd()}…`;
}

export function stripMarkdown(markdown: string) {
  return markdown
    .replace(/^---[\s\S]*?---/, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/^#+\s?/gm, "")
    .replace(/[*_~|-]/g, " ")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractFirstParagraph(markdown?: string) {
  if (!markdown) {
    return "";
  }

  return stripMarkdown(markdown)
    .split(/\n{2,}/)
    .map((value) => value.trim())
    .find(Boolean) ?? "";
}

export function humanizeSegment(value: string) {
  return value
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]/g, " ")
    .replace(/\bapi\b/gi, "API")
    .replace(/\bid\b/gi, "ID")
    .replace(/\bui\b/gi, "UI")
    .replace(/\s+/g, " ")
    .replace(/^\w/, (character) => character.toUpperCase())
    .trim();
}
