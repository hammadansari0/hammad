import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCv, cvBlocks, missingKeywords } from '../src/cv/model.js';
import { renderDocx, renderPdf } from '../src/cv/render.js';

const content = {
  profile: { name: 'A Person', headline: 'Developer', email: 'a@b.c', phone: '+000', location: 'Town', summary: 'Builds things.', links: [{ platform: 'github', url: 'https://github.com/a/' }, { platform: 'whatsapp', url: 'https://wa.me/1' }] },
  skills: { groups: [{ label: 'Tech', skills: ['React', 'Node'] }] },
  experience: { items: [
    { company: 'Old', role: 'Intern', start: '2023-01', end: '2023-03', bullets: ['Did A'] },
    { company: 'New', role: 'Dev', start: '2025-12', current: true, bullets: ['Did B'] },
  ] },
  projects: { items: [{ slug: 'p', name: 'P', summary: 'A thing', tech: [] }, { slug: 'q', name: 'Q', summary: 'Other', tech: [] }] },
  education: { items: [{ institution: 'Uni', degree: 'BTech', start: '2021', end: '2025' }] },
};

test('standard headings, newest first, chosen entries only', () => {
  const lines = cvBlocks(buildCv(content, { projects: ['q'] })).map((b) => b.text);
  assert.deepEqual(lines.filter((l) => ['Summary', 'Skills', 'Experience', 'Projects', 'Education'].includes(l)), ['Summary', 'Skills', 'Experience', 'Projects', 'Education']);
  assert.ok(lines.indexOf('Dev — New') < lines.indexOf('Intern — Old'));
  assert.ok(lines.includes('Dec 2025 – Present'));
  assert.ok(lines.includes('a@b.c | +000 | Town | github.com/a'));
  assert.ok(lines.includes('Q') && !lines.includes('P'));
  const trimmed = buildCv(content, { includePhone: false, excluded: ['experience:Old|Intern|2023-01'] });
  assert.equal(trimmed.experience.length, 1);
  assert.ok(!trimmed.contact.includes('+000'));
});

test('keyword check lists only what the CV lacks', () => {
  assert.deepEqual(missingKeywords('We need React, Docker and docker. Kubernetes is a plus.', buildCv(content)), ['docker', 'need', 'kubernetes']);
});

test('both formats are produced', async () => {
  const pdf = await renderPdf(buildCv(content));
  assert.equal(pdf.buffer.subarray(0, 4).toString(), '%PDF');
  assert.equal(pdf.pages, 1);
  assert.equal((await renderDocx(buildCv(content))).subarray(0, 2).toString(), 'PK');
});
