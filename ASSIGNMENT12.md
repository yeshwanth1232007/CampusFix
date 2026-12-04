# CampusFix – Assignment 12 Demo & Viva Preparation

## Business problem
Campus facility issues such as faulty projectors, damaged furniture, Wi-Fi outages, plumbing faults and cleanliness problems are often reported informally. This makes it difficult to record complete details, prioritize work and track whether an issue has been resolved.

## Proposed solution
CampusFix is a web-based campus maintenance reporting portal. Students register and log in, submit an issue with its category, location, priority and description, and view the status. Authorized users can update issue status. Supabase provides authentication and persistent database storage.

## Pages
1. Login – login.html
2. Register – register.html
3. Dashboard – dashboard.html
4. Report issue – report.html
5. All issues – issues.html
6. Manage issues – manage.html

## Database tables
- profiles: user id, username, full name, role, created timestamp.
- issues: issue id, owner user id, title, category, location, priority, description, status, created and updated timestamps.

## Email integration
The Vercel API endpoint api/notify.js sends a notification through Resend after RESEND_API_KEY and NOTIFY_TO are configured. The endpoint is prepared but must be wired to the issue-submission flow and tested after credentials are configured.

## Demo sequence
1. Open the deployed login page.
2. Register a test account and confirm email if confirmation is enabled.
3. Log in.
4. Show dashboard counters.
5. Submit a projector or Wi-Fi issue.
6. Show the new row in Supabase Table Editor.
7. Open All Issues and show the report.
8. Change its status and show the updated row.
9. Repeat on a phone-sized viewport.

## Important setup still required
1. Create a Supabase project.
2. Run supabase-schema.sql in Supabase SQL Editor.
3. Copy the Supabase Project URL and publishable/anon key into config.js.
4. In Supabase Auth, set the deployed site URL and redirect URLs.
5. Set Vercel environment variables RESEND_API_KEY and NOTIFY_TO for email.
6. Deploy the latest GitHub commit to Vercel and test the production URL.
7. Promote a trusted account to admin only through a secure SQL operation after signup, e.g. update public.profiles set role='admin' where username='your_admin_username'; never expose a service-role key in browser code.

## Viva talking points
- Front end: HTML, CSS and JavaScript.
- Authentication: Supabase Auth with email and password; username is stored in profiles.
- Database: PostgreSQL tables profiles and issues.
- Security: Row Level Security policies restrict database operations.
- Hosting: Vercel.
- Email: Resend API through a server-side Vercel function.
- Limitation: Live auth, database and email cannot work until project credentials and provider secrets are configured.
