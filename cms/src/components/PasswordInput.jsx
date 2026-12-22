import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

// A password field with a show/hide button. `className` styles the input.
export default function PasswordInput({ className = '', ...props }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <div className="relative">
      <input {...props} type={visible ? 'text' : 'password'} className={`${className} pr-11`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
      >
        <Icon size={18} />
      </button>
    </div>
  )
}
