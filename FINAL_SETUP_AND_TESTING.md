# CampusFix – Final setup, testing and submission checklist

## Live deployment
Production project: https://campusfix-yeshu5.vercel.app
Repository: https://github.com/yeshwanth1232007/CampusFix

## Features implemented in source
- Six pages: Register, Login, Dashboard, Report, My Issues, Manage All.
- Supabase email/password authentication.
- Username and full name are stored in the profiles table at registration.
- Student pages show only the signed-in student's reports.
- Admin-only Manage All page and status controls.
- Database Row Level Security remains the final authorization layer.
- Authenticated issue submission calls the Vercel notification endpoint.

## Important: username login
The current login form authenticates using email and password. Username is collected and stored, but username/password login is not yet implemented. Do not claim username login during the demo.

## Promote the administrator
First register the maintenance/admin account normally and confirm its email if email confirmation is enabled. Then run this SQL in Supabase SQL Editor, replacing the username with the exact registered username:

```sql
update public.profiles
set role = 'admin'
where username = 'replace_with_admin_username';
```

Verify:
```sql
select username, role from public.profiles;
```

Never expose a service-role/secret API key in browser code. Do not promote an untrusted account.

## Email integration configuration
Add these Vercel Project Environment Variables (Production and Preview if required):
- RESEND_API_KEY = your Resend API key (secret)
- NOTIFY_TO = maintenance team's recipient email
- SUPABASE_URL = https://xgfxehyosjdwiotzqtzj.supabase.co
- SUPABASE_PUBLISHABLE_KEY = the project's sb_publishable key
- RESEND_FROM = optional verified sender, e.g. CampusFix <alerts@your-verified-domain>

The current fallback sender onboarding@resend.dev is only suitable for Resend's restricted testing mode; verify a sender domain for normal delivery. Redeploy after adding variables. Email is not confirmed working until a real test issue produces a delivered email.

## Authentication redirect settings
In Supabase → Authentication → URL Configuration:
- Site URL: https://campusfix-yeshu5.vercel.app
- Add https://campusfix-yeshu5.vercel.app/** to Redirect URLs (or the exact login/register paths if wildcard is not accepted).

## Manual test plan
1. Register a student account; verify a profile row appears.
2. Sign in with email/password.
3. Submit a test issue; verify it appears in public.issues and My Issues.
4. Sign in as a different student; confirm the first student's issue is not shown.
5. Open Manage All as a student; confirm redirect/access denial.
6. Promote the admin account using the SQL above.
7. Sign in as admin; confirm Manage All is visible and all reports appear.
8. Change an issue status; refresh and verify it persists.
9. Submit an issue with email environment variables configured; verify delivery in the maintenance inbox.
10. Check all pages at desktop width and a phone viewport (around 390px wide).

## Truthful status
The application source and deployment are updated, but the following require the owner's accounts/actions and cannot be asserted complete without real tests: admin promotion, Vercel email environment variables, Resend sender verification, email delivery, username-based login, mobile browser testing, and final acceptance testing. The previous successful projector report demonstrates database insert/listing for the signed-in account, not all of the tests above.
