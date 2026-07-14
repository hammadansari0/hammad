import { motion } from "framer-motion";
// import axios from "axios";
import {
  Linkedin,
  Github,
  Instagram,
  Send,
  Phone,
  Loader2,
} from "lucide-react";
import { useDarkMode } from "../../context/DarkModeContext";
import { useState } from "react";

export default function ContactUs() {
  const { isDarkMode } = useDarkMode();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sectionBg = isDarkMode ? "bg-gray-900 text-white" : "bg-white text-black";
  const formBg = isDarkMode ? "bg-gray-800" : "bg-gray-100";
  const inputBg = isDarkMode ? "bg-gray-700 border-gray-600 text-white" : "bg-white border-gray-300";
  const focusRing = isDarkMode ? "focus:ring-indigo-400" : "focus:ring-indigo-500";
  const socialText = isDarkMode ? "text-gray-300" : "text-gray-700";
  const lineColor = isDarkMode ? "bg-indigo-400" : "bg-indigo-500";

  const validateEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // const handleSubmit = (e) => {
  //   e.preventDefault();
  //   const name = e.target.name.value.trim();
  //   const email = e.target.email.value.trim();
  //   const message = e.target.message.value.trim();

  //   if (!name || !email || !message) {
  //     setError("Please fill in all fields.");
  //     return;
  //   }
  //   if (!validateEmail(email)) {
  //     setError("Please enter a valid email address.");
  //     return;
  //   }

  //   setError("");
  //   setLoading(true);

  //   const formattedMsg = `Name: ${name}%0AEmail: ${email}%0AMessage: ${message}`;
  //   const whatsappURL = `https://wa.me/919122721472?text=${formattedMsg}`;

  //   if (/Android|iPhone/i.test(navigator.userAgent)) {
  //     window.open(whatsappURL, "_blank");
  //     setLoading(false);
  //   } else {
  //     const newTab = window.open(whatsappURL, "_blank");
  //     setTimeout(() => {
  //       if (!newTab || newTab.closed || typeof newTab.closed === "undefined") {
  //         const mailtoURL = `mailto:official.hammadansari@gmail.com?subject=Contact%20Form&body=${formattedMsg}`;
  //         window.location.href = mailtoURL;
  //       }
  //       setLoading(false);
  //     }, 1500);
  //   }
  // };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    const email = e.target.email.value.trim();
    const message = e.target.message.value.trim();

    if (!name || !email || !message) return alert("All fields are required");
    console.log(`Name=${name}&Email=${email}&message=${message}`);

    const URL = "https://script.google.com/macros/s/AKfycbxX_G56ewwUYPf4ruFc7R2bV6LBQgHVEorkDXH2cy7SQI3Y6MO48-G_hjg38-a_nFZLMg/exec"
    fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: (`Name=${name}&Email=${email}&Message=${message}`)
    }).then(res => res.text()).then(data => {
      // alert(data)
      e.target.name.value = ''
      e.target.email.value = ''
      e.target.message.value = ''
    }).catch(error => console.log(error))
    // try {
    //   const response = await axios.post("https://script.google.com/macros/s/AKfycbxX_G56ewwUYPf4ruFc7R2bV6LBQgHVEorkDXH2cy7SQI3Y6MO48-G_hjg38-a_nFZLMg/exec", payload, {
    //     headers: {
    //       "Content-Type": "application/json"
    //     }
    //   });

    //   if (response.data.result === "success") {
    //     alert("Message sent successfully!");
    //     e.target.reset();
    //   } else {
    //     alert("Failed to send message.");
    //   }
    // } catch (err) {
    //   console.error(err);
    //   alert("Error sending message.");
    // }
  };



  return (
    <section
      id="contact"
      className={`relative bg-[url('/src/assets/contactus.svg')] bg-no-repeat bg-cover bg-center min-h-screen px-4 sm:px-8 md:px-16 py-20 overflow-hidden ${sectionBg}`}
    >
      {/* Glass Glow Orbs (keeps existing SVG background) */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500/15 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-pink-500/15 blur-[140px] rounded-full pointer-events-none" />

      <motion.h2
        className="relative text-3xl md:text-4xl font-bold text-center mb-16 tracking-tight"
        initial={{ opacity: 0, y: -30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: false }}
      >
        Contact Me

        {/* Premium Gradient Underline */}
        <span className="block w-24 h-1 mx-auto mt-3 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500" />
      </motion.h2>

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

          {error && (
            <p className="text-red-500 text-sm -mt-2">{error}</p>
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
            You can also reach me on my social platforms:
          </p>

          <div className="flex justify-center gap-5 mt-10 flex-wrap">
            <a
              href="https://www.linkedin.com/in/hammad-ansari001/"
              target="_blank"
              rel="noreferrer"
              className="group"
            >
              <div className="w-12 h-12 rounded-full backdrop-blur-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:scale-110 hover:shadow-blue-500/30">
                <Linkedin
                  size={20}
                  className="text-[#0A66C2] transition-transform duration-300 group-hover:scale-110"
                />
              </div>
            </a>

            <a
              href="https://github.com/hammadansari0/"
              target="_blank"
              rel="noreferrer"
              className="group"
            >
              <div className="w-12 h-12 rounded-full backdrop-blur-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:scale-110 hover:shadow-purple-500/30">
                <Github
                  size={20}
                  className="transition-transform duration-300 group-hover:scale-110"
                />
              </div>
            </a>

            <a
              href="https://www.instagram.com/hammad__ansari__/"
              target="_blank"
              rel="noreferrer"
              className="group"
            >
              <div className="w-12 h-12 rounded-full backdrop-blur-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:scale-110 hover:shadow-pink-500/30">
                <Instagram
                  size={20}
                  className="text-pink-500 transition-transform duration-300 group-hover:scale-110"
                />
              </div>
            </a>

            <a
              href="https://wa.link/xuy47a"
              target="_blank"
              rel="noreferrer"
              className="group"
            >
              <div className="w-12 h-12 rounded-full backdrop-blur-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg transition-all duration-300 hover:-translate-y-2 hover:scale-110 hover:shadow-green-500/30">
                <Phone
                  size={20}
                  className="text-green-500 transition-transform duration-300 group-hover:scale-110"
                />
              </div>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
