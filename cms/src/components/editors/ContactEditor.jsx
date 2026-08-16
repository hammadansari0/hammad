import RepeatableList from './RepeatableList'
import { inputClass, textareaClass, labelClass } from './formStyles'

const PLATFORMS = ['linkedin', 'github', 'instagram', 'whatsapp', 'mail']

export default function ContactEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Heading</label>
        <input className={inputClass} value={content.heading || ''} onChange={(e) => set('heading', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Blurb</label>
        <textarea rows={2} className={textareaClass} value={content.blurb || ''} onChange={(e) => set('blurb', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Social links</label>
        <RepeatableList
          items={content.socialLinks}
          onChange={(items) => set('socialLinks', items)}
          newItem={() => ({ platform: 'linkedin', url: '' })}
          addLabel="Add social link"
          renderItem={(item, update) => (
            <div className="grid grid-cols-[1fr_2fr] gap-2">
              <select className={inputClass} value={item.platform} onChange={(e) => update({ ...item, platform: e.target.value })}>
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input className={inputClass} placeholder="https://..." value={item.url} onChange={(e) => update({ ...item, url: e.target.value })} />
            </div>
          )}
        />
      </div>
    </div>
  )
}
