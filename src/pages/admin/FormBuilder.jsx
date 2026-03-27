import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  collection,
  getDocs,
  addDoc,
  doc,
  getDoc,
  deleteDoc,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import {
  PlusIcon,
  TrashIcon,
  ArrowLeftIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from '@heroicons/react/24/outline'

const QUESTION_TYPES = ['rating', 'multipleChoice', 'text']

export default function FormBuilder() {
  const { t } = useTranslation()
  const { formId } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const tenantId = profile?.tenantId

  const [form, setForm] = useState(null)
  const [clusters, setClusters] = useState([])
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)

  // Modals
  const [clusterModal, setClusterModal] = useState(false)
  const [questionModal, setQuestionModal] = useState(false)
  const [clusterName, setClusterName] = useState('')
  const [qForm, setQForm] = useState({ text: '', type: 'rating', clusterId: '', options: ['', ''] })
  const [saving, setSaving] = useState(false)

  const basePath = `tenants/${tenantId}/forms/${formId}`

  const load = async () => {
    setLoading(true)
    const [formSnap, clustersSnap, questionsSnap] = await Promise.all([
      getDoc(doc(db, 'tenants', tenantId, 'forms', formId)),
      getDocs(query(collection(db, basePath, 'clusters'), orderBy('createdAt'))),
      getDocs(query(collection(db, basePath, 'questions'), orderBy('order'))),
    ])
    setForm(formSnap.exists() ? { id: formSnap.id, ...formSnap.data() } : null)
    setClusters(clustersSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
    setQuestions(questionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
    setLoading(false)
  }

  useEffect(() => {
    if (tenantId && formId) load()
  }, [tenantId, formId])

  const handleAddCluster = async (e) => {
    e.preventDefault()
    setSaving(true)
    await addDoc(collection(db, basePath, 'clusters'), {
      name: clusterName,
      createdAt: serverTimestamp(),
    })
    setSaving(false)
    setClusterModal(false)
    setClusterName('')
    load()
  }

  const handleDeleteCluster = async (clusterId) => {
    if (!window.confirm('Excluir este cluster e todas as suas perguntas?')) return
    // Delete questions in this cluster
    const qs = questions.filter((q) => q.clusterId === clusterId)
    await Promise.all(qs.map((q) => deleteDoc(doc(db, basePath, 'questions', q.id))))
    await deleteDoc(doc(db, basePath, 'clusters', clusterId))
    load()
  }

  const handleAddQuestion = async (e) => {
    e.preventDefault()
    setSaving(true)
    const data = {
      text: qForm.text,
      type: qForm.type,
      clusterId: qForm.clusterId,
      order: questions.length,
      createdAt: serverTimestamp(),
    }
    if (qForm.type === 'multipleChoice') {
      data.options = qForm.options.filter((o) => o.trim())
    }
    await addDoc(collection(db, basePath, 'questions'), data)
    setSaving(false)
    setQuestionModal(false)
    setQForm({ text: '', type: 'rating', clusterId: '', options: ['', ''] })
    load()
  }

  const handleDeleteQuestion = async (qId) => {
    await deleteDoc(doc(db, basePath, 'questions', qId))
    load()
  }

  const questionsByCluster = (clusterId) => questions.filter((q) => q.clusterId === clusterId)
  const unclustered = questions.filter((q) => !q.clusterId || q.clusterId === '')

  if (loading) return <AdminLayout><p className="text-slate-400">{t('common.loading')}</p></AdminLayout>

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
          <h2 className="text-2xl font-bold text-slate-800">{form?.title}</h2>
          <p className="text-slate-500 text-sm">{form?.description}</p>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap gap-3 mb-8">
        <button
          onClick={() => setClusterModal(true)}
          className="flex items-center gap-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          {t('admin.newCluster')}
        </button>
        <button
          onClick={() => setQuestionModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          {t('admin.newQuestion')}
        </button>
      </div>

      {/* Clusters + Questions */}
      <div className="space-y-6">
        {clusters.map((cluster) => (
          <ClusterSection
            key={cluster.id}
            cluster={cluster}
            questions={questionsByCluster(cluster.id)}
            onDeleteCluster={handleDeleteCluster}
            onDeleteQuestion={handleDeleteQuestion}
            t={t}
          />
        ))}

        {unclustered.length > 0 && (
          <ClusterSection
            cluster={{ id: '', name: 'Sem cluster' }}
            questions={unclustered}
            onDeleteCluster={null}
            onDeleteQuestion={handleDeleteQuestion}
            t={t}
          />
        )}

        {clusters.length === 0 && questions.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            Crie clusters para organizar as perguntas, depois adicione as perguntas.
          </div>
        )}
      </div>

      {/* Cluster Modal */}
      {clusterModal && (
        <Modal title={t('admin.newCluster')} onClose={() => setClusterModal(false)}>
          <form onSubmit={handleAddCluster} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('admin.clusterName')}
              </label>
              <input
                required
                value={clusterName}
                onChange={(e) => setClusterName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ex: Atendimento, Produto, Ambiente..."
              />
            </div>
            <ModalButtons saving={saving} onClose={() => setClusterModal(false)} t={t} />
          </form>
        </Modal>
      )}

      {/* Question Modal */}
      {questionModal && (
        <Modal title={t('admin.newQuestion')} onClose={() => setQuestionModal(false)}>
          <form onSubmit={handleAddQuestion} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('admin.questionText')}
              </label>
              <textarea
                required
                rows={2}
                value={qForm.text}
                onChange={(e) => setQForm({ ...qForm, text: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                placeholder="Como você avalia nosso atendimento?"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('admin.questionType')}
              </label>
              <select
                value={qForm.type}
                onChange={(e) => setQForm({ ...qForm, type: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="rating">{t('admin.rating')}</option>
                <option value="multipleChoice">{t('admin.multipleChoice')}</option>
                <option value="text">{t('admin.text')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('admin.clusters')} (opcional)
              </label>
              <select
                value={qForm.clusterId}
                onChange={(e) => setQForm({ ...qForm, clusterId: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Sem cluster</option>
                {clusters.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {qForm.type === 'multipleChoice' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t('admin.options')}
                </label>
                <div className="space-y-2">
                  {qForm.options.map((opt, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={opt}
                        onChange={(e) => {
                          const opts = [...qForm.options]
                          opts[i] = e.target.value
                          setQForm({ ...qForm, options: opts })
                        }}
                        className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder={`Opção ${i + 1}`}
                      />
                      {qForm.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setQForm({ ...qForm, options: qForm.options.filter((_, j) => j !== i) })}
                          className="p-2 text-red-400 hover:text-red-600"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setQForm({ ...qForm, options: [...qForm.options, ''] })}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    {t('admin.addOption')}
                  </button>
                </div>
              </div>
            )}

            <ModalButtons saving={saving} onClose={() => setQuestionModal(false)} t={t} />
          </form>
        </Modal>
      )}
    </AdminLayout>
  )
}

function ClusterSection({ cluster, questions, onDeleteCluster, onDeleteQuestion, t }) {
  const typeLabel = { rating: '⭐ Avaliação', multipleChoice: '☑ Múltipla', text: '✏ Texto' }
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-b border-slate-200">
        <h3 className="font-semibold text-slate-700">{cluster.name}</h3>
        {onDeleteCluster && (
          <button
            onClick={() => onDeleteCluster(cluster.id)}
            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        )}
      </div>
      {questions.length === 0 ? (
        <p className="px-6 py-4 text-sm text-slate-400 italic">Nenhuma pergunta neste cluster.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {questions.map((q, i) => (
            <li key={q.id} className="flex items-start justify-between px-6 py-4 gap-4">
              <div className="flex items-start gap-3">
                <span className="text-xs text-slate-400 mt-0.5 w-5 text-right">{i + 1}.</span>
                <div>
                  <p className="text-sm text-slate-800">{q.text}</p>
                  <span className="text-xs text-slate-400">{typeLabel[q.type] || q.type}</span>
                  {q.options && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {q.options.map((o, j) => (
                        <span key={j} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{o}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => onDeleteQuestion(q.id)}
                className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold text-slate-800 mb-5">{title}</h3>
        {children}
      </div>
    </div>
  )
}

function ModalButtons({ saving, onClose, t }) {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onClose}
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
  )
}
