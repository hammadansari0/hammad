import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Github, Linkedin, Moon, Sun } from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSiteContent } from "../../context/SiteContentContext";

const SOCIAL_ICONS = { github: Github, linkedin: Linkedin };

function IconButton({ icon: Icon, href }) {
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{
        scale: 1.1,
        y: -3,
      }}
      whileTap={{
        scale: 0.95,
      }}
      className="
        w-10
        h-10
        flex
        items-center
        justify-center
        rounded-full
        bg-white/5
        dark:bg-white/5
        border
        border-white/10
        backdrop-blur-sm
        transition-all
        duration-300
        hover:bg-white/15
        hover:shadow-[0_0_25px_rgba(168,85,247,0.25)]
      "
    >
      <Icon size={19} />
    </motion.a>
  );
}


export default function Header() {
  const [isOpen, setIsOpen] = useState(false);

  // The mobile menu's collapse is a Framer Motion height animation, which
  // drives per-frame layout writes on the fixed header. If that collapse
  // starts while a native smooth scrollIntoView is still animating, Chrome
  // cancels the scroll outright (the URL hash still updates, but the page
  // never moves). So the menu can't close until the scroll has finished —
  // wait for "scrollend", with a timeout fallback for browsers/cases where
  // it never fires (e.g. already at the target, or no support).
  const handleNavClick = (e, href) => {
    e.preventDefault();
    document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
    let closed = false;
    const closeMenu = () => {
      if (closed) return;
      closed = true;
      window.removeEventListener("scrollend", closeMenu);
      setIsOpen(false);
    };
    window.addEventListener("scrollend", closeMenu, { once: true });
    setTimeout(closeMenu, 800);
  };

  const {
    isDarkMode,
    toggleDarkMode
  } = useDarkMode();

  const { siteSettings, sections } = useSiteContent();

  const logoText = siteSettings?.logoText ?? "Hammad";
  const navLinks = (sections ?? []).map((s) => ({ label: s.title, href: `#${s.key}` }));
  const socialLinks = siteSettings?.socialLinks?.filter((l) => SOCIAL_ICONS[l.platform]) ?? [];


  return (
    <header
      className={`
        fixed
        top-0
        left-0
        w-full
        z-50

        ${
          isDarkMode
            ? "bg-black/20"
            : "bg-white/30"
        }

        backdrop-blur-md

        border-b

        ${
          isDarkMode
            ? "border-white/10"
            : "border-white/40"
        }
      `}
    >

      <motion.div
        initial={{
          opacity:0,
          y:-20
        }}
        animate={{
          opacity:1,
          y:0
        }}
        transition={{
          duration:.5
        }}
        className="
          max-w-7xl
          mx-auto
          px-5
          md:px-10
          py-4
          flex
          items-center
          justify-between
        "
      >


        {/* Logo */}
        <motion.h1
          whileHover={{
            scale:1.05
          }}
          className="
            text-2xl
            font-bold
            tracking-tight

            bg-gradient-to-r
            from-purple-500
            via-pink-500
            to-indigo-500

            bg-clip-text
            text-transparent
          "
        >
          {logoText}
        </motion.h1>



        {/* Desktop Navigation */}
        <nav
          className="
            hidden
            md:flex
            items-center
            gap-2

            p-1

            rounded-full




          "
        >

          {
            navLinks.map((link)=>(
              <motion.a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}

                whileHover={{
                  y:-2
                }}

                className="
                  relative
                  px-4
                  py-2
                  text-sm
                  font-medium
                  rounded-full
                  overflow-hidden
                  transition-all
                "
              >

                {/* Morph Hover Background */}
                <motion.span
                  className="
                    absolute
                    inset-0
                    rounded-full
                    bg-gradient-to-r
                    from-purple-500/20
                    via-pink-500/20
                    to-indigo-500/20
                    opacity-0
                  "
                  whileHover={{
                    opacity:1,
                    scale:1.1
                  }}
                  transition={{
                    duration:.3
                  }}
                />

                <span
                  className={`
                    relative
                    z-10
                    ${
                      isDarkMode
                      ?"text-gray-300"
                      :"text-gray-700"
                    }

                    hover:text-purple-500

                    transition-colors
                  `}
                >
                  {link.label}
                </span>

              </motion.a>
            ))
          }

        </nav>



        {/* Actions */}
        <div
          className="
            flex
            items-center
            gap-3
          "
        >

          <div
            className="
              hidden
              md:flex
              gap-2
            "
          >

            {socialLinks.map((link) => (
              <IconButton
                key={link.platform}
                icon={SOCIAL_ICONS[link.platform]}
                href={link.url}
              />
            ))}

          </div>



          {/* Theme Toggle */}
          <motion.button
            whileHover={{
              scale:1.1
            }}

            onClick={toggleDarkMode}

            className="
              w-10
              h-10
              rounded-full

              flex
              items-center
              justify-center

              bg-white/5

              border
              border-white/10

              backdrop-blur-sm

              hover:bg-white/15

              transition
            "
          >

            {
              isDarkMode
              ?
              <Sun size={18}/>
              :
              <Moon size={18}/>
            }

          </motion.button>



          {/* Mobile Button */}
          <button
            onClick={()=>setIsOpen(!isOpen)}

            className="
              md:hidden

              w-10
              h-10

              rounded-full

              flex
              items-center
              justify-center

              bg-white/5

              border
              border-white/10

              backdrop-blur-sm
            "
          >

            {
              isOpen
              ?
              <X size={20}/>
              :
              <Menu size={20}/>
            }

          </button>


        </div>

      </motion.div>



      {/* Mobile Menu */}
      <AnimatePresence>

      {
        isOpen && (

          <motion.div

            initial={{
              opacity:0,
              height:0
            }}

            animate={{
              opacity:1,
              height:"auto"
            }}

            exit={{
              opacity:0,
              height:0
            }}

            className={`
              md:hidden

              px-6
              pb-6
              pt-3

              backdrop-blur-md

              ${
                isDarkMode
                ?
                "bg-black/30"
                :
                "bg-white/40"
              }

              border-t

              ${
                isDarkMode
                ?
                "border-white/10"
                :
                "border-white/30"
              }
            `}
          >

          {
            navLinks.map((link)=>(
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}

                className="
                  block
                  py-3
                  font-medium
                  hover:text-purple-500
                  transition
                "
              >
                {link.label}
              </a>
            ))
          }


          <div className="flex gap-3 pt-3">

            {socialLinks.map((link) => (
              <IconButton
                key={link.platform}
                icon={SOCIAL_ICONS[link.platform]}
                href={link.url}
              />
            ))}

          </div>


          </motion.div>

        )
      }

      </AnimatePresence>

    </header>
  );
}
