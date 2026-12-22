// What each content form shows. The server's schema (server/src/content/
// schema.js) decides what is stored; a field missing here is left untouched.

const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })
const area = (key, label, extra) => ({ key, label, type: 'textarea', ...extra })
const flag = (key, label) => ({ key, label, type: 'bool' })
const image = (key, label) => ({ key, label, type: 'image' })
const lines = (key, label) => ({ key, label, type: 'lines' })
const list = (key, label, fields, addLabel, newItem = {}) => ({ key, label, type: 'list', fields, addLabel, newItem })

export const SEO_FIELDS = [
  text('seoTitle', 'SEO title', { max: 60, placeholder: 'made automatically if empty' }),
  area('metaDescription', 'Search description', { max: 160 }),
  text('shareTitle', 'Share title (social media)'),
  area('shareDescription', 'Share description'),
  image('shareImage', 'Share image'),
  text('canonical', 'Canonical URL (only if this content lives elsewhere first)'),
  flag('noindex', 'Keep out of search results'),
  flag('hideFromSitemap', 'Leave out of the sitemap'),
]

const PLATFORMS = ['github', 'linkedin', 'mail', 'whatsapp', 'instagram']
const DATE_HINT = { placeholder: 'YYYY-MM or YYYY' }

export const BLOCK_FIELDS = [
  {
    key: 'type', label: 'Block', type: 'select',
    options: [
      ['hero', 'Hero (name and photo)'],
      ['about', 'About and skills'],
      ['experience', 'Experience'],
      ['education', 'Education'],
      ['certifications', 'Certifications'],
      ['projects', 'Projects'],
      ['contact', 'Contact form'],
      ['faq', 'Questions and answers'],
      ['text', 'Text and image'],
      ['blog', 'Blog posts'],
    ],
  },
  flag('hidden', 'Hide this block'),
  text('heading', 'Heading', { when: (b) => b.type !== 'hero' }),
  text('ctaLabel', 'Button label', { when: (b) => b.type === 'hero' }),
  text('ctaHref', 'Button link', { when: (b) => b.type === 'hero', placeholder: '/contact/' }),
  text('blurb', 'Text beside the form', { when: (b) => b.type === 'contact' }),
  area('body', 'Body', { when: (b) => b.type === 'text' }),
  { ...image('image', 'Image'), when: (b) => b.type === 'text' },
  { ...image('backgroundImage', 'Background image'), when: (b) => ['experience', 'education'].includes(b.type) },
  { ...flag('featuredOnly', 'Featured projects only'), when: (b) => b.type === 'projects' },
  {
    ...list('items', 'Questions', [text('question', 'Question'), area('answer', 'Answer (lead with the direct answer)')], 'Add question'),
    when: (b) => b.type === 'faq',
  },
]

export const DOCS = {
  profile: {
    title: 'Profile',
    fields: [
      text('name', 'Name'),
      text('headline', 'Headline'),
      text('greeting', 'Greeting above your name'),
      area('tagline', 'Short intro (home page)'),
      area('summary', 'Summary (about page and CV)'),
      text('email', 'Email'),
      text('phone', 'Phone (CV only, never shown on the site)'),
      text('location', 'Location (CV only, never shown on the site)'),
      image('photo', 'Photo'),
      image('heroImage', 'Home background'),
      list('links', 'Social links', [
        { key: 'platform', label: 'Platform', type: 'select', options: PLATFORMS.map((p) => [p, p]) },
        text('url', 'URL', { placeholder: 'https://...' }),
      ], 'Add link', { platform: 'github' }),
    ],
  },
  experience: {
    title: 'Experience',
    fields: [
      list('items', 'Roles, newest first', [
        text('company', 'Company'),
        text('role', 'Role'),
        text('location', 'Location'),
        text('start', 'Start', DATE_HINT),
        text('end', 'End', DATE_HINT),
        flag('current', 'I currently work here'),
        text('duration', 'Dates as text (used when Start is empty)'),
        lines('bullets', 'Achievements, one per line'),
      ], 'Add role'),
    ],
  },
  education: {
    title: 'Education',
    fields: [
      list('items', 'Entries, newest first', [
        text('institution', 'Institution'),
        text('degree', 'Degree'),
        text('start', 'Start', DATE_HINT),
        text('end', 'End', DATE_HINT),
        text('duration', 'Dates as text (used when Start is empty)'),
        text('grade', 'Grade'),
        text('details', 'Details'),
      ], 'Add education'),
    ],
  },
  projects: {
    title: 'Projects',
    fields: [
      list('items', 'Projects', [
        text('name', 'Name'),
        text('slug', 'Page address (/projects/...)', { placeholder: 'made from the name' }),
        area('summary', 'Short summary (cards and search results)'),
        area('description', 'Full description (the project’s own page)'),
        lines('tech', 'Tech used, one per line'),
        image('image', 'Image'),
        text('liveUrl', 'Live URL'),
        text('githubUrl', 'GitHub URL'),
        flag('featured', 'Featured on the home page'),
        ...SEO_FIELDS,
      ], 'Add project'),
    ],
  },
  blog: {
    title: 'Blog',
    fields: [
      list('items', 'Posts', [
        text('title', 'Title'),
        text('slug', 'Page address (/blog/...)', { placeholder: 'made from the title' }),
        text('date', 'Date', { placeholder: 'YYYY-MM-DD' }),
        area('summary', 'Short summary (cards and search results)'),
        area('body', 'Article. Blank line between paragraphs, "## " for a heading, "- " for a list, [words](https://…) for a link', { rows: 18 }),
        lines('tags', 'Topics, one per line'),
        image('image', 'Image'),
        flag('hidden', 'Hide this post'),
        ...SEO_FIELDS,
      ], 'Add post'),
    ],
  },
  skills: {
    title: 'Skills',
    fields: [list('groups', 'Skill groups', [text('label', 'Group name'), lines('skills', 'Skills, one per line')], 'Add group')],
  },
  certifications: {
    title: 'Certifications',
    fields: [
      list('items', 'Certifications', [
        text('name', 'Name'),
        text('issuer', 'Issuer'),
        text('date', 'Date'),
        text('url', 'Verification link'),
      ], 'Add certification'),
    ],
  },
  seo: {
    title: 'Site-wide SEO',
    fields: [
      text('titlePattern', 'Title pattern', { placeholder: '%page% | Your Name' }),
      area('defaultDescription', 'Default description', { max: 160 }),
      image('defaultImage', 'Default share image'),
      text('jobTitle', 'Job title (structured data)', { placeholder: 'your headline if empty' }),
      lines('knowsAbout', 'Topics you know, one per line'),
      text('googleVerification', 'Search Console verification code'),
      text('analyticsId', 'Google Analytics or Tag Manager ID', { placeholder: 'G-XXXXXXXXXX or GTM-XXXXXXXX' }),
      area('robotsTxt', 'robots.txt (empty = allow everything)'),
      flag('blockAiTraining', 'Ask AI training crawlers not to use the site (AI search still allowed)'),
      list('redirects', 'Redirects', [text('from', 'Old address', { placeholder: '/old-page/' }), text('to', 'New address', { placeholder: '/new-page/' })], 'Add redirect'),
    ],
  },
  pages: {
    title: 'Pages',
    fields: [
      list('items', 'Pages, in menu order', [
        text('title', 'Menu title'),
        text('slug', 'Address', { placeholder: 'empty = home page' }),
        flag('visible', 'Published on the site'),
        flag('inFooter', 'Link in the footer only, not in the top menu'),
        flag('unlisted', 'No links to this page on the site (it still opens by its address)'),
        ...SEO_FIELDS,
        list('blocks', 'Blocks, top to bottom', BLOCK_FIELDS, 'Add block', { type: 'text' }),
      ], 'Add page', { title: 'New page', slug: 'new-page', visible: false, blocks: [] }),
    ],
  },
}
