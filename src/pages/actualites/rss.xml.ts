import type { APIRoute } from 'astro';
import { actualitesSorted } from '../../data/actualites';

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** Date ISO (AAAA-MM-JJ) → date RFC 822, format attendu par les lecteurs RSS. */
const toRfc822 = (isoDate: string): string => new Date(`${isoDate}T00:00:00Z`).toUTCString();

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://www.cuisine-du-cambodge.com');
  const indexURL = new URL('/actualites/', base).href;
  const feedURL = new URL('/actualites/rss.xml', base).href;

  const items = actualitesSorted
    .map((article) => {
      const link = new URL(`/actualites/${article.slug}/`, base).href;
      return [
        '    <item>',
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <pubDate>${toRfc822(article.date)}</pubDate>`,
        `      <description>${escapeXml(article.excerpt)}</description>`,
        '    </item>'
      ].join('\n');
    })
    .join('\n');

  const lastBuildDate = actualitesSorted.length > 0 ? toRfc822(actualitesSorted[0].date) : toRfc822('2026-12-19');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Cuisine du Cambodge — Actualités</title>
    <link>${indexURL}</link>
    <atom:link href="${feedURL}" rel="self" type="application/rss+xml" />
    <description>Les saisons, les fêtes et les produits du Cambodge, au fil des semaines : récoltes, marchés et rendez-vous de la cuisine khmère.</description>
    <language>fr-FR</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
