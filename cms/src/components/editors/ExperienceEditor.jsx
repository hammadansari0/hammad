import RepeatableList from './RepeatableList'
import ImageUploadField from '../ImageUploadField'
import { inputClass, textareaClass, labelClass } from './formStyles'

export default function ExperienceEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Heading</label>
        <input className={inputClass} value={content.heading || ''} onChange={(e) => set('heading', e.target.value)} />
      </div>
      <ImageUploadField label="Background image" value={content.backgroundImage} onChange={(url) => set('backgroundImage', url)} />
      <div>
        <label className={labelClass}>Experience entries</label>
        <RepeatableList
          items={content.items}
          onChange={(items) => set('items', items)}
          newItem={() => ({ company: '', role: '', duration: '', bullets: [] })}
          addLabel="Add experience"
          renderItem={(item, update) => (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input className={inputClass} placeholder="Company" value={item.company} onChange={(e) => update({ ...item, company: e.target.value })} />
                <input className={inputClass} placeholder="Role" value={item.role} onChange={(e) => update({ ...item, role: e.target.value })} />
              </div>
              <input className={inputClass} placeholder="Duration (e.g. Apr 2025 – May 2025)" value={item.duration} onChange={(e) => update({ ...item, duration: e.target.value })} />
              <div>
                <label className={labelClass}>Bullet points</label>
                <RepeatableList
                  items={item.bullets}
                  onChange={(bullets) => update({ ...item, bullets })}
                  newItem={() => ''}
                  addLabel="Add bullet"
                  renderItem={(bullet, updateBullet) => (
                    <textarea rows={2} className={textareaClass} value={bullet} onChange={(e) => updateBullet(e.target.value)} />
                  )}
                />
              </div>
            </div>
          )}
        />
      </div>
    </div>
  )
}
