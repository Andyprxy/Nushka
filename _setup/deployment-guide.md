# Publish the pitch
1. Extract the ZIP and commit its contents directly to the main branch. Confirm index.html, assets/, admin/ and .nojekyll are at the repository root. Git preserves the dotfile if committed.
2. In repository Settings → Pages → Build and deployment, select Deploy from a branch, main, /(root), then Save.
3. Open the published project URL shown by GitHub. Open and refresh pods/, gallery/ and admin/invoices/ under that URL. Leave Custom domain blank for the pitch.
4. Keep the robots disallow rule and page-level noindex during the pitch. Crawlers only recognise robots.txt at an origin root, so the HTML noindex directives also cover repository previews. These are crawler instructions. A shared demo URL is public.
5. After written domain approval, verify ownership in GitHub Pages settings. Coordinate the cutover with the existing site operator. Add the approved hostname in the repository’s Pages settings and check that the resulting root CNAME contains exactly that hostname. Apply the GitHub-documented DNS records for the chosen hostname with the owner’s DNS administrator. Preserve unrelated mail and verification records.
6. Wait for DNS checks and certificate provisioning, then enable Enforce HTTPS. Test the custom domain and its direct subpage links over HTTPS. GitHub may redirect the original project URL after domain activation.
7. Replace nushkas.invalid in sitemap.xml with the approved HTTPS hostname. For a public launch remove the noindex meta tag from public pages only, keep admin and 404 noindex, and replace robots.txt with public crawling rules, a Disallow for /admin/ and the absolute Sitemap URL. Do not submit the pitch sitemap.

Official references:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https
