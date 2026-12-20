# Joliday

Mobile-first React travel planner. Use Node 22.12+ or Node 24 and run `npm ci`, `npm run dev`. Run `npm test` for the PGlite permissions test and `npm run build` to produce the static site in dist. Publish the contents of dist including .nojekyll to the root of gh-pages. Hash routes support refresh under /joliday/.

## Data modes

Without backend settings the site uses synthetic trips and browser localStorage. This is a single-device sandbox. Shared text and downloaded stories are snapshots. Browser storage is limited, particularly for photos. Avoid sensitive information.

For a connected build, apply schema.sql once to a fresh Supabase project, enable email magic links and configure the site URL and redirect allowlist for the final HTTPS Pages URL including invite query strings. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local before building. Use only a public client key. Never publish a service key. Rebuild and redeploy. The account starts empty and does not import local trips. Open a link in another browser, confirm an RSVP and check for updates after ten seconds. Verify email delivery, redirects, storage limits and access controls with test accounts before using real data.

Trip members can see group entries including photos, notes and packing items. Budget is stored separately on the profile. The invite preview includes the organizer, dates and schedule titles and times. Updates use version checks and polling. Hosting, email and external services are not provisioned by this repository.
