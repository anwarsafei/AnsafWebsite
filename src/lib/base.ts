/** The folder the site is in, without a slash at the end. Empty when it is at the root of its address. */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** The address of a page or file of this site, wherever the site is. */
export const withBase = (path: string) => `${BASE}${path}`;

/** The other way round: the path inside the site. */
export const withoutBase = (address: string) => (BASE && address.startsWith(`${BASE}/`) ? address.slice(BASE.length) : address);
