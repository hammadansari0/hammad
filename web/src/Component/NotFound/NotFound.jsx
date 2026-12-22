import { useSite } from "../../context/SiteContext";

export default function NotFound() {
  const { href } = useSite();
  return (
    <section className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-4xl font-extrabold">Page not found</h1>
      <p>The page you were looking for doesn’t exist.</p>
      <a href={href("/")} className="text-purple-500 hover:underline">Back to the home page</a>
    </section>
  );
}
