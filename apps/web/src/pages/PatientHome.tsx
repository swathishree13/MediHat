import {FormEvent, useState} from 'react'
import {Link, useNavigate} from 'react-router-dom'
import {MapPin, Phone, Search} from 'lucide-react'
import {useAuth} from '../auth/AuthContext'
import {useI18n} from '../i18n'
import {useLocationPref} from '../hooks/useLocation'
import {NotificationList} from './Notifications'
import {OrderList} from './Orders'

export default function PatientHome() {
  const {t} = useI18n(), {profile} = useAuth(), nav = useNavigate(), {loc, save, detect} = useLocationPref()
  const [q, setQ] = useState(''), [area, setArea] = useState(loc.label ?? ''), [denied, setDenied] = useState(false)
  const find = (e: FormEvent) => { e.preventDefault(); nav('/medicines?' + new URLSearchParams({q, ...(loc.label?{loc:loc.label}:{})}).toString()) }
  const where = loc.label ? loc.label : loc.lat != null ? `${t('loc.device')} (${loc.lat}, ${loc.lng})` : t('loc.none')
  return <div className="flex flex-col gap-10">
    <div><h1 className="text-3xl font-extrabold tracking-tight">{t('dash.welcome')}, {profile!.full_name}</h1>
      <form onSubmit={find} className="relative mt-5 max-w-2xl"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={20}/><input aria-label={t('dash.search')} className="input !py-4 pl-12 text-lg" placeholder={t('dash.search')} value={q} onChange={e => setQ(e.target.value)}/></form></div>
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <section className="rounded-2xl border border-line bg-surface p-6"><h2 className="flex items-center gap-2 font-bold"><MapPin size={18} className="text-primary"/>{t('loc.title')}</h2>
        <p className="mt-2 text-sm text-muted">{where}</p>{denied && <p role="alert" className="mt-2 text-sm text-danger">{t('loc.denied')}</p>}
        <button className="btn-outline mt-4 !py-2 text-sm" onClick={() => detect().then(() => setDenied(false)).catch(() => setDenied(true))}>{t('loc.use')}</button>
        <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); if (area.trim()) save({label: area.trim()}) }}>
          <input aria-label={t('loc.manual')} className="input" placeholder={t('loc.manual')} value={area} onChange={e => setArea(e.target.value)}/><button className="btn-primary">{t('loc.save')}</button></form></section>
      <section className="rounded-2xl bg-danger/10 p-6"><h2 className="font-bold">{t('dash.emergency')}</h2><p className="mt-1 text-sm text-muted">{t('dash.emergencyText')}</p>
        <a href="tel:112" className="btn mt-4 w-full bg-danger text-white hover:opacity-90"><Phone size={18}/>{t('sos.call')}</a></section></div>
    <section><div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-bold">{t('dash.recent')}</h2><Link to="/notifications" className="text-sm font-semibold text-primary">{t('dash.viewAll')}</Link></div><NotificationList limit={3}/></section>
    <section><div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-bold">{t('dash.orders')}</h2><Link to="/orders" className="text-sm font-semibold text-primary">View all</Link></div><OrderList limit={3}/></section></div>
}
