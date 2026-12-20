// Dynamic XML sitemap for published MovieZone titles.
// Uses only the browser-safe Supabase publishable key; RLS limits rows to public published movies.
const SITE_URL = 'https://moviezone-ebon.vercel.app';
const SUPABASE_URL = 'https://dwrpribibltgevqbjjjt.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_bIzXIxP9dMPzMC2I0jUS4g_Mr0KhEkE';

function xmlEscape(value) {
  return String(value).replace(/[<>&"']/g, ch => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;'
  })[ch]);
}

module.exports = async function sitemap(req, res) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  try {
    const endpoint = new URL('/rest/v1/movies', SUPABASE_URL);
    endpoint.searchParams.set('select', 'slug,updated_at');
    endpoint.searchParams.set('is_published', 'eq.true');
    endpoint.searchParams.set('order', 'updated_at.desc');
    const response = await fetch(endpoint, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: 'Bearer ' + SUPABASE_PUBLISHABLE_KEY
      }
    });
    if (!response.ok) throw new Error('Catalogue request failed: ' + response.status);
    const movies = await response.json();
    const entries = [
      { loc: SITE_URL + '/', lastmod: new Date().toISOString() },
      ...movies.filter(movie => movie.slug).map(movie => ({
        loc: SITE_URL + '/movie.html?slug=' + encodeURIComponent(movie.slug),
        lastmod: movie.updated_at || null
      }))
    ];
    const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      entries.map(entry => '  <url><loc>' + xmlEscape(entry.loc) + '</loc>' +
        (entry.lastmod ? '<lastmod>' + xmlEscape(new Date(entry.lastmod).toISOString()) + '</lastmod>' : '') +
        '</url>').join('\n') +
      '\n</urlset>';
    res.statusCode = 200;
    res.end(body);
  } catch (error) {
    console.error('MovieZone sitemap error:', error);
    res.statusCode = 503;
    res.end('<?xml version="1.0" encoding="UTF-8"?><error>Sitemap temporarily unavailable</error>');
  }
};
