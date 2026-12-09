"use server";

import { revalidatePath } from "next/cache";
import { audit, requireAdmin } from "@/lib/auth";
import { syncWinter2026, type ScheduleSync } from "@/lib/schedule-2026";

export type SyncState = (ScheduleSync & { error?: undefined }) | { error: string } | null;

export async function syncOfficialSchedule(_: SyncState, fd: FormData): Promise<SyncState> {
  const me = await requireAdmin();
  const apply = fd.get("intent") === "apply";
  try {
    const r = await syncWinter2026(!apply, fd.get("removeExtras") === "on");
    if (apply) {
      await audit(me.id, "schedule.synced_official", { fixed: r.diffs.filter((d) => d.kind !== "played").map((d) => d.no), removed: fd.get("removeExtras") === "on" ? r.extras.length : 0 });
      revalidatePath("/", "layout");
    }
    return r;
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
