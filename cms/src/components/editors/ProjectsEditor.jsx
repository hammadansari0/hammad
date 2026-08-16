import RepeatableList from './RepeatableList'
import ImageUploadField from '../ImageUploadField'
import { inputClass, textareaClass, labelClass } from './formStyles'

export default function ProjectsEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Heading</label>
        <input className={inputClass} value={content.heading || ''} onChange={(e) => set('heading', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Projects</label>
        <RepeatableList
          items={content.items}
          onChange={(items) => set('items', items)}
          newItem={() => ({ name: '', description: '', image: '', liveUrl: '', githubUrl: '' })}
          addLabel="Add project"
          renderItem={(item, update) => (
            <div className="space-y-2">
              <input className={inputClass} placeholder="Project name" value={item.name} onChange={(e) => update({ ...item, name: e.target.value })} />
              <textarea rows={3} className={textareaClass} placeholder="Description" value={item.description} onChange={(e) => update({ ...item, description: e.target.value })} />
              <ImageUploadField value={item.image} onChange={(url) => update({ ...item, image: url })} />
              <div className="grid grid-cols-2 gap-2">
                <input className={inputClass} placeholder="Live demo URL (optional)" value={item.liveUrl || ''} onChange={(e) => update({ ...item, liveUrl: e.target.value })} />
                <input className={inputClass} placeholder="GitHub URL (optional)" value={item.githubUrl || ''} onChange={(e) => update({ ...item, githubUrl: e.target.value })} />
              </div>
            </div>
          )}
        />
      </div>
    </div>
  )
}
