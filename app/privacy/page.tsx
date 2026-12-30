import type { Metadata } from "next";
import { LegalShell } from "@/components/legal/legal-shell";

export const metadata: Metadata = {
  title: "Privacy Policy — LaPpD",
  description:
    "How LaPpD collects, stores, protects, and deletes account data, side-hustle earnings logs, and private receipt images.",
};

const TOC = [
  { id: "overview", label: "1. Overview & Who We Are" },
  { id: "data-collected", label: "2. Information We Collect" },
  { id: "google-oauth", label: "3. Google OAuth & Limited Use" },
  { id: "how-we-use", label: "4. How We Use Your Data" },
  { id: "receipt-security", label: "5. Private Receipt Storage & Security" },
  { id: "sharing", label: "6. Sharing & Subprocessors" },
  { id: "cookies-storage", label: "7. Cookies & Local Storage" },
  { id: "retention-deletion", label: "8. Data Retention & Deletion" },
  { id: "your-rights", label: "9. Your Privacy Rights" },
  { id: "children", label: "10. Children's Privacy" },
  { id: "changes", label: "11. Changes to This Policy" },
  { id: "contact", label: "12. Contact Us" },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalShell
      badge="Legal"
      title="Privacy Policy"
      subtitle="LaPpD is built around small, private competitions between people you trust. This policy explains exactly what data we collect, why we need it, how we lock down your uploaded receipts, and how to delete your information."
      lastUpdated="December 30, 2026"
      toc={TOC}
      otherLink={{ href: "/TOS", label: "Terms of Service" }}
    >
      <section id="overview" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          1. Overview &amp; Who We Are
        </h2>
        <p>
          LaPpD (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) is a
          real-time, head-to-head side-hustle earnings accountability tracker
          available at{" "}
          <span className="font-mono text-foreground">
            https://lappd.w4vy.xyz
          </span>
          . Friends and small squads (typically 2 to 5 players) create private
          Arenas (rooms), manually log non-salary earnings with proof-of-payment
          screenshots, verify or dispute one another&apos;s entries, and track
          verified standings over a season.
        </p>
        <p>
          <strong className="text-foreground">
            We do not connect to bank accounts, initiate transfers, pool funds,
            or hold custody of any money.
          </strong>{" "}
          Every earning entry and receipt image on LaPpD is voluntarily uploaded
          by you or a member of your Arena.
        </p>
      </section>

      <section id="data-collected" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          2. Information We Collect
        </h2>
        <p>We collect only the information required to operate LaPpD:</p>
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div>
            <h3 className="text-sm font-medium text-foreground">
              a. Account &amp; Identity Information
            </h3>
            <p className="mt-1">
              When you register or sign in via Clerk (using email/password or
              Google OAuth), we receive and sync your unique authentication ID
              (<code className="font-mono text-xs text-foreground">clerkId</code>
              ), display name, username (if provided), email address, and
              optional profile avatar URL. We never store your plaintext
              password.
            </p>
          </div>

          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              b. Arena &amp; Membership Data
            </h3>
            <p className="mt-1">
              Room name, 8-character invite code, base leaderboard currency
              (from 50+ supported ISO currencies such as{" "}
              <code className="font-mono text-xs text-foreground">USD</code>,{" "}
              <code className="font-mono text-xs text-foreground">EUR</code>,{" "}
              <code className="font-mono text-xs text-foreground">GBP</code>,{" "}
              <code className="font-mono text-xs text-foreground">NGN</code>,
              and more), agreed FX conversion rate, season start and end dates,
              squad size limit, your role (owner or member), and join timestamp.
            </p>
          </div>

          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              c. Earnings Entries &amp; Verification Records
            </h3>
            <p className="mt-1">
              Entry title, category (such as freelance, SaaS, design, content,
              consulting, or other), amount stored as integers in minor units
              (kobo or cents), currency, FX rate snapshot used at submission,
              normalized amount, earned date, review status (pending, verified,
              or disputed), reviewing peer ID, review timestamp, and any dispute
              reason written when a peer calls cap.
            </p>
          </div>

          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              d. Ephemeral Encrypted Receipt Images
            </h3>
            <p className="mt-1">
              PNG, JPEG, or WebP screenshots (up to 2 MB each) of bank credit
              alerts, payment confirmations, or invoices that you choose to
              upload as proof for an entry. Every receipt is encrypted in your
              browser with AES-256-GCM before upload and is permanently deleted
              from our servers the moment all peers in your Arena complete
              review.
            </p>
          </div>

          <div className="border-t border-border/80 pt-4">
            <h3 className="text-sm font-medium text-foreground">
              e. Activity Feed &amp; Technical Metadata
            </h3>
            <p className="mt-1">
              Room event logs (joins, logged entries, verifications, cap calls,
              and #1 overtakes) and standard edge request metadata (such as IP
              address, browser type, and HTTP status codes) processed by our
              hosting provider for security, reliability, and abuse prevention.
            </p>
          </div>
        </div>
      </section>

      <section id="google-oauth" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          3. Google OAuth &amp; Limited Use Disclosure
        </h2>
        <p>
          If you choose to sign in with Google, LaPpD requests only basic
          identity scopes (<code className="font-mono text-xs text-foreground">openid</code>,{" "}
          <code className="font-mono text-xs text-foreground">email</code>, and{" "}
          <code className="font-mono text-xs text-foreground">profile</code>)
          through our authentication provider, Clerk. Specifically, we access
          your Google name, verified email address, and profile photo solely to
          create your account, display your identity to members of Arenas you
          join, and deliver transactional Arena emails.
        </p>
        <p>
          We do <strong className="text-foreground">not</strong> request access
          to your Gmail messages, Google Drive, Google Calendar, Contacts, or
          any other sensitive or restricted Google API scopes.
        </p>
        <div className="rounded-xl border border-[#6366F1]/25 bg-[#6366F1]/[0.05] p-4 text-foreground">
          <p className="text-xs font-medium uppercase tracking-wider text-[#6366F1] font-mono">
            Google API Services User Data Policy
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            LaPpD&apos;s use and transfer to any other app of information
            received from Google APIs adheres to the{" "}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. We never sell Google user
            data, never use it for advertising, and never use it to train
            generalized AI or machine learning models.
          </p>
        </div>
      </section>

      <section id="how-we-use" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          4. How We Use Your Data
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-foreground">Operate Arenas:</strong>{" "}
            Authenticate you, enforce room membership and squad limits,
            normalize multi-currency earnings across 50+ supported currencies
            using snapshotted FX rates, and render live leaderboards, cumulative
            race charts, and activity feeds.
          </li>
          <li>
            <strong className="text-foreground">Peer Verification:</strong>{" "}
            Display uploaded receipts exclusively to verified members of the
            same Arena so peers can approve (&ldquo;Verify&rdquo;) or dispute
            (&ldquo;Call Cap&rdquo;) entries. Self-verification is blocked at
            the server level.
          </li>
          <li>
            <strong className="text-foreground">Transactional Emails:</strong>{" "}
            Send automated alerts via Resend from{" "}
            <code className="font-mono text-xs text-foreground">
              notifications@lappd.w4vy.xyz
            </code>{" "}
            (no-reply automated sender; replies route to{" "}
            <a
              href="mailto:hello@w4vy.xyz"
              className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
            >
              hello@w4vy.xyz
            </a>
            ){" "}
            when you are overtaken for #1 in an Arena or when a peer calls cap
            on one of your entries (including the dispute reason). We do not
            send unsolicited marketing blasts.
          </li>
          <li>
            <strong className="text-foreground">Security &amp; Integrity:</strong>{" "}
            Prevent unauthorized access, investigate errors, enforce our Terms
            of Service, and preserve the integrity of verified scoreboards.
          </li>
        </ul>
      </section>

      <section id="receipt-security" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          5. Private Receipt Storage &amp; Security
        </h2>
        <p>
          Bank credit alerts and invoices often contain sensitive personal or
          client details. We design our receipt delivery specifically to prevent
          public leakage:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-foreground">
              Client-Side AES-256-GCM Encryption:
            </strong>{" "}
            Before leaving your browser, every receipt image (capped at 2 MB
            both client-side and server-side) is encrypted using the Web Crypto
            API with AES-256-GCM and a fresh random 12-byte initialization
            vector (IV) scoped to your Arena. Our file storage layer (
            <code className="font-mono text-xs text-foreground">_storage</code>)
            stores only opaque binary ciphertext—never raw PNG, JPEG, or WebP
            files.
          </li>
          <li>
            <strong className="text-foreground">
              No Public Receipt URLs &amp; Authenticated Streaming:
            </strong>{" "}
            LaPpD never returns raw public storage links. Every receipt request
            passes through an authenticated server endpoint that validates your
            Clerk JWT Bearer token and confirms active membership in the
            entry&apos;s Arena (non-members receive{" "}
            <code className="font-mono text-xs text-foreground">403 Forbidden</code>,
            unauthenticated requests receive{" "}
            <code className="font-mono text-xs text-foreground">401 Unauthorized</code>
            ). Decryption happens strictly in-memory inside the reviewing
            member&apos;s browser, and temporary blob URLs are revoked
            immediately when the modal closes.
          </li>
          <li>
            <strong className="text-foreground">
              Immediate Permanent Deletion After Review:
            </strong>{" "}
            LaPpD does <strong className="text-foreground">not</strong> retain
            receipt images forever. The instant all peers in your Arena finish
            reviewing an entry (approving or disputing it), the encrypted
            receipt blob is permanently and irreversibly deleted from our
            servers. Only the finalized ledger record (amount, title, category,
            date, and status) remains on the scoreboard.
          </li>
          <li>
            <strong className="text-foreground">
              No Shared Caching &amp; TLS in Transit:
            </strong>{" "}
            Receipt responses include{" "}
            <code className="font-mono text-xs text-foreground">
              Cache-Control: private, no-store
            </code>{" "}
            and all traffic between your browser, Cloudflare Workers, Clerk, and
            Convex is encrypted via HTTPS/TLS.
          </li>
        </ul>
        <p>
          <strong className="text-foreground">Tip:</strong> Before uploading a
          receipt, you are welcome to redact account numbers, home addresses, or
          unrelated client information as long as the payment amount, currency,
          and date remain legible for your peers.
        </p>
      </section>

      <section id="sharing" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          6. Sharing &amp; Subprocessors
        </h2>
        <p>
          We do <strong className="text-foreground">not</strong> sell, rent, or
          trade your personal information. Your data is shared only in two ways:
          (1) with members of the specific private Arenas you voluntarily join,
          and (2) with the infrastructure subprocessors required to run LaPpD:
        </p>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/60 text-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Subprocessor</th>
                <th className="px-4 py-3 font-medium">Purpose</th>
                <th className="px-4 py-3 font-medium">Data Processed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Clerk</td>
                <td className="px-4 py-3">
                  Authentication, session tokens &amp; Google OAuth
                </td>
                <td className="px-4 py-3">
                  Name, email, username, avatar, session metadata
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Convex</td>
                <td className="px-4 py-3">
                  Database, real-time backend &amp; private file storage
                  (eu-west-1)
                </td>
                <td className="px-4 py-3">
                  User profile, room data, earnings logs, private receipts
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Resend</td>
                <td className="px-4 py-3">
                  Transactional overtake &amp; dispute email delivery
                </td>
                <td className="px-4 py-3">
                  Recipient email, display name, Arena name, alert summary
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">
                  Cloudflare
                </td>
                <td className="px-4 py-3">
                  Edge hosting (Workers), DNS, TLS &amp; DDoS protection
                </td>
                <td className="px-4 py-3">
                  Standard HTTP request headers, IP address, runtime logs
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          We may also disclose information if required by applicable law, court
          order, or valid legal process, or to protect the safety and legal
          rights of LaPpD and its users.
        </p>
      </section>

      <section id="cookies-storage" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          7. Cookies &amp; Local Storage
        </h2>
        <p>LaPpD uses only strictly necessary browser storage:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-foreground">Authentication cookies:</strong>{" "}
            Set by Clerk to maintain your signed-in session and protect private
            routes like <code className="font-mono text-xs text-foreground">/dashboard</code>{" "}
            and <code className="font-mono text-xs text-foreground">/room/[roomId]</code>.
          </li>
          <li>
            <strong className="text-foreground">Theme preference:</strong>{" "}
            Stored in{" "}
            <code className="font-mono text-xs text-foreground">
              localStorage
            </code>{" "}
            under the key{" "}
            <code className="font-mono text-xs text-foreground">
              lappd-theme
            </code>{" "}
            to remember your Light, Dark, or System display preference.
          </li>
        </ul>
        <p>
          We do not run third-party advertising trackers, cross-site pixels, or
          behavioral profiling cookies.
        </p>
      </section>

      <section id="retention-deletion" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          8. Data Retention &amp; Deletion
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-foreground">
              Automatic Receipt Purge on Review:
            </strong>{" "}
            Encrypted receipt images are strictly ephemeral—they are
            automatically and permanently deleted from server storage the moment
            all peers in the Arena finish approving or disputing the entry.
          </li>
          <li>
            <strong className="text-foreground">
              Pending &amp; Disputed Entries:
            </strong>{" "}
            You may also delete your own{" "}
            <code className="font-mono text-xs text-foreground">pending</code>{" "}
            or{" "}
            <code className="font-mono text-xs text-foreground">disputed</code>{" "}
            entries at any time before review completes, which immediately
            deletes the database record and any remaining encrypted receipt file
            from private storage.
          </li>
          <li>
            <strong className="text-foreground">Verified Entries:</strong> To
            preserve historical scoreboard accuracy for other Arena members,
            verified entries cannot be self-deleted inside the app UI.
          </li>
          <li>
            <strong className="text-foreground">
              Full Account &amp; Data Deletion:
            </strong>{" "}
            You may request deletion of your entire LaPpD account and personal
            data (including removal of associated receipts) by emailing{" "}
            <a
              href="mailto:hello@w4vy.xyz"
              className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
            >
              hello@w4vy.xyz
            </a>{" "}
            from your registered email address. We will process verified
            deletion requests within 30 days.
          </li>
        </ul>
      </section>

      <section id="your-rights" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          9. Your Privacy Rights
        </h2>
        <p>
          Depending on where you live (including rights under the Nigeria Data
          Protection Act (NDPA), GDPR, or CCPA/CPRA), you may have the right to:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Access a copy of the personal data we hold about you.</li>
          <li>Request correction of inaccurate profile information.</li>
          <li>Request deletion of your account and personal data.</li>
          <li>
            Withdraw consent for Google OAuth access at any time from your{" "}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noreferrer"
              className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
            >
              Google Account permissions page
            </a>
            .
          </li>
          <li>Object to or restrict certain processing where applicable.</li>
        </ul>
        <p>
          To exercise any of these rights, contact us at{" "}
          <a
            href="mailto:hello@w4vy.xyz"
            className="text-foreground underline underline-offset-4 hover:text-[#6366F1]"
          >
            hello@w4vy.xyz
          </a>
          .
        </p>
      </section>

      <section id="children" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          10. Children&apos;s Privacy
        </h2>
        <p>
          LaPpD is intended for users aged 16 and older (or the minimum age
          required to hold an account in your jurisdiction). We do not knowingly
          collect personal information from children under 16. If you believe a
          child has created an account, please email us and we will remove it
          promptly.
        </p>
      </section>

      <section id="changes" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          11. Changes to This Policy
        </h2>
        <p>
          We may update this Privacy Policy as LaPpD evolves (for example, when
          adding new features or infrastructure providers). When we make
          material changes, we will update the &ldquo;Last Updated&rdquo; date
          at the top of this page and notify users through the app or email
          where appropriate.
        </p>
      </section>

      <section id="contact" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-medium tracking-tight text-foreground">
          12. Contact Us
        </h2>
        <p>
          If you have any questions about this Privacy Policy, receipt security,
          or your personal data, please contact us:
        </p>
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1 text-foreground">
          <p className="font-medium">LaPpD Privacy Team (W4VY)</p>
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
