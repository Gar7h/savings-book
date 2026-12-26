// Where entries are kept: on the server (server.js) if there is one, else in this browser.
const Storage = {
  KEY: 'savingbook-v3',
  onServer: false,
  version: 0,

  async load() {
    const empty = { opening: 0, entries: [] };
    if (location.protocol !== 'file:') {
      const res = await fetch('api/data', { cache: 'no-store' });
      if (res.ok) {
        const body = await res.json();
        this.onServer = true;
        this.version = body.version;
        return body.data || empty;
      }
      // 404 means a plain static host. Any other error must not fall back silently.
      if (res.status !== 404) throw new Error('Server error ' + res.status);
    }
    return JSON.parse(localStorage.getItem(this.KEY)) || empty;
  },

  async save(data) {
    if (!this.onServer) return localStorage.setItem(this.KEY, JSON.stringify(data));
    const res = await fetch('api/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: this.version, data })
    });
    if (res.status === 409) throw new Error('Changed on another device. Reload the page first.');
    if (!res.ok) throw new Error('Server error ' + res.status);
    this.version = (await res.json()).version;
  }
};
