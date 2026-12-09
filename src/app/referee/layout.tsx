import { StaffShell } from "@/components/staff-shell";
import { requireReferee } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: { default: "Referee", template: "%s · Referee · Wise SFL" }, robots: { index: false } };

export default async function RefereeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireReferee();
  const items = [
    { href: "/referee", label: "My matches" },
    { href: "/referee/laws", label: "Laws of the Game" },
  ];
  if (user.role === "admin") items.push({ href: "/admin", label: "← Admin console" });
  if (user.role === "team") items.push({ href: "/my-team", label: "My team" });
  return (
    <StaffShell user={user} items={items} area="Referee">
      {children}
    </StaffShell>
  );
}
