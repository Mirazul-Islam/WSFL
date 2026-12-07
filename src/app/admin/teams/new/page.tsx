import { TeamForm } from "@/components/admin-forms";
import { AdminHeader, Panel } from "@/components/staff-shell";
import { getActiveSeason, getGroups } from "@/lib/queries";

export const metadata = { title: "New team" };

export default async function NewTeam() {
  const season = await getActiveSeason();
  if (!season) return <AdminHeader title="New team" sub="Create a season first." />;
  return (
    <div className="max-w-3xl">
      <AdminHeader title="New team" sub={`${season.name} · ${season.label}`} />
      <Panel><TeamForm groups={await getGroups(season.id)} seasonId={season.id} /></Panel>
    </div>
  );
}
