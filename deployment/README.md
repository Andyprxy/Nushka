# Booking integration and release guide

Back up the current static deploy, ADT 01 workflow and booking Worker. Keep the staff portal and its APIs behind Cloudflare Access. Do not publish this folder as part of the static site.

## 1. Update the existing booking workflow

Both customer and staff forms use the same POST endpoint at `https://adt-secure-api.abmaphumulo20.workers.dev/api/booking`. The Worker verifies the Turnstile token, action, hostname and allowed origin. It forwards package bookings to **ADT 01** at `https://engine.automania.cloud/webhook/adt-booking` with the existing encrypted header credential. The browser never receives this credential. Custom trips keep the separate ADT 03 enquiry workflow and transport continues to open WhatsApp.

The supplied website archive did not include the live n8n workflows. Review the existing steps and mappings before publishing. The release includes a catalogue and an n8n pricing step. Keep the existing workflow’s persistence and payment logic.

1. Keep the existing authenticated POST webhook, availability checks, booking reference generation, storage, notifications and response. Back up any separate package store. If it uses an allowlist, add the new IDs from **booking-catalogue.json**. The file lists all 15 offers with ISO departure dates and monetary values in ZAR cents. Maputo & Bilene remains available by enquiry only.
2. Use **adt01-pricing.js** for the package lookup and calculation in a JavaScript Code node set to **Run Once for All Items**. Place the node after authenticated input validation, upstream of the write. The node accepts the Webhook node's JSON body or a flat request. Keep existing submission deduplication. If your workflow already calculates these fields, merge the equivalent rules into that step to avoid double calculation. Replace outdated hard-coded package, date, room, discount or minimum-night checks in the workflow.
3. The node retains the original input and adds **$json.booking**. Map this object into the existing write step. It contains the request fields plus **p** (the package snapshot), **base**, **discount**, **extra**, **total** and **deposit** in cents. The booking deposit is the group deposit. The package snapshot deposit is per person. Keep **packageId**, **date**, **count**, **rooms**, **stay**, **notes**, **consent**, **submission**, **name**, **mobile** and **email**. Save optional **pickup** and **children**. The notes also include a readable summary for the desk. Keep user-entered values as raw text in Sheets.
4. Check ADT 04 and the payment and history workflows for package allowlists. Preserve the saved snapshot, pricing, deposit, booking status, customer ID, transactions and net amounts when reading the booking back. Allow zero nights for the snow day. The road trip to Namibia uses five elapsed nights to calculate its return date. It lists four lodging nights. Staff requests carry the same kind, Turnstile action and confirmation checks as customer requests.
5. Return a successful response only after persistence. Return the original submission UUID and a valid saved reference. On a retry with the same submission UUID, return the existing reference. Do not create a duplicate row. A valid example response is shown below.

```json
{"persisted":true,"submission":"4ef1925c-1e82-4579-a44b-65515671578d","ref":"AD 1234"}
```

References in the existing ADT-2027-1234 format also work. Keep ADT 03 authenticated and retain its existing enquiry response mapping.

## 2. Deploy the existing Cloudflare booking gateway

Publish **worker.js** as the full module of **adt-secure-api**. Keep encrypted secrets **X-ADT-API-Key** and **TURNSTILE_SECRET**. Use the same header credential for ADT 01 and ADT 03. Retain rate limits and Turnstile hostname settings. Only the public site key belongs in the frontend. The supplied Worker accepts the production domain with and without www. A local file or unauthorised preview origin cannot submit real requests.

## 3. Deploy the public site

Merge the contents of Nushka-main/ into the existing repository root. The root README lists the original build command. Use the existing Git-connected nushka build and deploy settings. Publish dist/ only. Preserve the protected routes for /admin/api/adt-sniffer, /admin/api/adt-payment and /admin/api/adt-history. They are supplied by the existing hosting environment. Keep admin and the API routes protected on alternate hostnames too. Purge cached HTML if needed.

## 4. Verify before opening bookings

- Submit the Lesotho day trip with one adult and one child. Expect R3,750 total and R1,000 deposit. Check the date, pickup and child count in the saved record.
- Create a booking in Admin → Bookings → New booking for the Bushfire lodge tier. For two travellers, expect R17,998 and a R1,500 deposit. Confirm the same webhook processed it, and that the desk refreshes with one new reference.
- Check the existing Mozambique pricing for ten people on Maputo & Ponta D’Ouro with one private room. The total should be R38,075 after discount and room charges.
- Confirm custom trips use ADT 03. Verify staff-only records and payment actions remain inaccessible when signed out. Confirm public booking works signed out. Check the booking sheet before retrying any timed-out requests.
- If a check fails, restore the last working website, Worker and workflow versions together. Preserve all saved bookings and payments.

## Maintenance

The catalogue source is assets/js/config.js and assets/js/trips.js. The pricing function is in assets/js/pricing.js. Edit worker.template.js for gateway changes. Run these commands from the repository root with Node 22.18+ and Python Playwright with Chromium installed. The website itself needs no Node or Python runtime.

```sh
node deployment/build-catalogue.mjs
node deployment/check-bookings.mjs
python deployment/render-pages.py
```

The first command regenerates the Worker, catalogue and ADT 01 pricing step. The second simulates verification and webhook responses locally for every upcoming departure. The third regenerates public HTML snapshots, social metadata and sitemap entries. Update the corresponding live components together when package terms or departure dates change.
