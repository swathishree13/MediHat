import {ReactNode} from 'react'
import {Navigate, useLocation} from 'react-router-dom'
import {Role, roleHome, useAuth} from './AuthContext'
import {useI18n} from '../i18n'

export const Spinner = () => <div className="grid place-items-center py-32" role="status" aria-label="Loading"><div className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-primary"/></div>

export default function Protected({roles, children}: {roles?: Role[]; children: ReactNode}) {
  const {user, profile, loading} = useAuth(), loc = useLocation(), {t} = useI18n()
  if (loading) return <Spinner/>
  if (!user) return <Navigate to="/login" state={{from: loc.pathname}} replace/>
  if (!profile) return <Spinner/>
  if (profile.status === 'suspended') return <p className="mx-auto max-w-md py-32 text-center">{t('dash.suspended')}</p>
  if (roles && !roles.includes(profile.role)) return <Navigate to={roleHome(profile.role)} replace/>
  return <>{children}</>
}
