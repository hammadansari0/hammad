// Questions and answers as plain, always-visible text, so readers, search
// engines and AI tools all get the full answer.
export default function Faq({ block, first }) {
  const Heading = first ? "h1" : "h2";
  const items = (block.items ?? []).filter((q) => q.question && q.answer);
  if (!items.length) return null;

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <Heading className="text-3xl md:text-4xl font-bold text-center mb-10">{block.heading || "Questions and answers"}</Heading>
      <div className="space-y-4">
        {items.map((q, i) => (
          <div key={i} className="rounded-2xl border border-purple-500/20 bg-purple-500/5 p-5">
            <h3 className="font-semibold mb-2">{q.question}</h3>
            <p className="leading-7 whitespace-pre-line">{q.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
