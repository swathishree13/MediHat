import {useEffect} from 'react'
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {supabase} from '../lib/supabase'
import {useAuth} from '../auth/AuthContext'

export type Notif = {id: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string}
export function useNotifications() {
  const {user} = useAuth(), qc = useQueryClient(), key = ['notifications', user?.id]
  const q = useQuery({queryKey: key, enabled: !!supabase && !!user, queryFn: async () => {
    const {data, error} = await supabase!.from('notifications').select('id,title,body,link,read_at,created_at').order('created_at', {ascending: false}).limit(50)
    if (error) throw error; return data as Notif[] }})
  useEffect(() => {
    if (!supabase || !user) return
    const ch = supabase.channel('notif-' + user.id).on('postgres_changes', {event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}`}, () => qc.invalidateQueries({queryKey: ['notifications']})).subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [user?.id])
  const markRead = useMutation({mutationFn: async (ids?: string[]) => {
    let r = supabase!.from('notifications').update({read_at: new Date().toISOString()}).is('read_at', null)
    if (ids) r = r.in('id', ids); const {error} = await r; if (error) throw error },
    onSuccess: () => qc.invalidateQueries({queryKey: ['notifications']})})
  return {...q, unread: q.data?.filter(n => !n.read_at).length ?? 0, markRead}
}
