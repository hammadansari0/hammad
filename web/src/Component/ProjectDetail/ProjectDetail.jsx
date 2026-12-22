import { ExternalLink, FolderGit2 } from "lucide-react";
import { useSite } from "../../context/SiteContext";

export default function ProjectDetail() {
  const { project, projectsPath, href } = useSite();
  const paragraphs = (project.description || project.summary || "").split(/\n+/).filter(Boolean);

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-32 pb-20">
      <a href={href(projectsPath)} className="text-sm text-purple-500 hover:underline">← All projects</a>
      <h1 className="text-3xl sm:text-4xl font-extrabold mt-4 mb-6 break-words">{project.name}</h1>

      {project.image && (
        <img src={project.image} alt={project.name} className="w-full rounded-3xl mb-8 border border-white/10" />
      )}

      {paragraphs.map((text, i) => (
        <p key={i} className="leading-8 mb-4">{text}</p>
      ))}

      {project.tech?.length > 0 && (
        <ul className="flex flex-wrap gap-2 my-6">
          {project.tech.map((t) => (
            <li key={t} className="px-4 py-1.5 rounded-full text-sm border border-purple-500/30 bg-purple-500/10">{t}</li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-4 mt-8">
        {project.liveUrl && (
          <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-purple-600 text-white font-medium">
            Live demo <ExternalLink size={16} />
          </a>
        )}
        {project.githubUrl && (
          <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-purple-500/40 font-medium">
            <FolderGit2 size={16} /> Source on GitHub
          </a>
        )}
      </div>
    </article>
  );
}
