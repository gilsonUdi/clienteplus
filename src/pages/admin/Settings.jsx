import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { doc, updateDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import { useTenant } from '../../contexts/TenantContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import { PhotoIcon } from '@heroicons/react/24/outline'

export default function Settings() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const { tenant } = useTenant()
  const [primaryColor, setPrimaryColor] = useState(tenant?.primaryColor || '#2563eb')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const fileRef = useRef()

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !profile?.tenantId) return
    setUploading(true)
    try {
      const storageRef = ref(storage, `tenants/${profile.tenantId}/logo`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'tenants', profile.tenantId), { logoUrl: url })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } finally {
      setUploading(false)
    }
  }

  const handleSaveColor = async () => {
    if (!profile?.tenantId) return
    setSaving(true)
    await updateDoc(doc(db, 'tenants', profile.tenantId), { primaryColor })
    setSaving(false)
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
  }

  return (
    <AdminLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">{t('admin.settings')}</h2>
        <p className="text-slate-500 text-sm mt-1">Personalize a identidade visual da sua empresa</p>
      </div>

      {success && (
        <div className="mb-5 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3">
          Salvo com sucesso!
        </div>
      )}

      <div className="space-y-6 max-w-lg">
        {/* Logo */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-1">{t('admin.logo')}</h3>
          <p className="text-sm text-slate-500 mb-4">Envie a logomarca da empresa (PNG, JPG, SVG)</p>

          {tenant?.logoUrl && (
            <div className="mb-4 p-3 bg-slate-50 rounded-lg inline-block">
              <img src={tenant.logoUrl} alt="Logo" className="h-12 object-contain" />
            </div>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
          />
          <button
            onClick={() => fileRef.current.click()}
            disabled={uploading}
            className="flex items-center gap-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-60"
          >
            <PhotoIcon className="w-4 h-4" />
            {uploading ? 'Enviando...' : t('admin.uploadLogo')}
          </button>
        </div>

        {/* Primary Color */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-1">{t('admin.primaryColor')}</h3>
          <p className="text-sm text-slate-500 mb-4">Cor principal usada na pesquisa pública</p>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-10 h-10 rounded-lg border border-slate-300 cursor-pointer"
            />
            <span className="text-sm text-slate-600 font-mono">{primaryColor}</span>
          </div>
          <button
            onClick={handleSaveColor}
            disabled={saving}
            className="mt-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {saving ? t('common.loading') : t('common.save')}
          </button>
        </div>
      </div>
    </AdminLayout>
  )
}
