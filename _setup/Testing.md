# Verification report

## Browser checks

Chromium on Linux with Playwright, using a local HTTP server, a clean browser profile and synthetic records. Run `python3 _setup/test.py` while the app is at localhost:3000. Requires Python Playwright and /usr/bin/chromium. Run `python3 _setup/guard.py` for the unconfigured live guard. The date fixtures assume the example travel dates are still in the future.

| Check | Observed result |
| --- | --- |
| 320, 375, 390, 430, 768, 1024, 1366, 1440 and 1920 CSS pixels | Home, catalogue, overview, bookings, departures, transport and custom travel passed page width checks. The booking drawer opened at each width and restored focus on Escape. |
| Route sweep | All generated HTML routes loaded. Local navigation targets existed. Checked completed image loads. No browser error events in the successful run. |
| Price | R7,700 for two. R34,650 for nine. R36,575 for ten after R1,925 off. R40,232.50 for eleven. Two guests and one private room for two nights came to R9,200. |
| Request integrity | Incomplete submission blocked. Forced storage failure retained contact inputs. Retry persisted and appeared in staff search. |
| Staff | Approval rejected before recording funds and again while unverified. Verification and availability enabled confirmation. R1,000 verified reduced the balance to R8,200. Changing the package price left the issued invoice at R9,200. |
| Print | Chromium produced a one-page A4 sample invoice and a separate one-page receipt. Larger ledgers may span pages. |
| Other journeys | Return transport and custom holiday submissions appeared in their respective queues. |
| Mobile | CSV manifest downloaded. A March preference and ten guests survived navigation from discovery to package details and booking. |
| Disabled live | Simulated live configuration with readiness off blocked catalogue and desk, made no external calls and wrote no browser data. |

Reviewed desktop and mobile renders. Darkened mobile hero text background, collapsed extra filters on narrow screens and corrected a staff navigation initialisation error before rerunning. Screenshots cover 1440 and 390 widths. The automated width checks do not constitute full visual or accessibility certification.

## Database and workflow checks

Ran check.mjs against a disposable PostgreSQL engine via PGlite 0.6.3. To reproduce, install `@electric-sql/pglite@0.6.3` as a development dependency and run `node _setup/check.mjs`. No production database is used.

The schema, fixtures, UUID retry, two notification events, discount and supplement, unverified deposit rejection, duplicate verification rejection, capacity rejection, overpayment rejection, refund and seat release passed. The SQL queries from the five n8n JSON exports executed with test parameters. No n8n runtime import, reverse proxy, actual credentials, external messages or production database were tested. The capacity tests run sequentially. Conduct concurrent load and failure tests in staging.

## Release gates

Test physical iOS and Android keyboards, Safari and Firefox, screen readers, full keyboard paths and real printers. Verify approved image rights and package information. Perform a separate backend security and privacy review, staff role tests, notification retry tests and a backup restore before accepting real customer data.
