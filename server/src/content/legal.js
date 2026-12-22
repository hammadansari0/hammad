// Starting text for the Privacy and Terms pages. Added once by `npm run
// migrate`; after that they are ordinary pages, edited in the CMS.
import { normalize } from './schema.js';

const privacy = ({ name, email, site, updated }) => `Last updated: ${updated}

This policy covers ${site}, run by ${name}, and the private tool "Portfolio SEO" that ${name} uses to look after it. Questions and requests: ${email}.

## When you use the contact form

The form collects your name, your email address and your message. Your IP address is recorded with it to limit spam. The message is stored on the website's server, a copy is sent to ${name}'s personal email account, and you receive a confirmation email. It is used only to reply to you. It is not sold, shared for advertising or added to a mailing list.

## When you browse the site

The hosting provider keeps ordinary server logs, such as IP address, browser and pages requested. Fonts are loaded from Google Fonts, so your browser contacts Google to fetch them. The site may use Google Analytics to count visits. If it does, Google sets cookies and receives information about your visit. You can block or delete cookies in your browser.

## Portfolio SEO and Google user data

Portfolio SEO is a private tool used only by ${name}. It is not offered to the public. With ${name}'s permission it accesses ${name}'s own Google Search Console data (search performance, indexing and sitemaps) and Google Analytics data (reports and property settings).

The data is used only to understand and improve this website. ${name} analyses it with the help of an AI assistant (Claude, by Anthropic), which receives the data it is asked to look at. The sign-in token is stored on ${name}'s own computer. The website's server holds a separate read-only key, so the same figures can be shown in the site's private admin area. Google user data is not sold, used for advertising or shared with anyone else.

The tool's use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements: https://developers.google.com/terms/api-services-user-data-policy

Access can be withdrawn at any time at https://myaccount.google.com/permissions

## Keeping and deleting your information

Messages are kept for as long as they are needed for the conversation and its records. You can ask to see, correct or delete what is held about you by writing to ${email}.

## Changes

If this policy changes, the new version is published on this page with a new date.`;

const terms = ({ name, email, site, updated }) => `Last updated: ${updated}

These terms apply to ${site}, run by ${name}. By using the site you agree to them.

## Content

The text, images and project descriptions on this site belong to ${name} or are used with permission. You may link to the site and quote it with credit. Please ask before copying more than that.

## Contact form

Use it for genuine messages only. Do not send spam, unlawful material or malicious links.

## Links and accuracy

Links to other websites are provided for convenience; their content and practices are their own. The site is provided as it is, without any warranty, and may change or be unavailable at times. To the extent the law allows, ${name} is not liable for loss arising from its use.

## Portfolio SEO

Portfolio SEO is a private tool for ${name}'s own use in managing this site. It is not a service offered to others.

## Contact

${email}`;

export const LEGAL = [
  { slug: 'privacy', title: 'Privacy Policy', text: privacy, description: 'What this website collects, how it is used, and how to have it deleted.' },
  { slug: 'terms', title: 'Terms of Service', text: terms, description: 'The terms for using this website.' },
];

// Returns the pages document with any missing legal page added.
export function withLegalPages(pages, details) {
  const have = new Set(pages.items.map((p) => p.slug));
  const added = LEGAL.filter((l) => !have.has(l.slug)).map((l) => ({
    title: l.title,
    slug: l.slug,
    visible: true,
    inFooter: true,
    unlisted: true,
    metaDescription: l.description,
    blocks: [{ type: 'text', heading: l.title, body: l.text(details) }],
  }));
  return added.length ? normalize('pages', { items: [...pages.items, ...added] }) : pages;
}

// Runs once, after the content exists. Deleting a page later stays deleted.
export async function addLegalPages(db, siteUrl, today = new Date()) {
  const [done] = await db.query("SELECT name FROM schema_migrations WHERE name = 'legal-pages'");
  if (done.length) return false;
  const [rows] = await db.query('SELECT doc_key AS docKey, published, draft FROM content_docs');
  const doc = (key) => rows.find((r) => r.docKey === key);
  if (!doc('pages')?.published) return false;

  const profile = JSON.parse(doc('profile')?.published ?? '{}');
  const details = {
    name: profile.name || 'the site owner',
    email: profile.email || 'the address on the contact page',
    site: siteUrl.replace(/^https?:\/\//, ''),
    updated: today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  };
  const update = (json) => (json ? JSON.stringify(withLegalPages(JSON.parse(json), details)) : null);
  const { published, draft } = doc('pages');
  await db.execute("UPDATE content_docs SET published = ?, draft = ? WHERE doc_key = 'pages'", [update(published), update(draft)]);
  await db.execute("INSERT INTO schema_migrations (name) VALUES ('legal-pages')");
  return true;
}
