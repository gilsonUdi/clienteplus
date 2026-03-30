import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { TenantProvider } from './contexts/TenantContext'
import './i18n'

// Pages
import Login from './pages/auth/Login'
import SuperAdminDashboard from './pages/superadmin/Dashboard'
import Companies from './pages/superadmin/Companies'
import AdminDashboard from './pages/admin/Dashboard'
import Forms from './pages/admin/Forms'
import FormBuilder from './pages/admin/FormBuilder'
import Results from './pages/admin/Results'
import QRCodePage from './pages/admin/QRCode'
import Settings from './pages/admin/Settings'
import SurveyPage from './pages/survey/SurveyPage'

function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function RootRedirect() {
  const { user, profile, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  // Aguarda o profile carregar do Firestore antes de redirecionar
  if (!profile) return <Spinner />
  if (profile.role === 'superadmin') return <Navigate to="/superadmin" replace />
  if (profile.role === 'admin') return <Navigate to="/admin" replace />
  return <Navigate to="/login" replace />
}

function RequireAuth({ children, role }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (role && profile?.role !== role) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TenantProvider>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />
            <Route path="/survey/:tenantId/:formId" element={<SurveyPage />} />

            {/* Root redirect */}
            <Route path="/" element={<RootRedirect />} />

            {/* Super Admin */}
            <Route path="/superadmin" element={<RequireAuth role="superadmin"><SuperAdminDashboard /></RequireAuth>} />
            <Route path="/superadmin/companies" element={<RequireAuth role="superadmin"><Companies /></RequireAuth>} />

            {/* Admin (Empresa) */}
            <Route path="/admin" element={<RequireAuth role="admin"><AdminDashboard /></RequireAuth>} />
            <Route path="/admin/forms" element={<RequireAuth role="admin"><Forms /></RequireAuth>} />
            <Route path="/admin/forms/:formId" element={<RequireAuth role="admin"><FormBuilder /></RequireAuth>} />
            <Route path="/admin/forms/:formId/results" element={<RequireAuth role="admin"><Results /></RequireAuth>} />
            <Route path="/admin/forms/:formId/qrcode" element={<RequireAuth role="admin"><QRCodePage /></RequireAuth>} />
            <Route path="/admin/settings" element={<RequireAuth role="admin"><Settings /></RequireAuth>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </TenantProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
