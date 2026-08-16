import RepeatableList from './RepeatableList'
import { inputClass, textareaClass, labelClass } from './formStyles'

export default function AboutEditor({ content, onChange }) {
  const set = (key, value) => onChange({ ...content, [key]: value })

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Heading</label>
        <input className={inputClass} value={content.heading || ''} onChange={(e) => set('heading', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Subheading</label>
        <input className={inputClass} value={content.subheading || ''} onChange={(e) => set('subheading', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Bio</label>
        <textarea rows={4} className={textareaClass} value={content.bio || ''} onChange={(e) => set('bio', e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>Skill groups</label>
        <RepeatableList
          items={content.skillGroups}
          onChange={(items) => set('skillGroups', items)}
          newItem={() => ({ label: 'New Group', skills: [] })}
          addLabel="Add skill group"
          renderItem={(group, updateGroup) => (
            <div className="space-y-2">
              <input
                className={inputClass}
                value={group.label}
                onChange={(e) => updateGroup({ ...group, label: e.target.value })}
                placeholder="Group label"
              />
              <RepeatableList
                items={group.skills}
                onChange={(skills) => updateGroup({ ...group, skills })}
                newItem={() => ''}
                addLabel="Add skill"
                renderItem={(skill, updateSkill) => (
                  <input
                    className={inputClass}
                    value={skill}
                    onChange={(e) => updateSkill(e.target.value)}
                    placeholder="Skill name"
                  />
                )}
              />
            </div>
          )}
        />
      </div>
    </div>
  )
}
