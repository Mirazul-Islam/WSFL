import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { LEAGUE } from "@/lib/league";

export const metadata: Metadata = { title: "Privacy", description: "What personal information Wise SFL collects, why, who can see it and your choices." };

const L = LEAGUE.legal;

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Your privacy"
      updated="December 9, 2026"
      intro={<p>What we collect when you play in, or use the website of, the {LEAGUE.fullName}, why we collect it, who can see it, and your choices.</p>}
      sections={[
        {
          title: "Who we are",
          body: [
            <p key="a">
              The league is run by <strong>{L.name}</strong>, {L.form} (Registry ID {L.registryId}, incorporated {L.incorporated}). In this policy,
              &quot;we&quot; and &quot;the league&quot; mean {L.name}.
            </p>,
          ],
        },
        {
          title: "What we collect",
          body: [
            <ul key="a" className="space-y-2">
              <li><strong>Players:</strong> name, team, shirt number, position, email, and optionally a mobile number and a player photo. Captains add these when they build their roster.</li>
              <li><strong>Player waiver:</strong> full legal name, date of birth, contact details, emergency contact, health information you choose to give (medical conditions, allergies, medications), parent or guardian details for players under 19, your signature(s), and the date, time, IP address and device/browser used to sign, as a record of the signature.</li>
              <li><strong>Match records:</strong> goals, cards, suspensions, lineups and statistics, entered by referees and captains.</li>
              <li><strong>Contact form:</strong> your name, email, your message and your IP address (used only to stop spam).</li>
              <li><strong>Job applications:</strong> your name, email, phone number, availability, experience, anything else you write, and your IP address (used only to stop spam). Only league organizers see them.</li>
              <li><strong>Captain and staff accounts:</strong> name, email, password (stored only in scrambled, hashed form) and last sign-in time.</li>
            </ul>,
          ],
        },
        {
          title: "Why we use it",
          body: [
            <ul key="a" className="space-y-2">
              <li>To register players and teams and run the tournament: fixtures, results, standings, discipline and eligibility.</li>
              <li>To keep players safe: health information and emergency contacts are there so first-aiders and paramedics can help you quickly.</li>
              <li>To contact you: waiver links, confirmations, schedule changes and league news by email or WhatsApp.</li>
              <li>To report on and promote the league, as described in the waiver.</li>
            </ul>,
            <p key="b">We don&apos;t sell personal information, and we don&apos;t use it for advertising.</p>,
          ],
        },
        {
          title: "What is public",
          body: [
            <p key="a">
              Public on the website and in league social media posts: player names, team, shirt number, goals, cards, suspensions, lineups and statistics, plus
              player photos and match photos and videos.
            </p>,
            <p key="b">
              <strong>Never published:</strong> date of birth, email, phone number, emergency contact, health information, guardian details and signatures.
            </p>,
          ],
        },
        {
          title: "Who can see private information",
          body: [
            <ul key="a" className="space-y-2">
              <li><strong>League organizers (admins)</strong> can see everything, including signed waivers, so they can run the league and respond in an emergency.</li>
              <li><strong>First-aiders, paramedics and emergency services</strong> receive health and emergency-contact information only when it&apos;s needed.</li>
              <li><strong>Referees</strong> see team sheets (names, numbers) and whether each player has signed, not the waiver itself.</li>
              <li><strong>Captains</strong> see their own team&apos;s roster, the contact details they entered, and whether each player has signed, not the waiver itself.</li>
              <li>We share information with police or other authorities only where the law requires it, or to deal with a serious incident.</li>
            </ul>,
          ],
        },
        {
          title: "Service providers",
          body: [
            <p key="a">
              The website and its database are hosted by <strong>Netlify</strong>, and emails are sent through <strong>Google (Gmail)</strong>. They store
              or process information for us and may do so outside Canada, for example in the United States, where it may be subject to the laws of that
              country.
            </p>,
          ],
        },
        {
          title: "Cookies",
          body: [
            <p key="a">
              The site uses a single cookie, and only when a captain, referee or admin logs in, to keep them signed in. There are no advertising, tracking
              or analytics cookies, and fans browsing the site aren&apos;t tracked.
            </p>,
          ],
        },
        {
          title: "How long we keep it",
          body: [
            <p key="a">
              Rosters, results and statistics are kept as the league&apos;s history. Signed waivers are kept for as long as they may be needed in case of a
              claim, usually several years after the season, and longer for players who were under 19. Contact-form messages are deleted once they&apos;re
              no longer needed.
            </p>,
          ],
        },
        {
          title: "Your choices",
          body: [
            <ul key="a" className="space-y-2">
              <li>Ask to see the personal information we hold about you, or to correct it.</li>
              <li>Ask us to take down a particular photo or video of you.</li>
              <li>Ask us to delete your information. We may need to keep your signed waiver and match records, as explained above.</li>
            </ul>,
            <p key="b">
              Use the <Link href="/contact">contact form</Link>. We&apos;ll reply within 30 days.
            </p>,
          ],
        },
        {
          title: "Changes",
          body: [<p key="a">If we change this policy, we&apos;ll update it here and change the date at the top.</p>],
        },
      ]}
    />
  );
}
