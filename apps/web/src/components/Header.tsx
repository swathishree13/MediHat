import {useState} from 'react'
import {Link, NavLink} from 'react-router-dom'
import {Menu, Moon, Sun, X} from 'lucide-react'
import {useI18n, Key, Lang} from '../i18n'
import {roleHome, useAuth} from '../auth/AuthContext'

export function Logo() {
  return <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10" className="fill-primary"/><path d="M6 19.5c.5-1.2 1.9-2 3.7-2H22c1.8 0 3.2.8 3.7 2L27 23H5l1-3.5ZM10 16c.4-4.5 2.5-7 6-7s5.6 2.5 6 7M9 25h14" fill="none" stroke="rgb(var(--bg))" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg><span>Medi Hat</span></Link>
}
const links: [string, Key][] = [['/', 'nav.home'], ['/medicines', 'nav.medicines'], ['/pharmacies', 'nav.pharmacies'], ['/hospitals', 'nav.hospitals'], ['/emergency', 'nav.emergency'], ['/about', 'nav.about']]

export default function Header() {
  const {t, lang, setLang} = useI18n(), [open, setOpen] = useState(false), {profile, signOut} = useAuth()
  const [dark, setDark] = useState(() => { const d = localStorage.getItem('mc_theme') === 'dark'; document.documentElement.classList.toggle('dark', d); return d })
  const toggle = () => { const d = !dark; setDark(d); localStorage.setItem('mc_theme', d ? 'dark' : 'light'); document.documentElement.classList.toggle('dark', d) }
  const cls = ({isActive}: {isActive: boolean}) => 'rounded-lg px-3 py-2 text-sm font-medium transition ' + (isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:text-ink')
  return <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
    <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
      <Logo/>
      <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">{links.map(([to, k]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{t(k)}</NavLink>)}</nav>
      <div className="ml-auto flex items-center gap-2">
        <select aria-label="Language" value={lang} onChange={e => setLang(e.target.value as Lang)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm"><option value="en">English</option><option value="ta">தமிழ்</option></select>
        <button onClick={toggle} className="rounded-lg p-2 hover:bg-line/50" aria-label="Toggle dark mode">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
        {profile ? <>
          <Link to={roleHome(profile.role)} className="hidden px-3 py-2 text-sm font-semibold sm:block">{t('nav.dashboard')}</Link>
          <Link to="/profile" className="hidden px-3 py-2 text-sm font-semibold sm:block">{t('nav.profile')}</Link>
          <button onClick={signOut} className="btn-outline hidden !py-2 text-sm sm:inline-flex">{t('nav.logout')}</button></> : <>
          <Link to="/login" className="hidden px-3 py-2 text-sm font-semibold sm:block">{t('nav.login')}</Link>
          <Link to="/register" className="btn-primary hidden !py-2 text-sm sm:inline-flex">{t('nav.start')}</Link></>}
        <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X/> : <Menu/>}</button>
      </div>
    </div>
    {open && <nav className="flex flex-col gap-1 border-t border-line p-3 lg:hidden" onClick={() => setOpen(false)}>
      {links.map(([to, k]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{t(k)}</NavLink>)}
      {profile ? <><Link to={roleHome(profile.role)} className="px-3 py-2 text-sm font-semibold">{t('nav.dashboard')}</Link><Link to="/profile" className="px-3 py-2 text-sm font-semibold">{t('nav.profile')}</Link><button onClick={signOut} className="btn-outline">{t('nav.logout')}</button></> : <><Link to="/login" className="px-3 py-2 text-sm font-semibold">{t('nav.login')}</Link><Link to="/register" className="btn-primary">{t('nav.start')}</Link></>}</nav>}
  </header>
}
