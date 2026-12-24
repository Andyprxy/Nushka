# Afrika Dzonga Travel & Tours

The 2027 website uses the original Nushka repository layout. The homepage, assets, packages, gallery, admin and other routes are already in their final locations. The frontend uses plain HTML, CSS and JavaScript with local WebP images and fonts.

## Staff access

Choose **Admin** beside WhatsApp in the top-right corner of any public page. It opens the existing /admin/ portal on the same domain. Keep Cloudflare Access enabled for the portal and staff APIs.

## Merge into Andyprxy/Nushka

1. Extract the archive. Merge **the contents of Nushka-main/** into the root of the existing checkout. Keep the existing Git history, unrelated files, DNS and hosting configuration. The file index.html should be beside assets/, packages/, gallery/, admin/, deployment/ and .nojekyll.
2. The old assets/images/logo.png has been retired. If merging by copying files over an earlier checkout, remove that obsolete PNG. The site and receipt generator now use logo.webp.
3. Follow [the booking release guide](deployment/README.md) before opening new packages for bookings. Update the existing ADT 01 package lookup and pricing, then publish the supplied Worker with its existing encrypted secrets. Public and staff requests both use the production booking gateway.
4. Review the changes and merge into main. Keep the existing Git-connected Cloudflare build and deploy command. The included GitHub check validates the website and simulated bookings with read-only access. It does not publish the site or require any secrets.

## Current production build

Run the original command from the repository root. Publish **dist/** only. No npm installation or frontend compilation is needed.

```sh
mkdir -p dist && cp -R index.html assets about admin contact custom-travel destinations experiences faq gallery packages privacy terms transport robots.txt sitemap.xml dist/
```

To verify the build locally with Node.js 24, run the following commands.

```sh
node deployment/check-site.mjs
node deployment/check-bookings.mjs
```

The public site relies on the existing production domain and Cloudflare services for Turnstile, protected staff routes and authenticated webhook access. Keep the deployment folder, repository metadata and local configuration outside the static build.

## Gallery

The gallery includes 18 destination scenes, including eight new AI illustrations. Responsive WebP files include 3,840-pixel-wide versions upscaled from 1,536 × 1,024 originals. The separate gallry.zip exceeded the workspace transfer limit. Its original photos still need importing.

Open **deployment/Add-gallery-photos.html** locally in Chrome or Edge. Select the updated Nushka ZIP, followed by gallry.zip. Choose **Prepare photos**, check captions and permissions, then **Build GitHub ZIP** and download. This produces the same repository layout with a WebP album. Only publish approved photos. The tool runs on your device.

## Package notes

All ten new options are in assets/js/trips.js. The five existing Mozambique offers are maintained in assets/js/config.js. Prices and deposits use the existing per-traveller convention and integer ZAR cents. Eligibility for the Lesotho day-trip child fare needs desk confirmation. The Namibia road flyer covers six days with four nights of accommodation specified. Confirm the remaining overnight travel arrangements with the desk.
