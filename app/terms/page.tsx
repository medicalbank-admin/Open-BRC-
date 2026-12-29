import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Terms and Conditions — OBRC',
  description: 'Terms governing use of the Open BioMedical Research Circle platform.',
};

export default function TermsPage() {
  return (
    <PolicyPageShell title="Terms and Conditions" lastUpdated="2026-12-30">
      <p>These Terms and Conditions govern access to and use of the Open BioMedical Research Circle (OBRC) platform. By creating an account or using the platform, you agree to follow these terms and the related OBRC policies linked below. If you do not agree, do not create an account or use the platform.</p>
      <h2>1. Eligibility and account responsibility</h2>
      <p>You must provide accurate, current information when registering and keep your login credentials confidential. You are responsible for activity carried out through your account and must promptly notify OBRC if you suspect unauthorized access. Do not impersonate another person or create misleading profiles.</p>
      <h2>2. Acceptable use</h2>
      <p>You must use the platform lawfully and respectfully. You must not upload malicious code, attempt unauthorized access, interfere with platform operation, harass others, misuse personal information, or submit content that infringes another person's rights.</p>
      <h2>3. Research submissions and author responsibilities</h2>
      <p>You are responsible for the accuracy, originality, permissions, ethical declarations, authorship details, references, and supporting files in materials you submit. You must have authority to submit the material and must not knowingly submit fabricated, plagiarized, unlawfully obtained, confidential, or improperly identifiable participant data. Required ethics approval, consent, funding, and competing-interest information must be disclosed.</p>
      <h2>4. Review, curation and repository status</h2>
      <p>OBRC may screen, request revisions to, decline, restrict, correct, or remove submissions and records in accordance with its policies. Deposit screening or curation is not a guarantee of scientific validity and is not journal peer review. OBRC is a repository platform and does not represent that deposited work has been peer reviewed or endorsed.</p>
      <h2>5. Intellectual property and deposit permissions</h2>
      <p>You retain rights you hold in your work. When depositing material, you grant OBRC the permissions reasonably required to receive, store, preserve, display, index, and distribute the material according to the deposit licence selected and the platform's stated functions. You must ensure that the selected licence and any third-party material permissions are appropriate.</p>
      <h2>6. Privacy and public records</h2>
      <p>Personal information is handled as described in the Privacy Policy. Some bibliographic metadata and deposited content may become publicly accessible when a record is published or registered. Do not submit sensitive personal data or identifiable participant information unless you have a lawful basis and all required approvals and safeguards.</p>
      <h2>7. Platform availability and changes</h2>
      <p>OBRC may update, suspend, or discontinue platform features for maintenance, security, operational, or governance reasons. We will take reasonable steps to protect platform records, but uninterrupted availability cannot be guaranteed.</p>
      <h2>8. Enforcement and account restrictions</h2>
      <p>OBRC may investigate credible reports of misuse or research-integrity concerns and may restrict accounts, submissions, or records where reasonably necessary to protect users, participants, authors, and repository integrity.</p>
      <h2>9. Related policies</h2>
      <ul>
        <li><a href="/privacy">Privacy Policy</a></li>
        <li><a href="/ethics">Research Ethics &amp; Integrity</a></li>
        <li><a href="/licence">Deposit Licence</a></li>
        <li><a href="/corrections">Corrections &amp; Takedowns</a></li>
      </ul>
      <h2>10. Contact</h2>
      <p>Questions about these terms may be sent to <a href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a>.</p>
      <p className="mt-6 text-sm">These platform terms are operational guidance and do not replace applicable law or individualized legal advice.</p>
    </PolicyPageShell>
  );
}
