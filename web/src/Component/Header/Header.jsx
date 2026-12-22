import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Github, Linkedin, Moon, Sun } from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";

const SOCIAL_ICONS = { github: Github, linkedin: Linkedin };

function IconButton({ icon: Icon, href, label }) {
  return (
    <motion.a
      href={href}
      aria-label={label}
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

  const {
    isDarkMode,
    toggleDarkMode
  } = useDarkMode();

  const { settings, nav, profile, page, href } = useSite();

  const logoText = settings?.logoText ?? "Hammad";
  const navLinks = nav.map((n) => ({ label: n.title, href: href(n.path), current: n.path === page.path }));
  const socialLinks = (profile.links ?? []).filter((l) => SOCIAL_ICONS[l.platform]);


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
        <motion.a
          href={href("/")}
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
        </motion.a>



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
                aria-current={link.current ? "page" : undefined}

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
                    ${link.current ? "!text-purple-500" : ""}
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
                label={link.platform}
              />
            ))}

          </div>



          {/* Theme Toggle */}
          <motion.button
            whileHover={{
              scale:1.1
            }}

            onClick={toggleDarkMode}
            aria-label="Toggle theme"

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
            aria-label="Menu"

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
                aria-current={link.current ? "page" : undefined}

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
                label={link.platform}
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
