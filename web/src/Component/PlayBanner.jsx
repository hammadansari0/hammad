import { Gamepad2 } from "lucide-react";

// A plain link out to the games, which are separate pages (see playPages.js).
export default function PlayBanner() {
  return (
    <aside className="px-4 sm:px-6 py-10">
      <div className="max-w-4xl mx-auto rounded-3xl p-[2px] bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500">
        <div className="rounded-[calc(1.5rem-2px)] bg-white text-gray-800 dark:bg-gray-900 dark:text-white p-6 sm:p-8 text-center">
          <Gamepad2 size={40} className="text-pink-500 mx-auto" aria-hidden="true" />
          <h2 className="text-2xl font-bold mt-2">Take a break: play a game</h2>
          <p className="opacity-75 mt-1">Against the computer or a friend. Free, no sign-up.</p>
          <a href="/play/" className="inline-block mt-5 px-6 py-3 rounded-full font-medium text-white bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 hover:scale-105 transition-transform">
            Go to Games &rarr;
          </a>
        </div>
      </div>
    </aside>
  );
}
