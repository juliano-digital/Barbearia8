# Fio Bruto Barbearia

Mobile-first institutional site for a barbershop, built with React, TypeScript,
Vite, Tailwind CSS 4, GSAP ScrollTrigger, and the Magic UI Marquee component.

## Run locally

```bash
npm install
npm run dev
```

## Booking

Apply the booking migration after the existing migrations. It creates a
separate `bookings` table, availability/reservation RPCs, admin-only status
management, and a database exclusion constraint that prevents overlapping
pending or confirmed reservations, including concurrent submissions. The
default hours are Monday-Friday, 09:00-18:00 in `America/Sao_Paulo`; an
administrator can change opening time, closing time, and working days in
`/admin/settings`. Availability and reservation RPCs read the same settings.
Hair and beard take 30 minutes and the combo takes 60. Cancellation releases
the interval. The SQL integration checks are in `supabase/tests/bookings.sql`.
Run them after starting the local Supabase stack with
`supabase test db --local supabase/tests/bookings.sql`.

## Supabase CMS

The public pages, admin panel, contact inbox, uploads, and consent-based
analytics use Supabase. Copy `.env.example` to `.env.local` and set
`VITE_SUPABASE_URL` plus the project's public `VITE_SUPABASE_ANON_KEY`.
Never put a `service_role` key in a Vite environment variable or browser code.

Apply the SQL files in `supabase/migrations/` in filename order, using the
Supabase CLI or the SQL editor. These are migrations and should be applied once
per project; do not repeatedly execute them as seed scripts. The second
migration inserts the initial editable settings, pages, services, FAQs, and
home-page sections. The booking contact-fields migration makes email and
message optional for contact messages; it neither converts nor deletes any
existing messages. The following bookings migration adds the separate
reservation workflow and does not create fictional customer testimonials.

To create the first administrator:

1. In Supabase Authentication > Users, create and confirm the owner account
   `barbearia8@gmail.com`. Use a strong, unique password; do not reuse a password
   shared in chat or store it in this repository.
2. Run `supabase/bootstrap_admin.sql` once in the Supabase SQL editor. It grants
   the owner role only to that existing Auth account and fails if the account
   has not been created.
3. Restart Vite and sign in at `/admin/login`. The app uses Supabase Auth and
   never stores the administrator password in source or environment files.

The CMS supports pages and JSON content sections, services, FAQs, authorized
testimonials, contact requests, business/theme settings, and image uploads.
The editable-content migration adds structured controls for page sections,
homepage marquee items, global navigation/footer copy, and booking hours.
The `loja` migration adds the store catalog; administrators manage products at
`/admin/loja`, and the public `/loja` page displays product images, prices,
stock, and availability.
Storage uploads accept JPG, PNG, or WebP up to 8 MB. Public analytics events
are recorded only after the visitor opts in; choosing “Recusar” prevents
analytics writes. The first admin must be bootstrapped through Supabase; public
sign-up is intentionally not exposed.

Before production, test login and RLS using an owner, an editor, and an
unauthenticated browser, verify the live project URL/key, and add real business
contact details and image assets.

## Independent client and admin PWAs

The client app (`/`) and admin app (`/admin/`) have separate web manifests,
stable manifest IDs, icon sets, and Workbox service workers. The client worker
uses the root scope and explicitly excludes `/admin`; the admin worker is
served from `/admin/sw.js` and has the more-specific `/admin/` scope. Their
precache namespaces and navigation caches are separate. Only the SPA shell and
its built JavaScript/CSS/HTML assets are cached; Supabase and other API
responses are not intercepted or cached.

The manifest is selected synchronously for direct page loads and updated when
the SPA navigates between public and admin routes. Install invitations are
available in the public footer and the admin panel/login. Browsers that expose
`beforeinstallprompt` get a native prompt; iOS and other browsers get platform
instructions. Installed status is only reported when the browser exposes it
for the currently open app (standalone display mode or `appinstalled` event).

On Cloudflare Pages, deploy the Vite `dist` output with the included
`_headers` file. The two apps share an origin, so the public origin remains
available to the admin app. By web-app scope rules, the public `/` manifest
also contains `/admin` URLs; the public worker bypasses those routes and the
browser selects the more-specific `/admin/` worker. Service-worker caches and
update lifecycles are separate, but the shared SPA bundle is deployed as one
release. These path-based boundaries are not origin-level security isolation.
Supabase Auth, the `is_site_admin` check, and database RLS remain the
authorization boundary. Use an admin-only subdomain (with matching DNS and
Cloudflare Pages domain configuration) if independent releases or origin
isolation are required.

## Magic UI

The marquee component in `src/components/ui/marquee.tsx` is based on the
official Magic UI registry component:
https://magicui.design/r/marquee.json
