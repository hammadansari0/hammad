import ImageUploadField from '../ImageUploadField'
import { inputClass, textareaClass, labelClass } from './formStyles'

export default function CustomSectionEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Heading</label>
        <input className={inputClass} value={content.heading || ''} onChange={(e) => set('heading', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Body text</label>
        <textarea rows={5} className={textareaClass} value={content.body || ''} onChange={(e) => set('body', e.target.value)} />
      </div>
      <ImageUploadField label="Image (optional)" value={content.image} onChange={(url) => set('image', url)} />
    </div>
  )
}
