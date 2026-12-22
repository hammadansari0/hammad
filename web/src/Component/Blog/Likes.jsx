import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useSite } from "../../context/SiteContext";

// Counts are live, so they are fetched after the static page has loaded.
export function useLikes() {
  const { apiBase, preview } = useSite();
  const [likes, setLikes] = useState({ counts: {}, liked: [] });
  const [failed, setFailed] = useState("");

  useEffect(() => {
    if (preview) return;
    fetch(`${apiBase}/api/likes`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setLikes)
      .catch(() => {});
  }, [apiBase, preview]);

  const toggle = async (slug) => {
    if (preview) return;
    setFailed("");
    try {
      const res = await fetch(`${apiBase}/api/likes/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ liked: !likes.liked.includes(slug) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLikes((old) => ({
        counts: { ...old.counts, [slug]: data.count },
        liked: data.liked ? [...old.liked, slug] : old.liked.filter((s) => s !== slug),
      }));
    } catch (err) {
      setFailed(err.message || "Your like was not saved.");
    }
  };

  return { ...likes, toggle, failed };
}

export function LikeButton({ slug, likes }) {
  const liked = likes.liked.includes(slug);
  const count = likes.counts[slug] ?? 0;
  return (
    <button
      type="button"
      onClick={() => likes.toggle(slug)}
      aria-pressed={liked}
      aria-label={`${liked ? "Unlike" : "Like"} this post, ${count} ${count === 1 ? "like" : "likes"}`}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm border transition-transform active:scale-95 ${
        liked ? "border-pink-500 bg-pink-500/15 text-pink-500" : "border-purple-500/30 hover:border-pink-500"
      }`}
    >
      <Heart size={16} fill={liked ? "currentColor" : "none"} />
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
