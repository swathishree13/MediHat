import {FormEvent, useState} from 'react'
import {Link, useNavigate} from 'react-router-dom'
import {MapPin, Pill, Phone, Search, Building2, Store} from 'lucide-react'
import {useI18n} from '../i18n'

export default function Home() {
  const {t} = useI18n(), nav = useNavigate(), [q, setQ] = useState(''), [loc, setLoc] = useState('')
  const go = (e: FormEvent) => { e.preventDefault(); nav('/medicines?' + new URLSearchParams({q, ...(loc.trim()?{loc:loc.trim()}:{})}).toString()) }
  const steps = [[Search, 'how.1t', 'how.1d'], [Pill, 'how.2t', 'how.2d'], [MapPin, 'how.3t', 'how.3d']] as const
  return <>
    <section className="relative overflow-hidden">
      <svg className="pointer-events-none absolute -right-24 top-0 hidden h-[560px] w-[560px] text-primary/10 md:block" viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-hidden="true">
        {[60, 110, 160, 210].map(r => <circle key={r} cx="200" cy="200" r={r} strokeWidth="1.5"/>)}<circle cx="200" cy="200" r="10" fill="currentColor"/><path d="M200 40v320M40 200h320" strokeDasharray="4 8"/></svg>
      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 md:pt-24">
        <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight md:text-6xl">{t('hero.title')}</h1>
        <p className="mt-5 max-w-xl text-lg text-muted">{t('hero.text')}</p>
        <form onSubmit={go} className="mt-9 grid max-w-3xl gap-3 rounded-2xl border border-line bg-surface p-3 shadow-sm md:grid-cols-[1.2fr_1fr_auto]">
          <label className="relative"><span className="sr-only">{t('hero.medicine')}</span><Pill size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"/><input className="input pl-11" placeholder={t('hero.medicine')} value={q} onChange={e => setQ(e.target.value)}/></label>
          <label className="relative"><span className="sr-only">{t('hero.location')}</span><MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"/><input className="input pl-11" placeholder={t('hero.location')} value={loc} onChange={e => setLoc(e.target.value)}/></label>
          <button className="btn-primary">{t('hero.findMed')}</button></form>
        <Link to="/hospitals" className="btn-outline mt-4">{t('hero.findHosp')}</Link>
      </div></section>

    <section className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-2xl font-bold md:text-3xl">{t('how.title')}</h2>
      <div className="mt-8 grid gap-8 md:grid-cols-3">{steps.map(([I, a, b]) => <div key={a}><I className="mb-4 text-primary" size={28}/><h3 className="text-lg font-bold">{t(a)}</h3><p className="mt-1 text-muted">{t(b)}</p></div>)}</div></section>

    <section className="bg-danger/10"><div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 md:flex-row md:items-center md:justify-between">
      <div className="max-w-2xl"><h2 className="text-2xl font-bold">{t('sos.title')}</h2><p className="mt-2 text-muted">{t('sos.text')}</p></div>
      <a href="tel:112" className="btn bg-danger px-7 py-4 text-lg text-white hover:opacity-90"><Phone/>{t('sos.call')}</a></div></section>

    <section className="mx-auto max-w-6xl px-4 py-16"><h2 className="text-2xl font-bold md:text-3xl">{t('join.title')}</h2>
      <div className="mt-8 grid gap-6 md:grid-cols-2">{[[Store, 'join.pharm', 'join.pharmD', 'join.pharmC', '/register?role=pharmacy'], [Building2, 'join.hosp', 'join.hospD', 'join.hospC', '/register?role=hospital']].map(([I, a, b, c, to]: any) =>
        <div key={a} className="rounded-2xl border border-line bg-surface p-7"><I className="text-primary" size={28}/><h3 className="mt-4 text-xl font-bold">{t(a)}</h3><p className="mt-2 text-muted">{t(b)}</p><Link to={to} className="btn-outline mt-6">{t(c)}</Link></div>)}</div></section>
  </>
}
