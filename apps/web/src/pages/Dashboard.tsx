import {Navigate} from 'react-router-dom'
import {roleHome, useAuth} from '../auth/AuthContext'
import {Spinner} from '../auth/Protected'
import {useI18n} from '../i18n'

export const AppRedirect = () => { const {profile, loading} = useAuth(); return loading || !profile ? <Spinner/> : <Navigate to={roleHome(profile.role)} replace/> }

export default function RoleHome() {
  const {t} = useI18n(), {profile} = useAuth(), r = profile!.role
  return <div className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-3xl font-extrabold tracking-tight">{t('dash.welcome')}, {profile!.full_name || ''}</h1>
    <p className="mt-1 font-semibold capitalize text-primary">{r}</p><p className="mt-6 max-w-xl text-muted">{t(('dash.next.' + r) as any)}</p></div>
}
