/** The address of the site, for search engines and social networks. SITE_URL sets it on the server. */
export const SITE = new URL(process.env.SITE_URL ?? "http://localhost:3000").origin;
