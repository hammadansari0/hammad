import { motion } from "framer-motion";
import { Briefcase } from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";

const experiences = [
  {
    company: 'Ultimate Coder',
    role: 'Frontend Intern',
    duration: 'Apr 2025 – May 2025',
    details: [
      'Integrated and tested 10+ RESTful APIs within frontend applications, ensuring seamless data flow and reducing integration issues.',
      'Collaborated with backend teams to implement API endpoints per business requirements, enhancing user experience by ~25%. ',
      'Implemented secure authentication using Bearer Tokens and utilized Postman for API testing and validation.',
    ],
  },
  {
    company: 'Ultimate Coder',
    role: 'Next.js Developer',
    duration: 'Dec 2025 – Apr 2026',
    details: [
      'Designed and implemented 10+ dynamic pages and reusable UI components, reducing development time for new features by ~30%',
      'Integrated 15+ RESTful APIs to enable seamless data exchange, minimizing data latency and improving application responsiveness.',
      'Implemented JWT-based session management and role-based access control (RBAC) to ensure secure user authentication and minimize unauthorized access risks.',
    ],
  },
];

export default function Experience() {
  const { isDarkMode } = useDarkMode();

  const sectionBg = isDarkMode ? "bg-gray-900 text-white" : "bg-gray-50 text-black";
  const boxBg = isDarkMode
  ? "bg-white/5 border border-white/10"
  : "bg-white/20 border border-white/30";
  const badgeBg = isDarkMode
  ? "bg-white/10 border border-white/15 text-gray-300"
  : "bg-white/40 border border-white/40 text-gray-700";
  const listText = isDarkMode ? "text-gray-300" : "text-gray-700";
  const roleColor = isDarkMode ? "text-indigo-300" : "text-indigo-600";
  const lineColor = isDarkMode
  ? "bg-gradient-to-b from-purple-400 via-pink-400 to-indigo-400"
  : "bg-gradient-to-b from-purple-500 via-pink-500 to-indigo-500";

  return (
    <section
      id="experience"
      className={`relative overflow-hidden bg-[url('/src/assets/experience.svg')] bg-no-repeat bg-cover bg-center w-full min-h-screen px-4 sm:px-8 md:px-16 py-16 ${sectionBg}`}
    >
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-96 h-96 rounded-full bg-purple-500/10 blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-pink-500/10 blur-[120px]" />
      </div>

      <motion.h2
        className="relative z-10 text-3xl md:text-4xl font-bold text-center mb-16"
        initial={{ opacity: 0, y: -30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false }}
      >
        Work Experience
        <span className={`block w-20 h-1 mx-auto mt-2 rounded-full ${lineColor}`} />
      </motion.h2>

      <div className="relative z-10">
        {/* Timeline */}
        <div
          className={`absolute left-1/2 transform -translate-x-1/2 h-full w-1 rounded-full ${lineColor}`}
        />

        <div className="space-y-16">
          {experiences.map((exp, idx) => {
            const isLeft = idx % 2 === 0;

            return (
              <motion.div
                key={idx}
                className={`relative flex flex-col md:flex-row ${isLeft ? "md:justify-start" : "md:justify-end"
                  }`}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: idx * 0.3 }}
                viewport={{ once: false }}
              >
                {/* Timeline Dot */}
                <div
                  className="
                  hidden
                  md:block
                  absolute
                  left-1/2
                  top-10
                  -translate-x-1/2
                  z-20
                "
                >
                  <div
                    className={`
                    w-6
                    h-6
                    rounded-full

                    backdrop-blur-xl

                    ${isDarkMode
                        ? "bg-white/10 border border-white/20"
                        : "bg-white/40 border border-white/50"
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
                    {/* Card Glow */}
                    <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-purple-500/10 blur-3xl" />

                    {/* Company */}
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
                        <Briefcase size={18} />
                      </div>

                      <h3 className="text-lg font-semibold">
                        {exp.company}
                      </h3>
                    </div>

                    {/* Role */}
                    <h4 className={`text-lg font-bold mb-3 ${roleColor}`}>
                      {exp.role}
                    </h4>

                    {/* Glass Badge */}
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
                      {exp.duration}
                    </span>

                    {/* Details */}
                    <ul
                      className={`relative list-disc ml-5 space-y-2 text-sm leading-7 ${listText}`}
                    >
                      {exp.details.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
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
