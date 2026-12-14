import {NavLink, Outlet} from 'react-router-dom'
import {Bell, Building2, ClipboardList, FileText, Heart, LayoutDashboard, LifeBuoy, Package, Pill, Store, User, LucideIcon, ShieldCheck} from 'lucide-react'
import {useAuth, Role} from '../auth/AuthContext'
import {useI18n, Key} from '../i18n'
import {useNotifications} from '../hooks/useNotifications'

type Item = {to: string; k: Key; icon: LucideIcon; ready?: boolean}
const home = (r: Role): Item => ({to: '/' + r, k: 'dnav.dashboard', icon: LayoutDashboard, ready: true})
const tail: Item[] = [{to: '/notifications', k: 'dnav.notifications', icon: Bell, ready: true}, {to: '/profile', k: 'dnav.profile', icon: User, ready: true}]
const NAV = (r: Role): Item[] => { const m: Record<Role, Item[]> = {
  patient: [home(r), {to: '/medicines', k: 'dnav.medicines', icon: Pill, ready:true}, {to: '/pharmacies', k: 'dnav.pharmacies', icon: Store, ready:true}, {to: '/hospitals', k: 'dnav.hospitals', icon: Building2, ready:true},
    {to: '/prescriptions', k: 'dnav.prescriptions', icon: FileText}, {to: '/orders', k: 'dnav.orders', icon: ClipboardList, ready:true}, {to: '/favorites', k: 'dnav.favorites', icon: Heart, ready:true}, {to: '/emergency', k: 'dnav.emergency', icon: LifeBuoy, ready:true}, ...tail],
  pharmacy: [home(r), {to: '/inventory', k: 'dnav.inventory', icon: Package}, {to: '/orders', k: 'dnav.orders', icon: ClipboardList}, ...tail],
  hospital: [home(r), ...tail], admin: [home(r), {to:'/admin',k:'dnav.admin',icon:ShieldCheck,ready:true}, ...tail]}; return m[r] }

export default function DashboardLayout() {
  const {profile} = useAuth(), {t} = useI18n(), {unread} = useNotifications()
  const base = 'flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition'
  return <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 lg:flex-row lg:gap-8">
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto py-3 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:py-8">
      {NAV(profile!.role).map(({to, k, icon: I, ready}) => ready
        ? <NavLink key={to} to={to} end className={({isActive}) => `${base} ${isActive ? 'bg-primary text-primary-ink' : 'text-muted hover:bg-line/50 hover:text-ink'}`}>
            <I size={18}/><span className="flex-1">{t(k)}</span>{to === '/notifications' && unread > 0 && <span className="rounded-full bg-danger px-2 text-xs font-bold text-white" aria-label={`${unread} unread`}>{unread}</span>}</NavLink>
        : <span key={to} aria-disabled="true" className={`${base} cursor-not-allowed text-muted/60`}><I size={18}/><span className="flex-1">{t(k)}</span><span className="rounded-full border border-line px-2 text-xs">{t('dnav.soon')}</span></span>)}
    </nav>
    <div className="min-w-0 flex-1 py-6 lg:py-8"><Outlet/></div></div>
}
