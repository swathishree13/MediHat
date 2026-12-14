import {useState} from 'react'
import {useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {supabase} from '../lib/supabase'
import {useAuth} from '../auth/AuthContext'
import {useI18n, Lang} from '../i18n'
import Field, {AuthCard, Notice} from '../components/Field'

const schema = z.object({full_name: z.string().min(2, 'Enter your name'), phone: z.string().regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number').or(z.literal('')), language: z.enum(['en', 'ta'])})
export default function Profile() {
  const {t, setLang} = useI18n(), {profile, user, refresh} = useAuth(), [msg, setMsg] = useState(''), [err, setErr] = useState('')
  const f = useForm<z.infer<typeof schema>>({resolver: zodResolver(schema), defaultValues: {full_name: profile!.full_name ?? '', phone: profile!.phone ?? '', language: profile!.language === 'ta' ? 'ta' : 'en'}})
  const e = f.formState.errors
  return <AuthCard title={t('profile.title')}>{msg && <Notice tone="ok">{msg}</Notice>}{err && <Notice tone="error">{err}</Notice>}
    <p className="text-sm text-muted">{user!.email}</p>
    <form className="flex flex-col gap-4" noValidate onSubmit={f.handleSubmit(async v => {
      setMsg(''); setErr(''); const {error} = await supabase!.from('profiles').update({full_name: v.full_name, phone: v.phone || null, language: v.language}).eq('id', user!.id)
      if (error) return setErr(error.message); setLang(v.language as Lang); await refresh(); setMsg(t('profile.saved')) })}>
      <Field label={t('auth.name')} error={e.full_name?.message} {...f.register('full_name')}/>
      <Field label={t('profile.phone')} type="tel" inputMode="tel" error={e.phone?.message} {...f.register('phone')}/>
      <div><label htmlFor="language" className="mb-1.5 block text-sm font-semibold">{t('profile.language')}</label><select id="language" className="input" {...f.register('language')}><option value="en">English</option><option value="ta">தமிழ்</option></select></div>
      <button className="btn-primary" disabled={f.formState.isSubmitting}>{t('profile.save')}</button></form></AuthCard>
}
