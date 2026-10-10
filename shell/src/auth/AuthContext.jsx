import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { initials } from '@crm/core'
import { MOCK_USER } from '../constants/user'

const STORAGE_KEY = 'crm_auth_user'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return parsed && typeof parsed === 'object' && parsed.email ? parsed : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  useEffect(() => {
    try {
      if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      // storage unavailable — session lives in memory only
    }
  }, [user])

  // Log out in every tab when one tab logs out.
  useEffect(() => {
    function onStorage(e) {
      if (e.key === STORAGE_KEY) setUser(readStoredUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(
    () => ({
      user,
      login(email) {
        setUser({ ...MOCK_USER, email: email || MOCK_USER.email })
      },
      logout() {
        setUser(null)
      },
      updateProfile(changes) {
        setUser((prev) => {
          const next = { ...prev, ...changes }
          return { ...next, initials: initials(next.name) || prev.initials }
        })
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
