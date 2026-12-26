"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { jobApplications, type ApplicationStatus } from "@/db/schema";
import { audit, requireAdmin } from "@/lib/auth";

const STATUSES: ApplicationStatus[] = ["new", "contacted", "hired", "declined"];

export async function setApplicationStatus(id: number, status: ApplicationStatus) {
  const me = await requireAdmin();
  if (!STATUSES.includes(status)) return { error: "Unknown status." };
  await db.update(jobApplications).set({ status }).where(eq(jobApplications.id, id));
  await audit(me.id, "application.status", { id, status });
  revalidatePath("/admin", "layout");
}

export async function deleteApplication(id: number) {
  const me = await requireAdmin();
  await db.delete(jobApplications).where(eq(jobApplications.id, id));
  await audit(me.id, "application.delete", { id });
  revalidatePath("/admin", "layout");
}
