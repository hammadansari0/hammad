import ImageUploadField from './ImageUploadField'
import RepeatableList from './editors/RepeatableList'
import { inputClass, labelClass, textareaClass } from './editors/formStyles'

function Field({ field, value, onChange }) {
  const { type, label } = field

  if (type === 'bool') {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="accent-purple-500" />
        {label}
      </label>
    )
  }
  if (type === 'image') return <ImageUploadField label={label} value={value} onChange={onChange} />

  if (type === 'list') {
    return (
      <div>
        <p className={labelClass}>{label}</p>
        <RepeatableList
          items={value}
          onChange={onChange}
          newItem={() => structuredClone(field.newItem)}
          addLabel={field.addLabel}
          renderItem={(item, update) => <FieldForm fields={field.fields} value={item} onChange={update} />}
        />
      </div>
    )
  }

  let input
  if (type === 'select') {
    input = (
      <select className={inputClass} value={value || field.options[0][0]} onChange={(e) => onChange(e.target.value)}>
        {field.options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    )
  } else if (type === 'textarea' || type === 'lines') {
    // "lines" edits an array of strings; the server drops blank lines on save.
    input = (
      <textarea
        rows={field.rows ?? (type === 'lines' ? 5 : 3)}
        className={field.rows ? `${inputClass} resize-y leading-6` : textareaClass}
        value={type === 'lines' ? (value ?? []).join('\n') : value ?? ''}
        onChange={(e) => onChange(type === 'lines' ? e.target.value.split('\n') : e.target.value)}
      />
    )
  } else {
    input = <input className={inputClass} value={value ?? ''} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
  }

  return (
    <label className="block">
      <span className={`block ${labelClass}`}>{label}</span>
      {input}
      {field.max && (
        <span className={`block text-xs text-right ${(value?.length ?? 0) > field.max ? 'text-red-500' : 'text-gray-500'}`}>
          {value?.length ?? 0}/{field.max}
        </span>
      )}
    </label>
  )
}

export default function FieldForm({ fields, value, onChange }) {
  return (
    <div className="space-y-3">
      {fields
        .filter((f) => !f.when || f.when(value))
        .map((field) => (
          <Field
            key={field.key}
            field={field}
            value={value?.[field.key]}
            onChange={(next) => onChange({ ...value, [field.key]: next })}
          />
        ))}
    </div>
  )
}
