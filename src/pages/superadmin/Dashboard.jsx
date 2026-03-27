import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { db } from '../../firebase/config'
import SuperAdminLayout from '../../components/Layout/SuperAdminLayout'
import { BuildingOffice2Icon, UsersIcon } from '@heroicons/react/24/outline'

export default function SuperAdminDashboard() {
  const { t } = useTranslation()
  const [stats, setStats] = useState({ total: 0, active: 0 })

  useEffect(() => {
    getDocs(collection(db, 'tenants')).then((snap) => {
      const all = snap.docs.map((d) => d.data())
      setStats({
        total: all.length,
        active: all.filter((c) => c.status === 'active').length,
      })
    })
  }, [])

  return (
    <SuperAdminLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Dashboard</h2>
        <p className="text-slate-500 text-sm mt-1">Visão geral do sistema Cliente+</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <StatCard
          icon={BuildingOffice2Icon}
          label="Total de Empresas"
          value={stats.total}
          color="blue"
        />
        <StatCard
          icon={UsersIcon}
          label="Empresas Ativas"
          value={stats.active}
          color="green"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-700">Acesso Rápido</h3>
        </div>
        <Link
          to="/superadmin/companies"
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <BuildingOffice2Icon className="w-4 h-4" />
          Gerenciar Empresas
        </Link>
      </div>
    </SuperAdminLayout>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
  }
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  )
}
