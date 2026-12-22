# Afrika Dzonga Travel | Release guide

Keep the current website and booking Worker versions available for rollback. Leave DNS, mail and GitHub repository settings unchanged. Keep the site restricted during testing.

## 1. Protect the custom workflow

Open ADT 03 – Custom trip in n8n. In the Request webhook, keep POST and the path `adt-enquiry`. Select Header Auth and choose the same header credential as ADT 01. The header name is `X-ADT-API-Key`. Save and publish. If the value ever appeared in a screenshot or plaintext setting, replace it with a fresh random value in the shared n8n credential and the encrypted Worker secret together. Never commit it. Confirm ADT 01 and 03 point to the same Bookings sheet. Use raw text storage for user input in Google Sheets to prevent formula interpretation.

## 2. Deploy the booking gateway first

In Cloudflare Workers & Pages open **adt-secure-api** → Edit code. Replace the entire worker.js with the adjacent worker.js and deploy. Retain the encrypted secrets `X-ADT-API-Key` and `TURNSTILE_SECRET`. Keep the Turnstile widget enabled for www.afrikadzongatravel.co.za. The site key in the site files is public.

Both forms POST to the same /api/booking endpoint. The Worker verifies the hostname, action and token with Turnstile. Standard packages go to ADT 01. Custom bookings use ADT 03 and keep the existing sheet value `enquiry`. A matching saved reference is required before either form shows success. Restrict abusive request volume on the API hostname. Website domain rules alone do not cover a separate workers.dev address.

## 3. Update the website

Extract the ZIP and merge the website contents into the root of Andyprxy/Nushka on main. Preserve .git and unrelated repository files. Keep the deployment folder outside published assets. The existing nushka build can stay unchanged if it copies these files into dist.

```sh
mkdir -p dist && cp -R index.html assets about admin contact custom-travel destinations experiences faq gallery packages privacy terms transport robots.txt sitemap.xml dist/
```

Wait for the Git-connected nushka deployment to show Ready. Keep the existing working deploy command. Never put the booking gateway code in the nushka editor.

## 4. Check before opening to customers

- Use test details at https://www.afrikadzongatravel.co.za on a phone. Submit one package and one custom trip. Verify one saved row per submission and matching references. If a confirmation times out, check the sheet before submitting again.
- In admin, refresh Bookings and Customers. Select Custom bookings and open Review. ADT 04 must supply the custom rows in its requests array with ref, kind, name, destination, date, count, mobile, email, stay, notes, status and request details. If missing, check the ADT 04 mapping. Custom quotes do not affect deposits, balances or revenue. Pricing and confirming a bespoke trip are separate staff tasks.
- Check a one-way and return transport request. Verify the destination number +27 79 913 8831 and message before sending. Customers choose Send in WhatsApp. No transport workflow or sheet entry is required.
- Verify in a signed-out browser that admin paths, alternate deployment URLs and the staff data, payment and history services require staff authorization. Enforce staff permissions at the service as well as the page. Keep staff protection active when opening public pages. Confirm public booking works signed out before launch.
- If necessary, revert the website commit and restore the previous adt-secure-api version. Keep authentication on both workflows.
