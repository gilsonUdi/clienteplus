import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  orderBy,
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuth } from '../../contexts/AuthContext'
import AdminLayout from '../../components/Layout/AdminLayout'
import { ArrowLeftIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts'

const COLORS = ['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626']

export default function Results() {
  const { t } = useTranslation()
  const { formId } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const tenantId = profile?.tenantId

  const [form, setForm] = useState(null)
  const [clusters, setClusters] = useState([])
  const [questions, setQuestions] = useState([])
  const [responses, setResponses] = useState([])
  const [loading, setLoading] = useState(true)

  const basePath = `tenants/${tenantId}/forms/${formId}`

  useEffect(() => {
    if (!tenantId || !formId) return
    const load = async () => {
      const [formSnap, clustersSnap, questionsSnap, responsesSnap] = await Promise.all([
        getDoc(doc(db, 'tenants', tenantId, 'forms', formId)),
        getDocs(collection(db, basePath, 'clusters')),
        getDocs(query(collection(db, basePath, 'questions'), orderBy('order'))),
        getDocs(collection(db, basePath, 'responses')),
      ])
      setForm(formSnap.exists() ? { id: formSnap.id, ...formSnap.data() } : null)
      setClusters(clustersSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setQuestions(questionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))

      // Load all answers for each response
      const allResponses = await Promise.all(
        responsesSnap.docs.map(async (r) => {
          const answersSnap = await getDocs(collection(db, basePath, 'responses', r.id, 'answers'))
          return {
            id: r.id,
            ...r.data(),
            answers: answersSnap.docs.map((a) => ({ id: a.id, ...a.data() })),
          }
        })
      )
      setResponses(allResponses)
      setLoading(false)
    }
    load()
  }, [tenantId, formId])

  if (loading) return <AdminLayout><p className="text-slate-400">{t('common.loading')}</p></AdminLayout>

  // Compute metrics per question
  const getAnswersForQuestion = (questionId) =>
    responses.flatMap((r) => r.answers.filter((a) => a.questionId === questionId))

  const totalResponses = responses.length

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
          <h2 className="text-2xl font-bold text-slate-800">{form?.title} — {t('admin.results')}</h2>
          <p className="text-slate-500 text-sm">{t('results.totalResponses')}: <strong>{totalResponses}</strong></p>
        </div>
      </div>

      {totalResponses === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 py-16 text-center text-slate-400">
          Nenhuma resposta ainda. Compartilhe o QR Code para começar a coletar.
        </div>
      ) : (
        <div className="space-y-6">
          {/* By cluster */}
          {clusters.map((cluster) => {
            const clusterQuestions = questions.filter((q) => q.clusterId === cluster.id)
            if (clusterQuestions.length === 0) return null
            return (
              <div key={cluster.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                  <h3 className="font-semibold text-slate-700">{cluster.name}</h3>
                </div>
                <div className="p-6 space-y-8">
                  {clusterQuestions.map((q) => (
                    <QuestionResult
                      key={q.id}
                      question={q}
                      answers={getAnswersForQuestion(q.id)}
                      t={t}
                    />
                  ))}
                </div>
              </div>
            )
          })}

          {/* Unclustered questions */}
          {questions.filter((q) => !q.clusterId).length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                <h3 className="font-semibold text-slate-700">Geral</h3>
              </div>
              <div className="p-6 space-y-8">
                {questions
                  .filter((q) => !q.clusterId)
                  .map((q) => (
                    <QuestionResult
                      key={q.id}
                      question={q}
                      answers={getAnswersForQuestion(q.id)}
                      t={t}
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  )
}

function QuestionResult({ question, answers, t }) {
  if (question.type === 'rating') {
    // Distribution 1-5
    const dist = [1, 2, 3, 4, 5].map((score) => ({
      name: `${score}`,
      count: answers.filter((a) => a.value === score).length,
    }))
    const avg =
      answers.length > 0
        ? (answers.reduce((s, a) => s + (a.value || 0), 0) / answers.length).toFixed(1)
        : '-'

    return (
      <div>
        <p className="text-sm font-medium text-slate-700 mb-1">{question.text}</p>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-3xl font-bold text-blue-600">{avg}</span>
          <span className="text-slate-400 text-sm">/ 5 · {answers.length} resposta(s)</span>
        </div>
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={dist} barSize={32}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {dist.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  }

  if (question.type === 'multipleChoice') {
    const dist = (question.options || []).map((opt) => ({
      name: opt,
      count: answers.filter((a) => a.value === opt).length,
    }))
    return (
      <div>
        <p className="text-sm font-medium text-slate-700 mb-3">{question.text}</p>
        <p className="text-xs text-slate-400 mb-3">{answers.length} resposta(s)</p>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={dist}
              dataKey="count"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={70}
              label={({ name, percent }) =>
                percent > 0 ? `${name} (${(percent * 100).toFixed(0)}%)` : ''
              }
            >
              {dist.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Pie>
            <Legend />
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    )
  }

  if (question.type === 'text') {
    const comments = answers.map((a) => a.value).filter(Boolean)
    return (
      <div>
        <p className="text-sm font-medium text-slate-700 mb-3">{question.text}</p>
        {comments.length === 0 ? (
          <p className="text-slate-400 text-sm italic">{t('results.noComments')}</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {comments.map((c, i) => (
              <div key={i} className="flex gap-2 bg-slate-50 rounded-lg p-3">
                <ChatBubbleLeftIcon className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-slate-700">{c}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return null
}
