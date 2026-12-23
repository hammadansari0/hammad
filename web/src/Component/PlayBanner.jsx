import { Gamepad2 } from "lucide-react";
import { CARDS } from "../playPages";

// Plain links out to the games, which are separate pages (see playPages.js).
export default function PlayBanner() {
  return (
    <aside className="px-4 sm:px-6 py-10">
      <div className="max-w-4xl mx-auto rounded-3xl p-[2px] bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500">
        <div className="rounded-[calc(1.5rem-2px)] bg-white text-gray-800 dark:bg-gray-900 dark:text-white p-6 sm:p-8 text-center">
          <Gamepad2 size={40} className="text-pink-500 mx-auto" aria-hidden="true" />
          <h2 className="text-2xl font-bold mt-2">
            <a href="/play/">Take a break: play a game</a>
          </h2>
          <p className="opacity-75 mt-1">Against the computer or a friend. Free, no sign-up.</p>
          <ul className="mt-5 flex flex-wrap justify-center gap-3">
            {Object.values(CARDS).map(({ name, path }) => (
              <li key={path}>
                <a href={path} className="block px-5 py-3 rounded-2xl font-medium border border-purple-500/40 hover:border-pink-500 hover:scale-105 transition">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
