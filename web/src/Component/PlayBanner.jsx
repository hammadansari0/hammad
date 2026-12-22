import { Gamepad2 } from "lucide-react";

// A plain link out to the games, which are separate pages (see playPages.js).
export default function PlayBanner() {
  return (
    <aside className="px-4 sm:px-6 py-10">
      <div className="max-w-4xl mx-auto rounded-3xl p-[2px] bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500">
        <div className="rounded-[calc(1.5rem-2px)] bg-white text-gray-800 dark:bg-gray-900 dark:text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <Gamepad2 size={44} className="text-pink-500 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <h2 className="text-2xl font-bold">Take a break: play with a friend</h2>
            <p className="opacity-75 mt-1">Send a link and play on your phones. Free, no sign-up.</p>
          </div>
          <div className="flex flex-col gap-2 w-full sm:w-auto">
            <a href="/play/tic-tac-toe/" className="px-6 py-3 rounded-full font-medium text-white bg-gradient-to-r from-purple-500 to-pink-500 hover:scale-105 transition-transform">
              Play Tic-Tac-Toe
            </a>
            <a href="/play/dots-and-boxes/" className="px-6 py-3 rounded-full font-medium border border-purple-500/50 hover:border-pink-500 transition-colors">
              Play Dots and Boxes
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}
