import { motion } from "framer-motion";
import axios from "axios";
import {
  Linkedin,
  Github,
  Instagram,
  Send,
  Phone,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";
import { useSite } from "../../context/SiteContext";
import { useState } from "react";

const PLATFORM_ICONS = {
  linkedin: { icon: Linkedin, color: "text-[#0A66C2]", shadow: "hover:shadow-blue-500/30" },
  github: { icon: Github, color: "", shadow: "hover:shadow-purple-500/30" },
  instagram: { icon: Instagram, color: "text-pink-500", shadow: "hover:shadow-pink-500/30" },
  whatsapp: { icon: Phone, color: "text-green-500", shadow: "hover:shadow-green-500/30" },
};

export default function Contact({ block, first }) {
  const { isDarkMode } = useDarkMode();
  const { profile, apiBase, preview, footerLinks = [], href } = useSite();
  const privacy = footerLinks.find((l) => l.path === "/privacy/");
  const Heading = first ? motion.h1 : motion.h2;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const sectionBg = isDarkMode ? "bg-gray-900 text-white" : "bg-white text-black";
  const formBg = isDarkMode ? "bg-gray-800" : "bg-gray-100";
  const inputBg = isDarkMode ? "bg-gray-700 border-gray-600 text-white" : "bg-white border-gray-300";
  const focusRing = isDarkMode ? "focus:ring-indigo-400" : "focus:ring-indigo-500";
  const socialText = isDarkMode ? "text-gray-300" : "text-gray-700";

  // Email has its own route through the form and footer.
  const socialLinks = (profile.links ?? []).filter((l) => l.platform !== "mail");

  const validateEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const message = form.elements.message.value.trim();

    if (!name || !email || !message) {
      setError("Please fill in all fields.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (preview) {
      setError("The form is switched off in preview.");
      return;
    }

    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      await axios.post(`${apiBase}/api/contact`, { name, email, message });
      setSuccess(true);
      form.reset();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Something went wrong sending your message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className={`relative bg-[url('/assets/contactus.svg')] bg-no-repeat bg-cover bg-center min-h-screen px-4 sm:px-8 md:px-16 py-20 overflow-hidden ${sectionBg}`}
    >
      {/* Glass Glow Orbs (keeps existing SVG background) */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500/15 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-pink-500/15 blur-[140px] rounded-full pointer-events-none" />

      <Heading
        className="relative text-3xl md:text-4xl font-bold text-center mb-16 tracking-tight"
        initial={{ opacity: 0, y: -30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false }}
      >
        {block.heading}

        {/* Premium Gradient Underline */}
        <span className="block w-24 h-1 mx-auto mt-3 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500" />
      </Heading>

      <div className="relative flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-14">
        {/* ================= FORM ================= */}
        <motion.form
          onSubmit={handleSubmit}
          className={`relative w-full lg:w-1/2 p-8 md:p-10 rounded-3xl
        backdrop-blur-2xl
        ${formBg}
        border border-white/10 dark:border-white/10
        shadow-[0_20px_80px_rgba(0,0,0,0.25)]
        transition-all duration-500
        hover:-translate-y-1
        hover:shadow-[0_25px_90px_rgba(168,85,247,0.18)]
        space-y-6 overflow-hidden`}
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: false }}
        >
          {/* subtle glass shine */}
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />

          <div className="relative">
            <label className="block font-medium mb-2 tracking-wide">
              Name
            </label>

            <input
              name="name"
              type="text"
              placeholder="Your Name"
              required
              className={`
              w-full
              rounded-2xl
              px-5
              py-3.5
              backdrop-blur-xl
              ${inputBg}
              border border-white/20 dark:border-white/10
              focus:outline-none
              focus:ring-2
              ${focusRing}
              transition-all duration-300
              placeholder:opacity-60
              hover:border-purple-400/30
              focus:scale-[1.01]
            `}
            />
          </div>

          <div className="relative">
            <label className="block font-medium mb-2 tracking-wide">
              Email
            </label>

            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              className={`
              w-full
              rounded-2xl
              px-5
              py-3.5
              backdrop-blur-xl
              ${inputBg}
              border border-white/20 dark:border-white/10
              focus:outline-none
              focus:ring-2
              ${focusRing}
              transition-all duration-300
              placeholder:opacity-60
              hover:border-purple-400/30
              focus:scale-[1.01]
            `}
            />
          </div>

          <div className="relative">
            <label className="block font-medium mb-2 tracking-wide">
              Message
            </label>

            <textarea
              name="message"
              rows="5"
              placeholder="Type your message..."
              required
              className={`
              w-full
              rounded-2xl
              px-5
              py-3.5
              backdrop-blur-xl
              resize-none
              ${inputBg}
              border border-white/20 dark:border-white/10
              focus:outline-none
              focus:ring-2
              ${focusRing}
              transition-all duration-300
              placeholder:opacity-60
              hover:border-purple-400/30
              focus:scale-[1.01]
            `}
            />
          </div>

          {privacy && (
            <p className="text-sm opacity-70">
              Your details are used only to reply to you. See the{" "}
              <a href={href(privacy.path)} className="underline">{privacy.title}</a>.
            </p>
          )}

          {error && (
            <p className="text-red-500 text-sm -mt-2">{error}</p>
          )}

          {success && (
            <p className="flex items-center gap-2 text-green-500 text-sm -mt-2">
              <CheckCircle2 size={16} />
              Thanks for reaching out — I'll get back to you shortly!
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`
            group
            flex
            items-center
            justify-center
            gap-2
            px-7
            py-3.5
            rounded-full
            backdrop-blur-2xl
            border border-white/20
            bg-white/10
            hover:bg-white/20
            transition-all
            duration-300
            shadow-lg
            hover:shadow-purple-500/20
            hover:-translate-y-1
            hover:scale-[1.03]
            font-medium
            ${loading ? "opacity-60 cursor-not-allowed" : ""}
          `}
          >
            {loading ? (
              <>
                <Loader2
                  className="animate-spin text-purple-400"
                  size={18}
                />
                Sending...
              </>
            ) : (
              <>
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-white/10 border border-white/20 backdrop-blur-xl group-hover:bg-gradient-to-r group-hover:from-purple-500/30 group-hover:to-pink-500/30 transition-all duration-300">
                  <Send size={17} />
                </span>

                Send Message
              </>
            )}
          </button>
        </motion.form>

        {/* ================= SOCIAL CARD ================= */}
        <motion.div
          className={`relative w-full lg:w-1/2 p-8 md:p-10 rounded-3xl
        backdrop-blur-2xl
        ${formBg}
        border border-white/10 dark:border-white/10
        shadow-[0_20px_80px_rgba(0,0,0,0.25)]
        hover:-translate-y-1
        hover:shadow-[0_25px_90px_rgba(168,85,247,0.18)]
        transition-all duration-500
        text-center overflow-hidden`}
          initial={{ opacity: 0, x: 50 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: false }}
        >
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />

          <p className={`text-lg max-w-md mx-auto leading-8 ${socialText}`}>
            {block.blurb}
          </p>

          <div className="flex justify-center gap-5 mt-10 flex-wrap">
            {socialLinks.map((link) => {
              const meta = PLATFORM_ICONS[link.platform] ?? PLATFORM_ICONS.github;
              const Icon = meta.icon;
              return (
                <a
                  key={link.platform}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group"
                  aria-label={link.platform}
                >
                  <div className={`w-12 h-12 rounded-full backdrop-blur-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:scale-110 ${meta.shadow}`}>
                    <Icon
                      size={20}
                      className={`${meta.color} transition-transform duration-300 group-hover:scale-110`}
                    />
                  </div>
                </a>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
