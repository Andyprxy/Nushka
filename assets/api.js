const api = {
  url(path) { return new URL(path, NUSHKA.base).href; },
  async data(name) {
    const response = await fetch(this.url('assets/data/' + name + '.json'));
    if (!response.ok) throw Error('Could not load this section.');
    return response.json();
  },
  async request(key, { method = 'GET', body, csrf } = {}) {
    const url = NUSHKA.endpoints[key];
    if (NUSHKA.environment !== 'live' || !url || new URL(url).protocol !== 'https:') throw Error('This service has not been connected.');
    const headers = { Accept: 'application/json' };
    if (body) headers['Content-Type'] = 'application/json';
    if (csrf) headers['X-CSRF-Token'] = csrf;
    const response = await fetch(url, {method, headers, credentials:key === 'reservation' ? 'omit' : 'include', cache:'no-store', body:body ? JSON.stringify(body) : undefined});
    if (!response.ok) throw Error(response.status === 401 || response.status === 403 ? 'Your session does not permit this action.' : 'The service is unavailable. Please retry.');
    return response.status === 204 ? {} : response.json();
  }
};

// Older WebViews support getRandomValues before randomUUID.
function newSubmissionId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
