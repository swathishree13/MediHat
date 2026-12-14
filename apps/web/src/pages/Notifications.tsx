import {Link} from 'react-router-dom'
import {BellOff} from 'lucide-react'
import {useNotifications} from '../hooks/useNotifications'
import {useI18n} from '../i18n'
import {Notice} from '../components/Field'

export const Skeleton = ({rows = 3}: {rows?: number}) => <div className="flex flex-col gap-3" aria-busy="true">{Array.from({length: rows}, (_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-line/60"/>)}</div>
export const EmptyState = ({icon, title, text}: {icon: React.ReactNode; title: string; text: string}) =>
  <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line py-14 text-center"><div className="text-primary">{icon}</div><p className="font-bold">{title}</p><p className="max-w-xs text-sm text-muted">{text}</p></div>

export function NotificationList({limit}: {limit?: number}) {
  const {t} = useI18n(), {data, isLoading, isError, markRead} = useNotifications()
  if (isLoading) return <Skeleton/>
  if (isError) return <Notice tone="error">{t('notif.error')}</Notice>
  const rows = (data ?? []).slice(0, limit)
  if (!rows.length) return <EmptyState icon={<BellOff size={32}/>} title={t('notif.empty')} text={t('notif.emptyText')}/>
  return <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">{rows.map(n => <li key={n.id} className="flex items-start gap-3 p-4">
    <span className={'mt-2 h-2 w-2 shrink-0 rounded-full ' + (n.read_at ? 'bg-transparent' : 'bg-primary')} aria-hidden="true"/>
    <div className="min-w-0 flex-1"><p className={n.read_at ? 'text-muted' : 'font-semibold'}>{n.title}</p>{n.body && <p className="text-sm text-muted">{n.body}</p>}
      <p className="mt-1 text-xs text-muted">{new Date(n.created_at).toLocaleString()}</p></div>
    {n.link && <Link to={n.link} onClick={() => !n.read_at && markRead.mutate([n.id])} className="text-sm font-semibold text-primary">Open</Link>}
    {!n.read_at && <button className="text-sm text-muted underline" onClick={() => markRead.mutate([n.id])}>Read</button>}</li>)}</ul>
}
export default function Notifications() {
  const {t} = useI18n(), {unread, markRead} = useNotifications()
  return <><div className="mb-6 flex items-center justify-between gap-4"><h1 className="text-3xl font-extrabold tracking-tight">{t('notif.title')}</h1>
    {unread > 0 && <button className="btn-outline !py-2 text-sm" onClick={() => markRead.mutate(undefined)}>{t('notif.markAll')}</button>}</div><NotificationList/></>
}
