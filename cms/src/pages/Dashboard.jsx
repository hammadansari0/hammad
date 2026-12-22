import { useState } from 'react'
import { LayoutList, FileText, Search, FileDown, StickyNote, Mail, Inbox, Settings, LogOut, Menu, X, Sun, Moon, Eye } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { BreadcrumbProvider } from '../context/BreadcrumbContext'
import { useSessionState } from '../utils/usePersistentState'
import ContentPanel from '../components/ContentPanel'
import VisualEditor from '../components/VisualEditor'
import SeoPanel from '../components/SeoPanel'
import CvPanel from '../components/CvPanel'
import NotesPanel from '../components/NotesPanel'
import QuickNote from '../components/QuickNote'
import PublishButton from '../components/PublishButton'
import MailPanel from '../components/MailPanel'
import ContactPanel from '../components/ContactPanel'
import SettingsPanel from '../components/SettingsPanel'
import PreviewPanel from '../components/PreviewPanel'
import BreadcrumbBar from '../components/BreadcrumbBar'

const TABS = [
  { key: 'content', label: 'Content', icon: FileText },
  { key: 'pages', label: 'Pages', icon: LayoutList },
  { key: 'seo', label: 'SEO', icon: Search },
  { key: 'cv', label: 'CV', icon: FileDown },
  { key: 'notes', label: 'Notes', icon: StickyNote },
  { key: 'contact', label: 'Contact Form', icon: Inbox },
  { key: 'messages', label: 'Mail', icon: Mail },
  { key: 'settings', label: 'Settings', icon: Settings },
]

export default function Dashboard() {
  const { user, logout } = useAuth()
  const { isDarkMode, toggleDarkMode } = useTheme()
  const [tab, setTab] = useSessionState('cms:dashboard:tab', 'content')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const selectTab = (key) => {
    setTab(key)
    setMobileNavOpen(false)
  }

  return (
    <div className="h-screen overflow-hidden bg-white dark:bg-gray-950 text-gray-900 dark:text-white flex flex-col md:flex-row">
      {/* Mobile top bar */}
      <div className="md:hidden shrink-0 flex items-center justify-between p-4 border-b border-black/10 dark:border-white/10">
        <span className="font-semibold bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
          CMS
        </span>
        <div className="flex items-center gap-2">
          <button onClick={() => setPreviewOpen(true)} className="p-2 rounded-lg bg-black/5 dark:bg-white/5" title="Preview">
            <Eye size={16} />
          </button>
          <button onClick={toggleDarkMode} className="p-2 rounded-lg bg-black/5 dark:bg-white/5" title="Toggle theme">
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button onClick={() => setMobileNavOpen((v) => !v)} className="p-2 rounded-lg bg-black/5 dark:bg-white/5">
            {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Sidebar (desktop) / dropdown nav (mobile) */}
      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } md:block w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-black/10 dark:border-white/10 p-4 md:p-6 max-h-[70vh] md:max-h-none md:h-full overflow-y-auto scrollbar-hide`}
      >
        <div className="hidden md:flex items-start justify-between mb-8">
          <div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500 bg-clip-text text-transparent">
              CMS
            </span>
            <p className="text-xs text-gray-500 mt-1">{user?.username}</p>
          </div>
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
        <button
          onClick={() => setPreviewOpen(true)}
          className="hidden md:flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium mb-4 border border-purple-500/30 text-purple-500 dark:text-purple-300 hover:bg-purple-500/10 transition-colors"
        >
          <Eye size={16} />
          Preview site
        </button>
        <PublishButton />
        <nav className="space-y-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => selectTab(key)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors ${
                tab === key
                  ? 'bg-black/10 dark:bg-white/10 text-gray-900 dark:text-white'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-red-500 dark:text-red-400 hover:bg-red-500/10 mt-4"
          >
            <LogOut size={16} />
            Log out
          </button>
        </nav>
      </aside>

      <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        <BreadcrumbProvider>
          <BreadcrumbBar />
          <div className="flex-1 overflow-y-auto scrollbar-hide p-4 sm:p-6 md:p-10">
            {/* A tab remembered from the old CMS falls back to Content. */}
            {(tab === 'content' || tab === 'sections') && <ContentPanel />}
            {/* Full screen: Pages is the visual editor. */}
            {tab === 'pages' && <VisualEditor onClose={() => selectTab('content')} />}
            {tab === 'seo' && <SeoPanel />}
            {tab === 'cv' && <CvPanel />}
            {tab === 'notes' && <NotesPanel />}
            {tab === 'contact' && <ContactPanel />}
            {tab === 'messages' && <MailPanel />}
            {tab === 'settings' && <SettingsPanel />}
          </div>
        </BreadcrumbProvider>
      </main>

      {tab !== 'notes' && tab !== 'pages' && <QuickNote />}
      {previewOpen && <PreviewPanel onClose={() => setPreviewOpen(false)} />}
    </div>
  )
}
