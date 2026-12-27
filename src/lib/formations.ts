/** 8-a-side formations: goalkeeper + 7 outfield, written defence → attack. Captains can also build their own. */
export const FORMATIONS = ["3-3-1", "3-2-2", "2-3-2", "2-4-1", "3-1-3"] as const;
export const STARTERS = 8;
export const OUTFIELD = STARTERS - 1;
/** Most players allowed in one line of a custom formation. */
export const MAX_LINE = 5;

export type Slot = { x: number; y: number; role: "GK" | "DEF" | "MID" | "FWD" };

/**
 * Lines of a formation, defence → attack: 3 lines (DEF-MID-FWD) or 4 (DEF-MID-attacking MID-FWD),
 * 1 to 5 players each, 7 outfield players in total. Null when it isn't a valid 8-a-side shape.
 */
export function parseFormation(f: string): number[] | null {
  if (!/^[1-9](-[1-9]){2,3}$/.test(f)) return null;
  const lines = f.split("-").map(Number);
  return lines.every((n) => n <= MAX_LINE) && lines.reduce((a, b) => a + b, 0) === OUTFIELD ? lines : null;
}

const linesOf = (f: string) => parseFormation(f) ?? [3, 3, 1];

/** Slot positions on a vertical pitch (percent; y = 0 at the attacking end). Slot 0 is always the goalkeeper. */
export function slotsFor(f: string): Slot[] {
  const lines = linesOf(f);
  const ys = lines.length === 3 ? [70, 46, 21] : [72, 54, 36, 18];
  const roles: Slot["role"][] = lines.length === 3 ? ["DEF", "MID", "FWD"] : ["DEF", "MID", "MID", "FWD"];
  const out: Slot[] = [{ x: 50, y: 89, role: "GK" }];
  lines.forEach((n, li) => {
    const edge = n >= 5 ? 11 : 16;
    for (let i = 0; i < n; i++) out.push({ x: n === 1 ? 50 : edge + ((100 - 2 * edge) * i) / (n - 1), y: ys[li], role: roles[li] });
  });
  return out;
}

/** Exact position names by line and by how many players share it, left to right. */
const DEF = [["CB"], ["LB", "RB"], ["LB", "CB", "RB"], ["LB", "CB", "CB", "RB"], ["LWB", "CB", "CB", "CB", "RWB"]];
const MID = [["CM"], ["CM", "CM"], ["LM", "CM", "RM"], ["LM", "CM", "CM", "RM"], ["LM", "CM", "CM", "CM", "RM"]];
const HOLDING = [["CDM"], ["CDM", "CDM"], ...MID.slice(2)];
const ATT_MID = [["CAM"], ["CAM", "CAM"], ["LM", "CAM", "RM"], ["LM", "CAM", "CAM", "RM"], ["LM", "CAM", "CAM", "CAM", "RM"]];
const FWD = [["ST"], ["ST", "ST"], ["LW", "ST", "RW"], ["LW", "ST", "ST", "RW"], ["LW", "ST", "ST", "ST", "RW"]];
const CARD_X = [[50], [31, 69], [17, 50, 83], [12.5, 37.5, 62.5, 87.5], [10, 30, 50, 70, 90]];

/**
 * Same order as `slotsFor`, spread out so full player cards fit without overlapping, with position names
 * (GK, LB, CM, ST…). `width` is the card width in % of the pitch: smaller when a line or the shape is crowded.
 */
export function cardLayout(f: string): { width: number; slots: { x: number; y: number; label: string }[] } {
  const lines = linesOf(f);
  const names = lines.length === 3 ? [DEF, MID, FWD] : [DEF, HOLDING, ATT_MID, FWD];
  const slots = [{ x: 50, y: 87, label: "GK" }];
  lines.forEach((n, li) => {
    for (let i = 0; i < n; i++) slots.push({ x: CARD_X[n - 1][i], y: 87 - (73.5 * (li + 1)) / lines.length, label: names[li][n - 1][i] });
  });
  return { width: lines.length > 3 || Math.max(...lines) > 4 ? 19 : 24.5, slots };
}
