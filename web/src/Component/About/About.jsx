import { motion } from "framer-motion";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";

export default function About({ block, first }) {
  const { isDarkMode } = useDarkMode();
  const { profile, skills } = useSite();
  const Heading = first ? motion.h1 : motion.h2;

  const glassSkill = `
    px-5
    py-2.5
    text-sm
    font-medium
    rounded-full

    backdrop-blur-xl

    border

    transition-all
    duration-300

    shadow-lg

    hover:-translate-y-1
    hover:scale-105
    hover:shadow-purple-500/30
  `;

  const skillGroups = skills?.groups ?? [];

  return (
    <section
      className={`relative overflow-hidden min-h-screen px-4 sm:px-6 lg:px-8 py-12 sm:py-16 ${
        isDarkMode
          ? "bg-gray-900 text-white"
          : "bg-white text-gray-800"
      }`}
    >
      {/* Background Glow */}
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
          className={`w-20 h-1 rounded-full mx-auto mb-6 ${
            isDarkMode ? "bg-purple-400" : "bg-purple-500"
          }`}
        />

        <motion.h3
          className="text-xl sm:text-2xl font-bold text-center mb-4"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {profile.headline}
        </motion.h3>

        <motion.p
          className="text-base sm:text-lg mb-10 text-center sm:text-justify leading-8"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {profile.summary}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {skillGroups.map((group, gi) => (
            <div key={gi}>
              <h3 className="text-xl font-semibold mb-4">
                {group.label}
              </h3>

              <div className={`flex flex-wrap gap-3 ${gi < skillGroups.length - 1 ? "mb-8" : ""}`}>
                {(group.skills ?? []).map((skill, index) => (
                  <motion.span
                    key={index}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.95 }}
                    className={`${glassSkill} ${
                      isDarkMode
                        ? "bg-white/10 border-white/15"
                        : "bg-white/40 border-white/50"
                    }`}
                  >
                    {skill}
                  </motion.span>
                ))}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
