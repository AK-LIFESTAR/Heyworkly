import { create } from 'zustand';

interface SettingsState {
  apiKey: string;
  defaultModel: string;
  securityTier: 0 | 1 | 2 | 3;
  dailyBudget: number;
  perTaskBudget: number;
  monthlyBudget: number;
  voiceEnabled: boolean;
  ttsVoice: string;
  sttProvider: string;
  voiceLanguage: string;
  setApiKey: (key: string) => void;
  setDefaultModel: (model: string) => void;
  setSecurityTier: (tier: 0 | 1 | 2 | 3) => void;
  setBudget: (type: 'daily' | 'perTask' | 'monthly', amount: number) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setTtsVoice: (voice: string) => void;
  setSttProvider: (provider: string) => void;
  setVoiceLanguage: (lang: string) => void;
  loadFromBridge: () => Promise<void>;
  saveAll: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  apiKey: '',
  defaultModel: 'anthropic/claude-sonnet-4-6',
  securityTier: 1,
  dailyBudget: 5.0,
  perTaskBudget: 0.5,
  monthlyBudget: 100.0,
  voiceEnabled: false,
  ttsVoice: 'alloy',
  sttProvider: 'browser',
  voiceLanguage: 'en-US',

  setApiKey: (key) => set({ apiKey: key }),
  setDefaultModel: (model) => set({ defaultModel: model }),
  setSecurityTier: (tier) => set({ securityTier: tier }),
  setBudget: (type, amount) => {
    if (type === 'daily') set({ dailyBudget: amount });
    else if (type === 'perTask') set({ perTaskBudget: amount });
    else set({ monthlyBudget: amount });
  },
  setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),
  setTtsVoice: (voice) => set({ ttsVoice: voice }),
  setSttProvider: (provider) => set({ sttProvider: provider }),
  setVoiceLanguage: (lang) => set({ voiceLanguage: lang }),

  loadFromBridge: async () => {
    try {
      const all = await window.heyworkly.settings.getAll();
      set({
        apiKey: all['apiKey'] ?? '',
        defaultModel: all['defaultModel'] ?? 'anthropic/claude-sonnet-4-6',
        securityTier: Number(all['securityTier'] ?? '1') as 0 | 1 | 2 | 3,
        dailyBudget: Number(all['dailyBudget'] ?? '5'),
        perTaskBudget: Number(all['perTaskBudget'] ?? '0.5'),
        monthlyBudget: Number(all['monthlyBudget'] ?? '100'),
        voiceEnabled: all['voiceEnabled'] === 'true',
        ttsVoice: all['ttsVoice'] ?? 'alloy',
        sttProvider: all['sttProvider'] ?? 'browser',
        voiceLanguage: all['voiceLanguage'] ?? 'en-US',
      });
    } catch {
      // Settings bridge not available in dev mode
    }
  },

  saveAll: async () => {
    const state = get();
    try {
      await window.heyworkly.settings.set('apiKey', state.apiKey);
      await window.heyworkly.settings.set('defaultModel', state.defaultModel);
      await window.heyworkly.settings.set('securityTier', String(state.securityTier));
      await window.heyworkly.settings.set('dailyBudget', String(state.dailyBudget));
      await window.heyworkly.settings.set('perTaskBudget', String(state.perTaskBudget));
      await window.heyworkly.settings.set('monthlyBudget', String(state.monthlyBudget));
      await window.heyworkly.settings.set('voiceEnabled', String(state.voiceEnabled));
      await window.heyworkly.settings.set('ttsVoice', state.ttsVoice);
      await window.heyworkly.settings.set('sttProvider', state.sttProvider);
      await window.heyworkly.settings.set('voiceLanguage', state.voiceLanguage);
    } catch {
      // Settings bridge not available in dev mode
    }
  },
}));
