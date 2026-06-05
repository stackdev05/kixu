import type { Category, CategoryImportItem } from "./types";

/** Download all categories as a `[{ slug, name }]` JSON file (re-importable). */
export function exportCategoriesJson(categories: Category[]): void {
  const data: CategoryImportItem[] = [...categories]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({ slug: c.slug, name: c.name }));

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `categories-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Parse a `[{ slug, name }]` JSON document. Throws a friendly Error on bad shape. */
export function parseCategoriesJson(text: string): CategoryImportItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("File is not valid JSON.");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of { slug, name } objects.");
  }
  return parsed.map((item) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      slug: typeof obj.slug === "string" ? obj.slug : "",
      name: typeof obj.name === "string" ? obj.name : "",
    };
  });
}
