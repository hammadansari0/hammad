import RepeatableList from './RepeatableList'
import ImageUploadField from '../ImageUploadField'
import { inputClass, textareaClass, labelClass } from './formStyles'

const PLATFORMS = ['github', 'linkedin', 'mail', 'whatsapp', 'instagram']

export default function HomeEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Typed greeting</label>
        <input className={inputClass} value={content.greetingTyped || ''} onChange={(e) => set('greetingTyped', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Name</label>
        <input className={inputClass} value={content.name || ''} onChange={(e) => set('name', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Tagline</label>
        <textarea rows={3} className={textareaClass} value={content.tagline || ''} onChange={(e) => set('tagline', e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>CTA label</label>
          <input className={inputClass} value={content.ctaLabel || ''} onChange={(e) => set('ctaLabel', e.target.value)} />
        </div>
        <div>
          <label className={labelClass}>CTA scroll target (section key)</label>
          <input className={inputClass} value={content.ctaScrollTarget || ''} onChange={(e) => set('ctaScrollTarget', e.target.value)} />
        </div>
      </div>
      <ImageUploadField label="Profile image" value={content.profileImage} onChange={(url) => set('profileImage', url)} />
      <ImageUploadField label="Background image" value={content.backgroundImage} onChange={(url) => set('backgroundImage', url)} />
      <div>
        <label className={labelClass}>Social links</label>
        <RepeatableList
          items={content.socialLinks}
          onChange={(items) => set('socialLinks', items)}
          newItem={() => ({ platform: 'github', url: '' })}
          addLabel="Add social link"
          renderItem={(item, update) => (
            <div className="grid grid-cols-[1fr_2fr] gap-2">
              <select
                className={inputClass}
                value={item.platform}
                onChange={(e) => update({ ...item, platform: e.target.value })}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                className={inputClass}
                placeholder="https://..."
                value={item.url}
                onChange={(e) => update({ ...item, url: e.target.value })}
              />
            </div>
          )}
        />
      </div>
    </div>
  )
}
