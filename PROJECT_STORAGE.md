# Project Storage Setup

Project metadata and uploaded media use Supabase in production. Local development uses an atomic JSON file and files under `.data/`; production deliberately refuses that fallback because local files may be ephemeral on serverless hosts.

## Supabase Setup

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor. It creates the `users`, `service_projects`, `portfolio_projects`, `craft_together_submissions`, and `contact_submissions` tables, indexes, the public `project-media` bucket, and the private `craft-submissions` bucket used for images awaiting review.
3. Set the following environment variables for local production-like testing and in the deployment environment:

```env
ADMIN_USERNAME=your-admin-name
ADMIN_PASSWORD=use-a-long-unique-password
ADMIN_SESSION_SECRET=use-at-least-32-random-characters
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
SUPABASE_PROJECTS_TABLE=service_projects
SUPABASE_STORAGE_BUCKET=project-media
CRAFT_SUBMISSIONS_BUCKET=craft-submissions
```

Keep `SUPABASE_SERVICE_ROLE_KEY` server-side. Do not prefix it with `NEXT_PUBLIC_` or commit real credentials. See [`.env.example`](.env.example) for the complete variable list.

## Local Development

With Supabase variables unset, the app stores user accounts (with scrypt password hashes) in `.data/users.json`, service projects in `.data/projects.json`, portfolio projects in `.data/portfolio-projects.json`, Craft Together submissions in `.data/craft-submissions.json`, and media in `.data/uploads/<service>/<project-id>/`, `.data/uploads/portfolio/<category>/<project-id>/`, or `.data/uploads/craft-together/<submission-id>/`. Override the root with `PROJECT_DATA_DIR` if needed. The `.data` directory is ignored by Git.

Contact form enquiries are stored in `.data/contact-submissions.json` locally or in the Supabase `contact_submissions` table in production. Administrators can review and delete them in the Contact enquiries section of `/admin`.

User accounts have the fixed `user` role. User sessions and the separate administrator session use the server-only `ADMIN_SESSION_SECRET`. Users sign in with their email address and password at `/login`; administrators use the separate `/admin-login` page with a username and password. Protected administrator routes redirect to the administrator sign-in page. User submissions are associated with their account and scoped server-side in dashboard APIs. Forgot-password requests currently direct users to contact the studio; email-based recovery is not configured.

For deployments using a self-hosted persistent volume instead of Supabase, mount that volume and set `PROJECT_DATA_DIR` to its durable path. Do not use the local fallback on serverless or ephemeral filesystems.