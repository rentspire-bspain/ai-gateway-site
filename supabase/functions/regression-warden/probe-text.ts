// The text a probe should judge: the answer itself. The server's work log follows a "---" divider after the answer
// (older builds put it first), and the source list comes last; both are in English whatever the answer's language.
export function answerOnly(text: string): string {
  return String(text || "")
    .replace(/(\n+---[ \t]*)?\n*\*\*(Work this turn|Commands executed this turn)[\s\S]*?(\n---[ \t]*\n|$)/, "\n")
    .split(/\n## Sources\b/)[0]
    .trim();
}

export const looksSpanish = (text: string): boolean => /[áéíóúñ¿¡]|capital de Francia/i.test(answerOnly(text));

// A saved copy may only be restored if nothing was deployed after it was taken.
export function copyIsCurrent(liveUpdatedAtMs: number, copyUpdatedAt: string): boolean {
  const saved = Date.parse(copyUpdatedAt);
  return Number.isFinite(saved) && Number.isFinite(liveUpdatedAtMs) && liveUpdatedAtMs > 0 && liveUpdatedAtMs <= saved;
}
