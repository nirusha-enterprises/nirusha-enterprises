# Nirusha Enterprises: website and CMS

Public website plus an admin panel at `/admin` that controls its text, images, banners, products, industries, navigation, footer and SEO.

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Framer Motion, PostgreSQL, Prisma, Zod.

## Run it locally

You need Node.js 20.9+ and Docker (or your own PostgreSQL).

```bash
npm install
cp .env.example .env      # fill in DATABASE_URL and APP_SECRET; the local database password is in docker-compose.yml
npm run db:up             # PostgreSQL on port 5544
npm run db:migrate        # create the tables
npm run db:seed           # roles and starting content (skipped if content already exists)
npm run admin:create      # first administrator, see below
npm run dev               # http://localhost:3000
```

## First administrator

No account or password ships with the project. Set `ADMIN_EMAIL` and `ADMIN_NAME` in `.env`, then run `npm run admin:create`. Without `ADMIN_PASSWORD`, a random password is generated and shown once. Only a hash is stored. Sign in at `/admin`, change the password under your name, and clear the `ADMIN_*` values again. Running the command for an existing email resets that password.

Add more people under **Admin Users**. Roles: Owner (everything), Publisher (content, media, settings), Editor (drafts and media, cannot publish), Sales (enquiries and subscribers).

## How publishing works

- **Save draft** stores a working copy. Visitors keep seeing the last published version.
- **Preview** shows the real site with drafts at desktop or phone width. It needs a signed-in admin.
- **Publish** makes the change public within seconds. *Publish changes (n)* on a list, or *Publish all changes* on the dashboard, publishes several at once.
- Re-ordering with the arrows is also a draft until you publish.
- **Version history** restores any earlier version as a draft.
- **Archive** takes an entry offline and keeps it. Only archived entries can be deleted.
- Replacing a file in the **Media Library** is immediate everywhere it is used. An image in use cannot be deleted.

## Deploy

1. Provide PostgreSQL and set the variables from `.env.example` on the host. `NEXT_PUBLIC_SITE_URL` must be the real `https://` address **at build time**: it sets canonical links and the secure flag on the admin cookie.
2. Set `APP_SECRET` (`openssl rand -hex 32`) and `TRUSTED_PROXY_COUNT` (number of proxies in front of the app; login and form limits per visitor depend on it).
3. Choose image storage. `local` needs a persistent disk and a single server. On Vercel or several servers use `s3` (AWS S3, Cloudflare R2, MinIO…). The bucket can stay private: images are served through `/media`.
4. `npm ci && npm run db:migrate`, then `npm run db:seed` and `npm run admin:create` once, then `npm run build` and `npm run start`. The build reads content, so the database must be reachable.
5. Back up the database and the image storage together.

Hosts that limit request size (Vercel: about 4.5 MB) also limit image uploads below the app's own 15 MB.

Databases set up before the December 2026 homepage design need its content once: `npm run content:redesign` (adds the About section and its images, switches the hero to light text, fills in the Testimonials heading). It is safe to run again, and it leaves unpublished drafts alone. New databases get it from `npm run db:seed`.

The website copy from the "Nirusha Enterprises Website Content" document needs its own step on a database that already exists. In this order: `npm run db:migrate`, deploy the new code, then `npm run content:website`. Do not run the content step before the new code is live: the old code cannot read the new homepage section type. It replaces the published copy it covers (earlier versions stay in version history), then does nothing on later runs; `-- --force` writes the document copy again. New databases get it from `npm run db:seed`.

## Testing

```bash
npm run lint && npm run typecheck && npm run build
npm run test:visual        # 7 widths; writes screenshots and reference comparisons to qa-output/
npm run test:acceptance    # the 25 admin tests, in Chrome
```

The acceptance tests change content, so they refuse to run unless the database name contains `test`. Create a separate database, point `DATABASE_URL` and `LOCAL_STORAGE_DIR` at test locations, set `NEXT_PUBLIC_SITE_URL=http://localhost:3100`, then migrate, seed, build, and run `npx next start -p 3100` before the tests. `BASE_URL` selects the address to test.

### Results, 15 December 2026 (production build)

| Check | Result |
|---|---|
| Lint, type check, production build | Pass |
| Admin acceptance tests | 25 of 25 pass |
| Homepage at 1440, 1280, 1024, 768, 430, 390, 375 px | No overflow, broken images or console errors |
| 10 inner pages at the same widths | Same |
| Homepage height at 1440 px | 1349 px; reference scaled to the same width: 1338 px |
| Content after rebuild and restart | Kept |

Not tested: the `s3` storage driver, Safari and Firefox, real phones.

## What the business still needs to supply

The dashboard lists open items under **Needs your input**. Nothing was invented for these; the fields are empty or hidden.

- **Original logo files.** The current logos were redrawn from the screenshot.
- **Product and hero photos.** The current ones are 3D renders, not your products.
- **Interior photos.** Free stock. The one for Retailers shows a liquor aisle and should go first.
- **The company PDF** mentioned in the brief was not among the files, so nothing comes from it.
- Email, phone, WhatsApp, address and business hours.
- Social profile addresses. The icons are not clickable until these are set.
- Product specifications, sizes and pack quantities.
- Shipping, Returns, Privacy Policy and Terms of Use texts. **A privacy policy is needed before launch**, because the site collects personal data.
- Which products are customer favourites. The link opens all products until then.
- Testimonials. The section is switched off.
- The copyright year: 2024, as in the reference.

Not connected: no email service. Enquiries are stored in the admin panel without an email alert, and newsletters are sent from another tool using the CSV export.

## Differences from the reference

The desktop design follows `docs/reference-v2.png` (1024 px wide; every desktop size in `website.css` is a measurement from it). The phone layout still follows the right-hand part of `docs/reference.jpg`.

- The About photo and the Testimonials greenery and towels are cut from the reference image itself, so they are soft on large screens. Replace them in Media Library with sharp photos when you have them.
- The reference's quote ("Happy Client") is not a real customer quote. It is stored as an unpublished placeholder; the Testimonials section stays hidden until a genuine quote is published. Arrows and dots appear only when there is more than one quote.
- The hero uses our own photo, which is framed slightly differently from the reference.
- Photos differ, as above. Fonts are the closest free match: Source Serif 4 and Hanken Grotesk.
- The reference's hero paragraph is partly illegible and its small link beside the product heading is garbled; they read as normal text and "Customer Favorites" here.
- The phone layout adds the fourth trust item and the Why Nirusha, Industries and footer sections, which the phone mock-up leaves out.
- Hero dots appear only when there is more than one slide.

## Where things are

| Path | Contents |
|---|---|
| `app/(website)`, `components/website` | Public pages |
| `app/admin`, `components/admin` | Admin panel |
| `lib/content/collections.ts` | Every content type and field; forms and validation follow from it |
| `lib/auth`, `lib/permissions` | Sessions, passwords, rate limits, roles |
| `lib/storage` | Image processing and storage drivers |
| `prisma` | Database schema and migrations |
| `data/seed` | Starting content and images |

## Stock photo sources (all CC0)

| Image | Source |
|---|---|
| Hospital corridor | [rawpixel 6080407](https://www.rawpixel.com/image/6080407/corridor-point-nandaumll-hospital) |
| Hotel room | [rawpixel 5917002](https://www.rawpixel.com/image/5917002/image-public-domain-room-free) |
| Office (Why Nirusha) | [rawpixel 3282945](https://www.rawpixel.com/image/3282945/free-photo-image-dining-room-conference-rooms-building) |
| Office (industry) | [rawpixel 3282948](https://www.rawpixel.com/image/3282948/free-photo-image-virtual-background-conference-room-cc0) |
| Restaurant | [Drew Coffman, StockSnap](https://stocksnap.io/photo/tables-chairs-JOVOJ97F20) |
| Shop aisle | [rawpixel 5904812](https://www.rawpixel.com/image/5904812/photo-image-public-domain-free) |
| Library | [rawpixel 6039142](https://www.rawpixel.com/image/6039142/photo-image-book-public-domain-room) |
