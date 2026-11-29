/** Converts stored editor HTML (or legacy plain text) into a preview string. */
export function htmlToText(value: string): string {
  if (!value) return "";
  if (!value.includes("<")) return value;

  if (typeof window !== "undefined") {
    const parsed = new DOMParser().parseFromString(value, "text/html");
    return (parsed.body.textContent ?? "").trim();
  }

  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
