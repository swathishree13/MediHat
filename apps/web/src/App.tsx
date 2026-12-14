import {Route, Routes} from 'react-router-dom'
import Header from './components/Header'
import Home from './pages/Home'
import Soon from './pages/Soon'
import {AppRedirect} from './pages/Dashboard'
import Profile from './pages/Profile'
import {Forgot, Login, Register, ResetPassword} from './pages/Auth'
import Protected from './auth/Protected'
import DashboardLayout from './layouts/DashboardLayout'
import PatientHome from './pages/PatientHome'
import Notifications from './pages/Notifications'
import Medicines from './pages/Medicines'
import PharmacyHome, {FavoritePharmacies,PharmacyDirectory} from './pages/Pharmacy'
import Orders from './pages/Orders'
import HospitalHome, {HospitalDirectory} from './pages/Hospital'
import Admin from './pages/Admin'
import Info from './pages/Info'
import {useI18n} from './i18n'
export default function App() {
  const {t} = useI18n()
  return <><Header/><main><Routes>
    <Route path="/" element={<Home/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
    <Route path="/forgot" element={<Forgot/>}/><Route path="/reset-password" element={<ResetPassword/>}/>
    <Route path="/medicines" element={<Medicines/>}/><Route path="/pharmacies" element={<PharmacyDirectory/>}/><Route path="/hospitals" element={<HospitalDirectory/>}/>
    {(['about','privacy','terms','faq','emergency'] as const).map(p=><Route key={p} path={'/'+p} element={<Info/>}/>)}
    <Route element={<Protected><DashboardLayout/></Protected>}>
      <Route path="/app" element={<AppRedirect/>}/>
      <Route path="/patient" element={<Protected roles={['patient']}><PatientHome/></Protected>}/>
      <Route path="/pharmacy" element={<Protected roles={['pharmacy']}><PharmacyHome/></Protected>}/>
      <Route path="/hospital" element={<Protected roles={['hospital']}><HospitalHome/></Protected>}/>
      <Route path="/admin" element={<Protected roles={['admin']}><Admin/></Protected>}/>
      <Route path="/inventory" element={<Protected roles={['pharmacy']}><PharmacyHome/></Protected>}/>
      <Route path="/orders" element={<Protected roles={['patient','pharmacy']}><Orders/></Protected>}/>
      <Route path="/favorites" element={<Protected roles={['patient']}><FavoritePharmacies/></Protected>}/>
      <Route path="/notifications" element={<Notifications/>}/><Route path="/profile" element={<Profile/>}/></Route>
    <Route path="*" element={<Soon/>}/></Routes></main>
    <footer className="border-t border-line"><div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between"><p className="max-w-3xl text-sm text-muted">{t('foot.disc')}</p><nav aria-label="Information" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-primary"><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/faq">FAQ</a></nav></div></footer></>
}
