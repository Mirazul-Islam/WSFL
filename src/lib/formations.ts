/** 8-a-side formations: goalkeeper + 7 outfield, written defence → attack. */
export const FORMATIONS = ["3-3-1", "3-2-2", "2-3-2", "2-4-1", "3-1-3"] as const;
export type Formation = (typeof FORMATIONS)[number];
export const STARTERS = 8;

export type Slot = { x: number; y: number; role: "GK" | "DEF" | "MID" | "FWD" };

/** Slot positions on a vertical pitch (percent; y = 0 at the attacking end). Slot 0 is always the goalkeeper. */
export function slotsFor(f: string): Slot[] {
  const lines = (FORMATIONS as readonly string[]).includes(f) ? f.split("-").map(Number) : [3, 3, 1];
  const ys = lines.length === 3 ? [70, 46, 21] : [72, 54, 36, 18];
  const roles: Slot["role"][] = lines.length === 3 ? ["DEF", "MID", "FWD"] : ["DEF", "MID", "MID", "FWD"];
  const out: Slot[] = [{ x: 50, y: 89, role: "GK" }];
  lines.forEach((n, li) => {
    for (let i = 0; i < n; i++) out.push({ x: n === 1 ? 50 : 16 + (68 * i) / (n - 1), y: ys[li], role: roles[li] });
  });
  return out;
}

/** Exact position names by role and by how many players share the line, left to right. */
const LABELS: Record<Slot["role"], string[][]> = {
  GK: [["GK"]],
  DEF: [["CB"], ["LB", "RB"], ["LB", "CB", "RB"], ["LB", "CB", "CB", "RB"]],
  MID: [["CM"], ["CM", "CM"], ["LM", "CM", "RM"], ["LM", "CM", "CM", "RM"]],
  FWD: [["ST"], ["ST", "ST"], ["LW", "ST", "RW"], ["LW", "ST", "ST", "RW"]],
};
const CARD_X = [[50], [31, 69], [17, 50, 83], [12.5, 37.5, 62.5, 87.5]];

/** Same slots as `slotsFor`, spread out so full player cards fit without overlapping, with position names (GK, LB, CM, ST…). */
export function cardSlotsFor(f: string): { x: number; y: number; label: string }[] {
  const slots = slotsFor(f);
  const rows = [...new Set(slots.map((s) => s.y))]; // goalkeeper first, attack last
  return slots.map((s) => {
    const line = slots.filter((o) => o.y === s.y);
    const i = line.indexOf(s);
    return { x: CARD_X[line.length - 1][i], y: 87 - (73.5 * rows.indexOf(s.y)) / (rows.length - 1), label: LABELS[s.role][line.length - 1][i] };
  });
}
