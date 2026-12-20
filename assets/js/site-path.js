// Each static page declares a relative base pointing to the site directory.
const basePath = new URL(document.baseURI).pathname;
export const sitePath =
  "/" +
  location.pathname.slice(basePath.length).replace(/(^|\/)index\.html$/, "$1");
