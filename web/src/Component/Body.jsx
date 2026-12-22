// Long text written in the CMS: blank lines separate paragraphs, "## " starts a
// heading and lines starting "- " make a list.
// [words](https://…) and bare https addresses become links.
const LINK = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|(https:\/\/[^\s]+[^\s.,;:)])/g;

function linked(text) {
  const out = [];
  let end = 0;
  for (const match of text.matchAll(LINK)) {
    const [all, label, url, bare] = match;
    out.push(text.slice(end, match.index));
    out.push(
      <a key={match.index} href={url ?? bare} className="text-purple-500 underline" rel="noreferrer">{label ?? bare}</a>
    );
    end = match.index + all.length;
  }
  out.push(text.slice(end));
  return out;
}

function Part({ text }) {
  if (text.startsWith("## ")) return <h2 className="text-xl sm:text-2xl font-bold pt-4">{text.slice(3)}</h2>;
  const lines = text.split("\n");
  if (lines.every((l) => l.startsWith("- "))) {
    return (
      <ul className="list-disc pl-6 space-y-2">
        {lines.map((l, i) => <li key={i}>{linked(l.slice(2))}</li>)}
      </ul>
    );
  }
  return <p className="whitespace-pre-line">{linked(text)}</p>;
}

export default function Body({ text }) {
  return String(text ?? "").replace(/\r\n/g, "\n").split(/\n{2,}/).filter(Boolean).map((part, i) => <Part key={i} text={part} />);
}
