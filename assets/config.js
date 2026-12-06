// Public settings only. Webhooks and the optional authenticated API use HTTPS.
window.NUSHKA = Object.freeze({
  base: new URL('../', document.currentScript.src).href,
  environment: 'pitch',
  features: { enquiries: false, whatsapp: false, admin: false },
  endpoints: { reservation: '', session: '', login: '', logout: '', records: '' },
  whatsappNumber: ''
});
