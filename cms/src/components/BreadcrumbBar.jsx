import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { useBreadcrumbs } from '../context/BreadcrumbContext'

export default function BreadcrumbBar() {
  const { crumbs } = useBreadcrumbs()
  if (!crumbs?.length) return null

  return (
    <div className="shrink-0 px-4 sm:px-6 md:px-10 pt-4 sm:pt-6 md:pt-8 pb-3 bg-white dark:bg-gray-950 border-b border-black/10 dark:border-white/10 overflow-hidden">
      <div className="flex items-baseline gap-1.5 flex-wrap">
        <AnimatePresence initial={false}>
          {crumbs.map((c, i) => {
            const isLast = i === crumbs.length - 1
            return (
              <motion.div
                key={c.label}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ layout: { duration: 0.32, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.22 } }}
                className="flex items-baseline gap-1.5"
              >
                {i > 0 && <ChevronRight size={isLast ? 14 : 11} className="text-gray-400 shrink-0 self-center" />}
                {isLast ? (
                  <h1 className="text-lg font-semibold text-gray-900 dark:text-white truncate">{c.label}</h1>
                ) : c.onClick ? (
                  <button
                    onClick={c.onClick}
                    className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    {c.label}
                  </button>
                ) : (
                  <span className="text-xs text-gray-500 dark:text-gray-400">{c.label}</span>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
