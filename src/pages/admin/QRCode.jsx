import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import { useTenant } from '../../contexts/TenantContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowLeftIcon, ArrowDownTrayIcon, LinkIcon } from '@heroicons/react/24/outline'

export default function QRCodePage() {
  const { t } = useTranslation()
  const { formId } = useParams()
  const { profile } = useAuth()
  const { tenant } = useTenant()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const qrRef = useRef()

  const surveyUrl = `${window.location.origin}/survey/${profile?.tenantId}/${formId}`

  useEffect(() => {
    if (!profile?.tenantId || !formId) return
    getDoc(doc(db, 'tenants', profile.tenantId, 'forms', formId)).then((snap) => {
      if (snap.exists()) setForm({ id: snap.id, ...snap.data() })
    })
  }, [profile?.tenantId, formId])

  const handleDownload = () => {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    const serializer = new XMLSerializer()
    const svgStr = serializer.serializeToString(svg)
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 400
    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.onload = () => {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, 400, 400)
      ctx.drawImage(img, 0, 0, 400, 400)
      const a = document.createElement('a')
      a.download = `qrcode-${formId}.png`
      a.href = canvas.toDataURL('image/png')
      a.click()
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgStr)))
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(surveyUrl)
  }

  return (
    <AdminLayout>
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate('/admin/forms')}
          className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{t('admin.qrCode')}</h2>
          <p className="text-slate-500 text-sm">{form?.title}</p>
        </div>
      </div>

      <div className="max-w-md">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          {/* Logo */}
          {tenant?.logoUrl && (
            <img src={tenant.logoUrl} alt="Logo" className="h-10 object-contain mx-auto mb-6" />
          )}

          {/* QR Code */}
          <div
            ref={qrRef}
            className="inline-flex items-center justify-center p-4 bg-white border-2 border-slate-100 rounded-xl"
          >
            <QRCodeSVG
              value={surveyUrl}
              size={220}
              level="H"
              fgColor={tenant?.primaryColor || '#2563eb'}
              includeMargin={false}
            />
          </div>

          <p className="text-sm text-slate-500 mt-4 mb-6">
            Aponte a câmera para acessar a pesquisa
          </p>

          {/* URL */}
          <div className="bg-slate-50 rounded-lg px-4 py-3 text-xs text-slate-500 font-mono break-all mb-6">
            {surveyUrl}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleCopyLink}
              className="flex-1 flex items-center justify-center gap-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
            >
              <LinkIcon className="w-4 h-4" />
              Copiar link
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
              Baixar PNG
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
