// Writes the public site to disk as plain files.
//
// The target can be a folder that also holds things we don't own (.htaccess,
// .well-known, the CMS subdomain's folder), so only files listed in our own
// manifest are ever deleted.
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { config } from '../config.js';

// realpath first: a deploy repoints the web-build link, and Node caches
// modules by path, so this picks up the new renderer without a restart.
export async function loadRenderer(buildDir = config.webBuildDir) {
  const root = await fs.realpath(buildDir);
  const renderer = await import(pathToFileURL(path.join(root, 'server', 'render.mjs')).href);
  const clientDir = path.join(root, 'client');
  const template = await fs.readFile(path.join(clientDir, 'index.html'), 'utf8');
  return { ...renderer, clientDir, template };
}

async function listFiles(dir, prefix = '') {
  const out = [];
  for (const entry of await fs.readdir(path.join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listFiles(dir, rel)));
    else out.push(rel);
  }
  return out;
}

function inside(root, rel) {
  const full = path.resolve(root, rel);
  if (!full.startsWith(path.resolve(root) + path.sep)) throw new Error(`Refusing to write outside the site: ${rel}`);
  return full;
}

// Write under a temporary name, then rename: visitors never see half a file.
async function place(target, write) {
  await fs.mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.tmp-${process.pid}`;
  await write(temp);
  await fs.rename(temp, target);
}

export async function readManifest(file = config.manifestPath) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function writeSite({ pages, clientDir, uploadsDir, siteDir, manifestPath }) {
  const written = new Set();
  const copy = async (from, rel) => {
    await place(inside(siteDir, rel), (temp) => fs.copyFile(from, temp));
    written.add(rel);
  };

  // Assets first, so no page ever points at a file that isn't there yet.
  for (const rel of await listFiles(clientDir)) {
    if (rel !== 'index.html') await copy(path.join(clientDir, rel), rel);
  }

  // Only the uploads that published pages actually use.
  const used = new Set();
  for (const text of Object.values(pages).filter((v) => typeof v === 'string')) {
    for (const [, name] of text.matchAll(/\/uploads\/([A-Za-z0-9._-]+)/g)) used.add(name);
  }
  for (const name of used) {
    const from = path.join(uploadsDir, name);
    if (existsSync(from)) await copy(from, `uploads/${name}`);
  }

  for (const [rel, text] of Object.entries(pages)) {
    await place(inside(siteDir, rel), (temp) => fs.writeFile(temp, text, 'utf8'));
    written.add(rel);
  }

  const previous = await readManifest(manifestPath);
  if (previous && previous.siteDir === siteDir) {
    for (const rel of previous.files.filter((f) => !written.has(f))) {
      await fs.rm(inside(siteDir, rel), { force: true });
      // Remove folders this leaves empty; rmdir refuses non-empty ones.
      for (let dir = path.dirname(rel); dir !== '.'; dir = path.dirname(dir)) {
        await fs.rmdir(inside(siteDir, dir)).catch(() => {});
      }
    }
  }

  await place(manifestPath, (temp) => fs.writeFile(temp, JSON.stringify({ siteDir, files: [...written] }, null, 2)));
  return written.size;
}

let queue = Promise.resolve();

// One publish at a time within this process.
export function publishSite(content, extraFiles = {}) {
  const run = queue.then(async () => {
    if (!content.pages?.items?.length) throw new Error('There are no pages to publish.');
    const { renderSite, clientDir, template } = await loadRenderer();
    const pages = renderSite(content, { template, siteUrl: config.siteUrl, apiBase: config.publicApiUrl });
    Object.assign(pages, extraFiles);
    return writeSite({
      pages,
      clientDir,
      uploadsDir: config.uploadsDir,
      siteDir: config.siteDir,
      manifestPath: config.manifestPath,
    });
  });
  queue = run.catch(() => {});
  return run;
}
