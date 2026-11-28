import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy and data controls",
  description: "How FAKTURAS handles invoice drafts, workspace records, PDF sharing and account deletion.",
  alternates: { canonical: "/privacy" }
};

export default function Privacy() {
  return <article className="mk-wrap mk-interior">
    <h1>Privacy &amp; <em>data controls.</em></h1>
    <section>
      <h2>Public invoice generator</h2>
      <p>Draft fields stay in the current page until you request a PDF. FAKTURAS sends the draft to its server to render your download. Creating a public draft does not add it to a workspace.</p>
    </section>
    <section>
      <h2>Workspace records</h2>
      <p>Signing in uses your email address and session cookies. Your business profile, client directory, products, issued documents and payment status are stored in your workspace. Authorized members can see these records. The activity log records changes.</p>
    </section>
    <section>
      <h2>Sharing and delivery</h2>
      <p>Anyone who receives a document sharing link can open its PDF until the link expires or an editor revokes it. An archive download link expires after ten minutes. Once a recipient downloads a file, they keep their copy.</p>
      <p>When email delivery is enabled, sending a document gives the email provider the recipient address, message and attached PDF. Optional AI drafting sends the work description you choose to submit to the configured provider.</p>
    </section>
    <section>
      <h2>Export and deletion</h2>
      <p>Workspace owners can download their records as JSON in Business settings and save PDFs from the private archive. To remove a workspace, delete its archived files, then confirm the workspace name. Account deletion requires a fresh sign-in and confirmation of the account email. Recipients can contact the business that issued their invoice about its records.</p>
    </section>
  </article>;
}
