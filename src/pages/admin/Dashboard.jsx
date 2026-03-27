import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import { useTenant } from '../../contexts/TenantContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import { DocumentTextIcon, ChartBarIcon } from '@heroicons/react/24/outline'

export default function AdminDashboard() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const { tenant } = useTenant()
  const [formsCount, setFormsCount] = useState(0)
  const [responsesCount, setResponsesCount] = useState(0)

  useEffect(() => {
    if (!profile?.tenantId) return
    const formsRef = collection(db, 'tenants', profile.tenantId, 'forms')
    getDocs(formsRef).then((snap) => setFormsCount(snap.size))
  }, [profile?.tenantId])

  return (
    <AdminLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">
          Olá, {tenant?.name || 'Empresa'} 👋
        </h2>
        <p className="text-slate-500 text-sm mt-1">Painel de pesquisas de satisfação</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <DocumentTextIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{formsCount}</p>
            <p className="text-sm text-slate-500">Formulários criados</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <ChartBarIcon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-800">{responsesCount}</p>
            <p className="text-sm text-slate-500">Respostas coletadas</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h3 className="font-semibold text-slate-700 mb-4">Acesso Rápido</h3>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/forms"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <DocumentTextIcon className="w-4 h-4" />
            {t('admin.forms')}
          </Link>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {t('admin.settings')}
          </Link>
        </div>
      </div>
    </AdminLayout>
  )
}
