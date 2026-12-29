import type { Metadata } from 'next';
import { PolicyPageShell } from '@/components/PolicyPageShell';

export const metadata: Metadata = {
  title: 'Privacy Policy — OBRC',
  description: 'How the Open BioMedical Research Circle handles account, submission, and repository information.',
};

export default function PrivacyPage() {
  return (
    <PolicyPageShell title="Privacy Policy" lastUpdated="2026-12-30">
      <p>This Privacy Policy explains how the Open BioMedical Research Circle (OBRC) handles information when you use its website, create an account, contact the team, or submit research materials.</p>
      <h2>Information we may collect</h2>
      <ul>
        <li><strong>Account information:</strong> name, email address, password authentication data, and optional institutional affiliation.</li>
        <li><strong>Research and submission information:</strong> manuscript and protocol details, author names and affiliations, correspondence, declarations, and files you choose to submit.</li>
        <li><strong>Contact and membership information:</strong> details you provide through contact forms or membership applications.</li>
        <li><strong>Technical information:</strong> limited information processed by the hosting, authentication, and security services that operate the platform, such as session and request data.</li>
      </ul>
      <h2>How information is used</h2>
      <p>Information is used to create and maintain accounts, authenticate users, receive and manage submissions, administer membership and editorial workflows, respond to enquiries, maintain repository records, protect platform security, and meet applicable legal or governance obligations.</p>
      <h2>Storage and service providers</h2>
      <p>OBRC uses managed infrastructure and service providers, including Supabase for authentication, database, and file-storage functions and Vercel for website hosting. Information may be processed by these providers to deliver the platform. Access is limited according to account permissions and operational needs.</p>
      <h2>Public repository information</h2>
      <p>When a manuscript, protocol, or other record is approved for public release, its record content and bibliographic metadata may be made publicly available. This may include author names, affiliations, title, abstract, identifiers, dates, and files intended for public access. Do not include confidential, sensitive, or personally identifying participant information in a public deposit. You are responsible for ensuring that you have the necessary permissions and approvals.</p>
      <h2>Sharing and disclosure</h2>
      <p>OBRC does not make account passwords publicly available. Information may be accessible to authorized OBRC personnel for platform administration and may be processed by service providers supporting the platform. Information may also be disclosed where required by law, to address security or research-integrity concerns, or to protect the rights and safety of users and others.</p>
      <h2>Retention and security</h2>
      <p>Information is retained for as long as reasonably necessary to operate accounts, manage submissions and repository records, maintain auditability, resolve disputes, and meet legal or governance requirements. OBRC uses access controls and the security features of its service providers, but no internet transmission or storage system can be guaranteed completely secure.</p>
      <h2>Your choices and requests</h2>
      <p>You may contact OBRC to request access to, correction of, or deletion of personal account information, subject to legal, security, record-integrity, and preservation requirements. Published scholarly records and audit records may not always be removable where preservation or integrity obligations apply.</p>
      <h2>Children</h2>
      <p>The platform is intended for people participating in academic and research activities. Do not create an account or submit personal information on behalf of a child without the appropriate legal authority and safeguards.</p>
      <h2>Changes to this policy</h2>
      <p>OBRC may update this policy as the platform and its practices evolve. The latest revision date is shown at the top of this page.</p>
      <h2>Contact</h2>
      <p>For privacy questions or requests, contact <a href="mailto:obrcofficial.info@gmail.com">obrcofficial.info@gmail.com</a>.</p>
    </PolicyPageShell>
  );
}
