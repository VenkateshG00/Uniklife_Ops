import { useState } from 'react'
import { CheckCircle2, ChevronRight, X, Zap, Users, CalendarDays, ClipboardList, Sparkles } from 'lucide-react'
import { cn } from '../lib/utils'

const STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to UniklifeOps',
    description: 'Your event operations platform. Let\'s get you set up in 2 minutes.',
    icon: Sparkles,
    color: 'text-brand-500',
  },
  {
    id: 'team',
    title: 'Invite Your Team',
    description: 'Add team members from Settings → Staff. Assign roles like Event Manager, Office Staff, or On-site Staff.',
    icon: Users,
    color: 'text-blue-500',
  },
  {
    id: 'event',
    title: 'Create Your First Event',
    description: 'Go to Events → New Event. Add dates, venue, and budget to get started with operations planning.',
    icon: CalendarDays,
    color: 'text-green-500',
  },
  {
    id: 'tasks',
    title: 'Set Up Tasks',
    description: 'Use Tasks to assign work. Try the board view for Kanban-style tracking, or Gantt for timelines.',
    icon: ClipboardList,
    color: 'text-amber-500',
  },
  {
    id: 'done',
    title: 'You\'re All Set!',
    description: 'Explore Reports for analytics, Docs for runbooks, and use Cmd+K to search anything.',
    icon: Zap,
    color: 'text-purple-500',
  },
]

interface Props {
  onComplete: () => void
}

export function OnboardingWizard({ onComplete }: Props) {
  const [step, setStep] = useState(0)
  const current = STEPS[step]
  const Icon = current.icon
  const isLast = step === STEPS.length - 1

  const handleNext = () => {
    if (isLast) {
      localStorage.setItem('onboarding-complete', 'true')
      onComplete()
    } else {
      setStep(s => s + 1)
    }
  }

  const handleSkip = () => {
    localStorage.setItem('onboarding-complete', 'true')
    onComplete()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="relative w-full max-w-lg mx-4 bg-white dark:bg-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Skip */}
        <button
          onClick={handleSkip}
          aria-label="Skip onboarding tour"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Progress dots */}
        <div className="flex justify-center gap-2 pt-8" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length} aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                i === step ? 'w-8 bg-brand-500' : i < step ? 'w-1.5 bg-brand-300' : 'w-1.5 bg-slate-200 dark:bg-slate-600',
              )}
            />
          ))}
        </div>

        {/* Content */}
        <div className="px-8 py-10 text-center">
          <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 bg-slate-50 dark:bg-slate-700', current.color)}>
            <Icon className="w-8 h-8" />
          </div>
          <h2 id="onboarding-title" className="text-xl font-bold text-slate-900 dark:text-white mb-3">
            {current.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            {current.description}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-8 pb-8">
          <button
            onClick={handleSkip}
            className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            Skip tour
          </button>
          <button
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
          >
            {isLast ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Get Started
              </>
            ) : (
              <>
                Next <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
