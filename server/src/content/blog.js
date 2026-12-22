// The starting blog posts. Added once by `npm run migrate`; after that they are
// ordinary content, edited in the CMS.
import { normalize } from './schema.js';

const DATE = '2026-12-22';

export const POSTS = [
  {
    slug: 'ai-coding-agents-2026',
    title: 'AI coding agents in 2026: getting real work out of them',
    tags: ['AI', 'Developer productivity'],
    summary: 'Agents moved from autocomplete to doing whole tasks. Here is where they help, where they fail, and a workflow that keeps you in charge of the code.',
    body: `A year or two ago, AI in an editor mostly meant autocomplete and a chat window. Today an agent can read your repository, plan a change, edit several files, run the tests and try again when they fail. The shift has been fast. In [Stack Overflow's April 2026 pulse survey](https://stackoverflow.blog/2026/05/27/agents-on-a-leash-agentic-ai-remains-mostly-monitored-at-work/), 59% of respondents said they used agents at work, up from 31% in the 2025 Developer Survey.

The same research shows that developers have not handed over the keys. Most respondents block agents from making system changes without approval, and most prefer one predictable agent to a complex group of them. That caution is sensible.

## Where agents are strong

- Well-described, contained tasks: add a field, write a migration, fix a failing test.
- Reading unfamiliar code and explaining how a request flows through it.
- Repetitive work across many files, such as renaming or upgrading an API.
- Writing a first set of tests for code that has none.

## Where they still struggle

- Vague goals. An agent will happily build the wrong thing with great confidence.
- Decisions that depend on things outside the repository: what users need, what the business promised, what broke last month.
- Security boundaries. Code that handles logins, payments or permissions deserves a slow human read.

## A workflow that works

Start with the outcome, not the steps. "Visitors should be able to like a post once, and the count should survive a redeploy" tells an agent far more than "add a like button".

Ask for a plan before code on anything larger than a small fix. Correcting a paragraph is much cheaper than correcting five hundred lines.

Give it a way to check itself. Tests, a type checker, a linter and a script that runs the app turn guesswork into a feedback loop. Projects that are easy for a new teammate to run are also easy for an agent to work in.

Review the diff as if a stranger wrote it. Look for code you did not ask for, deleted checks, new dependencies and tests that were changed to pass instead of the code being fixed.

## Write down what the project expects

An agent starts every session knowing nothing about your habits. A short instructions file in the repository fixes much of that: how to run the app and the tests, which folders matter, the conventions you follow and the things it must never touch. Keep it short and current. A page that is true beats ten pages that are half out of date.

## Keep the blast radius small

Treat an agent like a capable new contractor. Let it work on a branch, never directly on production. Keep real passwords and customer data out of its reach, and require your approval for anything hard to undo: deleting data, running migrations, deploying or sending messages.

Be careful with text it reads from outside, too. A web page, an issue comment or a package readme can contain instructions written to mislead an agent. Outside content is information to weigh, not orders to follow.

## How to tell whether it is helping

Lines of code are a poor measure, because producing more code is exactly what agents do well. Watch things users would notice: how long a change takes to reach them, how often a release has to be fixed, and how long reviews wait. If output rises while those get worse, the team is moving work from writing to cleaning up.

## Skills that matter more now

Writing clear requirements, reading code critically and knowing how systems fail are becoming the core of the job. Typing speed never was. If you are early in your career, keep building things by hand often enough that you can tell when a suggested solution is wrong. An agent makes a skilled developer faster; it does not replace the judgement that makes the developer skilled.`,
  },
  {
    slug: 'typescript-7-go-compiler',
    title: 'TypeScript 7: what the Go rewrite means for your projects',
    tags: ['TypeScript', 'Web development'],
    summary: 'The compiler was rewritten in Go and builds are now around ten times faster. What changed, what broke, and how to upgrade without surprises.',
    body: `TypeScript 7.0 is the biggest change to the tool in years, and you may barely notice it in your code. The language is the same. The compiler underneath was rebuilt as a native program written in Go.

Microsoft's [release announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) reports full builds running about 8 to 12 times faster than with TypeScript 6 in its benchmarks.

## Why speed changes how you work

A type check that takes a minute gets run at the end of the day, or only in CI. A type check that takes a few seconds gets run all the time. Faster feedback means errors are fixed while the change is still fresh in your head, pipelines finish sooner and the editor keeps up in large repositories.

## What to check before upgrading

Several old options are gone. Targeting ES5 and the older node and node10 module resolution modes are no longer supported. If your tsconfig still uses them, move to a modern target and to nodenext or bundler resolution first.

The second catch is tooling. TypeScript 7.0 does not ship a programming API. Tools that load TypeScript as a library, such as typescript-eslint and some framework tooling, need TypeScript 6 alongside it for now. The team expects a new API in 7.1.

## A safe upgrade path

- Upgrade to TypeScript 6 first and fix every deprecation warning.
- List the tools in your project that import TypeScript directly.
- Try 7 on a branch and compare the errors with those from 6.
- Switch the type-check step in CI once both agree.
- Keep 6 installed for the tools that still need it.

## A worked example of the config change

A project still using the old settings might say "target": "es5" and "moduleResolution": "node". For an application built by a bundler such as Vite, move to a modern target such as es2022 and set moduleResolution to bundler. For code that Node runs directly, use nodenext for both module and moduleResolution.

Expect the second choice to surface real problems, such as relative imports without a file extension in ES modules. Those were always fragile; now you find them at build time instead of in production.

## Keep type checking separate from building

Many tools, including Vite, strip types without checking them. That keeps builds quick but means a type error can reach your users unless something else looks for it. Run the type check as its own step:

- In the editor, for immediate feedback.
- Before pushing, if it now takes only seconds.
- In CI, as the step that must pass before a deploy.

## Watch out in monorepos

Upgrade one leaf package first, not the shared base. Keep one shared tsconfig so settings do not drift, and use project references so that only what changed is checked again. Note how long the full check takes before and after. A real number from your own code is far more convincing to a team than a benchmark.

## Do you need to hurry?

If your project is small and builds in a few seconds, there is no rush. If you work in a large monorepo or wait on type checks every day, this is one of the best returns on an afternoon of upgrade work you are likely to find.

The wider trend is worth noticing too. JavaScript tooling is steadily moving to native languages such as Go and Rust. You keep writing JavaScript and TypeScript, while the tools around them stop being the slow part.`,
  },
  {
    slug: 'npm-supply-chain-security-2026',
    title: 'npm supply chain security in 2026: a practical checklist',
    tags: ['Security', 'DevOps', 'Node.js'],
    summary: 'Attacks on packages changed how npm works. Install scripts are now off by default, and publishing is getting stricter. Here is what to do about it.',
    body: `Every Node.js project trusts hundreds of packages written by strangers. Attackers know this, and over the last two years they have repeatedly slipped malicious code into popular packages, often by stealing a maintainer's token. The good news is that the defaults are finally getting safer.

## Install scripts are now opt-in

A package used to be able to run any command on your machine the moment you installed it. [npm 12](https://github.blog/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/), released in July 2026, turned dependency install scripts off unless you allow them. Run npm approve-scripts --allow-scripts-pending to review what wants to run, and commit the list so your team and your pipeline share it.

Read that list before approving. A date formatting library has no good reason to run a script.

## Publish without long-lived tokens

If you publish packages, use [trusted publishing](https://docs.npmjs.com/trusted-publishers/). Your CI proves who it is with a short-lived credential, so there is no token sitting in a secrets store waiting to be stolen. Then delete the old tokens; a forgotten one undoes the benefit.

Staged publishing adds a second step: a new version waits until a maintainer approves it with two-factor authentication. npm has also announced that tokens which skip two-factor authentication will lose the right to publish directly, with that change expected around January 2027.

## Protect the projects that consume packages

- Commit your lockfile and use npm ci in pipelines, so builds install exactly what you tested.
- Do not upgrade to a release the minute it appears. Many malicious versions are caught within hours, and some package managers let you require a minimum age.
- Add fewer dependencies. Before installing, check whether the platform already does the job.
- Give CI jobs only the secrets they need, and keep publishing and deploy credentials out of test jobs.
- Turn on automated alerts for known vulnerabilities, and actually read them.

## Look closely before you add a package

Five minutes of checking saves a lot of trouble:

- Is the name exactly right? Attackers publish names that differ from popular ones by a letter.
- Is it maintained, with recent releases and answered issues?
- How many dependencies does it pull in with it?
- Does it need an install script, and can you explain why?

AI tools add a new risk here. They sometimes suggest a package that does not exist, and an attacker can register that name. Never install a suggestion without looking it up.

## Lock down your pipeline

CI is where the valuable secrets live, so it deserves more care than a laptop. Give each job the smallest set of permissions that works. Pin third-party actions to a specific commit instead of a moving tag. Do not run code from untrusted pull requests in a job that can see secrets. Use short-lived credentials wherever your cloud provider supports them.

## Updates are still necessary

Waiting a little before taking a new release is not the same as never updating. Old packages collect known vulnerabilities. A simple rhythm works: let an automated tool open update pull requests, read the change notes, run the tests, and merge weekly. Urgent security fixes can skip the queue after a human has looked at them.

## If you think you were hit

Assume any secret available on that machine or runner is exposed. Revoke and replace tokens, SSH keys and cloud credentials first, then clean up the code. Removing the package does not take back what it already copied.

None of these steps is difficult. The hard part is doing them before you need them, and an hour spent this week is far cheaper than a weekend of rotating every key you own.`,
  },
  {
    slug: 'opentelemetry-observability-basics',
    title: 'OpenTelemetry has graduated: observability for small teams',
    tags: ['DevOps', 'Cloud native'],
    summary: 'OpenTelemetry is now the standard way to collect logs, metrics and traces. What that means, and how to start without drowning in data.',
    body: `When an application is slow, "the server looks fine" is not an answer. Observability is the ability to ask what happened inside a system from the data it gives out. For years every vendor had its own way of collecting that data, and switching tools meant rewriting instrumentation.

OpenTelemetry fixes that with one open standard. In May 2026 the Cloud Native Computing Foundation [announced its graduation](https://www.cncf.io/announcements/2026/05/21/cloud-native-computing-foundation-announces-opentelemetrys-graduation-solidifying-status-as-the-de-facto-observability-standard/), the highest maturity level the foundation gives, after a third-party security audit and governance review.

## Three signals

- Metrics are numbers over time: requests per second, error rate, memory use. They tell you that something is wrong.
- Traces follow one request through every service and database call. They tell you where it is wrong.
- Logs record individual events. They often tell you why.

The value comes from connecting them: an alert on a metric leads to a slow trace, and the trace leads to the log line with the real error.

## Starting small

Begin with automatic instrumentation. For Node.js and many other languages it records web requests and database queries with very little code.

Add the Collector, a separate process that receives your telemetry, filters it and forwards it to whichever tool you choose. Because your application only knows about the standard, you can change that tool later.

Then add a few spans of your own around the work that matters to the business, such as placing an order or sending an email.

## Avoid the common traps

- Do not collect everything. Storage costs grow quickly; sample traces and drop noisy logs.
- Do not put passwords, tokens or personal details into attributes. Telemetry is copied to many places.
- Avoid labels with unlimited values, such as a user ID on a metric.
- Alert on what users feel, such as errors and slow responses, not on every busy processor.

## What a useful first week looks like

On day one, instrument a single service and confirm that traces appear. On day two, give it a clear service name, version and environment so you can tell releases and servers apart. Then build one dashboard with four numbers: traffic, errors, response time and how full the system is.

Finally, set one alert that would have caught your last real incident, and write two lines beside it saying what to check first. An alert nobody knows how to act on soon gets ignored.

## Choosing where the data goes

The standard does not include a place to store or view data; you pick that. You can run open source tools yourself, such as Prometheus for metrics and Grafana for dashboards, or pay for a hosted service. Running your own costs time, hosted costs money. For a small team, starting hosted and moving later is reasonable, and OpenTelemetry is what keeps that move possible.

## Why it matters now

AI features add new kinds of slow and unpredictable calls, and teams want to see what an agent did and what it cost. A shared standard for that data is useful whether you run a large Kubernetes cluster or a single small server. Start with one service and one dashboard you will actually open.`,
  },
];

const PAGE = {
  title: 'Blog',
  slug: 'blog',
  visible: true,
  metaDescription: 'Articles on web development, DevOps, security and AI tools, with practical steps you can use in your own projects.',
  blocks: [{ type: 'blog', heading: 'Blog' }],
};

const LIKES_AFTER = 'You can block or delete cookies in your browser.';
export const LIKES_NOTE = 'If you like a blog post, a scrambled code made from your IP address is kept so that each visitor counts once; the address itself is not stored with the like.';

// Puts the Blog page before Contact, and tells the privacy page about likes.
export function withBlogPage(pages) {
  const items = pages.items.map((page) => ({
    ...page,
    blocks: page.blocks.map((b) => (page.slug === 'privacy' && b.body && !b.body.includes(LIKES_NOTE) ? { ...b, body: b.body.replace(LIKES_AFTER, `${LIKES_AFTER} ${LIKES_NOTE}`) } : b)),
  }));
  if (!items.some((p) => p.slug === 'blog')) {
    const contact = items.findIndex((p) => p.slug === 'contact');
    items.splice(contact < 0 ? items.length : contact, 0, PAGE);
  }
  return normalize('pages', { items });
}

// Runs once, after the content exists. Deleting a post later stays deleted.
export async function addBlog(db) {
  const [done] = await db.query("SELECT name FROM schema_migrations WHERE name = 'blog'");
  if (done.length) return false;
  const [rows] = await db.query('SELECT doc_key AS docKey, published, draft FROM content_docs');
  const doc = (key) => rows.find((r) => r.docKey === key);
  if (!doc('pages')?.published) return false;

  if (!doc('blog')) {
    const posts = normalize('blog', { items: POSTS.map((p) => ({ ...p, date: DATE })) });
    await db.execute("INSERT INTO content_docs (doc_key, published) VALUES ('blog', ?)", [JSON.stringify(posts)]);
  }
  const update = (json) => (json ? JSON.stringify(withBlogPage(JSON.parse(json))) : null);
  const { published, draft } = doc('pages');
  await db.execute("UPDATE content_docs SET published = ?, draft = ? WHERE doc_key = 'pages'", [update(published), update(draft)]);
  await db.execute("INSERT INTO schema_migrations (name) VALUES ('blog')");
  return true;
}
