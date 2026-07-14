import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { useDarkMode } from '../../context/DarkModeContext';

const educationData = [
  {
    institution: 'GIET University',
    degree: 'B.Tech CSE',
    duration: '2021 – 2025',
    gpa: 'GPA: 7.82/10.0',
    details: 'Major with Web Development'
  },
  {
    institution: 'Trinity International College',
    degree: 'High School',
    duration: '2018 – 2020',
    gpa: 'GPA: 2.77/4.0',
    details: ''
  },
];

export default function Education() {
  const { isDarkMode } = useDarkMode();

  const sectionBg = isDarkMode ? 'bg-gray-900 text-white' : 'bg-white text-black';
  const boxBg = isDarkMode
    ? "bg-white/5 border border-white/10"
    : "bg-white/20 border border-white/30";

  const badgeBg = isDarkMode
    ? "bg-white/10 border border-white/15 text-gray-300"
    : "bg-white/40 border border-white/40 text-gray-700";
  const gpaText = isDarkMode ? 'text-gray-300' : 'text-gray-700';

  return (
    <section
      id="education"
      className={`relative overflow-hidden bg-[url('/src/assets/experience.svg')] bg-no-repeat bg-cover bg-center w-full min-h-screen px-4 sm:px-8 md:px-16 py-16 ${sectionBg}`}
    >
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 right-10 w-96 h-96 rounded-full bg-purple-500/10 blur-[140px]" />
        <div className="absolute bottom-10 left-10 w-80 h-80 rounded-full bg-pink-500/10 blur-[120px]" />
      </div>

      <motion.h2
        className="relative z-10 text-3xl md:text-4xl font-bold text-center mb-16"
        initial={{ opacity: 0, y: -30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false }}
      >
        Education
        <span className="block w-20 h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 mx-auto mt-2 rounded-full" />
      </motion.h2>

      <div className="relative z-10">
        {/* Timeline */}
        <div className="absolute left-1/2 -translate-x-1/2 h-full w-1 rounded-full bg-gradient-to-b from-purple-500 via-pink-500 to-indigo-500" />

        <div className="space-y-16">
          {educationData.map((edu, idx) => {
            const isLeft = idx % 2 === 0;

            return (
              <motion.div
                key={idx}
                className={`relative flex flex-col md:flex-row ${isLeft ? "md:justify-start" : "md:justify-end"
                  }`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: idx * 0.3 }}
                viewport={{ once: false }}
              >
                {/* Timeline Dot */}
                <div className="hidden md:block absolute left-1/2 top-10 -translate-x-1/2 z-20">
                  <div
                    className={`
                    w-6
                    h-6
                    rounded-full

                    backdrop-blur-xl

                    ${isDarkMode
                        ? "bg-white/10 border border-white/15"
                        : "bg-white/40 border border-white/40"
                      }

                    shadow-lg
                    shadow-purple-500/40
                  `}
                  />
                </div>

                <div
                  className={`w-full md:w-1/2 p-4 md:p-0 ${isLeft ? "md:pr-10" : "md:pl-10"
                    }`}
                >
                  <motion.div
                    whileHover={{
                      y: -8,
                      scale: 1.02,
                    }}
                    transition={{ duration: 0.3 }}
                    className={`
                    relative
                    overflow-hidden

                    rounded-3xl

                    backdrop-blur-2xl

                    ${isDarkMode
                        ? "bg-white/5 border border-white/10"
                        : "bg-white/20 border border-white/30"
                      }

                    shadow-[0_10px_35px_rgba(0,0,0,0.25)]

                    p-6
                  `}
                  >
                    {/* Glow */}
                    <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-purple-500/10 blur-3xl" />

                    {/* Institution */}
                    <div className="relative flex items-center mb-3">
                      <div
                        className={`
                        w-10
                        h-10
                        rounded-full
                        flex
                        items-center
                        justify-center

                        backdrop-blur-xl

                        ${isDarkMode
                            ? "bg-white/10 border border-white/15"
                            : "bg-white/40 border border-white/40"
                          }

                        mr-3
                      `}
                      >
                        <GraduationCap size={18} />
                      </div>

                      <h3 className="text-lg font-semibold">
                        {edu.institution}
                      </h3>
                    </div>

                    {/* Degree */}
                    <h4 className="text-lg font-bold text-purple-500 mb-3">
                      {edu.degree}
                    </h4>

                    {/* Duration */}
                    <span
                      className={`
                      inline-flex
                      items-center

                      px-4
                      py-2

                      rounded-full

                      text-sm

                      backdrop-blur-xl

                      ${isDarkMode
                          ? "bg-white/10 border border-white/15 text-gray-300"
                          : "bg-white/40 border border-white/40 text-gray-700"
                        }

                      shadow-md

                      mb-4
                    `}
                    >
                      {edu.duration}
                    </span>

                    <p className={`text-sm mb-2 ${gpaText}`}>
                      {edu.gpa}
                    </p>

                    {edu.details && (
                      <ul className={`list-disc ml-5 text-sm leading-7 ${gpaText}`}>
                        <li>{edu.details}</li>
                      </ul>
                    )}
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
