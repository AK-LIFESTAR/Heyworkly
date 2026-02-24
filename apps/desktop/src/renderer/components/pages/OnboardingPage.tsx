import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Key, Shield, Rocket, ArrowRight, ArrowLeft, Check, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { cn } from '../../lib/utils';

const STEPS = [
  { id: 'welcome', title: 'Welcome', icon: Sparkles },
  { id: 'apikey', title: 'API Key', icon: Key },
  { id: 'security', title: 'Security', icon: Shield },
  { id: 'ready', title: 'Ready', icon: Rocket },
];

const TIERS = [
  { tier: 0, label: 'Read Only', desc: 'Agent can only read and observe. Safest mode.', color: 'border-blue-500/50 bg-blue-500/5' },
  { tier: 1, label: 'Guided', desc: 'You confirm each action before execution.', color: 'border-green-500/50 bg-green-500/5' },
  { tier: 2, label: 'Scoped', desc: 'Auto-execute within defined boundaries.', color: 'border-yellow-500/50 bg-yellow-500/5' },
  { tier: 3, label: 'Autonomous', desc: 'Full access. Everything is logged.', color: 'border-red-500/50 bg-red-500/5' },
];

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? 200 : -200, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? -200 : 200, opacity: 0 }),
};

interface OnboardingPageProps {
  onComplete: () => void;
}

export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [securityTier, setSecurityTier] = useState(1);
  const [saving, setSaving] = useState(false);

  const goNext = () => {
    if (step < STEPS.length - 1) { setDirection(1); setStep(step + 1); }
  };

  const goBack = () => {
    if (step > 0) { setDirection(-1); setStep(step - 1); }
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const api = (window as any).heyworkly;
      if (api?.settings) {
        if (apiKey) await api.settings.set('apiKey', apiKey);
        await api.settings.set('securityTier', String(securityTier));
        await api.settings.set('onboarding_completed', 'true');
      }
    } catch { /* fallthrough */ }
    setSaving(false);
    onComplete();
  };

  const canProceed = step === 0 || (step === 1 && apiKey.length > 5) || step === 2 || step === 3;

  return (
    <div className="h-screen bg-hw-bg flex items-center justify-center">
      <div className="w-full max-w-lg">
        <div className="flex justify-center mb-8 gap-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all',
                i < step ? 'bg-hw-accent text-white' :
                i === step ? 'bg-hw-accent/20 text-hw-accent border border-hw-accent' :
                'bg-hw-surface text-hw-text-tertiary border border-hw-border'
              )}>
                {i < step ? <Check size={14} /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn('w-8 h-0.5 rounded', i < step ? 'bg-hw-accent' : 'bg-hw-border')} />
              )}
            </div>
          ))}
        </div>

        <div className="bg-hw-surface border border-hw-border rounded-2xl p-8 min-h-[360px] flex flex-col relative overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {step === 0 && (
              <motion.div key="welcome" custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }} className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-hw-accent/10 flex items-center justify-center mb-6">
                  <Sparkles size={32} className="text-hw-accent" />
                </div>
                <h2 className="text-2xl font-semibold text-hw-text mb-2">Welcome to HeyWorkly</h2>
                <p className="text-sm text-hw-text-secondary max-w-sm leading-relaxed">
                  Your AI-powered digital workforce. Automate tasks across email, files, browser, and 78+ SaaS apps — all running locally on your machine.
                </p>
                <p className="text-xs text-hw-text-tertiary mt-4">Let's get you set up in 2 minutes.</p>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="apikey" custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-hw-accent/10"><Key size={20} className="text-hw-accent" /></div>
                  <div>
                    <h2 className="text-lg font-semibold text-hw-text">Connect to AI Models</h2>
                    <p className="text-xs text-hw-text-secondary">HeyWorkly uses OpenRouter to access 100+ AI models</p>
                  </div>
                </div>
                <div className="space-y-4 flex-1">
                  <div>
                    <label className="text-sm text-hw-text mb-1.5 block">OpenRouter API Key</label>
                    <div className="flex items-center gap-2">
                      <input type={showKey ? 'text' : 'password'} value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-or-v1-..." className="flex-1 bg-hw-bg border border-hw-border rounded-lg px-3 py-2.5 text-sm text-hw-text placeholder:text-hw-text-tertiary outline-none focus:border-hw-accent transition-colors" autoFocus />
                      <button onClick={() => setShowKey(!showKey)} className="p-2.5 text-hw-text-tertiary hover:text-hw-text transition-colors">
                        {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                  <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-hw-accent hover:underline">
                    <ExternalLink size={12} /> Get your free API key at openrouter.ai
                  </a>
                  <div className="bg-hw-bg rounded-lg p-3 text-xs text-hw-text-tertiary leading-relaxed">
                    Your key stays on your machine. HeyWorkly never sends it to our servers — requests go directly to OpenRouter.
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="security" custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }} className="flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-hw-accent/10"><Shield size={20} className="text-hw-accent" /></div>
                  <div>
                    <h2 className="text-lg font-semibold text-hw-text">Security Level</h2>
                    <p className="text-xs text-hw-text-secondary">How much autonomy should your agent have?</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 flex-1">
                  {TIERS.map((t) => (
                    <button key={t.tier} onClick={() => setSecurityTier(t.tier)} className={cn('p-4 rounded-xl border text-left transition-all', securityTier === t.tier ? t.color : 'border-hw-border hover:border-hw-accent/30')}>
                      <div className="text-sm font-medium text-hw-text">Tier {t.tier} — {t.label}</div>
                      <div className="text-xs text-hw-text-tertiary mt-1.5 leading-relaxed">{t.desc}</div>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-hw-text-tertiary mt-4 text-center">
                  Recommended: <strong className="text-hw-text">Tier 1 (Guided)</strong> for new users. You can change this anytime in Settings.
                </p>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="ready" custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.25 }} className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-hw-success/10 flex items-center justify-center mb-6">
                  <Rocket size={32} className="text-hw-success" />
                </div>
                <h2 className="text-2xl font-semibold text-hw-text mb-2">You're all set!</h2>
                <p className="text-sm text-hw-text-secondary max-w-sm leading-relaxed">
                  Head to the Agent Chat to give your first task, or explore the Dashboard to monitor your AI workforce.
                </p>
                <div className="mt-6 text-xs text-hw-text-tertiary space-y-1.5">
                  <p>Connect to 78+ apps via Composio in Settings &gt; MCP Servers</p>
                  <p>Set budget limits in Settings &gt; Budget Limits</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between mt-6 pt-4 border-t border-hw-border">
            <div>
              {step > 0 && (
                <button onClick={goBack} className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-hw-text-secondary hover:text-hw-text transition-colors">
                  <ArrowLeft size={14} /> Back
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              {step < STEPS.length - 1 && (
                <button onClick={handleFinish} className="text-xs text-hw-text-tertiary hover:text-hw-text transition-colors">Skip setup</button>
              )}
              {step < STEPS.length - 1 ? (
                <button onClick={goNext} disabled={!canProceed} className="flex items-center gap-1.5 px-4 py-2 bg-hw-accent text-white text-sm font-medium rounded-lg hover:bg-hw-accent-hover disabled:opacity-50 transition-all">
                  Continue <ArrowRight size={14} />
                </button>
              ) : (
                <button onClick={handleFinish} disabled={saving} className="flex items-center gap-1.5 px-6 py-2 bg-hw-accent text-white text-sm font-medium rounded-lg hover:bg-hw-accent-hover disabled:opacity-50 transition-all">
                  {saving ? 'Saving...' : 'Get Started'} <Rocket size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
