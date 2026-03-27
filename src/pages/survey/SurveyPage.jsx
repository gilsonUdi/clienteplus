import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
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

export default function SurveyPage() {
  const { tenantId, formId } = useParams()
  const { t } = useTranslation()

  const [tenant, setTenant] = useState(null)
  const [form, setForm] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(0) // 0 = start, 1..n = questions, n+1 = thank you
  const [answers, setAnswers] = useState({}) // { questionId: value }
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const load = async () => {
      const [tenantSnap, formSnap, questionsSnap] = await Promise.all([
        getDoc(doc(db, 'tenants', tenantId)),
        getDoc(doc(db, 'tenants', tenantId, 'forms', formId)),
        getDocs(
          query(collection(db, 'tenants', tenantId, 'forms', formId, 'questions'), orderBy('order'))
        ),
      ])
      setTenant(tenantSnap.exists() ? { id: tenantSnap.id, ...tenantSnap.data() } : null)
      setForm(formSnap.exists() ? { id: formSnap.id, ...formSnap.data() } : null)
      setQuestions(questionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    }
    load()
  }, [tenantId, formId])

  const primaryColor = tenant?.primaryColor || '#2563eb'

  const currentQuestion = questions[step - 1]
  const total = questions.length
  const progress = step === 0 ? 0 : (step / total) * 100

  const handleAnswer = (value) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }))
  }

  const handleNext = () => {
    if (step < total) {
      setStep((s) => s + 1)
    } else {
      handleSubmit()
    }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const responseRef = await addDoc(
        collection(db, 'tenants', tenantId, 'forms', formId, 'responses'),
        { answeredAt: serverTimestamp() }
      )
      await Promise.all(
        Object.entries(answers).map(([questionId, value]) =>
          addDoc(
            collection(db, 'tenants', tenantId, 'forms', formId, 'responses', responseRef.id, 'answers'),
            { questionId, value }
          )
        )
      )
      setDone(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!tenant || !form) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Pesquisa não encontrada.
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        {tenant.logoUrl ? (
          <img src={tenant.logoUrl} alt="Logo" className="h-8 object-contain" />
        ) : (
          <span className="font-bold text-slate-800">{tenant.name}</span>
        )}
        {step > 0 && !done && (
          <div className="flex-1 ml-4">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>{step} / {total}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${progress}%`, backgroundColor: primaryColor }}
              />
            </div>
          </div>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          {done ? (
            <ThankYou t={t} color={primaryColor} />
          ) : step === 0 ? (
            <StartScreen form={form} t={t} color={primaryColor} onStart={() => setStep(1)} />
          ) : (
            <QuestionScreen
              question={currentQuestion}
              answer={answers[currentQuestion.id]}
              onAnswer={handleAnswer}
              onNext={handleNext}
              onBack={() => setStep((s) => s - 1)}
              isLast={step === total}
              submitting={submitting}
              color={primaryColor}
              t={t}
            />
          )}
        </div>
      </main>
    </div>
  )
}

function StartScreen({ form, t, color, onStart }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 text-center">
      <h1 className="text-2xl font-bold text-slate-800 mb-3">{form.title}</h1>
      {form.description && (
        <p className="text-slate-500 mb-8">{form.description}</p>
      )}
      <button
        onClick={onStart}
        className="px-8 py-3 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-90"
        style={{ backgroundColor: color }}
      >
        {t('survey.start')}
      </button>
    </div>
  )
}

function QuestionScreen({ question, answer, onAnswer, onNext, onBack, isLast, submitting, color, t }) {
  const canProceed = answer !== undefined && answer !== ''

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
      <p className="text-lg font-semibold text-slate-800 mb-6">{question.text}</p>

      {question.type === 'rating' && (
        <RatingInput value={answer} onChange={onAnswer} color={color} />
      )}

      {question.type === 'multipleChoice' && (
        <MultipleChoiceInput
          options={question.options || []}
          value={answer}
          onChange={onAnswer}
          color={color}
        />
      )}

      {question.type === 'text' && (
        <textarea
          rows={4}
          value={answer || ''}
          onChange={(e) => onAnswer(e.target.value)}
          placeholder={t('survey.writeHere')}
          className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 resize-none"
          style={{ '--tw-ring-color': color }}
        />
      )}

      <div className="flex gap-3 mt-8">
        <button
          onClick={onBack}
          className="flex-1 border border-slate-300 text-slate-600 font-medium text-sm py-3 rounded-xl hover:bg-slate-50 transition-colors"
        >
          {t('survey.previous')}
        </button>
        <button
          onClick={onNext}
          disabled={!canProceed || submitting}
          className="flex-1 text-white font-semibold text-sm py-3 rounded-xl transition-opacity disabled:opacity-40 hover:opacity-90"
          style={{ backgroundColor: color }}
        >
          {submitting ? t('common.loading') : isLast ? t('survey.finish') : t('survey.next')}
        </button>
      </div>
    </div>
  )
}

function RatingInput({ value, onChange, color }) {
  const labels = ['', 'Péssimo', 'Ruim', 'Regular', 'Bom', 'Excelente']
  return (
    <div className="space-y-3">
      <div className="flex justify-between gap-2">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            onClick={() => onChange(score)}
            className={`flex-1 aspect-square rounded-xl border-2 text-lg font-bold transition-all ${
              value === score
                ? 'scale-110 shadow-md'
                : 'border-slate-200 text-slate-400 hover:border-slate-400'
            }`}
            style={
              value === score
                ? { borderColor: color, color: color, backgroundColor: `${color}15` }
                : {}
            }
          >
            {score}
          </button>
        ))}
      </div>
      {value && (
        <p className="text-center text-sm font-medium" style={{ color }}>
          {labels[value]}
        </p>
      )}
      <div className="flex justify-between text-xs text-slate-400">
        <span>Péssimo</span>
        <span>Excelente</span>
      </div>
    </div>
  )
}

function MultipleChoiceInput({ options, value, onChange, color }) {
  return (
    <div className="space-y-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
            value === opt
              ? 'shadow-sm'
              : 'border-slate-200 text-slate-700 hover:border-slate-400'
          }`}
          style={
            value === opt
              ? { borderColor: color, color: color, backgroundColor: `${color}10` }
              : {}
          }
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

function ThankYou({ t, color }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 text-center">
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mx-auto mb-6"
        style={{ backgroundColor: `${color}20` }}
      >
        ✓
      </div>
      <h2 className="text-2xl font-bold text-slate-800 mb-2">{t('survey.thankYou')}</h2>
      <p className="text-slate-500">{t('survey.thankYouSubtitle')}</p>
    </div>
  )
}
