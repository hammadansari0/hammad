import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderGit2, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { useDarkMode } from '../../context/DarkModeContext';
import { useSite } from "../../context/SiteContext";

export default function Projects({ block, first }) {
  const { isDarkMode } = useDarkMode();
  const { projects: all, projectsPath, href } = useSite();
  const Heading = first ? motion.h1 : motion.h2;

  const sectionBg = isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-100 text-black';
  const descText = isDarkMode ? 'text-gray-300' : 'text-gray-700';
  const linkColor = isDarkMode ? 'text-indigo-400 hover:text-indigo-300' : 'text-indigo-600 hover:text-indigo-500';

  const [expandedCard, setExpandedCard] = useState(null);

  const cardRefs = useRef([]);

  const items = all?.items ?? [];
  // "Featured only" shows the starred projects, or the first three if none is starred.
  const starred = items.filter((p) => p.featured);
  const projects = block.featuredOnly ? (starred.length ? starred : items.slice(0, 3)) : items;

  useEffect(() => {
    function handleOutsideClick(e) {
      if (
        expandedCard !== null &&
        cardRefs.current[expandedCard] &&
        !cardRefs.current[expandedCard].contains(e.target)
      ) {
        setExpandedCard(null);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () =>
      document.removeEventListener("mousedown", handleOutsideClick);
  }, [expandedCard]);


  return (
    <section
      className={`relative overflow-hidden ${sectionBg} w-full min-h-screen px-4 sm:px-8 md:px-16 py-16`}
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-96 h-96 rounded-full bg-purple-500/10 blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-pink-500/10 blur-[120px]" />
      </div>

      <Heading
        className="relative z-10 text-3xl md:text-4xl font-bold text-center mb-16"
        initial={{ opacity: 0, y: -30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {block.heading}
        <span className="block w-20 h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 mx-auto mt-2 rounded-full" />
      </Heading>

      <div className="relative z-10 flex flex-wrap justify-center gap-10">
        {projects.map((project, idx) => {
          const expanded = expandedCard === idx;

          return (
            <motion.div
              ref={(el) => (cardRefs.current[idx] = el)}
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: idx * 0.15 }}
              whileHover={!expanded ? { y: -10, scale: 1.02 } : {}}
              layout
              className={`
              group
              w-full sm:w-[320px] md:w-[350px]
              rounded-3xl
              overflow-hidden
              backdrop-blur-2xl
              transition-all duration-300
              ${isDarkMode
                  ? "bg-white/5 border border-white/10"
                  : "bg-white/20 border border-white/30"
                }
              shadow-[0_15px_40px_rgba(0,0,0,0.25)]
            `}
            >
              <div className="relative overflow-hidden">
                <img
                  src={project.image}
                  alt={project.name}
                  className="h-52 w-full object-cover transition duration-500 group-hover:scale-110"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              </div>

              <div className="p-5 flex flex-col h-[290px]">

                {/* TITLE */}

                <div className="flex items-start gap-3 mb-3">
                  <div
                    className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center backdrop-blur-xl ${isDarkMode
                        ? "bg-white/10 border border-white/15"
                        : "bg-white/40 border border-white/40"
                      }`}
                  >
                    <FolderGit2 className="text-purple-500" size={18} />
                  </div>

                  <h3 className="flex-1 text-lg font-semibold break-words leading-tight">
                    {projectsPath ? (
                      <a href={href(`/projects/${project.slug}/`)} className="hover:text-purple-500">
                        {project.name}
                      </a>
                    ) : (
                      project.name
                    )}
                  </h3>
                </div>

                {/* DESCRIPTION */}

                <AnimatePresence initial={false}>
                  <motion.div
                    layout
                    className="flex-1"
                  >
                    <p
                      className={`${descText} text-sm leading-7 ${expanded ? "" : "line-clamp-4"
                        }`}
                    >
                      {project.summary}
                    </p>

                    {project.summary.length > 120 && (
                      <button
                        onClick={() =>
                          setExpandedCard(expanded ? null : idx)
                        }
                        className="mt-2 flex items-center gap-1 text-purple-500 hover:text-purple-400 font-medium text-sm"
                      >
                        {expanded ? (
                          <>
                            See less
                            <ChevronUp size={16} />
                          </>
                        ) : (
                          <>
                            See more
                            <ChevronDown size={16} />
                          </>
                        )}
                      </button>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* BUTTONS */}

                <div className="flex justify-between items-center mt-auto pt-5">

                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${linkColor} inline-flex items-center font-medium text-sm`}
                    >
                      Live Demo
                      <ExternalLink size={16} className="ml-1" />
                    </a>
                  ) : (
                    <div />
                  )}

                  {project.githubUrl && (
                    <motion.a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`inline-flex items-center px-4 py-2 rounded-full backdrop-blur-xl border ${isDarkMode
                          ? "bg-white/10 border-white/15 text-white"
                          : "bg-white/40 border-white/40 text-gray-800"
                        }`}
                    >
                      <FolderGit2
                        size={16}
                        className="mr-2"
                      />
                      GitHub
                    </motion.a>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {block.featuredOnly && projectsPath && items.length > projects.length && (
        <p className="relative z-10 text-center mt-12">
          <a href={href(projectsPath)} className="text-purple-500 font-medium hover:underline">See all projects →</a>
        </p>
      )}
    </section>
  );

}
