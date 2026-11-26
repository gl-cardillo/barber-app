import { Link } from 'react-router-dom'

export type Tab = { to: string; label: string; active: boolean }

export function TabNav({ tabs, maxWidth }: { tabs: Tab[]; maxWidth: string }) {
  return (
    <nav className="border-b border-neutral-200 bg-white">
      <div className={`mx-auto flex px-4 ${maxWidth}`}>
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={tab.active ? 'page' : undefined}
            className={`-mb-px flex-1 border-b-2 py-3 text-center text-sm font-medium ${
              tab.active
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
