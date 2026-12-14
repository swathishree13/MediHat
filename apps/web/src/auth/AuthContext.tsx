import {createContext, useContext, useEffect, useState, useCallback, ReactNode} from 'react'
import type {User} from '@supabase/supabase-js'
import {supabase} from '../lib/supabase'

export type Role = 'patient' | 'pharmacy' | 'hospital' | 'admin'
export type Profile = {id: string; role: Role; full_name: string | null; phone: string | null; language: string; status: string}
type Ctx = {user: User | null; profile: Profile | null; loading: boolean; configured: boolean; signOut: () => Promise<void>; refresh: () => Promise<void>}
const AuthCtx = createContext<Ctx>(null!)
export const roleHome = (r: Role) => '/' + r

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<User | null>(null), [profile, setProfile] = useState<Profile | null>(null)
  const [booting, setBooting] = useState(!!supabase), [loadingProfile, setLP] = useState(false)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({data}) => { setUser(data.session?.user ?? null); setBooting(false) })
    const {data} = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  const load = useCallback(async () => {
    if (!supabase || !user) { setProfile(null); return }
    setLP(true)
    const {data} = await supabase.from('profiles').select('id,role,full_name,phone,language,status').eq('id', user.id).single()
    setProfile((data as Profile) ?? null); setLP(false)
  }, [user?.id])
  useEffect(() => { load() }, [load])
  const signOut = async () => { await supabase?.auth.signOut(); setProfile(null) }
  return <AuthCtx.Provider value={{user, profile, loading: booting || loadingProfile, configured: !!supabase, signOut, refresh: load}}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)
