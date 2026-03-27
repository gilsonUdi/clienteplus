import { createContext, useContext, useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuth } from './AuthContext'

const TenantContext = createContext(null)

export function TenantProvider({ children }) {
  const { profile } = useAuth()
  const [tenant, setTenant] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!profile?.tenantId) {
      setTenant(null)
      return
    }
    setLoading(true)
    getDoc(doc(db, 'tenants', profile.tenantId)).then((snap) => {
      if (snap.exists()) setTenant({ id: snap.id, ...snap.data() })
      setLoading(false)
    })
  }, [profile?.tenantId])

  return (
    <TenantContext.Provider value={{ tenant, loading }}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  return useContext(TenantContext)
}
