// ATS-friendly output: one column, real text, standard fonts and headings,
// nothing in page headers or footers, no tables, images or icons.
import PDFDocument from 'pdfkit';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { cvBlocks } from './model.js';

const PDF_STYLE = {
  name: { font: 'Helvetica-Bold', size: 20 },
  headline: { font: 'Helvetica', size: 11.5 },
  contact: { font: 'Helvetica', size: 9.5 },
  heading: { font: 'Helvetica-Bold', size: 12, before: 10 },
  entry: { font: 'Helvetica-Bold', size: 10.5, before: 5 },
  dates: { font: 'Helvetica-Oblique', size: 9.5 },
  text: { font: 'Helvetica', size: 10.5 },
  bullet: { font: 'Helvetica', size: 10.5 },
};

export function renderPdf(cv) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true, info: { Title: `${cv.name} – CV`, Author: cv.name } });
    const chunks = [];
    let pages = 1;
    doc.on('pageAdded', () => pages++);
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve({ buffer: Buffer.concat(chunks), pages }));
    doc.on('error', reject);

    for (const { kind, text } of cvBlocks(cv)) {
      const style = PDF_STYLE[kind];
      if (style.before) doc.y += style.before;
      doc.font(style.font).fontSize(style.size);
      // Keep a heading or job title with at least two lines of what follows.
      if ((kind === 'heading' || kind === 'entry') && doc.y > doc.page.height - 110) doc.addPage();
      if (kind === 'bullet') doc.text(`• ${text}`, { indent: 8, lineGap: 1 });
      else doc.text(kind === 'heading' ? text.toUpperCase() : text, { lineGap: 1 });
      if (kind === 'heading') doc.y += 3;
    }
    doc.end();
  });
}

export function renderDocx(cv) {
  const run = (text, extra) => new TextRun({ text, font: 'Calibri', ...extra });
  const paragraph = ({ kind, text }) => {
    if (kind === 'name') return new Paragraph({ heading: HeadingLevel.TITLE, children: [run(text, { bold: true, size: 40 })] });
    if (kind === 'heading') return new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 200, after: 80 }, children: [run(text.toUpperCase(), { bold: true, size: 24 })] });
    if (kind === 'entry') return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 100 }, children: [run(text, { bold: true, size: 21 })] });
    if (kind === 'dates') return new Paragraph({ children: [run(text, { italics: true, size: 19 })] });
    if (kind === 'bullet') return new Paragraph({ bullet: { level: 0 }, children: [run(text, { size: 21 })] });
    return new Paragraph({ children: [run(text, { size: kind === 'contact' ? 19 : 21 })] });
  };
  return Packer.toBuffer(new Document({ sections: [{ children: cvBlocks(cv).map(paragraph) }] }));
}
