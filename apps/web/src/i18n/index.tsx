import {createContext, useContext, useState, ReactNode} from 'react'
import en from './en'
import ta from './ta'
const dicts = {en, ta}
export type Lang = keyof typeof dicts
export type Key = keyof typeof en
const Ctx = createContext<{lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string}>(null!)
export function I18nProvider({children}: {children: ReactNode}) {
  const [lang, set] = useState<Lang>((localStorage.getItem('mc_lang') as Lang) || 'en')
  const setLang = (l: Lang) => { localStorage.setItem('mc_lang', l); document.documentElement.lang = l; set(l) }
  return <Ctx.Provider value={{lang, setLang, t: k => dicts[lang][k] ?? en[k]}}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
