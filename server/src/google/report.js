// Turns Search Console and Analytics answers into what the SEO dashboard draws.
import { google } from './client.js';

const SEARCH = 'https://www.googleapis.com/webmasters/v3/sites';
const INSPECT = 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect';
const ADMIN = 'https://analyticsadmin.googleapis.com/v1beta';
const DATA = 'https://analyticsdata.googleapis.com/v1beta';

const iso = (date) => date.toISOString().slice(0, 10);
const daysAgo = (today, n) => new Date(today.getTime() - n * 86400000);
// Oldest first, ending on `today`.
const calendar = (today, days) => Array.from({ length: days }, (_, i) => iso(daysAgo(today, days - 1 - i)));

async function findSite(api, siteUrl) {
  const { siteEntry = [] } = await api(SEARCH);
  const host = new URL(siteUrl).hostname;
  const wanted = [`${siteUrl.replace(/\/$/, '')}/`, `sc-domain:${host}`];
  const found = siteEntry.find((s) => wanted.includes(s.siteUrl) && s.permissionLevel !== 'siteUnverifiedUser');
  if (!found) throw new Error(`The service account cannot see ${siteUrl} in Search Console. Add its email address there as a user.`);
  return found.siteUrl;
}

export async function searchReport(siteUrl, days, { api = google, today = new Date() } = {}) {
  const site = await findSite(api, siteUrl);
  const base = `${SEARCH}/${encodeURIComponent(site)}`;
  const query = (body) => api(`${base}/searchAnalytics/query`, { endDate: iso(today), ...body }).then((r) => r.rows ?? []);
  const from = iso(daysAgo(today, days - 1));

  const [daily, queries, pages, { sitemap = [] }] = await Promise.all([
    query({ startDate: iso(daysAgo(today, days * 2 - 1)), dimensions: ['date'], rowLimit: 1000 }),
    query({ startDate: from, dimensions: ['query'], rowLimit: 10 }),
    query({ startDate: from, dimensions: ['page'], rowLimit: 10 }),
    api(`${base}/sitemaps`),
  ]);

  const byDate = new Map(daily.map((r) => [r.keys[0], r]));
  const dates = calendar(today, days * 2);
  const total = (list) => {
    const rows = list.map((d) => byDate.get(d)).filter(Boolean);
    const sum = (key) => rows.reduce((n, r) => n + r[key], 0);
    const impressions = sum('impressions');
    return {
      clicks: sum('clicks'),
      impressions,
      ctr: impressions ? sum('clicks') / impressions : 0,
      // Weighted by how often it was shown, as Search Console does.
      position: impressions ? rows.reduce((n, r) => n + r.position * r.impressions, 0) / impressions : null,
    };
  };
  const row = (r) => ({ label: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position });

  return {
    site,
    totals: total(dates.slice(days)),
    previous: total(dates.slice(0, days)),
    daily: dates.slice(days).map((date) => ({ date, clicks: byDate.get(date)?.clicks ?? 0, impressions: byDate.get(date)?.impressions ?? 0 })),
    queries: queries.map(row),
    pages: pages.map(row),
    sitemaps: sitemap.map((s) => ({ path: s.path, read: s.lastDownloaded ?? null, errors: Number(s.errors ?? 0), warnings: Number(s.warnings ?? 0) })),
  };
}

// The property whose web stream is this site, so a second one is never mixed in.
async function findProperty(api, siteUrl) {
  const { accountSummaries = [] } = await api(`${ADMIN}/accountSummaries`);
  const properties = accountSummaries.flatMap((a) => a.propertySummaries ?? []).map((p) => p.property);
  const host = new URL(siteUrl).hostname;
  for (const property of properties) {
    const { dataStreams = [] } = await api(`${ADMIN}/${property}/dataStreams`);
    if (dataStreams.some((s) => s.webStreamData?.defaultUri?.includes(host))) return property;
  }
  throw new Error('The service account cannot see an Analytics property for this site. Add its email address as a Viewer in Analytics.');
}

export async function visitorReport(siteUrl, days, { api = google, today = new Date() } = {}) {
  const property = await findProperty(api, siteUrl);
  const run = (body) => api(`${DATA}/${property}:runReport`, body).then((r) => r.rows ?? []);
  const range = (start, end, name) => ({ startDate: iso(daysAgo(today, start)), endDate: iso(daysAgo(today, end)), name });
  const current = range(days - 1, 0, 'current');
  const metrics = (...names) => names.map((name) => ({ name }));

  const [totals, daily, sources, pages] = await Promise.all([
    run({ dateRanges: [current, range(days * 2 - 1, days, 'previous')], metrics: metrics('activeUsers', 'sessions', 'screenPageViews') }),
    run({ dateRanges: [current], dimensions: [{ name: 'date' }], metrics: metrics('activeUsers'), limit: 1000 }),
    run({ dateRanges: [current], dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: metrics('sessions'), limit: 8 }),
    run({ dateRanges: [current], dimensions: [{ name: 'pagePath' }], metrics: metrics('screenPageViews'), limit: 10 }),
  ]);

  const value = (row, i = 0) => Number(row?.metricValues?.[i]?.value ?? 0);
  // With two date ranges Google names the range in the last dimension.
  const pick = (name) => {
    const row = totals.find((r) => r.dimensionValues?.at(-1)?.value === name);
    return { visitors: value(row, 0), sessions: value(row, 1), views: value(row, 2) };
  };
  const byDate = new Map(daily.map((r) => [r.dimensionValues[0].value, value(r)]));

  return {
    totals: pick('current'),
    previous: pick('previous'),
    daily: calendar(today, days).map((date) => ({ date, visitors: byDate.get(date.replaceAll('-', '')) ?? 0 })),
    sources: sources.map((r) => ({ label: r.dimensionValues[0].value, value: value(r) })),
    pages: pages.map((r) => ({ label: r.dimensionValues[0].value, value: value(r) })),
  };
}

export async function indexReport(siteUrl, urls, { api = google } = {}) {
  const site = await findSite(api, siteUrl);
  const results = [];
  // A few at a time: Google limits how fast pages can be inspected.
  for (let i = 0; i < urls.length; i += 4) {
    results.push(
      ...(await Promise.all(
        urls.slice(i, i + 4).map(async (url) => {
          const { inspectionResult } = await api(INSPECT, { inspectionUrl: url, siteUrl: site });
          const status = inspectionResult?.indexStatusResult ?? {};
          return { url, indexed: status.verdict === 'PASS', state: status.coverageState ?? 'Unknown', crawled: status.lastCrawlTime ?? null };
        })
      ))
    );
  }
  return results;
}
