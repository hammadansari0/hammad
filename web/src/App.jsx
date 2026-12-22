import { Fragment } from "react";
import { motion } from "framer-motion";
import Header from "./Component/Header/Header";
import Footer from "./Component/Footer/Footer";
import { BLOCKS } from "./Component/blocks";
import ProjectDetail from "./Component/ProjectDetail/ProjectDetail";
import NotFound from "./Component/NotFound/NotFound";
import BlogPost from "./Component/Blog/BlogPost";
import PlayBanner from "./Component/PlayBanner";
import { DarkModeProvider, useDarkMode } from "./context/DarkModeContext";
import { SiteProvider } from "./context/SiteContext";

const sectionVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

function Page({ data }) {
  const { isDarkMode } = useDarkMode();
  const { page, preview } = data;

  return (
    <div className={isDarkMode ? "dark min-h-screen bg-gray-900 text-white" : "min-h-screen bg-gray-100 text-gray-900"}>
      {preview && (
        <div className="fixed bottom-0 inset-x-0 z-[60] bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 text-white text-center text-sm py-2 px-4 font-medium">
          Preview — showing saved drafts. Visitors see the published site.
        </div>
      )}
      <Header />
      <main>
        {page.type === "notFound" && (
          <>
            <NotFound />
            <PlayBanner />
          </>
        )}
        {page.type === "project" && <ProjectDetail />}
        {page.type === "post" && (
          <>
            <BlogPost />
            <PlayBanner />
          </>
        )}
        {page.type === "page" &&
          page.blocks.map((block, i) => {
            const Block = BLOCKS[block.type];
            return (
              <Fragment key={i}>
              <motion.div
                id={block.type}
                variants={sectionVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.1 }}
                // Pages that don't open with the hero need room under the fixed header.
                className={i === 0 && block.type !== "hero" ? "pt-16" : undefined}
              >
                {/* The first block's heading is the page's only h1. */}
                <Block block={block} first={i === 0} />
              </motion.div>
              {/* On the home page, right under the opening section. */}
              {i === 0 && page.path === "/" && <PlayBanner />}
              </Fragment>
            );
          })}
      </main>
      <Footer />
    </div>
  );
}

export default function App({ data }) {
  return (
    <DarkModeProvider>
      <SiteProvider data={data}>
        <Page data={data} />
      </SiteProvider>
    </DarkModeProvider>
  );
}
