import {useState} from 'react'
export type Loc = {label?: string; lat?: number; lng?: number}
export function useLocationPref() {
  const [loc, set] = useState<Loc>(() => JSON.parse(localStorage.getItem('mc_loc') || '{}'))
  const save = (l: Loc) => { localStorage.setItem('mc_loc', JSON.stringify(l)); set(l) }
  const detect = () => new Promise<void>((res, rej) => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(p => { save({lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4)}); res() }, rej, {timeout: 10000})
    : rej(new Error('unsupported')))
  return {loc, save, detect}
}
