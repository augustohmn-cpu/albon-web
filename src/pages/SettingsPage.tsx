import { ChevronRight, Users } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

const ITEMS: { to: string; icon: ReactNode; title: string; description: string }[] = [
  {
    to: '/users',
    icon: <Users />,
    title: 'Usuários',
    description: 'Cadastre quem usa o ALBON neste atelier e o perfil de cada um.',
  },
]

/** Atelier admin settings that are rarely used, kept out of the main menu. */
export function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Ajustes" description="Configurações usadas de vez em quando." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="bg-card hover:border-brand/50 group flex items-center gap-4 rounded-xl border p-4 transition-colors [&_svg]:size-5"
            >
              <span className="bg-brand/12 text-brand-text flex size-10 shrink-0 items-center justify-center rounded-lg">
                {item.icon}
              </span>
              <span className="flex-1">
                <span className="block font-medium">{item.title}</span>
                <span className="text-muted-foreground block text-sm">{item.description}</span>
              </span>
              <ChevronRight className="text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
