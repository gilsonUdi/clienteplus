import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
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
import { ArrowLeftIcon, ChatBubbleLeftIcon, UserIcon } from '@heroicons/react/24/outline'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from 'recharts'

const PALETTE = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

export default function Results() {
  const { formId } = useParams()
  const { profile } = useAuth()
  const navigate = useNavigate()
  const tenantId = profile?.tenantId

  const [form, setForm] = useState(null)
  const [clusters, setClusters] = useState([])
  const [questions, setQuestions] = useState([])
  const [responses, setResponses] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all') // cluster id or 'all' or 'respondents'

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

      const allResponses = await Promise.all(
        responsesSnap.docs.map(async (r) => {
          const answersSnap = await getDocs(collection(db, basePath, 'responses', r.id, 'answers'))
          return {
            id: r.id,
            ...r.data(),
            answeredAt: r.data().answeredAt?.toDate?.(),
            answers: answersSnap.docs.map((a) => ({ id: a.id, ...a.data() })),
          }
        })
      )
      setResponses(allResponses.sort((a, b) => (b.answeredAt || 0) - (a.answeredAt || 0)))
      setLoading(false)
    }
    load()
  }, [tenantId, formId])

  if (loading) return <AdminLayout><p className="text-slate-400">Carregando...</p></AdminLayout>

  const getAnswers = (questionId) =>
    responses.flatMap((r) => r.answers.filter((a) => a.questionId === questionId))

  const avgRating = (questionId) => {
    const vals = getAnswers(questionId).map((a) => a.value).filter((v) => typeof v === 'number')
    return vals.length ? (vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(1) : null
  }

  // Overall score (avg of all rating questions)
  const allRatingQs = questions.filter((q) => q.type === 'rating')
  const overallScore = allRatingQs.length
    ? (allRatingQs.reduce((s, q) => s + parseFloat(avgRating(q.id) || 0), 0) / allRatingQs.length).toFixed(1)
    : null

  const clusterScore = (clusterId) => {
    const qs = questions.filter((q) => q.clusterId === clusterId && q.type === 'rating')
    if (!qs.length) return null
    const avg = qs.reduce((s, q) => s + parseFloat(avgRating(q.id) || 0), 0) / qs.length
    return avg.toFixed(1)
  }

  const tabs = [
    { id: 'all', label: 'Visão Geral' },
    ...clusters.map((c) => ({ id: c.id, label: c.name })),
    { id: 'respondents', label: 'Respondentes' },
  ]

  const visibleQuestions =
    activeTab === 'all' || activeTab === 'respondents'
      ? questions
      : questions.filter((q) => q.clusterId === activeTab)

  return (
    <AdminLayout>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/admin/forms')} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
          <ArrowLeftIcon className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{form?.title}</h2>
          <p className="text-slate-400 text-sm">{responses.length} resposta(s) coletada(s)</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total de respostas" value={responses.length} color="#6366f1" />
        {overallScore && <StatCard label="Nota geral" value={`${overallScore}/5`} color="#10b981" />}
        <StatCard label="Perguntas" value={questions.length} color="#8b5cf6" />
        <StatCard label="Clusters" value={clusters.length} color="#06b6d4" />
      </div>

      {responses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-16 text-center text-slate-400">
          <p className="text-4xl mb-3">📊</p>
          <p className="font-medium">Nenhuma resposta ainda</p>
          <p className="text-sm mt-1">Compartilhe o QR Code para começar a coletar</p>
        </div>
      ) : (
        <>
          {/* Cluster score overview */}
          {clusters.length > 0 && activeTab === 'all' && (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {clusters.map((c, i) => {
                const score = clusterScore(c.id)
                return score ? (
                  <button
                    key={c.id}
                    onClick={() => setActiveTab(c.id)}
                    className="bg-white rounded-2xl border border-slate-200 p-5 text-left hover:border-indigo-300 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-semibold text-slate-700 group-hover:text-indigo-700">{c.name}</p>
                      <span className="text-xs text-slate-400">ver →</span>
                    </div>
                    <p className="text-3xl font-bold" style={{ color: PALETTE[i % PALETTE.length] }}>{score}</p>
                    <p className="text-xs text-slate-400 mt-0.5">média / 5</p>
                    <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(score / 5) * 100}%`, backgroundColor: PALETTE[i % PALETTE.length] }} />
                    </div>
                  </button>
                ) : null
              })}
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Respondents tab */}
          {activeTab === 'respondents' ? (
            <RespondentsTable responses={responses} />
          ) : (
            <div className="space-y-5">
              {visibleQuestions.map((q) => (
                <QuestionResult key={q.id} question={q} answers={getAnswers(q.id)} />
              ))}
            </div>
          )}
        </>
      )}
    </AdminLayout>
  )
}

function StatCard({ label, value, color }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
    </div>
  )
}

function QuestionResult({ question, answers }) {
  const typeLabel = { rating: 'Avaliação', multipleChoice: 'Múltipla escolha', text: 'Texto livre' }

  if (question.type === 'rating') {
    const dist = [1, 2, 3, 4, 5].map((s) => ({ name: `${s}`, count: answers.filter((a) => a.value === s).length }))
    const avg = answers.length ? (answers.reduce((s, a) => s + (a.value || 0), 0) / answers.length).toFixed(1) : '-'
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="font-semibold text-slate-800">{question.text}</p>
            <span className="text-xs text-slate-400">{typeLabel[question.type]} · {answers.length} resposta(s)</span>
          </div>
          <div className="text-right flex-shrink-0 ml-4">
            <p className="text-3xl font-bold text-indigo-600">{avg}</p>
            <p className="text-xs text-slate-400">/ 5</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={130}>
          <BarChart data={dist} barSize={36}>
            <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12 }} allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: '#f1f5f9' }} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {dist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  }

  if (question.type === 'multipleChoice') {
    const dist = (question.options || []).map((opt) => ({ name: opt, count: answers.filter((a) => a.value === opt).length }))
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <p className="font-semibold text-slate-800 mb-1">{question.text}</p>
        <p className="text-xs text-slate-400 mb-4">{typeLabel[question.type]} · {answers.length} resposta(s)</p>
        <div className="flex flex-col lg:flex-row gap-4 items-center">
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={dist} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70}
                label={({ name, percent }) => percent > 0.05 ? `${(percent * 100).toFixed(0)}%` : ''}>
                {dist.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    )
  }

  if (question.type === 'text') {
    const comments = answers.map((a) => a.value).filter(Boolean)
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <p className="font-semibold text-slate-800 mb-1">{question.text}</p>
        <p className="text-xs text-slate-400 mb-4">{typeLabel[question.type]} · {comments.length} resposta(s)</p>
        {comments.length === 0 ? (
          <p className="text-slate-400 text-sm italic">Nenhum comentário ainda.</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {comments.map((c, i) => (
              <div key={i} className="flex gap-3 bg-slate-50 rounded-xl p-3.5">
                <ChatBubbleLeftIcon className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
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

function RespondentsTable({ responses }) {
  const identified = responses.filter((r) => r.name || r.email || r.phone)
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <p className="font-semibold text-slate-800">Respondentes identificados</p>
        <p className="text-xs text-slate-400 mt-0.5">{identified.length} de {responses.length} se identificaram</p>
      </div>
      {identified.length === 0 ? (
        <p className="px-6 py-8 text-sm text-slate-400 italic text-center">Nenhum respondente se identificou ainda.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {identified.map((r) => (
            <div key={r.id} className="flex items-center gap-4 px-6 py-4">
              <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                <UserIcon className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 text-sm">{r.name || '—'}</p>
                <p className="text-xs text-slate-400 truncate">{r.email || ''}{r.email && r.phone ? ' · ' : ''}{r.phone || ''}</p>
              </div>
              <p className="text-xs text-slate-400 flex-shrink-0">
                {r.answeredAt ? r.answeredAt.toLocaleDateString('pt-BR') : ''}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
