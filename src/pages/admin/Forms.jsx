import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  collection,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import {
  PlusIcon,
  TrashIcon,
  ChartBarIcon,
  QrCodeIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline'

export default function Forms() {
  const { t } = useTranslation()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', description: '' })
  const [saving, setSaving] = useState(false)

  const tenantId = profile?.tenantId

  const load = async () => {
    if (!tenantId) return
    setLoading(true)
    const snap = await getDocs(collection(db, 'tenants', tenantId, 'forms'))
    setForms(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    setLoading(false)
  }

  useEffect(() => { load() }, [tenantId])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSaving(true)
    await addDoc(collection(db, 'tenants', tenantId, 'forms'), {
      title: form.title,
      description: form.description,
      status: 'active',
      createdAt: serverTimestamp(),
    })
    setSaving(false)
    setShowModal(false)
    setForm({ title: '', description: '' })
    load()
  }

  const handleDelete = async (formId) => {
    if (!window.confirm('Excluir este formulário?')) return
    await deleteDoc(doc(db, 'tenants', tenantId, 'forms', formId))
    load()
  }

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{t('admin.forms')}</h2>
          <p className="text-slate-500 text-sm mt-1">{forms.length} formulário(s)</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          {t('admin.newForm')}
        </button>
      </div>

      {loading ? (
        <p className="text-slate-400">{t('common.loading')}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {forms.map((f) => (
            <div key={f.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-slate-800">{f.title}</h3>
                {f.description && (
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{f.description}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => navigate(`/admin/forms/${f.id}`)}
                  className="flex items-center gap-1.5 text-xs text-slate-600 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <PencilSquareIcon className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  onClick={() => navigate(`/admin/forms/${f.id}/results`)}
                  className="flex items-center gap-1.5 text-xs text-slate-600 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <ChartBarIcon className="w-3.5 h-3.5" />
                  {t('admin.results')}
                </button>
                <button
                  onClick={() => navigate(`/admin/forms/${f.id}/qrcode`)}
                  className="flex items-center gap-1.5 text-xs text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  <QrCodeIcon className="w-3.5 h-3.5" />
                  {t('admin.qrCode')}
                </button>
                <button
                  onClick={() => handleDelete(f.id)}
                  className="flex items-center gap-1.5 text-xs text-red-500 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors ml-auto"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {forms.length === 0 && (
            <div className="col-span-3 py-16 text-center text-slate-400">
              Nenhum formulário criado ainda.
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-5">{t('admin.newForm')}</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t('admin.formTitle')}
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Pesquisa de Satisfação 2024"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t('admin.formDescription')}
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Descrição opcional do formulário"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 border border-slate-300 text-slate-600 font-medium text-sm py-2.5 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-medium text-sm py-2.5 rounded-lg transition-colors"
                >
                  {saving ? t('common.loading') : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
