import { motion } from "framer-motion";
import { useDarkMode } from "../../context/DarkModeContext";

const technicalSkills = [
  "React JS",
  "Node JS",
  "JavaScript",
  "Data Structures",
  "Laravel",
  "API Integration",
  "Sqlite",
  "MySQL",
  "GitHub",
  "Github Actions",
  "MongoDB",
  "Web Development",
  "Google Sheets",
  "Vercel",
  "Render",
  "CI/CD",
  "Js Frameworks",
  "Testing",
  "Debugging",
  "Ubuntu linux",
  "Docker",
  "Kubernetes",
  "Jenkins",
  "Terraform",
  "Ansible",
  "Prometheus",
  "Grafana",
];

const softSkills = [
  "Team player",
  "Time Management",
  "Decision Making",
  "Critical Thinking",
  "Collaboration",
  "Problem Solving",
  "Adaptability",
  "Leadership",
  "Attention to detail",
];

const officeSkills = [
  "Technical Documentation",
  "Office Suite",
  "Email & Internet Handling",
  "Networking",
];

export default function About() {
  const { isDarkMode } = useDarkMode();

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

  return (
    <section
      id="about"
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
        <motion.h2
          className="text-3xl sm:text-4xl font-extrabold text-center mb-2"
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          About Me
        </motion.h2>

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
          Full-Stack Web Developer (MERN) | Junior DevOps Engineer
        </motion.h3>

        <motion.p
          className="text-base sm:text-lg mb-10 text-center sm:text-justify leading-8"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Computer Science graduate with hands-on experience in full-stack web
          development, database management, and IT systems. Proficient in modern
          JavaScript frameworks, RESTful API integration, and deployment tools
          including Docker, Kubernetes, and AWS. Certified in DevOps practices
          with strong problem-solving skills, attention to detail, and ability
          to quickly learn new technologies.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {/* Technical Skills */}
          <h4 className="text-xl font-semibold mb-4">
            Technical Skills
          </h4>

          <div className="flex flex-wrap gap-3 mb-8">
            {technicalSkills.map((skill, index) => (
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

          {/* Soft Skills */}
          <h4 className="text-xl font-semibold mb-4">
            Soft Skills
          </h4>

          <div className="flex flex-wrap gap-3 mb-8">
            {softSkills.map((skill, index) => (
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

          {/* Office Skills */}
          <h4 className="text-xl font-semibold mb-4">
            Office Skills
          </h4>

          <div className="flex flex-wrap gap-3">
            {officeSkills.map((skill, index) => (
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
        </motion.div>
      </div>
    </section>
  );
}