import { motion } from "framer-motion";
import { Github, Linkedin, Mail } from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";

const SOCIAL_ICONS = {
  github: { icon: Github, hoverShadow: "hover:shadow-purple-500/20", color: "" },
  linkedin: { icon: Linkedin, hoverShadow: "hover:shadow-blue-500/20", color: "text-[#0A66C2]" },
};

export default function Footer() {
  const { isDarkMode } = useDarkMode();
  const { settings, nav, footerLinks = [], profile, href } = useSite();

  const brandName = settings?.footerBrandName ?? "Hammad.";
  const tagline = settings?.footerTagline ?? "";
  const connectBlurb = settings?.footerConnectBlurb ?? "";
  const copyrightName = settings?.footerCopyrightName ?? "Hammad.";
  const links = profile.links ?? [];
  const email = profile.email || (links.find((l) => l.platform === "mail")?.url?.replace("mailto:", "") ?? "");
  const socialLinks = links.filter((l) => SOCIAL_ICONS[l.platform]);

  return (
    <footer
      className={`relative overflow-hidden border-t ${
        isDarkMode
          ? "bg-gray-900 border-white/10 text-white"
          : "bg-white border-white/30 text-gray-900"
      }`}
    >
      {/* ================= Background Glow ================= */}
      <div className="absolute -top-20 left-0 w-80 h-80 rounded-full bg-purple-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-pink-500/10 blur-[150px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 w-72 h-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />

      <motion.div
        className="relative max-w-7xl mx-auto px-6 md:px-12 lg:px-16 py-16"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true }}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-14 lg:gap-24">
          {/* ================= Left ================= */}
          <div>
            <p className="text-4xl font-bold tracking-tight bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
              {brandName}
            </p>

            <p
              className={`mt-5 leading-8 max-w-sm ${
                isDarkMode ? "text-gray-400" : "text-gray-600"
              }`}
            >
              {tagline}
            </p>

            {/* Glass Email Badge */}
            {email && (
              <div
                className={`group mt-8 inline-flex items-center gap-4 rounded-full px-5 py-3
                backdrop-blur-2xl
                transition-all duration-300
                hover:-translate-y-1
                hover:scale-[1.02]
                ${
                  isDarkMode
                    ? "bg-white/5 border border-white/10 hover:bg-white/10"
                    : "bg-white/20 border border-white/30 hover:bg-white/30"
                }
                shadow-lg hover:shadow-purple-500/20`}
              >
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center
                  ${
                    isDarkMode
                      ? "bg-white/5 border border-white/10"
                      : "bg-white/20 border border-white/30"
                  }`}
                >
                  <Mail size={18} className="text-purple-500" />
                </div>

                <span
                  className={`text-sm ${
                    isDarkMode ? "text-gray-300" : "text-gray-700"
                  }`}
                >
                  {email}
                </span>
              </div>
            )}
          </div>

          {/* ================= Navigation ================= */}
          <div className="md:mx-auto">
            <h2 className="text-xl font-semibold tracking-tight">
              Navigation
            </h2>

            <div className="mt-3 h-1 w-20 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500" />

            <ul
              className={`mt-8 space-y-4 ${
                isDarkMode ? "text-gray-400" : "text-gray-600"
              }`}
            >
              {nav.map((item) => (
                <li key={item.path}>
                  <a
                    href={href(item.path)}
                    className="group inline-flex items-center gap-3 transition-all duration-300 hover:text-purple-500"
                  >
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 opacity-0 scale-0 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100" />

                    <span className="group-hover:translate-x-1 transition-transform duration-300">
                      {item.title}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* ================= Social ================= */}
          <div className="md:text-right">
            <h2 className="text-xl font-semibold tracking-tight">
              Connect
            </h2>

            <div className="mt-3 h-1 w-20 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 md:ml-auto" />

            <p
              className={`mt-8 ${
                isDarkMode ? "text-gray-400" : "text-gray-600"
              }`}
            >
              {connectBlurb}
            </p>

            <div className="flex md:justify-end gap-5 mt-8">
              {socialLinks.map((link) => {
                const meta = SOCIAL_ICONS[link.platform];
                const Icon = meta.icon;
                return (
                  <a
                    key={link.platform}
                    href={link.url}
                    aria-label={link.platform}
                    target="_blank"
                    rel="noreferrer"
                    className={`group w-14 h-14 rounded-full flex items-center justify-center
                    backdrop-blur-2xl transition-all duration-300
                    hover:-translate-y-2 hover:scale-110
                    ${
                      isDarkMode
                        ? "bg-white/5 border border-white/10 hover:bg-white/10"
                        : "bg-white/20 border border-white/30 hover:bg-white/30"
                    }
                    shadow-lg ${meta.hoverShadow}`}
                  >
                    <Icon
                      size={22}
                      className={`${meta.color} transition-transform duration-300 group-hover:scale-110`}
                    />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= Divider ================= */}
        <div className="mt-16 mb-8">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
        </div>

        {/* ================= Bottom ================= */}
        <div className="flex flex-col items-center gap-3 md:flex-row md:justify-center md:gap-8">
          <p
            className={`text-sm ${
              isDarkMode ? "text-gray-500" : "text-gray-500"
            }`}
          >
            © {new Date().getFullYear()}{" "}
            <span className="font-semibold bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
              {copyrightName}
            </span>{" "}
            All rights reserved.
          </p>
          <a href="/play/" className="text-sm text-gray-500 hover:text-purple-500">
            Play a game
          </a>
          {footerLinks.map((item) => (
            <a key={item.path} href={href(item.path)} className="text-sm text-gray-500 hover:text-purple-500">
              {item.title}
            </a>
          ))}

        </div>
      </motion.div>
    </footer>
  );
}
