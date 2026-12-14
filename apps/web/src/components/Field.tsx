import {forwardRef, InputHTMLAttributes, ReactNode} from 'react'
type P = InputHTMLAttributes<HTMLInputElement> & {label: string; error?: string; hint?: ReactNode}
const Field = forwardRef<HTMLInputElement, P>(({label, error, hint, id, ...rest}, ref) => {
  const i = id || rest.name
  return <div><label htmlFor={i} className="mb-1.5 block text-sm font-semibold">{label}</label>
    <input id={i} ref={ref} className="input" aria-invalid={!!error} aria-describedby={error ? i + '-e' : undefined} {...rest}/>
    {error && <p id={i + '-e'} role="alert" className="mt-1 text-sm text-danger">{error}</p>}{hint}</div>
})
export default Field
export const Notice = ({tone = 'info', children}: {tone?: 'info' | 'ok' | 'error'; children: ReactNode}) =>
  <p role={tone === 'error' ? 'alert' : 'status'} className={'rounded-xl border px-4 py-3 text-sm ' + (tone === 'error' ? 'border-danger/40 bg-danger/10 text-danger' : tone === 'ok' ? 'border-emerald/40 bg-emerald/10' : 'border-line bg-surface text-muted')}>{children}</p>
export const AuthCard = ({title, children}: {title: string; children: ReactNode}) =>
  <div className="mx-auto max-w-md px-4 py-14"><h1 className="mb-6 text-3xl font-extrabold tracking-tight">{title}</h1><div className="flex flex-col gap-4">{children}</div></div>
