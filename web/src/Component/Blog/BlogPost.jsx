import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";
import { LikeButton, useLikes } from "./Likes";
import { longDate } from "./format";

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

export default function BlogPost() {
  const { isDarkMode } = useDarkMode();
  const { post, blogPath, profile, href } = useSite();
  const likes = useLikes();

  return (
    <div className={isDarkMode ? "bg-gray-900 text-white" : "bg-white text-gray-800"}>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-32 pb-20 break-words">
        <a href={href(blogPath)} className="text-sm text-purple-500 hover:underline">← All posts</a>
        <h1 className="text-3xl sm:text-4xl font-extrabold mt-4 mb-3">{post.title}</h1>
        <p className="text-sm opacity-70 mb-8">
          {[profile.name, longDate(post.date), `${post.minutes} min read`].filter(Boolean).join(" · ")}
        </p>
        {post.image && <img src={post.image} alt={post.title} className="w-full rounded-3xl mb-8" />}

        <div className="space-y-4 text-base sm:text-lg leading-8">
          {(post.body || "").split(/\n{2,}/).map((text, i) => <Part key={i} text={text} />)}
        </div>

        <div className="flex flex-wrap items-center gap-4 mt-10 pt-6 border-t border-purple-500/30">
          <span>Was this useful?</span>
          <LikeButton slug={post.slug} likes={likes} />
          {likes.failed && <span role="alert" className="text-sm text-red-500">{likes.failed}</span>}
        </div>
      </article>
    </div>
  );
}
