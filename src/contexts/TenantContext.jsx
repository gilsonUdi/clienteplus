import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './AuthContext'

const TenantContext = createContext(null)

export function TenantProvider({ children }) {
  const { profile } = useAuth()
  const [tenant, setTenant] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadTenant = useCallback(async () => {
    if (!profile?.tenantId) { setTenant(null); return }
    setLoading(true)
    const snap = await getDoc(doc(db, 'tenants', profile.tenantId))
    if (snap.exists()) setTenant({ id: snap.id, ...snap.data() })
    setLoading(false)
  }, [profile?.tenantId])

  useEffect(() => { loadTenant() }, [loadTenant])

  return (
    <TenantContext.Provider value={{ tenant, loading, refreshTenant: loadTenant }}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  return useContext(TenantContext)
}
