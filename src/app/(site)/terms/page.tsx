import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { LEAGUE } from "@/lib/league";

export const metadata: Metadata = { title: "Terms of use", description: "The terms for using the Wise SFL website." };

const L = LEAGUE.legal;

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of use"
      updated="December 9, 2026"
      intro={<p>The terms for using this website. Playing in the league is covered by the player waiver and the <Link className="text-gold" href="/rules">tournament rules</Link>.</p>}
      sections={[
        {
          title: "Who runs this site",
          body: [
            <p key="a">
              This website is run by <strong>{L.name}</strong>, {L.form} (Registry ID {L.registryId}). By using it you agree to these terms.
            </p>,
          ],
        },
        {
          title: "Scores and information",
          body: [
            <p key="a">
              Scores, cards and tables are entered live by referees and may be corrected afterwards. Fixtures can change. We do our best to keep everything
              accurate, but the information is provided as-is. The official record is the one confirmed by the league.
            </p>,
          ],
        },
        {
          title: "Captain and staff accounts",
          body: [
            <p key="a">
              Keep your login and your team&apos;s private links to yourself: anyone with them can change your roster. Add only real players, with their
              permission, and only their correct details. Tell us straight away if you think someone else has used your account. We can suspend accounts
              or links that are misused.
            </p>,
          ],
        },
        {
          title: "Waivers",
          body: [
            <p key="a">
              Each player must sign their own waiver from their personal link. Signing for someone else is not allowed. A parent or legal guardian must also
              sign for players under 19.
            </p>,
          ],
        },
        {
          title: "Acceptable use",
          body: [
            <p key="a">
              Don&apos;t try to break, overload or get unauthorized access to the site, and don&apos;t use it to harass anyone or post false, offensive or
              unlawful content.
            </p>,
          ],
        },
        {
          title: "Content",
          body: [
            <p key="a">
              The Wise SFL name, crest, graphics and photos belong to the league or the people who created them. You&apos;re welcome to share links and
              league posts; please ask before using our logos or photos elsewhere.
            </p>,
          ],
        },
        {
          title: "Liability",
          body: [
            <p key="a">
              To the extent the law allows, the league isn&apos;t responsible for losses caused by using this website, including errors, delays or the site
              being unavailable.
            </p>,
          ],
        },
        {
          title: "Privacy and law",
          body: [
            <p key="a">
              How we handle personal information is explained in our <Link href="/privacy">privacy policy</Link>. These terms are governed by the laws of
              Nova Scotia and the federal laws of Canada that apply there.
            </p>,
          ],
        },
      ]}
    />
  );
}
