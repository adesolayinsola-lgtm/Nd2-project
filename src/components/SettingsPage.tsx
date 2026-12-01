import React, { useState } from 'react';
import { 
  Sun, 
  Moon, 
  Monitor, 
  Check, 
  ArrowLeft, 
  Sliders, 
  Eye, 
  ShieldCheck, 
  RotateCcw, 
  Palette,
  Bell,
  Coins,
  Layers
} from 'lucide-react';
import { Theme } from '../types/theme';

interface SettingsPageProps {
  theme: Theme;
  onToggleTheme: () => void;
  onGoToDashboard: () => void;
  onResetDemo?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  onToggleTheme,
  onGoToDashboard,
  onResetDemo,
}) => {
  const isDark = theme === 'dark';

  // Local studio preferences
  const [defaultTool, setDefaultTool] = useState<'pin' | 'pan'>('pin');
  const [defaultRulers, setDefaultRulers] = useState(false);
  const [defaultGrid, setDefaultGrid] = useState(false);
  const [watermarkDensity, setWatermarkDensity] = useState<'subtle' | 'standard' | 'high'>('standard');
  const [soundEffects, setSoundEffects] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSavePreferences = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className={`min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors select-none ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header Breadcrumb & Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-black/10 dark:border-white/10">
          <div className="space-y-1">
            <button
              onClick={onGoToDashboard}
              className="text-xs font-mono font-bold text-[#f97316] hover:underline flex items-center gap-1.5 cursor-pointer mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </button>
            <h1 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
              Studio Settings
            </h1>
            <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
              Customize your workspace appearance, proofing canvas defaults, and studio controls.
            </p>
          </div>

          {savedSuccess && (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold flex items-center gap-2 animate-in fade-in">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Preferences Saved</span>
            </div>
          )}
        </div>

        {/* 1. Interface Appearance & Light Mode Selection */}
        <section className={`p-6 sm:p-8 rounded-3xl border transition-all shadow-sm ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200'
        }`}>
          <div className="flex items-center gap-2.5 mb-2">
            <Palette className="w-5 h-5 text-[#f97316]" />
            <h2 className="text-base sm:text-lg font-heading font-bold">
              Interface Appearance
            </h2>
          </div>
          <p className={`text-xs mb-6 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            Select your preferred display theme. Choose Light Studio for daylight clarity or Dark Studio for high-contrast client sessions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Light Studio Option */}
            <div
              onClick={() => {
                if (isDark) onToggleTheme();
              }}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-4 group ${
                !isDark
                  ? 'border-[#f97316] bg-amber-500/[0.04] shadow-md ring-2 ring-[#f97316]/20'
                  : isDark ? 'border-stone-800 bg-[#1c150e] hover:border-stone-700' : 'border-stone-200 bg-stone-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shadow-xs">
                    <Sun className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-sm text-stone-900 dark:text-stone-100">
                      Light Studio
                    </h3>
                    <span className="text-[11px] font-mono opacity-70 block">
                      Warm Ivory &amp; Canvas Grain
                    </span>
                  </div>
                </div>

                {!isDark && (
                  <span className="w-6 h-6 rounded-full bg-[#f97316] text-white flex items-center justify-center text-xs shadow-xs">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </div>

              {/* Mini Preview Box */}
              <div className="p-3 rounded-xl bg-[#faf9f6] border border-stone-200 shadow-inner space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-stone-700">
                  <span className="font-bold">#PRO-2026</span>
                  <span className="text-emerald-700 font-bold">Approved</span>
                </div>
                <div className="h-2 w-3/4 rounded-full bg-stone-300" />
                <div className="h-2 w-1/2 rounded-full bg-amber-500/50" />
              </div>
            </div>

            {/* Dark Studio Option */}
            <div
              onClick={() => {
                if (!isDark) onToggleTheme();
              }}
              className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-4 group ${
                isDark
                  ? 'border-[#f97316] bg-orange-500/[0.06] shadow-md ring-2 ring-[#f97316]/20'
                  : 'border-stone-200 bg-stone-50 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-stone-900 text-amber-300 flex items-center justify-center shadow-xs border border-stone-800">
                    <Moon className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-sm text-stone-900 dark:text-stone-100">
                      Dark Studio
                    </h3>
                    <span className="text-[11px] font-mono opacity-70 block">
                      Deep Charcoal &amp; Liquid Amber
                    </span>
                  </div>
                </div>

                {isDark && (
                  <span className="w-6 h-6 rounded-full bg-[#f97316] text-white flex items-center justify-center text-xs shadow-xs">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </div>

              {/* Mini Preview Box */}
              <div className="p-3 rounded-xl bg-[#0f0c08] border border-stone-800 shadow-inner space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono text-stone-300">
                  <span className="font-bold">#PRO-2026</span>
                  <span className="text-emerald-400 font-bold">Approved</span>
                </div>
                <div className="h-2 w-3/4 rounded-full bg-stone-700" />
                <div className="h-2 w-1/2 rounded-full bg-[#f97316]/70" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Proofing Canvas Behavior */}
        <section className={`p-6 sm:p-8 rounded-3xl border transition-all shadow-sm ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200'
        }`}>
          <div className="flex items-center gap-2.5 mb-2">
            <Sliders className="w-5 h-5 text-[#f97316]" />
            <h2 className="text-base sm:text-lg font-heading font-bold">
              Canvas Review Defaults
            </h2>
          </div>
          <p className={`text-xs mb-6 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            Fine-tune default proofing tools and coordinate precision settings.
          </p>

          <div className="space-y-4 text-xs">
            {/* Default Tool Selection */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-black/5 dark:border-white/5">
              <div>
                <span className="font-heading font-bold block">Default Active Canvas Tool</span>
                <span className="text-[11px] opacity-70">Tool selected when opening a new proof deliverable</span>
              </div>
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/5 dark:bg-white/5">
                <button
                  onClick={() => setDefaultTool('pin')}
                  className={`px-3 py-1.5 rounded-lg font-bold font-mono transition-all cursor-pointer ${
                    defaultTool === 'pin' ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  Pushpin Tool
                </button>
                <button
                  onClick={() => setDefaultTool('pan')}
                  className={`px-3 py-1.5 rounded-lg font-bold font-mono transition-all cursor-pointer ${
                    defaultTool === 'pan' ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  Pan / Hand Tool
                </button>
              </div>
            </div>

            {/* Rulers Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-black/5 dark:border-white/5">
              <div>
                <span className="font-heading font-bold block">Sub-pixel Metric Rulers</span>
                <span className="text-[11px] opacity-70">Always display millimeter &amp; pixel rulers on canvas stage</span>
              </div>
              <input
                type="checkbox"
                checked={defaultRulers}
                onChange={(e) => setDefaultRulers(e.target.checked)}
                className="w-4 h-4 rounded text-[#f97316] focus:ring-[#f97316] cursor-pointer"
              />
            </div>

            {/* Grid Overlay Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-black/5 dark:border-white/5">
              <div>
                <span className="font-heading font-bold block">Sizing Grid Lines</span>
                <span className="text-[11px] opacity-70">Display coordinate grid overlay behind rendered assets</span>
              </div>
              <input
                type="checkbox"
                checked={defaultGrid}
                onChange={(e) => setDefaultGrid(e.target.checked)}
                className="w-4 h-4 rounded text-[#f97316] focus:ring-[#f97316] cursor-pointer"
              />
            </div>

            {/* Watermark Preset */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-black/5 dark:border-white/5">
              <div>
                <span className="font-heading font-bold block">Encrypted Watermark Pattern</span>
                <span className="text-[11px] opacity-70">Default protection overlay density on draft assets</span>
              </div>
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/5 dark:bg-white/5">
                {(['subtle', 'standard', 'high'] as const).map((density) => (
                  <button
                    key={density}
                    onClick={() => setWatermarkDensity(density)}
                    className={`px-3 py-1.5 rounded-lg font-bold font-mono capitalize transition-all cursor-pointer ${
                      watermarkDensity === density ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {density}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Escrow & Currency Preferences */}
        <section className={`p-6 sm:p-8 rounded-3xl border transition-all shadow-sm ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200'
        }`}>
          <div className="flex items-center gap-2.5 mb-2">
            <Coins className="w-5 h-5 text-[#f97316]" />
            <h2 className="text-base sm:text-lg font-heading font-bold">
              Escrow &amp; Currency Custody
            </h2>
          </div>
          <p className={`text-xs mb-6 ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
            Milestone financial custody is bound to Nigerian Naira banking rails.
          </p>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1.5">
            <div className="font-heading font-bold text-amber-500">
              Primary Settlement Currency: Nigerian Naira (₦ NGN)
            </div>
            <p className="opacity-80 leading-relaxed font-sans">
              All deliverable milestone escrows, cryptographic ledger blocks, and disbursements are executed in Nigerian Naira according to NDPR bank-grade security standards.
            </p>
          </div>
        </section>

        {/* 4. Action Save & Reset Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          {onResetDemo && (
            <button
              onClick={onResetDemo}
              className="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 hover:bg-stone-500/10 text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
              <span>Reset Google Demo Deliverable</span>
            </button>
          )}

          <div className="flex items-center gap-3 ml-auto">
            <button
              onClick={onGoToDashboard}
              className="px-5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-heading font-bold hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleSavePreferences}
              className="px-6 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] active:scale-95 text-white font-heading font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Save Preferences</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
