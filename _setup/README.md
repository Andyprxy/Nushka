# Nushka’s Rustic Table
A static GitHub Pages pitch site. Upload the extracted contents, including .nojekyll. Start with deployment-guide.md. No build or package install is required. For a local preview run `python -m http.server 8000` from the extracted folder and open http://localhost:8000/.

The public menu showcases categories named in the supplied material. The photo album uses selected locally optimised photographs from the supplied ZIP. All prices on the event page refer to that dated event. Pod and business data are also supplied as JSON for integration. The contact and pod HTML contain their own static copy so update those pages if these details change.

The staff workspace is a public pitch demonstration. It supports fictional invoices and quotations, document search, print/PDF and tab-scoped demo storage. Enter fictional details only. The pitch reservation form previews input locally. Live integration requires the backend described in webhook-contracts.md.

The updated studio includes live A4 previews, editable line items and a direct Download PDF action. The PDF embeds the preview pages as images to preserve the layout and all guest-name glyphs. The pitch data lasts for the current browser tab.
