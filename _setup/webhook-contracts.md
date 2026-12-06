# Automania n8n connection
The ZIP contains the static client. Implement these contracts on a trusted backend before switching assets/config.js to live. Pitch mode makes no backend requests. Use a dedicated HTTPS API under the same site as the approved frontend for cookie sessions. Some browsers block cross-site cookies on github.io previews. Keep authentication behind an identity/session service connected to n8n. Keep credentials, n8n editor access and data stores private.

| Config key | Method | Input | Successful JSON response |
|---|---|---|---|
| reservation | POST | submissionId, name, email, date (YYYY-MM-DD), time (HH:mm, Johannesburg), guests (integer), experience, notes | 201 with {"received":true} or 204 |
| login | POST | email, password | 204 and a server-issued Secure, HttpOnly session cookie |
| session | GET | session cookie | {"authenticated":true,"csrf":"server-generated token"} |
| logout | POST | cookie and X-CSRF-Token | 204 after invalidating session |
| records | GET | session cookie | {"records":[{"id":"INV-001","kind":"invoice","client":"Example","description":"Lunch","quantity":2,"unitPrice":150,"date":"2026-12-01"}]} |
| records | POST | cookie, X-CSRF-Token, submissionId, kind (invoice or quotation), client, description, quantity, unitPrice, date | 201 with assigned record ID or 204 |

Allow only approved origins with credentialed CORS and handle OPTIONS. Validate Origin and CSRF for session operations, restrict methods, validate and normalise all fields server-side, rate-limit public intake and login, and authorise every staff read/write against the authenticated account, role and business scope. Return only permitted records. Reject denied access with 401 or 403. Use Cache-Control: no-store. Enforce uniqueness of submissionId atomically per operation and account. Persist writes before success, return the prior result on matching retries, and reject conflicting payloads. Calculate and validate monetary values on the backend. Keep production customer data and secrets out of this repo, client logs and workflow execution logs.

Set environment to live and enable the relevant feature only after testing its backend. With admin disabled in live mode, the workspace stays closed. With enquiries disabled, the form remains a labelled preview. Set whatsappNumber to an owner-approved international number (digits only) and enable whatsapp to show the separate WhatsApp enquiry link. Confirm session expiry, logout, unauthorised reads/writes, cross-account isolation, validation, failure recovery and duplicate submissions before handling real information.

## Document studio
New invoice and quotation requests include items (an array of description, quantity and unitPrice), due (optional YYYY-MM-DD) and status (Draft or Issued). Validate each line, calculate the sum of rounded line totals, and persist the whole array. Legacy records containing one line at the top level continue to render. The new client also sends a combined description for search and lists. Treat its provisional id as a draft identifier. Respond to a successful live save with JSON containing the authoritative id so the editor can immediately download the saved reference. Configure the backend for this extended schema before enabling live staff access.

The optional address field is a multiline string (up to 200 characters). Store and return it for the prepared-for block on invoices and quotations. Existing records without it render with the client name only.
