import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Github, Instagram, Linkedin, Mail, Phone } from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";

const PLATFORM_ICONS = {
  github: { icon: Github, color: "text-gray-500" },
  linkedin: { icon: Linkedin, color: "text-indigo-500" },
  mail: { icon: Mail, color: "text-red-500" },
  whatsapp: { icon: Phone, color: "text-green-500" },
  instagram: { icon: Instagram, color: "text-pink-500" },
};

export default function Home({ block, first }) {
  const { isDarkMode } = useDarkMode();
  const { profile, cvUrl, href } = useSite();
  const Name = first ? "h1" : "h2";

  const bgColor = isDarkMode
    ? "bg-gray-900 text-white"
    : "bg-gray-100 text-gray-800";

  const textMuted = isDarkMode
    ? "text-gray-300"
    : "text-gray-600";

  const fullText = profile.greeting || "Hello, I'm ";
  // Starts complete so the greeting is in the server-rendered HTML.
  const [typedText, setTypedText] = useState(fullText);

  useEffect(() => {
    let i = 0;
    let direction = 1;

    const interval = setInterval(() => {
      setTypedText(fullText.slice(0, i));

      i += direction;

      if (i > fullText.length) {
        direction = -1;
        i = fullText.length;
      } else if (i < 0) {
        direction = 1;
        i = 0;
      }
    }, 150);

    return () => clearInterval(interval);
  }, [fullText]);

  const socialLinks = profile.links ?? [];

  return (
    <section
      style={{ backgroundImage: `url(${profile.heroImage})` }}
      className={`relative overflow-hidden bg-no-repeat bg-cover bg-center min-h-screen flex items-center justify-center px-6 py-12 ${bgColor}`}
    >
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-32 right-24 w-96 h-96 rounded-full bg-purple-500/20 blur-[140px]" />
        <div className="absolute bottom-10 left-16 w-80 h-80 rounded-full bg-pink-500/20 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-6xl w-full flex flex-col-reverse md:flex-row items-center justify-between gap-12">
        {/* Text Content */}
        <motion.div
          className="flex-1"
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Typewriter */}
          <motion.p
            className="text-2xl font-semibold mb-2 text-center md:text-left"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {typedText}
            <span className="border-r-2 border-current ml-1 animate-pulse"></span>
          </motion.p>

          <Name className="text-4xl sm:text-5xl font-poppins font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-500 to-indigo-500 mb-4">
            {profile.name}
          </Name>

          <p className={`font-poppins mb-6 leading-7 ${textMuted}`}>
            {profile.tagline}
          </p>

          {/* Glass Button */}
          <a
            href={href(block.ctaHref || "/contact/")}
            className={`
              inline-block
              px-7 py-3
              rounded-full
              text-white
              font-medium

              backdrop-blur-xl
              border border-white/20

              ${
                isDarkMode
                  ? "bg-purple-600/60 hover:bg-purple-700/70"
                  : "bg-purple-600/70 hover:bg-purple-700/80"
              }

              shadow-xl
              transition-all
              duration-300
              hover:scale-105
              hover:shadow-purple-500/40
            `}
          >
            {block.ctaLabel || "Get In Touch"}
          </a>
          {cvUrl && (
            <a href={cvUrl} className="inline-block ml-3 px-7 py-3 rounded-full font-medium border border-purple-500/50 hover:bg-purple-500/10 transition-colors">
              Download CV
            </a>
          )}

          {/* Glass Social Icons */}
          <div className="flex gap-4">
            {socialLinks.map((link, i) => {
              const meta = PLATFORM_ICONS[link.platform] ?? PLATFORM_ICONS.mail;
              const Icon = meta.icon;
              return (
                <motion.a
                  key={i}
                  href={link.url}
                  aria-label={link.platform}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.12, y: -4 }}
                  whileTap={{ scale: 0.92 }}
                  className={`
                    w-12 h-12
                    mt-4
                    flex items-center justify-center
                    rounded-full

                    backdrop-blur-xl

                    ${
                      isDarkMode
                        ? "bg-white/10 border border-white/15"
                        : "bg-white/30 border border-white/40"
                    }

                    shadow-lg
                    transition-all
                    duration-300
                    hover:shadow-purple-500/30

                    ${meta.color}
                  `}
                >
                  <Icon size={20} />
                </motion.a>
              );
            })}
          </div>
        </motion.div>

        {/* Profile Image */}
        <motion.div
          className="flex-1 flex justify-center"
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="relative group">
            {/* Glow */}
            <div className="absolute -inset-5 rounded-full bg-gradient-to-r from-purple-500/30 via-pink-500/30 to-indigo-500/30 blur-3xl opacity-70 group-hover:opacity-100 transition duration-500" />

            {/* Glass Ring */}
            <div
              className={`
                relative
                w-100
                h-100
                rounded-full
                overflow-hidden
                p-2

                backdrop-blur-2xl

                ${
                  isDarkMode
                    ? "bg-white/5 border border-white/15"
                    : "bg-white/20 border border-white/30"
                }

                shadow-[0_20px_60px_rgba(0,0,0,0.35)]
              `}
            >
              <img
                src={profile.photo}
                alt={profile.name}
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
