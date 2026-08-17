import { motion } from "framer-motion";
import Header from "./Component/Header/Header";
import Home from "./Component/Home/Home";
import About from "./Component/About/About";
import Experience from "./Component/Experience/Experience";
import Education from "./Component/Education/Education";
import Projects from "./Component/Projects/Projects";
import Contact from "./Component/Contact/Contact";
import CustomSection from "./Component/CustomSection/CustomSection";
import Footer from "./Component/Footer/Footer";
import { useDarkMode } from "./context/DarkModeContext";
import { useSiteContent } from "./context/SiteContentContext";

const sectionVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

const BUILTIN_COMPONENTS = {
  home: Home,
  about: About,
  experience: Experience,
  education: Education,
  projects: Projects,
  contact: Contact,
};

function App() {
  const { isDarkMode } = useDarkMode();
  const { sections, loading, isPreview, error } = useSiteContent();

  return (
    <div className={isDarkMode ? "dark bg-gray-900 text-white":"min-h-screen bg-gray-100 text-gray-900 scroll-smooth"}>
      {isPreview && (
        <div className="sticky top-0 z-[60] bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-white text-center text-sm py-2 px-4 font-medium">
          Preview mode — showing unpublished drafts. Visitors see the published version.
        </div>
      )}
      <Header />

      {loading ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-4 border-purple-500/30 border-t-purple-500 animate-spin" />
        </div>
      ) : error ? (
        <div className="min-h-screen flex items-center justify-center px-6 text-center">
          <p className="text-red-500 dark:text-red-400 text-sm max-w-sm">
            {isPreview
              ? "Couldn't load the preview — make sure you're logged into the CMS, then reopen this panel."
              : 'Failed to load site content. Please try refreshing the page.'}
          </p>
        </div>
      ) : (
        sections.map((section) => {
          const Cmp = BUILTIN_COMPONENTS[section.type] ?? CustomSection;
          return (
            <motion.section
              key={section.key}
              id={section.key}
              variants={sectionVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
            >
              <Cmp data={section.content} />
            </motion.section>
          );
        })
      )}

      <Footer />
    </div>
  );
}

export default App;
