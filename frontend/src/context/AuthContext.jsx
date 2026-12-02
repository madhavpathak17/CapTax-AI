
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import {
  loginUser,
  registerUser,
  updateUserProfile,
} from '../services/api'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const stored = localStorage.getItem('captax_user')
    return stored ? JSON.parse(stored) : null
  } catch {
    localStorage.removeItem('captax_user')
    return null
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem('captax_token')
  )

  const [user, setUser] = useState(() => readStoredUser())

  // Handle expired sessions.
  useEffect(() => {
    const handleSessionExpired = () => {
      setToken(null)
      setUser(null)

      localStorage.removeItem('captax_token')
      localStorage.removeItem('captax_user')

      window.dispatchEvent(
        new Event('captax:auth-changed')
      )
    }

    window.addEventListener(
      'captax:session-expired',
      handleSessionExpired
    )

    return () => {
      window.removeEventListener(
        'captax:session-expired',
        handleSessionExpired
      )
    }
  }, [])

  // Register user.
  const register = async (userData) => {
    return await registerUser(userData)
  }

  // Login user.
  const login = async (userData) => {
    const data = await loginUser(userData)

    if (!data?.access_token) {
      throw new Error(
        'The server did not return an access token.'
      )
    }

    const receivedUser = data.user || {
      email: userData.email,
    }

    const candidateName = [
      receivedUser.name,
      receivedUser.full_name,
      receivedUser.username,
    ].find(
      value =>
        typeof value === 'string' &&
        value.trim() &&
        ![
          'string',
          'null',
          'undefined',
          'name',
          'user',
        ].includes(value.trim().toLowerCase())
    )

    const normalizedUser = {
      ...receivedUser,
      name:
        candidateName ||
        (receivedUser.email || userData.email || '').split('@')[0] ||
        'Account',
    }

    // Save authentication before notifying other contexts.
    localStorage.setItem(
      'captax_token',
      data.access_token
    )

    localStorage.setItem(
      'captax_user',
      JSON.stringify(normalizedUser)
    )

    setToken(data.access_token)
    setUser(normalizedUser)

    // Notify CurrencyContext to load exchange rates.
    window.dispatchEvent(
      new Event('captax:auth-changed')
    )

    return data
  }

  const updateProfile = async (profile) => {
    const updatedUser = await updateUserProfile(profile)
    const normalizedUser = {
      ...user,
      ...updatedUser,
    }

    localStorage.setItem(
      'captax_user',
      JSON.stringify(normalizedUser)
    )
    setUser(normalizedUser)

    return normalizedUser
  }

  // Logout user.
  const logout = () => {
    localStorage.removeItem('captax_token')
    localStorage.removeItem('captax_user')

    setToken(null)
    setUser(null)

    // Notify other contexts that the user logged out.
    window.dispatchEvent(
      new Event('captax:auth-changed')
    )
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        register,
        login,
        updateProfile,
        logout,
        isAuthenticated: Boolean(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider.'
    )
  }

  return context
}
