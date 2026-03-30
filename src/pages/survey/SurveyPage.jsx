import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  doc,
  getDoc,
  collection,
  getDocs,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../../firebase/config'

// step: 'identify' → 'questions' → 'done'

export default function SurveyPage() {
  const { tenantId, formId } = useParams()

  const [tenant, setTenant] = useState(null)
  const [form, setForm] = useState(null)
  const [clusters, setClusters] = useState([])
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)

  const [step, setStep] = useState('identify') // 'identify' | number (question index) | 'done'
  const [identity, setIdentity] = useState({ name: '', email: '', phone: '' })
  const [answers, setAnswers] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const primaryColor = tenant?.primaryColor || '#6366f1'

  useEffect(() => {
    const load = async () => {
      const [tenantSnap, formSnap, clustersSnap, questionsSnap] = await Promise.all([
        getDoc(doc(db, 'tenants', tenantId)),
        getDoc(doc(db, 'tenants', tenantId, 'forms', formId)),
        getDocs(collection(db, 'tenants', tenantId, 'forms', formId, 'clusters')),
        getDocs(query(collection(db, 'tenants', tenantId, 'forms', formId, 'questions'), orderBy('order'))),
      ])
      setTenant(tenantSnap.exists() ? { id: tenantSnap.id, ...tenantSnap.data() } : null)
      setForm(formSnap.exists() ? { id: formSnap.id, ...formSnap.data() } : null)
      setClusters(clustersSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setQuestions(questionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }
    load()
  }, [tenantId, formId])

  const total = questions.length
  const currentIndex = typeof step === 'number' ? step : -1
  const currentQuestion = questions[currentIndex]
  const progress = currentIndex >= 0 ? ((currentIndex + 1) / total) * 100 : 0

  const handleAnswer = (value) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }))
  }

  const handleNext = () => {
    if (currentIndex < total - 1) {
      setStep(currentIndex + 1)
    } else {
      handleSubmit()
    }
  }

  const handleBack = () => {
    if (currentIndex === 0) setStep('identify')
    else setStep(currentIndex - 1)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const responseRef = await addDoc(
        collection(db, 'tenants', tenantId, 'forms', formId, 'responses'),
        {
          answeredAt: serverTimestamp(),
          ...(identity.name && { name: identity.name }),
          ...(identity.email && { email: identity.email }),
          ...(identity.phone && { phone: identity.phone }),
        }
      )
      await Promise.all(
        Object.entries(answers).map(([questionId, value]) =>
          addDoc(
            collection(db, 'tenants', tenantId, 'forms', formId, 'responses', responseRef.id, 'answers'),
            { questionId, value }
          )
        )
      )
      setStep('done')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#6366f1', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (!tenant || !form) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Pesquisa não encontrada.
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #ede9fe 100%)' }}>
      {/* Header */}
      <header className="bg-white/80 backdrop-blur border-b border-slate-200 px-6 py-4">
        <div className="max-w-lg mx-auto flex items-center gap-4">
          {tenant.logoUrl ? (
            <img src={tenant.logoUrl} alt="Logo" className="h-8 object-contain" />
          ) : (
            <span className="font-bold text-slate-800">{tenant.name}</span>
          )}
          {typeof step === 'number' && (
            <div className="flex-1">
              <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                <span>Pergunta {currentIndex + 1} de {total}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${progress}%`, backgroundColor: primaryColor }}
                />
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          {step === 'done' ? (
            <ThankYouScreen color={primaryColor} tenantName={tenant.name} />
          ) : step === 'identify' ? (
            <IdentifyScreen
              identity={identity}
              onChange={setIdentity}
              onNext={() => setStep(0)}
              color={primaryColor}
              formTitle={form.title}
              formDescription={form.description}
            />
          ) : (
            <QuestionScreen
              question={currentQuestion}
              answer={answers[currentQuestion.id]}
              onAnswer={handleAnswer}
              onNext={handleNext}
              onBack={handleBack}
              isLast={currentIndex === total - 1}
              submitting={submitting}
              color={primaryColor}
              index={currentIndex}
            />
          )}
        </div>
      </main>
    </div>
  )
}

function IdentifyScreen({ identity, onChange, onNext, color, formTitle, formDescription }) {
  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
      {/* Top accent */}
      <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, #a78bfa)` }} />

      <div className="p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">{formTitle}</h1>
          {formDescription && <p className="text-slate-500 text-sm">{formDescription}</p>}
        </div>

        <div className="bg-slate-50 rounded-2xl p-5 mb-6">
          <p className="text-sm font-semibold text-slate-700 mb-1">Identificação (opcional)</p>
          <p className="text-xs text-slate-400 mb-4">Preencha se quiser que entremos em contato</p>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Seu nome"
              value={identity.name}
              onChange={(e) => onChange({ ...identity, name: e.target.value })}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-transparent"
              style={{ '--tw-ring-color': color }}
            />
            <input
              type="email"
              placeholder="E-mail"
              value={identity.email}
              onChange={(e) => onChange({ ...identity, email: e.target.value })}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-transparent"
            />
            <input
              type="tel"
              placeholder="WhatsApp / Telefone"
              value={identity.phone}
              onChange={(e) => onChange({ ...identity, phone: e.target.value })}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:border-transparent"
            />
          </div>
        </div>

        <button
          onClick={onNext}
          className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm transition-opacity hover:opacity-90 shadow-lg"
          style={{ backgroundColor: color, boxShadow: `0 8px 24px ${color}40` }}
        >
          Iniciar pesquisa →
        </button>
        <p className="text-center text-xs text-slate-400 mt-3">
          Você pode pular a identificação e responder anonimamente
        </p>
      </div>
    </div>
  )
}

function QuestionScreen({ question, answer, onAnswer, onNext, onBack, isLast, submitting, color, index }) {
  const canProceed = answer !== undefined && answer !== ''

  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
      <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, #a78bfa)` }} />

      <div className="p-8">
        <p className="text-lg font-semibold text-slate-800 mb-7 leading-snug">{question.text}</p>

        {question.type === 'rating' && (
          <RatingInput value={answer} onChange={onAnswer} color={color} />
        )}
        {question.type === 'multipleChoice' && (
          <MultipleChoiceInput options={question.options || []} value={answer} onChange={onAnswer} color={color} />
        )}
        {question.type === 'text' && (
          <textarea
            rows={4}
            value={answer || ''}
            onChange={(e) => onAnswer(e.target.value)}
            placeholder="Escreva aqui sua resposta..."
            className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 resize-none bg-slate-50"
            style={{ '--tw-ring-color': color }}
          />
        )}

        <div className="flex gap-3 mt-8">
          <button
            onClick={onBack}
            className="flex-1 border border-slate-200 text-slate-500 font-medium text-sm py-3 rounded-2xl hover:bg-slate-50 transition-colors"
          >
            ← Voltar
          </button>
          <button
            onClick={onNext}
            disabled={!canProceed || submitting}
            className="flex-1 text-white font-semibold text-sm py-3 rounded-2xl transition-opacity disabled:opacity-40 hover:opacity-90 shadow-md"
            style={{ backgroundColor: color, boxShadow: canProceed ? `0 4px 16px ${color}40` : 'none' }}
          >
            {submitting ? 'Enviando...' : isLast ? 'Concluir ✓' : 'Próxima →'}
          </button>
        </div>
      </div>
    </div>
  )
}

function RatingInput({ value, onChange, color }) {
  const labels = ['', 'Péssimo', 'Ruim', 'Regular', 'Bom', 'Excelente']
  const emojis = ['', '😞', '😕', '😐', '😊', '😍']

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            onClick={() => onChange(score)}
            className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl border-2 transition-all ${
              value === score ? 'scale-105 shadow-md' : 'border-slate-200 hover:border-slate-300'
            }`}
            style={value === score ? { borderColor: color, backgroundColor: `${color}12` } : {}}
          >
            <span className="text-2xl">{emojis[score]}</span>
            <span className="text-xs font-semibold" style={value === score ? { color } : { color: '#94a3b8' }}>
              {score}
            </span>
          </button>
        ))}
      </div>
      {value && (
        <p className="text-center text-sm font-semibold" style={{ color }}>
          {labels[value]}
        </p>
      )}
    </div>
  )
}

function MultipleChoiceInput({ options, value, onChange, color }) {
  return (
    <div className="space-y-2.5">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`w-full text-left px-5 py-3.5 rounded-2xl border-2 text-sm font-medium transition-all ${
            value === opt ? 'shadow-sm' : 'border-slate-200 text-slate-700 hover:border-slate-300'
          }`}
          style={value === opt ? { borderColor: color, color, backgroundColor: `${color}10` } : {}}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

function ThankYouScreen({ color, tenantName }) {
  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden text-center">
      <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, #a78bfa)` }} />
      <div className="p-10">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-lg"
          style={{ background: `linear-gradient(135deg, ${color}, #a78bfa)` }}
        >
          ✓
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Obrigado!</h2>
        <p className="text-slate-500 text-sm mb-1">Sua avaliação foi registrada com sucesso.</p>
        <p className="text-slate-400 text-xs">{tenantName} agradece o seu feedback.</p>
      </div>
    </div>
  )
}
