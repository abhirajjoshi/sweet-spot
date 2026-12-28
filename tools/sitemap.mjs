// Writes sitemap.xml from the pages that exist, so either build script can run on its own.
import {readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';

export function writeSitemap(root, site) {
  const pages = readdirSync(root).filter(f => /-\d{4}(-[a-z]+)?\.html$/.test(f)).map(f => '/' + f.replace(/\.html$/, '')).sort();
  writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...pages].map(p => `<url><loc>${site}${p}</loc></url>`).join('\n')}
</urlset>
`);
}
