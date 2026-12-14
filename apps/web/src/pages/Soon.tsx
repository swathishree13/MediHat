import {Link, useLocation} from 'react-router-dom'
import {useI18n} from '../i18n'
export default function Soon() {
  const {t} = useI18n(), p = useLocation().pathname.slice(1) || 'page'
  return <div className="mx-auto max-w-xl px-4 py-28 text-center"><p className="font-semibold capitalize text-primary">{p}</p><h1 className="mt-2 text-3xl font-bold">{t('soon.title')}</h1><p className="mt-3 text-muted">{t('soon.text')}</p><Link to="/" className="btn-primary mt-8">{t('soon.back')}</Link></div>
}
