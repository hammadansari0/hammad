import RepeatableList from './RepeatableList'
import ImageUploadField from '../ImageUploadField'
import { inputClass, labelClass } from './formStyles'

export default function EducationEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Heading</label>
        <input className={inputClass} value={content.heading || ''} onChange={(e) => set('heading', e.target.value)} />
      </div>
      <ImageUploadField label="Background image" value={content.backgroundImage} onChange={(url) => set('backgroundImage', url)} />
      <div>
        <label className={labelClass}>Education entries</label>
        <RepeatableList
          items={content.items}
          onChange={(items) => set('items', items)}
          newItem={() => ({ institution: '', degree: '', duration: '', gpa: '', details: '' })}
          addLabel="Add education"
          renderItem={(item, update) => (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input className={inputClass} placeholder="Institution" value={item.institution} onChange={(e) => update({ ...item, institution: e.target.value })} />
                <input className={inputClass} placeholder="Degree" value={item.degree} onChange={(e) => update({ ...item, degree: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className={inputClass} placeholder="Duration" value={item.duration} onChange={(e) => update({ ...item, duration: e.target.value })} />
                <input className={inputClass} placeholder="GPA (e.g. GPA: 7.82/10.0)" value={item.gpa} onChange={(e) => update({ ...item, gpa: e.target.value })} />
              </div>
              <input className={inputClass} placeholder="Details (optional)" value={item.details} onChange={(e) => update({ ...item, details: e.target.value })} />
            </div>
          )}
        />
      </div>
    </div>
  )
}
