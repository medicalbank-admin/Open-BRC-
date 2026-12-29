# OBRC — Open BioMedical Research Circle

OBRC is a repository platform for research manuscripts. It archives and displays manuscript records; it does not operate a journal and does not provide peer review.

This repository contains a **frontend-only Next.js 15 (App Router)** demonstration build styled in the dense, utilitarian PubMed database layout. All data, authentication sessions, submissions, and curation workflows are backed by typed mock service layers and browser `localStorage` so a real SQL backend and server-side authentication can be connected later without rewriting the UI.

## Record Classes

1. **Registered Protocol (`OBRC-P-XXXX`)** — Self-deposited study plans submitted by authenticated authors. Unreviewed; not a journal publication.
2. **Manuscript (`OBRC-M-XXXX`)** — Archived research manuscripts released by repository curators after internal deposit review. OBRC does not operate a journal and does not provide peer review.
3. **Journal Publication (external) (`OBRC-J-XXXX`)** — Archived bibliographic records linking to articles published in external journals. OBRC is a repository and is not the publisher.

## Public Author Accounts

Public sign-in and registration routes (`/login` and `/signup`) are strictly **author-only**:

- Public signup always assigns `role: "author"` and never offers role selection.
- Entering staff credentials on `/login` returns a generic `"Invalid email or password."` error without disclosing any staff portal.
- Mock author account for local testing:
  - Email: `e.martinez@example-clinic.org` (or register any non-staff email via `/signup`).

## Hidden Staff Portal (Testing Only)

Staff access is completely unlinked from all public navigation, footers, pages, and `sitemap.xml`, and all staff routes emit `noindex, nofollow` robots metadata. Legacy `/admin` routes return `404`.

- **Hidden staff login URL:** `/staff/access`
- **Staff console routes:** `/staff/console`, `/staff/submissions`, `/staff/submissions/[id]`, `/staff/records`, `/staff/membership-applications`, `/staff/membership-applications/[id]`, `/staff/ambassador-applications`, `/staff/ambassador-applications/[id]`, `/staff/ambassadors`, `/staff/advisors`, `/staff/audit-log`, `/staff/community`, `/staff/community/applications/[id]`
- **Separate session storage key:** `obrc_staff_session_v1` (author session uses `obrc_session_user_v1`)

## Community Module (Frontend Mock + `localStorage`)

- **Public routes:** `/membership`, `/membership/apply`, `/ambassadors`, `/ambassadors/[slug]`, `/ambassadors/apply`, `/advisors`, `/advisors/[slug]` (display-only; no public application or nomination form for Honorary Advisors or Presidents).
- **Author account:** `/account?tab=applications` and `/account/applications/[id]`.
- **Empty defaults:** `ENABLE_SAMPLE_COMMUNITY_DATA` in `lib/mock-community.ts` defaults to `false` so zero fake ambassadors, advisors, or presidents appear publicly.
- **Storage keys:** `obrc_members_v1`, `obrc_ambassadors_v1`, `obrc_advisors_v1`, `obrc_membership_apps_v1`, `obrc_ambassador_apps_v1`.

### Mock Staff Test Credentials

- **Curator / Editor**
  - Email: `k.takahashi@obrc-editorial.org`
  - Password: `ObrcEditor#2026`
- **Repository Administrator**
  - Email: `h.lindholm@obrc-editorial.org`
  - Password: `ObrcAdmin#2026`

> **Production Security Note:** Hidden URLs and client-side `localStorage` session checks are **not security controls** in production. When replacing the mock layer with a real backend, move authentication, password hashing, session cookies (`HttpOnly`, `Secure`, `SameSite`), CSRF protection, and role-based access control (RBAC) strictly to the server side.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```
