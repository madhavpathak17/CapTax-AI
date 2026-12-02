import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import AuthenticatedLayout from './components/common/AuthenticatedLayout'

import { CurrencyProvider } from './context/CurrencyContext'

const StockPrediction = lazy(() => import('./pages/StockPrediction'))
const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Transactions = lazy(() => import('./pages/Transactions'))
const CapitalGains = lazy(() => import('./pages/CapitalGains'))
const ForeignAssets = lazy(() => import('./pages/ForeignAssets'))
const TaxAnalytics = lazy(() => import('./pages/TaxAnalytics'))
const Chatbot = lazy(() => import('./pages/Chatbot'))

function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] text-sm text-[var(--text-secondary)]">
      Loading CapTax AI...
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <AuthenticatedLayout>{children}</AuthenticatedLayout>
}

function GuestRoute({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/stock-prediction" element={<ProtectedRoute><StockPrediction /></ProtectedRoute>}/>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        <Route path="/reset-password" element={<GuestRoute><ResetPassword /></GuestRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
        <Route path="/capital-gains" element={<ProtectedRoute><CapitalGains /></ProtectedRoute>} />
        <Route path="/foreign-assets" element={<ProtectedRoute><ForeignAssets /></ProtectedRoute>} />
        <Route path="/tax-analytics" element={<ProtectedRoute><TaxAnalytics /></ProtectedRoute>} />
        <Route path="/assistant" element={<ProtectedRoute><Chatbot /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

function App() {
  return (
    <CurrencyProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </CurrencyProvider>
  )
}

export default App
