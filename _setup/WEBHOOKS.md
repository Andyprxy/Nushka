# Afrika Dzonga | n8n integration

## Routing

Use GET to read resources and POST for creation, changes and financial commands. Use the proposed logical paths below at the gateway. The five supplied exports use n8n paths under `/webhook/adt/`. For example the gateway maps GET `/packages` to GET `/webhook/adt/packages` on the configured engine. Reserve a separate API hostname or prefix so that the website's HTML route `/packages/` never collides with the API. The proposed production origin is `https://engine.automania.cloud`. No connection has been made.

In `assets/js/config.js` keep `mode='demo'` and `ready=false` throughout design. All three forms use the same browser store as the portal. There is no network fallback when operating live. A timeout or wrong response must leave the request editable with its original submission UUID. A missing or malformed catalogue blocks sales. Live staff access is deliberately disabled in auth.js and api.js. Replacing these guards requires a protected backend.

## Public endpoints

| Method and path | Request | Success |
| --- | --- | --- |
| GET /packages | No body | `{"packages":[...]}` with published package fields as in config.js, amounts in cents, deposit nullable |
| GET /departures | No body | `{"departures":[{"packageId":"maputo-ponta","date":"2027-02-12","available":10}]}` for published packages. Expose only approved dates. |
| POST /booking/create | Common fields plus packageId, stay, rooms | Pending acknowledgement |
| POST /transport/create | Common fields plus from, destination, time, luggage, journey, optional back | Pending acknowledgement |
| POST /enquiry/create | Common fields plus destination, duration in nights, stay, budget, interests | Pending acknowledgement |

Example booking, with fictional data only

```json
{"submission":"9b67f5e5-ffb0-4b16-ac00-28551fae130e","name":"Test Guest","email":"guest@example.com","mobile":"0000000000","date":"2027-02-12","count":2,"notes":"","consent":"on","kind":"booking","packageId":"maputo-ponta","stay":"Twin sharing","rooms":1}
```

Transport example fields replacing packageId, stay and rooms

```json
{"kind":"transport","from":"Airport","destination":"Hotel","time":"10:00","luggage":"2 bags","journey":"Return","back":"2027-02-14T12:30"}
```

Custom example fields

```json
{"kind":"enquiry","destination":"Zanzibar","duration":5,"stay":"Hotel","budget":"Flexible","interests":"Snorkelling"}
```

Use a fresh UUID per different request. South African local times, ISO dates. The webhook determines kind from its route. Do not trust a price, confirmation, staff ID or payment supplied by a public client. The first successful commit and retries return the same original acknowledgement, even if the reservation later changes.

```json
{"ref":"ADT-2027-0001","submission":"9b67f5e5-ffb0-4b16-ac00-28551fae130e","persisted":true,"status":"Pending"}
```

## Staff endpoints to implement

These are contracts. No active staff endpoints or secrets are bundled. Require MFA and a server-validated staff session throughout. Commands carry an Idempotency-Key UUID, an expected record version and a JSON body. Resolve actor, organisation and role at the gateway. Money is signed integer cents. Only finance may verify payments and approve refunds. Protect approvals and package changes with manager permissions.

| Path | Inputs | Response |
| --- | --- | --- |
| GET /admin/dashboard | from, to | totals, passenger counts, series, action queue |
| GET /admin/bookings | ref, status, departure, cursor, q | items with original quote, ledger and nextCursor |
| GET /admin/customers | q, cursor | items with contact and linked references |
| GET /admin/payments | ref, verified, cursor | ledger items and net verified amount |
| GET /admin/departures | id, date | capacity, reserved seats, authorised passenger groups |
| GET /admin/requests | kind, status | transport or custom leads |
| GET /admin/documents | ref | issued snapshots with document numbers |
| POST /admin/booking/update | ref, status, availability, departure, notes | updated booking and version |
| POST /admin/payment/record | ref, reference, amount, date, method, notes | unverified ledger record |
| POST /admin/payment/verify | reference, evidenceChecked | verifiedAt, netPaid, balance |
| POST /admin/package/save | package fields and published flag | id and version |
| POST /admin/departure/save | packageId, date, capacity | id, capacity and available |
| POST /admin/request/update | ref, status, internal | updated request |
| POST /admin/document/issue | ref, type | unique immutable invoice or receipt |

Example `POST /admin/payment/record` body `{"ref":"ADT-2027-0001","reference":"TEST-007","amount":100000,"date":"2027-01-07","method":"EFT","notes":"Example"}`. Respond `{"reference":"TEST-007","verified":false}`. Require independent settlement evidence before calling verify_payment. Record a refund under a new reference. Never edit a verified amount. Lock the booking before amendments and use the saved pricing snapshot. Recheck inventory atomically if changing departure or guest count.

## Staging procedure

1. Provision a dedicated empty PostgreSQL 15+ database, TLS, restricted network and separate roles for migrations, public reads, public intake, staff and notification delivery. Apply schema.sql as owner. Use fixtures.sql only in a disposable test database. It includes illustrative prices for deposits and dates.
2. Revoke schema creation and direct table changes from runtime roles. The SQL functions default to invoker privileges. Before granting execute-only access, have the migration owner configure narrowly privileged non-login function owners, a fixed trusted search_path including pg_catalog and the locked application schema, and SECURITY DEFINER for selected routines after review. Grant public intake only submit_request(text,jsonb). Grant reads only the approved published views or use corresponding row policies. Never connect the workflow as database owner.
3. Import the five inactive JSON files individually in isolated n8n staging. Bind the Postgres nodes to credentials named ADT_STAGING_READ or ADT_STAGING_INTAKE with SSL verification. Check node versions and parameter arrays on the installed n8n release. No credentials are embedded. Use the last node's first JSON item. Validate execution with synthetic data, including Unicode, commas, simultaneous submissions and timeouts. No workflow has been imported into the client's environment.
4. Put the engine behind a gateway. Disable direct webhook access, require gateway-to-engine authentication and allowlist origins. Reject unexpected fields, malformed dates, large bodies, reused UUIDs with changed payloads, automation abuse and excessive requests. Suggested initial public limit of five writes per minute per IP with shared-network review. Apply stricter staff role checks and rate limits. Map failures to 400/401/403/409/422/429/503 and a safe JSON error with a correlation ID. Never expose SQL errors or n8n traces. Configure explicit CORS for the approved front end only.
5. Implement the notification worker. Claim queued events using a short lease and SKIP LOCKED, then deliver one desk alert and one customer acknowledgement through an approved provider. Use event ID for deduplication, record sent time, back off failures and escalate repeated failures. Keep acknowledgement separate from confirmation. Provider configuration, leasing, templates and worker still need implementation. Disable outbound traffic in test.
6. Protect staff with OIDC and MFA at a same-origin backend, short HttpOnly Secure SameSite cookies, CSRF checks and per-command authorisation. Isolate each client's database, credentials, logs, origin and backups. Audit actions with server identity. Do not store live records in browser storage. Keep n8n execution data and gateway body logging off, redact errors, define a POPIA retention and deletion schedule, test encrypted backup restoration and restrict passenger exports. Obtain signed-off notices and consent wording before collecting personal information.
7. Connect the live departure picker and private staff adapter. Add server tests for date changes, booking revisions, document issuance, notification delivery and concurrent payment and capacity updates. Configure base, gateway paths and the CSP connect-src allowlist in _headers. Only then set live mode and readiness in an isolated deployment. Verify outage handling and anonymous staff denial. Never repurpose a demo store as production data.
