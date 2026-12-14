import {useState} from 'react'
import {Link, Navigate, useLocation, useNavigate, useSearchParams} from 'react-router-dom'
import {useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {supabase} from '../lib/supabase'
import {roleHome, useAuth} from '../auth/AuthContext'
import {useI18n} from '../i18n'
import Field, {AuthCard, Notice} from '../components/Field'

const NoConfig = () => { const {t} = useI18n(); return <Notice tone="error">{t('auth.notConfigured')}</Notice> }

export function Login() {
  const {t} = useI18n(), {profile, configured} = useAuth(), nav = useNavigate(), loc = useLocation(), [sp] = useSearchParams()
  const [err, setErr] = useState('')
  const f = useForm({resolver: zodResolver(z.object({email: z.string().email(), password: z.string().min(1)}))})
  if (profile) return <Navigate to={(loc.state as any)?.from || roleHome(profile.role)} replace/>
  const submit = f.handleSubmit(async v => {
    setErr(''); const {error} = await supabase!.auth.signInWithPassword(v as {email: string; password: string})
    if (error) setErr(error.message); else nav((loc.state as any)?.from || '/app', {replace: true})
  })
  return <AuthCard title={t('auth.loginTitle')}>
    {!configured && <NoConfig/>}{sp.get('verified') && <Notice tone="ok">{t('auth.verified')}</Notice>}{err && <Notice tone="error">{err}</Notice>}
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field label={t('auth.email')} type="email" autoComplete="email" error={f.formState.errors.email && 'Enter a valid email'} {...f.register('email')}/>
      <Field label={t('auth.password')} type="password" autoComplete="current-password" error={f.formState.errors.password && 'Enter your password'} {...f.register('password')}/>
      <button className="btn-primary" disabled={!configured || f.formState.isSubmitting}>{t('auth.submitLogin')}</button></form>
    <Link to="/forgot" className="text-sm font-semibold text-primary">{t('auth.forgot')}</Link>
    <Link to="/register" className="text-sm font-semibold text-primary">{t('auth.noAccount')}</Link></AuthCard>
}

const reg = z.object({full_name: z.string().min(2, 'Enter your name'), email: z.string().email('Enter a valid email'), password: z.string().min(8, 'Use at least 8 characters'),
  role: z.enum(['patient', 'pharmacy', 'hospital']), consent: z.literal(true, {errorMap: () => ({message: 'Consent is required'})})})
export function Register() {
  const {t} = useI18n(), {configured} = useAuth(), nav = useNavigate(), [sp] = useSearchParams(), [err, setErr] = useState(''), [sent, setSent] = useState(''), [note, setNote] = useState('')
  const r = sp.get('role'), f = useForm<z.infer<typeof reg>>({resolver: zodResolver(reg), defaultValues: {role: r === 'pharmacy' || r === 'hospital' ? r : 'patient'}})
  const e = f.formState.errors
  const submit = f.handleSubmit(async v => {
    setErr(''); const {data, error} = await supabase!.auth.signUp({email: v.email, password: v.password,
      options: {emailRedirectTo: location.origin + '/login?verified=1', data: {full_name: v.full_name, role: v.role, consent_at: new Date().toISOString()}}})
    if (error) return setErr(error.message)
    if (data.session) nav('/app', {replace: true}); else setSent(v.email)
  })
  if (sent) return <AuthCard title={t('auth.checkTitle')}><p className="text-muted">{t('auth.checkText')}</p>{note && <Notice tone="ok">{note}</Notice>}
    <button className="btn-outline" onClick={async () => { const {error} = await supabase!.auth.resend({type: 'signup', email: sent}); setNote(error ? error.message : t('auth.resent')) }}>{t('auth.resend')}</button></AuthCard>
  return <AuthCard title={t('auth.registerTitle')}>
    {!configured && <NoConfig/>}{err && <Notice tone="error">{err}</Notice>}
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div><label htmlFor="role" className="mb-1.5 block text-sm font-semibold">{t('auth.role')}</label>
        <select id="role" className="input" {...f.register('role')}>{(['patient', 'pharmacy', 'hospital'] as const).map(x => <option key={x} value={x}>{t(('auth.role.' + x) as any)}</option>)}</select></div>
      <Field label={t('auth.name')} autoComplete="name" error={e.full_name?.message} {...f.register('full_name')}/>
      <Field label={t('auth.email')} type="email" autoComplete="email" error={e.email?.message} {...f.register('email')}/>
      <Field label={t('auth.password')} type="password" autoComplete="new-password" error={e.password?.message} {...f.register('password')}/>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" {...f.register('consent')}/><span>{t('auth.consent')}{e.consent && <span role="alert" className="block text-danger">{e.consent.message}</span>}</span></label>
      <button className="btn-primary" disabled={!configured || f.formState.isSubmitting}>{t('auth.submitRegister')}</button></form>
    <Link to="/login" className="text-sm font-semibold text-primary">{t('auth.haveAccount')}</Link></AuthCard>
}

export function Forgot() {
  const {t} = useI18n(), {configured} = useAuth(), [done, setDone] = useState(false), f = useForm({resolver: zodResolver(z.object({email: z.string().email('Enter a valid email')}))})
  return <AuthCard title={t('forgot.title')}>{!configured && <NoConfig/>}{done && <Notice tone="ok">{t('forgot.sent')}</Notice>}
    <form className="flex flex-col gap-4" noValidate onSubmit={f.handleSubmit(async v => { await supabase!.auth.resetPasswordForEmail((v as any).email, {redirectTo: location.origin + '/reset-password'}); setDone(true) })}>
      <Field label={t('auth.email')} type="email" error={f.formState.errors.email?.message as string} {...f.register('email')}/><button className="btn-primary" disabled={!configured}>{t('forgot.send')}</button></form></AuthCard>
}

export function ResetPassword() {
  const {t} = useI18n(), {configured} = useAuth(), [done, setDone] = useState(false), [err, setErr] = useState(''), f = useForm({resolver: zodResolver(z.object({password: z.string().min(8, 'Use at least 8 characters')}))})
  return <AuthCard title={t('reset.title')}>{!configured && <NoConfig/>}{done && <Notice tone="ok">{t('reset.done')}</Notice>}{err && <Notice tone="error">{err}</Notice>}
    <form className="flex flex-col gap-4" noValidate onSubmit={f.handleSubmit(async v => { const {error} = await supabase!.auth.updateUser({password: (v as any).password}); error ? setErr(error.message) : setDone(true) })}>
      <Field label={t('auth.password')} type="password" autoComplete="new-password" error={f.formState.errors.password?.message as string} {...f.register('password')}/><button className="btn-primary" disabled={!configured}>{t('reset.save')}</button></form>
    {done && <Link to="/login" className="btn-outline">{t('auth.submitLogin')}</Link>}</AuthCard>
}
