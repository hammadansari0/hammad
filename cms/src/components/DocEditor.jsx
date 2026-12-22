import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import api from '../api/client'
import FieldForm from './FieldForm'
import { DOCS } from '../content/fields'
import CardList from './CardList'

export default function DocEditor({ docKey }) {
  const [doc, setDoc] = useState(null) // { data, hasDraft }
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null) // the card being edited

  useEffect(() => {
    api
      .get('/content')
      .then((res) => setDoc(res.data[docKey]))
      .catch(() => setError('Failed to load content.'))
  }, [docKey])

  // Warn before a reload or tab close throws away typing.
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const run = async (request) => {
    setBusy(true)
    setError('')
    try {
      const res = await request()
      setDoc(res.data)
      setDirty(false)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  if (!doc) {
    return error ? <p className="text-sm text-red-500">{error}</p> : <Loader2 size={24} className="animate-spin text-purple-400 mx-auto" />
  }

  // A page that is just one list is shown as cards.
  const { fields } = DOCS[docKey]
  const list = docKey !== 'pages' && fields.length === 1 && fields[0].type === 'list' ? fields[0] : null
  const edit = (data) => {
    setDoc({ ...doc, data })
    setDirty(true)
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        run(() => api.put(`/content/${docKey}`, { data: doc.data }))
      }}
    >
      {list ? (
        <CardList docKey={docKey} field={list} items={doc.data[list.key]} onChange={(items) => edit({ ...doc.data, [list.key]: items })} open={open} onOpen={setOpen} unpublished={dirty || doc.hasDraft} />
      ) : (
        <FieldForm fields={DOCS[docKey].fields} value={doc.data} onChange={edit} />
      )}

      <div className="sticky -bottom-4 sm:-bottom-6 md:-bottom-10 flex flex-wrap items-center gap-3 py-3 bg-white dark:bg-gray-950">
        <button type="submit" disabled={busy || !dirty} className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 text-white text-sm font-medium disabled:opacity-50">
          {busy && <Loader2 size={14} className="animate-spin" />}
          Save draft
        </button>
        {doc.hasDraft && (
          <button type="button" disabled={busy} onClick={() => run(() => api.post(`/content/${docKey}/discard`))} className="px-4 py-2.5 rounded-full text-sm bg-black/5 dark:bg-white/10">
            Discard draft
          </button>
        )}
        <span role="status" className="text-xs text-gray-500">
          {dirty ? 'Unsaved changes' : doc.hasDraft ? 'Draft saved, not yet published' : 'Matches the live site'}
        </span>
        {error && <span role="alert" className="text-sm text-red-500">{error}</span>}
      </div>
    </form>
  )
}
