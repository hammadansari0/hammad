import { motion } from "framer-motion";
import { useDarkMode } from "../../context/DarkModeContext";

// Web addresses typed into the text become links.
const linked = (text) =>
  text.split(/(https:\/\/[^\s]+[^\s.,;:)])/).map((piece, i) =>
    i % 2 ? (
      <a key={i} href={piece} className="text-purple-500 underline" rel="noreferrer">{piece}</a>
    ) : (
      piece
    )
  );

export default function CustomSection({ block, first }) {
  const { isDarkMode } = useDarkMode();
  const Heading = first ? motion.h1 : motion.h2;

  return (
    <section
      className={`relative overflow-hidden min-h-[60vh] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 ${
        isDarkMode ? "bg-gray-900 text-white" : "bg-white text-gray-800"
      }`}
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-80 h-80 rounded-full bg-purple-500/10 blur-[120px]" />
        <div className="absolute bottom-10 right-10 w-72 h-72 rounded-full bg-pink-500/10 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        <Heading
          className="text-3xl sm:text-4xl font-extrabold text-center mb-2"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {block.heading}
        </Heading>

        <div
          className={`w-20 h-1 rounded-full mx-auto mb-8 ${
            isDarkMode ? "bg-purple-400" : "bg-purple-500"
          }`}
        />

        {block.image && (
          <motion.div
            className={`mb-8 rounded-3xl overflow-hidden backdrop-blur-2xl border ${
              isDarkMode ? "bg-white/5 border-white/10" : "bg-white/20 border-white/30"
            }`}
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          >
            <img
              src={block.image}
              alt={block.heading}
              className="w-full max-h-[420px] object-cover"
            />
          </motion.div>
        )}

        {block.body && (
          <motion.div
            className="space-y-4 text-base sm:text-lg leading-8 break-words"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {block.body.split(/\n{2,}/).map((part, i) =>
              part.startsWith("## ") ? (
                <h2 key={i} className="text-xl sm:text-2xl font-bold pt-4">{part.slice(3)}</h2>
              ) : (
                <p key={i} className="whitespace-pre-line">{linked(part)}</p>
              )
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
