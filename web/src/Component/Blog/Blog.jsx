import { motion } from "framer-motion";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";
import { LikeButton, useLikes } from "./Likes";
import { longDate } from "./format";

export default function Blog({ block, first }) {
  const { isDarkMode } = useDarkMode();
  const { posts = [], href } = useSite();
  const likes = useLikes();
  const Heading = first ? motion.h1 : motion.h2;
  const Title = first ? "h2" : "h3";
  const muted = isDarkMode ? "text-gray-400" : "text-gray-600";

  return (
    <section className={`min-h-[60vh] px-4 sm:px-8 py-16 ${isDarkMode ? "bg-gray-900 text-white" : "bg-white text-gray-800"}`}>
      <div className="max-w-6xl mx-auto">
        <Heading className="text-3xl sm:text-4xl font-extrabold text-center mb-2">{block.heading}</Heading>
        <div className="w-20 h-1 rounded-full mx-auto mb-10 bg-purple-500" />

        {posts.length === 0 && <p className={`text-center ${muted}`}>No posts yet.</p>}
        <div className="grid gap-6 md:grid-cols-2">
          {posts.map((post) => (
            <article
              key={post.slug}
              className={`flex flex-col rounded-3xl overflow-hidden border ${isDarkMode ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"}`}
            >
              {post.image && <img src={post.image} alt={post.title} className="w-full h-44 object-cover" />}
              <div className="flex flex-col flex-1 p-6">
                <p className={`text-xs ${muted}`}>
                  {[longDate(post.date), `${post.minutes} min read`].filter(Boolean).join(" · ")}
                </p>
                <Title className="text-xl font-bold mt-2 mb-3">
                  <a href={href(`/blog/${post.slug}/`)} className="hover:text-purple-500">{post.title}</a>
                </Title>
                <p className={`leading-7 ${muted}`}>{post.summary}</p>
                <ul className="flex flex-wrap gap-2 mt-4">
                  {(post.tags ?? []).map((tag) => (
                    <li key={tag} className="px-3 py-1 rounded-full text-xs bg-purple-500/10 border border-purple-500/30">{tag}</li>
                  ))}
                </ul>
                <div className="flex items-center justify-between gap-3 mt-auto pt-5">
                  <a href={href(`/blog/${post.slug}/`)} className="text-sm font-medium text-purple-500 hover:underline">
                    Read article →
                  </a>
                  <LikeButton slug={post.slug} likes={likes} />
                </div>
              </div>
            </article>
          ))}
        </div>
        {likes.failed && <p role="alert" className="text-center text-sm text-red-500 mt-4">{likes.failed}</p>}
      </div>
    </section>
  );
}
