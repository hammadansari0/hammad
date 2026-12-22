import { useSite } from "../../context/SiteContext";

export default function Certifications({ block, first }) {
  const { certifications } = useSite();
  const Heading = first ? "h1" : "h2";
  const items = certifications?.items ?? [];
  if (!items.length) return null;

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <Heading className="text-3xl md:text-4xl font-bold text-center mb-10">{block.heading}</Heading>
      <ul className="space-y-4">
        {items.map((c, i) => (
          <li key={i} className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
            <h3 className="font-semibold">
              {c.url ? (
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-purple-500">{c.name}</a>
              ) : (
                c.name
              )}
            </h3>
            <p className="text-sm text-gray-500">{[c.issuer, c.date].filter(Boolean).join(" · ")}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
