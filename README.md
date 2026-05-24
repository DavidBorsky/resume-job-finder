# Resume Job Finder

Resume Job Finder is a public Next.js web app that lets a user upload a resume, scan it into a structured profile, search for matching jobs, review why each job fits, and track saved or applied roles.

## What is included

- Professional white-background landing page
- Resume upload flow for `PDF`, `DOCX`, and `TXT`
- Resume text extraction and structured resume analysis
- Philadelphia / South Jersey defaults with customizable filters
- Modular job provider architecture with real-provider support and optional mock fallback
- Job result cards with pay, descriptions, match score, fit explanation, and apply links
- Guest mode using browser storage
- Supabase-ready auth page and SQL schema
- Application tracker and saved-job workflow
- Local resume tailoring suggestions with no required AI account

## Tech stack

- Next.js App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Node.js route handlers
- Supabase / PostgreSQL
- Optional Prisma schema
- Free-first local parsing and matching

## Getting started

1. Install dependencies:

```bash
npm install
```

2. Copy the environment file:

```bash
cp .env.example .env.local
```

3. Start the development server:

```bash
npm run dev
```

4. Open `http://localhost:3000`.

## Environment variables

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADZUNA_APP_ID`
- `ADZUNA_APP_KEY`
- `USAJOBS_API_KEY`
- `USAJOBS_USER_AGENT`
- `GREENHOUSE_BOARD_TOKENS`
- `LEVER_COMPANY_SLUGS`
- `ENABLE_MOCK_PROVIDER`

Supabase is optional for the MVP UI because guest mode works without it.

## Real provider setup

Resume Job Finder is designed to use approved and public integration paths rather than restricted scraping.

Supported live-source paths in this codebase:

- Official Adzuna API
- Official USAJOBS API
- Public Greenhouse job boards
- Public Lever job boards

Useful examples:

- `USAJOBS_USER_AGENT=you@example.com`
- `GREENHOUSE_BOARD_TOKENS=duolingo,hubspot`
- `LEVER_COMPANY_SLUGS=netlify,segment`
- `ENABLE_MOCK_PROVIDER=false`

Important compliance note:

- LinkedIn automated crawling without permission is prohibited by LinkedIn’s terms.
- This MVP does not wire direct LinkedIn scraping.
- Indeed and ZipRecruiter remain placeholders until approved integration paths are added.

## Resume parsing

- `TXT` files are read directly
- `PDF` files are parsed with `pdf-parse`
- `DOCX` and `DOC` files are parsed with `mammoth`
- `JPG`, `JPEG`, and `PNG` resumes use local OCR with original-file preview

If a file cannot be read well enough, the user still gets the original-file preview plus a friendly explanation instead of a broken experience.

## Job providers

Provider modules live in `src/lib/jobProviders`.

- `adzunaProvider.ts` supports the official Adzuna API
- `usajobsProvider.ts` supports the official USAJOBS API
- `workableProvider.ts` uses Workable's public XML feed to surface a large built-in stream of live jobs without separate user sign-ins
- `companyCareerProvider.ts` supports public Greenhouse and Lever boards
- `mockProvider.ts` is available as an optional fallback when `ENABLE_MOCK_PROVIDER=true`
- `linkedinProvider.ts`
- `indeedProvider.ts`
- `zipRecruiterProvider.ts`

LinkedIn, Indeed, and ZipRecruiter currently remain placeholders. The architecture now supports real search results through Adzuna, USAJOBS, and public ATS feeds while staying inside compliant integration paths.

## Auth and persistence

- Guest mode stores resumes, results, tracker entries, and settings in browser local storage.
- The `/auth` page is ready for Supabase email magic link auth once environment variables are configured.
- The SQL schema in [`supabase/schema.sql`](/home/davidb/codes/internship-resume-saas/supabase/schema.sql:1) covers profiles, resumes, jobs, matches, tracker entries, and search history.

## Database setup

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](/home/davidb/codes/internship-resume-saas/supabase/schema.sql:1).
3. Add auth policies and storage rules that match your production auth model.
4. If you prefer Prisma for PostgreSQL workflows, use [`prisma/schema.prisma`](/home/davidb/codes/internship-resume-saas/prisma/schema.prisma:1) as the starting point.

## Important product rules

- The app helps users find jobs faster.
- The app shows real source links and apply buttons.
- The app explains why a job matches a resume.
- The app does not auto-apply to jobs.
- The app does not fake qualifications.
- Real provider integrations should follow each source's terms and approved API rules.

## Suggested next steps

1. Connect Supabase tables to the UI for account-backed storage.
2. Add more approved providers or direct ATS feeds for local employers, hospitals, schools, universities, and nonprofits.
3. Add email alerts and scheduled “Find Today’s Jobs” runs.
4. Add user-approved resume tailoring export flows.
