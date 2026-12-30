import type { Metadata } from "next";
import Link from "next/link";
import { LegalShell } from "@/components/legal/legal-shell";

export const metadata: Metadata = {
  title: "Terms of Service — LaPpD",
  description:
    "Terms and conditions governing the use of LaPpD, including Arenas, peer verification rules, acceptable use, and limitations of liability.",
};

const TOC = [
  { id: "acceptance", label: "1. Acceptance of Terms" },
  { id: "service", label: "2. What LaPpD Is (and Isn't)" },
  { id: "eligibility", label: "3. Eligibility & Accounts" },
  { id: "arenas-verification", label: "4. Arenas, FX & Peer Verification" },
  { id: "user-content", label: "5. User Content & Receipt Privacy" },
  { id: "acceptable-use", label: "6. Acceptable Use & Prohibited Conduct" },
  { id: "emails", label: "7. Transactional Notifications" },
  { id: "ip", label: "8. Intellectual Property" },
  { id: "disclaimers", label: "9. Disclaimers & No Financial Advice" },
  { id: "liability", label: "10. Limitation of Liability" },
  { id: "termination", label: "11. Suspension & Termination" },
  { id: "changes", label: "12. Changes to These Terms" },
  { id: "contact", label: "13. Contact" },
];

export default function TermsOfServicePage() {
  return (
    <LegalShell
      badge="Legal"
      title="Terms of Service"
      subtitle="These Terms govern your use of LaPpD at https://lappd.w4vy.xyz. By creating an account, joining an Arena, or uploading a receipt, you agree to these rules."
      lastUpdated="December 30, 2026"
      toc={TOC}
      otherLink={{ href: "/privacy", label: "Privacy Policy" }}
    >
      <section id="acceptance" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          1. Acceptance of Terms
        </h2>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) form a binding agreement
          between you and LaPpD (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or
          &ldquo;us&rdquo;), operated under W4VY. By accessing or using LaPpD,
          you confirm that you have read, understood, and agree to be bound by
          these Terms and our{" "}
          <Link
            href="/privacy"
            className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
          >
            Privacy Policy
          </Link>
          . If you do not agree, do not use the service.
        </p>
      </section>

      <section id="service" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          2. What LaPpD Is (and Isn&apos;t)
        </h2>
        <p>
          LaPpD is a social accountability and earnings-tracking web application
          that lets small private groups (&ldquo;Arenas&rdquo;) track manually
          submitted side-hustle income against one another over a defined season
          window.
        </p>
        <p>
          <strong className="text-foreground">
            LaPpD is not a bank, escrow service, payment processor, tax
            authority, licensed financial advisor, or gambling platform.
          </strong>{" "}
          We never hold, pool, transfer, or distribute money on behalf of users.
          Any informal stakes, wagers, bragging rights, or agreements made
          between members of an Arena exist strictly off-platform between those
          individuals and are their sole responsibility.
        </p>
      </section>

      <section id="eligibility" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          3. Eligibility &amp; Accounts
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            You must be at least 16 years old (or the minimum legal age in your
            country) to create a LaPpD account.
          </li>
          <li>
            Authentication is powered by Clerk. You are responsible for keeping
            your login credentials and connected Google account secure and for
            all activity occurring under your account.
          </li>
          <li>
            You agree to provide accurate account information and not to
            impersonate another person or create misleading profiles.
          </li>
        </ul>
      </section>

      <section id="arenas-verification" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          4. Arenas, FX Normalization &amp; Peer Verification
        </h2>
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div>
            <h3 className="text-sm font-medium text-foreground">
              a. Private Invite Codes &amp; Squad Limits
            </h3>
            <p className="mt-1">
              Each Arena is identified by an 8-character invite code and capped
              at its configured squad limit (default 5 players). Arena owners
              are responsible for sharing invite links only with people they
              trust to inspect uploaded receipts responsibly.
            </p>
          </div>
          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              b. Currency Conversion &amp; Historical Snapshots
            </h3>
            <p className="mt-1">
              LaPpD supports 50+ global ISO currencies and stores all monetary
              entries as integers in minor units (such as cents or kobo). When
              an entry currency differs from an Arena&apos;s base currency,
              LaPpD converts it using the agreed FX rate and snapshots both the
              rate and normalized amount at submission time. Later FX rate edits
              by the Arena owner apply strictly to future entries and do not
              alter historical standings. LaPpD does not guarantee that
              user-configured FX rates match live market or official central
              bank rates.
            </p>
          </div>
          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              c. Peer-Only Verification &amp; Ephemeral Receipts
            </h3>
            <p className="mt-1">
              All newly logged entries start as{" "}
              <code className="font-mono text-xs text-foreground">pending</code>{" "}
              and do not count toward official totals until reviewed by peers in
              the same Arena. Players are strictly prohibited from verifying or
              disputing their own entries. Receipt uploads are capped at 2 MB,
              encrypted in-browser prior to upload, and permanently deleted from
              our servers the moment all peers complete review (whether verified
              or disputed).
            </p>
          </div>
          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              d. Immutability of Verified Entries
            </h3>
            <p className="mt-1">
              Authors may delete their own entries only while the status is{" "}
              <code className="font-mono text-xs text-foreground">pending</code>{" "}
              or{" "}
              <code className="font-mono text-xs text-foreground">disputed</code>
              . Once verified, entries are immutable inside the Arena UI to
              preserve scoreboard integrity.
            </p>
          </div>
        </div>
      </section>

      <section id="user-content" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          5. User Content &amp; Receipt Privacy
        </h2>
        <p>
          You retain full ownership of the receipt images, titles, and dispute
          notes you upload (&ldquo;User Content&rdquo;). You grant LaPpD a
          limited, non-exclusive, revocable license to store, process, normalize,
          and display your User Content solely to operate the service for you
          and the members of your private Arenas.
        </p>
        <p>
          By joining an Arena, you agree to treat other members&apos; uploaded
          receipts as confidential.{" "}
          <strong className="text-foreground">
            You may not screenshot, download, redistribute, publish, or share
            another player&apos;s receipt image outside the Arena without their
            explicit permission.
          </strong>
        </p>
      </section>

      <section id="acceptable-use" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          6. Acceptable Use, Competitive Banter &amp; Prohibited Conduct
        </h2>
        <p>
          <strong className="text-foreground">
            Competitive Trash Talk Is Part of LaPpD:
          </strong>{" "}
          LaPpD is designed as a fun, high-energy competition among friends and
          peers—not a corporate accounting tool. By using LaPpD, you understand
          and consent that playful trash talk, competitive banter, informal
          language, and provocative overtake alerts (such as notifications when
          another player laps you on the leaderboard) are a default part of the
          platform experience.
        </p>
        <p>
          Friendly rivalry is welcome; genuine abuse is not. You agree not to:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Engage in severe harassment, hate speech, slurs, doxxing, threats of
            violence, or targeted abuse that goes beyond playful competition.
          </li>
          <li>
            Upload forged, doctored, duplicate, or fraudulent payment receipts
            or credit alerts.
          </li>
          <li>
            Upload illegal, abusive, harassing, defamatory, sexually explicit,
            or malicious content, or files containing malware or executables.
          </li>
          <li>
            Attempt to bypass authentication, probe receipt endpoints for
            entries outside your Arenas, scrape data, or circumvent the
            self-approval ban.
          </li>
          <li>
            Interfere with, overload, or reverse-engineer our backend, HTTP
            actions, or hosting infrastructure.
          </li>
          <li>
            Use LaPpD to violate any applicable financial, tax, privacy, or
            anti-gambling laws in your jurisdiction.
          </li>
        </ul>
      </section>

      <section id="emails" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          7. Transactional Notifications
        </h2>
        <p>
          By participating in an Arena, you consent to receiving automated,
          no-reply transactional notifications from{" "}
          <code className="font-mono text-xs text-foreground">
            notifications@lappd.w4vy.xyz
          </code>{" "}
          triggered by Arena activity—specifically when another player overtakes
          you for #1 or calls cap on one of your entries. Replies route directly
          to our support inbox at{" "}
          <a
            href="mailto:hello@w4vy.xyz"
            className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
          >
            hello@w4vy.xyz
          </a>
          .
        </p>
      </section>

      <section id="ip" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          8. Intellectual Property
        </h2>
        <p>
          The LaPpD name, wordmark, twin-lane sculptural logo mark, UI design,
          application code, and visual assets are owned by LaPpD / W4VY and
          protected by applicable copyright and intellectual property laws. You
          may not copy, rebrand, or redistribute LaPpD without prior written
          permission.
        </p>
      </section>

      <section id="disclaimers" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          9. Disclaimers &amp; No Financial Advice
        </h2>
        <p>
          LaPpD is provided on an &ldquo;as is&rdquo; and &ldquo;as
          available&rdquo; basis without warranties of any kind, whether express
          or implied, including merchantability, fitness for a particular purpose,
          accuracy, or uninterrupted availability.
        </p>
        <p>
          Verified totals on LaPpD reflect peer review within a private friend
          group—not formal accounting audits, tax filings, or verified income
          statements. Do not rely on LaPpD as official financial, legal, or tax
          documentation.
        </p>
      </section>

      <section id="liability" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          10. Limitation of Liability
        </h2>
        <p>
          To the maximum extent permitted by applicable law, LaPpD, W4VY, and
          its contributors shall not be liable for any indirect, incidental,
          special, consequential, or punitive damages—including loss of data,
          disputes between Arena members, off-platform financial agreements, or
          unauthorized sharing of receipts by another Arena member—arising out
          of or related to your use of the service.
        </p>
      </section>

      <section id="termination" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          11. Suspension &amp; Termination
        </h2>
        <p>
          We may suspend or terminate your access to LaPpD at any time if you
          violate these Terms, engage in fraudulent or abusive behavior, or pose
          a security risk to other users or our infrastructure. You may stop
          using LaPpD at any time and request deletion of your account via{" "}
          <a
            href="mailto:hello@w4vy.xyz"
            className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
          >
            hello@w4vy.xyz
          </a>
          .
        </p>
      </section>

      <section id="changes" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          12. Changes to These Terms
        </h2>
        <p>
          We may update these Terms periodically to reflect new features,
          security improvements, or legal requirements. Continuing to use LaPpD
          after an updated version is posted constitutes acceptance of the
          revised Terms.
        </p>
      </section>

      <section id="contact" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          13. Contact
        </h2>
        <p>Questions about these Terms or reports of misuse can be sent to:</p>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1 text-foreground">
          <p className="font-medium">LaPpD Support (W4VY)</p>
          <p className="text-muted-foreground">
            Email:{" "}
            <a
              href="mailto:hello@w4vy.xyz"
              className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
            >
              hello@w4vy.xyz
            </a>
          </p>
          <p className="text-muted-foreground">
            Website:{" "}
            <span className="font-mono text-foreground">
              https://lappd.w4vy.xyz
            </span>
          </p>
        </div>
      </section>
    </LegalShell>
  );
}
