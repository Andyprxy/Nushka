# Booking integration and release guide

Back up the current static deploy, workflows, spreadsheet and booking Worker. Keep the staff portal and its APIs behind Cloudflare Access. Do not publish this folder as part of the static site.

## 1. Update the existing booking workflow

Both customer and staff forms use the same POST endpoint at `https://adt-secure-api.abmaphumulo20.workers.dev/api/booking`. The Worker verifies the Turnstile token, action, hostname and allowed origin. It forwards package bookings to **ADT 01** at `https://engine.automania.cloud/webhook/adt-booking` with the existing encrypted header credential. The browser never receives this credential. Custom trips keep the separate ADT 03 enquiry workflow and transport continues to open WhatsApp.

Use the four complete workflows in the separate private **ADT-Backend-Bushfire.zip** and follow its release guide. Keep the backend ZIP and its contents outside the repository. ADT 04 and 06 read the expanded catalogue, ADT 05 handles payments, and ADT 01 saves bookings. Verify the staff dashboard credential before publishing. Keep the combined transport export inactive.

The separate JavaScript file **adt01-pricing.js** is a pricing example for the local tests. The full ADT 01 workflow already includes these rules. Skip adding another pricing node. The expanded catalogue contains 15 options including the enquiry-only Maputo & Bilene trip.

References in the existing ADT-2027-1234 format also work. Keep ADT 03 authenticated and retain its existing enquiry response mapping.

## 2. Deploy the existing Cloudflare booking gateway

Compare the current **adt-secure-api** module with **worker.js**. If the Worker also serves other routes, retain them and merge the booking handler. Publish the updated gateway before the website. Keep encrypted secrets **X-ADT-API-Key** and **TURNSTILE_SECRET**. Use the same header credential for ADT 01 and ADT 03. Retain rate limits and Turnstile hostname settings. Only the public site key belongs in the frontend. The supplied Worker accepts the production domain with and without www. A local file or unauthorised preview origin cannot submit real requests.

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
