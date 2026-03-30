import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { doc, updateDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import { useTenant } from '../../contexts/TenantContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import { PhotoIcon, CheckCircleIcon } from '@heroicons/react/24/outline'

export default function Settings() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const { tenant, refreshTenant } = useTenant()
  const [primaryColor, setPrimaryColor] = useState(tenant?.primaryColor || '#6366f1')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState('')
  const fileRef = useRef()

  const showSuccess = (msg) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 3000)
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !profile?.tenantId) return
    setUploading(true)
    try {
      const storageRef = ref(storage, `tenants/${profile.tenantId}/logo/${file.name}`)
      await uploadBytes(storageRef, file)
      const url = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'tenants', profile.tenantId), { logoUrl: url })
      await refreshTenant()
      showSuccess('Logo atualizada com sucesso!')
    } catch (err) {
      console.error('Erro upload:', err)
    } finally {
      setUploading(false)
    }
  }

  const handleSaveColor = async () => {
    if (!profile?.tenantId) return
    setSaving(true)
    await updateDoc(doc(db, 'tenants', profile.tenantId), { primaryColor })
    await refreshTenant()
    setSaving(false)
    showSuccess('Cor salva com sucesso!')
  }

  return (
    <AdminLayout>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800">Configurações</h2>
        <p className="text-slate-500 text-sm mt-1">Personalize a identidade visual da sua empresa</p>
      </div>

      {success && (
        <div className="mb-6 flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl px-4 py-3">
          <CheckCircleIcon className="w-5 h-5 flex-shrink-0" />
          {success}
        </div>
      )}

      <div className="space-y-6 max-w-lg">
        {/* Logo */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-1">Logomarca</h3>
          <p className="text-sm text-slate-500 mb-5">Aparece na pesquisa e no QR Code (PNG, JPG, SVG)</p>

          {tenant?.logoUrl ? (
            <div className="mb-5 p-4 bg-slate-50 rounded-xl border border-slate-200 inline-flex items-center gap-4">
              <img src={tenant.logoUrl} alt="Logo" className="h-14 object-contain" />
              <button
                onClick={() => fileRef.current.click()}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
              >
                Trocar logo
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current.click()}
              disabled={uploading}
              className="flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-xl py-8 text-slate-400 hover:text-indigo-500 transition-colors disabled:opacity-60"
            >
              <PhotoIcon className="w-8 h-8 mb-2" />
              <span className="text-sm font-medium">
                {uploading ? 'Enviando...' : 'Clique para enviar a logo'}
              </span>
              <span className="text-xs mt-1">PNG, JPG ou SVG · máx 2MB</span>
            </button>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
          />
          {uploading && (
            <p className="text-sm text-indigo-600 mt-2 flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin inline-block" />
              Enviando imagem...
            </p>
          )}
        </div>

        {/* Primary Color */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-1">Cor principal</h3>
          <p className="text-sm text-slate-500 mb-5">Usada nos botões e destaques da pesquisa pública</p>

          <div className="flex items-center gap-4 mb-5">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-12 h-12 rounded-xl border border-slate-300 cursor-pointer p-1"
            />
            <div>
              <p className="text-sm font-medium text-slate-700">Cor selecionada</p>
              <p className="text-sm text-slate-400 font-mono">{primaryColor}</p>
            </div>
          </div>

          {/* Color presets */}
          <div className="flex gap-2 mb-5">
            {['#6366f1', '#2563eb', '#0891b2', '#059669', '#7c3aed', '#dc2626'].map((c) => (
              <button
                key={c}
                onClick={() => setPrimaryColor(c)}
                className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                style={{
                  backgroundColor: c,
                  borderColor: primaryColor === c ? '#1e293b' : 'transparent',
                }}
              />
            ))}
          </div>

          <button
            onClick={handleSaveColor}
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
          >
            {saving ? 'Salvando...' : 'Salvar cor'}
          </button>
        </div>
      </div>
    </AdminLayout>
  )
}
