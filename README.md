# Afrika Dzonga Travel & Tours

A static, no-build customer website and interactive demonstration travel desk. The default environment uses local fictional records. It does not send requests to the business. Keep sensitive information out of the demo. Phone, email and WhatsApp links open external apps with the company's public contact details.

## Run

Serve this directory at the web root with `python3 -m http.server 3000`. Open http://localhost:3000/ and http://localhost:3000/admin/ in the same browser profile. Use localhost or HTTPS for secure UUID generation. Opening the files directly or placing the project under a repository subpath will break module and asset URLs. No npm install or build is required for the app.

## Try a booking

1. Choose Maputo & Ponta D’Ouro. Use the illustrative departure 12 February 2027, two travellers and fictional contacts. The shared base is R7,700. One private room adds R1,500. Submission creates a Pending request.
2. Open the travel desk, find the reference and review the request. Departures groups requests by package and date. Set capacity if using a different departure. Unapproved requests do not consume seats.
3. Record a sample EFT of R1,000 with a unique reference. Verify it separately, mark availability checked and save as Confirmed. Sample deposits are for demonstrating the approval gate only. Issue an invoice or receipt and use Print / Save PDF. Record another payment for an instalment. A refund is a separate verified transaction.
4. Use Settings to reset this browser’s records. Reload any other open tabs. Demo storage is single-browser and intended for one operator at a time. It has no authentication, synchronisation or protection against concurrent edits. Demo manifests list lead passengers and party sizes. Individual traveller details are deferred.

## Delivery by phase

- **Customer website.** Three provisional 2027 Mozambique packages with shareable pages, discovery, estimate drawer, transport and custom quotations. Earlier destinations such as Sun City, Zanzibar and Kruger remain available for custom quotes. Old prices are excluded. Month selection is a preference, not an availability calendar. No reviews were added.
- **Management demo.** Overview, status and balance filters, customers grouped by email, manual bookings, package editing, capacity, passenger exports, leads, transaction verification, reports and immutable document copies. Demo package edits are local. Prices and documents already issued retain their stored versions. Closed records have limited editing. Scheduled departure capacities can be updated, and dates reassigned through booking details.
- **Integration preparation.** See [webhook guide](_setup/Webhooks.md), [PostgreSQL migration](_setup/schema.sql), [test fixtures](_setup/fixtures.sql) and [inactive n8n exports](_setup/n8n/). Live operations require the protected staff backend, restricted roles and gateway, departure integration, workflow configuration, notification worker and staging validation. No live approval, outbound delivery or deployment has occurred.
- **Verification.** See [report](_setup/Testing.md) and [screenshots](_setup/screenshots/). Sample [invoice](_setup/invoice.pdf) and [receipt](_setup/receipt.pdf) use fictional data.

## Maintain

Public settings, proposed routes, branding contact details and initial data live in assets/js/config.js. Amounts are integer cents. The confirmed group threshold is 10, discount 5% and private room supplement R750 per night. Estimates apply the discount before private room supplements. Confirm ordering and room allocation. Per-package test deposits in the fixture configuration are visible to administrators. Customer estimates use R500–R1,000 per person. Actual departure dates, capacities, exact deposits, transport, itinerary inclusions and exclusions require approval. Confirm final cancellation conditions, privacy terms, financial document details and photo permissions. No bank or tax identifiers have been invented.

Change seed values and reset the demo to see them. Edit the package in the portal to change just one browser. Local photo choices are listed in ui.js. Supply original and -sm WebP versions under assets/images. See [asset list](_setup/sources.md). To add a permanent package URL, register the slug in config.js, public.js routeFor and _setup/routes.py, then run `python3 _setup/routes.py`. Runtime additions use a query-based detail page until a permanent slug is registered. The route generator rewrites index pages and the sitemap. Edit the generator for metadata changes. Main copy is in public.js. Booking, calculations, admin, reports and documents each have separate modules.

Use a separate origin, config, storage namespace, asset set, n8n credentials and database per client. Recheck hardcoded brand copy, SEO, product assumptions and paths on reuse. The Cloudflare Pages staging output should contain the public folders, index.html, _headers, _redirects, robots.txt and sitemap.xml. Exclude _setup, README, test fixtures and development files. Staging is deliberately noindex. For production remove noindex only on approved public pages, change robots and _headers together, keep admin private and regenerate the sitemap. Review redirects against the final WordPress URL inventory. No WordPress, DNS, hosting or email migration is part of this delivery.
