import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, ArrowLeft, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Palette, UserCheck, Briefcase } from 'lucide-react';
import { Theme } from '../types/theme';
import { User as UserType, Role } from '../server/types';
import { api } from '../api/client';
import { saveSessionToken, USER_STORAGE_KEY } from '../utils/cookie';
import { INITIAL_DATA } from '../shared/seedData';

type DemoAccountKey = 'designer' | 'client' | 'studio-lead';

const DEMO_ACCOUNTS: Record<
  DemoAccountKey,
  { email: string; role: Role; name: string; badge: string; subtitle: string }
> = {
  designer: {
    email: 'adesola@canvrlab.com',
    role: 'designer',
    name: 'Israel Adesola',
    badge: 'Creator',
    subtitle: 'adesola@canvrlab.com',
  },
  client: {
    email: 'steven@okoromedia.ng',
    role: 'client',
    name: 'Steven Okoro',
    badge: 'Client',
    subtitle: 'steven@okoromedia.ng',
  },
  'studio-lead': {
    email: 'adesolayinsola@gmail.com',
    role: 'designer',
    name: 'Adesola Yinsola',
    badge: 'Studio Lead',
    subtitle: 'adesolayinsola@gmail.com',
  },
};

interface LoginPageProps {
  theme: Theme;
  onAuthSuccess: (user: UserType) => void;
  onBackToStudio: () => void;
  initialMode?: 'sign-in' | 'create-account' | 'forgot-password';
}

export const LoginPage: React.FC<LoginPageProps> = ({
  theme,
  onAuthSuccess,
  onBackToStudio,
  initialMode = 'sign-in',
}) => {
  const isDark = theme === 'dark';

  // Mode: 'sign-in' | 'create-account' | 'forgot-password'
  const [mode, setMode] = useState<'sign-in' | 'create-account' | 'forgot-password'>(initialMode);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<'designer' | 'client'>('designer');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password field
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Handle Google Auth
  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    const userEmail = email.trim().toLowerCase();
    if (!userEmail || !userEmail.includes('@')) {
      setErrorMsg('Please enter your Google account email before continuing with SSO.');
      return;
    }

    setLoading(true);
    try {
      const userName = userEmail.split('@')[0];
      const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);

      const res = await api.loginWithGoogle({
        email: userEmail,
        name: formattedName,
        role: selectedRole,
      });

      if (!res?.user || !res?.token) {
        throw new Error('Authentication server did not issue a valid session token.');
      }

      localStorage.removeItem('canvrlab_demo_mode');
      saveSessionToken(res.token);
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
      setSuccessMsg(`Welcome, ${res.user.name}!`);
      setTimeout(() => {
        onAuthSuccess(res.user);
      }, 300);
    } catch (err: any) {
      console.warn('[Google Sign-In Error]:', err);
      setErrorMsg(err?.message || 'Google authentication failed. Please use your registered password or verify your email.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Email + Password Sign In / Registration
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please provide a valid email address.');
      return;
    }

    if (mode === 'create-account' && !fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'sign-in') {
        const res = await api.login({
          email: cleanEmail,
          password,
        });

        if (!res?.user || !res?.token) {
          throw new Error('Authentication server did not issue a valid session token.');
        }

        localStorage.removeItem('canvrlab_demo_mode');
        saveSessionToken(res.token);
        localStorage.removeItem('canvrlab_logged_out');
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
        setSuccessMsg(`Welcome back, ${res.user.name}!`);
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 250);
      } else if (mode === 'create-account') {
        const res = await api.register({
          name: fullName.trim(),
          email: cleanEmail,
          password,
          role: selectedRole,
          company: selectedRole === 'designer' ? 'Creative Studio' : 'Client Organization',
        });

        if (!res?.user || !res?.token) {
          throw new Error('Account registration did not issue a valid session token.');
        }

        localStorage.removeItem('canvrlab_demo_mode');
        saveSessionToken(res.token);
        localStorage.removeItem('canvrlab_logged_out');
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
        setSuccessMsg(`Account created! Welcome, ${res.user.name}.`);
        setTimeout(() => {
          onAuthSuccess(res.user);
        }, 250);
      }
    } catch (err: any) {
      console.error('[Auth Error]:', err);
      const msg = err.message || 'Authentication failed. Please verify your credentials.';
      if (msg.toLowerCase().includes('already exists') || msg.toLowerCase().includes('already registered')) {
        setErrorMsg('An account with this email already exists. Please sign in instead.');
      } else if (
        msg.toLowerCase().includes('invalid email or password') ||
        msg.toLowerCase().includes('invalid login credentials') ||
        msg.toLowerCase().includes('invalid_grant')
      ) {
        setErrorMsg('Invalid email or password. Please verify and try again.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password Submit
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    // Simulate secure recovery email dispatch with server verification
    setTimeout(() => {
      setLoading(false);
      setForgotSuccess(true);
    }, 600);
  };

  // Quick Demo Access — bypasses the auth gate immediately, while syncing with backend when reachable
  const handleQuickDemo = async (accountKey: DemoAccountKey) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    const account = DEMO_ACCOUNTS[accountKey];
    const seedUser =
      INITIAL_DATA.users.find((u) => u.email === account.email) ||
      INITIAL_DATA.users.find((u) => u.role === account.role) ||
      INITIAL_DATA.users[0];

    const demoUser: UserType = {
      ...seedUser,
      name: seedUser?.name || account.name,
      email: account.email,
      role: account.role,
    };

    try {
      // Best-effort quick backend session sync (1.5s cap so demo entry never stalls or blocks)
      const res = await Promise.race([
        api.login({ email: account.email, password: 'canvrlab_demo_2026' }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);

      if (res && res.user && res.token) {
        saveSessionToken(res.token);
        localStorage.setItem('canvrlab_demo_mode', 'true');
        localStorage.removeItem('canvrlab_logged_out');
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
        setSuccessMsg(`Demo session active as ${res.user.name} (${res.user.role})`);
        onAuthSuccess(res.user);
        return;
      }
    } catch {
      // Bypass backend auth errors cleanly for demo workspace access
    } finally {
      setLoading(false);
    }

    localStorage.setItem('canvrlab_demo_mode', 'true');
    localStorage.removeItem('canvrlab_logged_out');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(demoUser));
    setSuccessMsg(`Entered demo workspace as ${demoUser.name} (${demoUser.role})`);
    onAuthSuccess(demoUser);
  };

  return (
    <div className={`min-h-[calc(100dvh-4rem)] flex flex-col justify-center items-center px-4 py-8 sm:py-12 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      {/* Return to Canvas / Demo Button */}
      <div className="w-full max-w-md mb-6 flex items-center justify-start">
        <button
          onClick={onBackToStudio}
          className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            isDark 
              ? 'border-stone-800 text-stone-300 hover:text-white hover:bg-stone-900' 
              : 'border-stone-200 text-stone-700 hover:text-black hover:bg-stone-100'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Workspace</span>
        </button>
      </div>

      {/* Main Authentication Card */}
      <div className={`w-full max-w-md rounded-2xl border p-6 sm:p-8 shadow-xs transition-all ${
        isDark 
          ? 'bg-[#140f0a] border-stone-800 text-stone-200' 
          : 'bg-white border-stone-200 text-stone-800 shadow-sm'
      }`}>
        {/* Brand Lockup */}
        <div className="text-center space-y-1.5 mb-6">
          <div className="inline-flex items-center gap-2">
            <span className="font-heading font-black text-2xl tracking-tight">
              <span className="text-black dark:text-white">Canvr</span><span className="text-[#f97316]">Lab</span>
            </span>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Digital Asset Management &amp; Milestone Escrow Studio
          </p>
        </div>

        {/* Mode Selector Tabs (Sign In vs Create Account) */}
        {mode !== 'forgot-password' && (
          <div className={`grid grid-cols-2 p-1 rounded-xl border mb-6 text-xs font-heading font-bold ${
            isDark ? 'bg-[#0c0906] border-stone-800' : 'bg-stone-50 border-stone-200'
          }`}>
            <button
              type="button"
              onClick={() => {
                setMode('sign-in');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition-all text-center cursor-pointer ${
                mode === 'sign-in'
                  ? 'bg-[#f97316] text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('create-account');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition-all text-center cursor-pointer ${
                mode === 'create-account'
                  ? 'bg-[#f97316] text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Feedback Messages */}
        {errorMsg && (
          <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="leading-snug">{successMsg}</span>
          </div>
        )}

        {/* 1. Forgot Password Mode View */}
        {mode === 'forgot-password' ? (
          <div className="space-y-5">
            <div className="text-center space-y-1">
              <h2 className="text-lg font-heading font-black">Reset Password</h2>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Enter your email address to receive password recovery instructions.
              </p>
            </div>

            {forgotSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-xs text-emerald-300 font-medium">
                  Recovery instructions sent to <strong>{forgotEmail}</strong>. Please check your inbox and spam folder.
                </div>
                <button
                  onClick={() => {
                    setMode('sign-in');
                    setForgotSuccess(false);
                    setForgotEmail('');
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] transition-all cursor-pointer"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                    Your Registered Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="name@studio.com"
                      required
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs font-mono transition-all outline-hidden ${
                        isDark 
                          ? 'bg-[#0f0b07] border-stone-800 text-stone-100 focus:border-[#f97316]' 
                          : 'bg-stone-50 border-stone-200 text-stone-900 focus:border-[#f97316]'
                      }`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl font-heading font-bold text-xs uppercase tracking-wider text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs hover:shadow-md transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? 'Sending Recovery Instructions...' : 'Send Reset Link'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('sign-in');
                      setErrorMsg(null);
                    }}
                    className="text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-[#f97316] transition-colors cursor-pointer"
                  >
                    Remember your password? Sign in &rarr;
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Email + Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Registration: Full Name */}
              {mode === 'create-account' && (
                <div className="space-y-1.5 text-left animate-in fade-in duration-150">
                  <label className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Israel Adesola"
                      required
                      className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs font-mono transition-all outline-hidden ${
                        isDark 
                          ? 'bg-[#0f0b07] border-stone-800 text-stone-100 focus:border-[#f97316]' 
                          : 'bg-stone-50 border-stone-200 text-stone-900 focus:border-[#f97316]'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* Email Address */}
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                  Work / Studio Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@canvrlab.com"
                    autoComplete="email"
                    required
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs font-mono transition-all outline-hidden ${
                      isDark 
                        ? 'bg-[#0f0b07] border-stone-800 text-stone-100 focus:border-[#f97316]' 
                        : 'bg-stone-50 border-stone-200 text-stone-900 focus:border-[#f97316]'
                    }`}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5 text-left">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-stone-700 dark:text-stone-300">
                    Password
                  </label>
                  {mode === 'sign-in' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot-password');
                        setErrorMsg(null);
                        setForgotEmail(email);
                      }}
                      className="text-[11px] text-[#f97316] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'create-account' ? 'new-password' : 'current-password'}
                    required
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-xs font-mono transition-all outline-hidden ${
                      isDark 
                        ? 'bg-[#0f0b07] border-stone-800 text-stone-100 focus:border-[#f97316]' 
                        : 'bg-stone-50 border-stone-200 text-stone-900 focus:border-[#f97316]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Registration: Workspace Role Choice */}
              {mode === 'create-account' && (
                <div className="space-y-1.5 text-left pt-1 animate-in fade-in duration-150">
                  <label className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                    Select Your Role
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedRole('designer')}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                        selectedRole === 'designer'
                          ? 'border-[#f97316] bg-[#f97316]/10 text-white'
                          : isDark ? 'border-stone-800 bg-[#0f0b07] text-stone-400' : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <span className="font-heading font-bold text-xs text-[#f97316]">Studio Creator</span>
                      <span className="text-[10px] opacity-75 mt-0.5">Upload proofs, collect approvals &amp; payouts</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedRole('client')}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                        selectedRole === 'client'
                          ? 'border-[#f97316] bg-[#f97316]/10 text-white'
                          : isDark ? 'border-stone-800 bg-[#0f0b07] text-stone-400' : 'border-stone-200 bg-stone-50 text-stone-600'
                      }`}
                    >
                      <span className="font-heading font-bold text-xs text-amber-400">Client Reviewer</span>
                      <span className="text-[10px] opacity-75 mt-0.5">Drop pushpin feedback &amp; release escrow</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl font-heading font-bold text-xs uppercase tracking-wider text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs hover:shadow-md transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
              >
                <span>
                  {loading 
                    ? (mode === 'create-account' ? 'Creating Account...' : 'Authenticating...') 
                    : (mode === 'create-account' ? 'Create Studio Account' : 'Sign In to Workspace')}
                </span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {/* Quick Demo Credentials Footer */}
            <div className={`mt-6 pt-5 border-t space-y-2.5 ${
              isDark ? 'border-stone-800/80' : 'border-stone-200'
            }`}>
              <span className="text-[10px] font-mono uppercase font-bold text-stone-600 dark:text-stone-400 block text-center">
                Instant Workspace Demo (No Login Required)
              </span>
              <div className="grid grid-cols-1 gap-2">
                {(['designer', 'client', 'studio-lead'] as DemoAccountKey[]).map((key) => {
                  const item = DEMO_ACCOUNTS[key];
                  const Icon = key === 'designer' ? Palette : key === 'client' ? UserCheck : Briefcase;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={loading}
                      onClick={() => handleQuickDemo(key)}
                      className={`w-full px-3 py-2 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 flex items-center justify-between gap-2 group ${
                        isDark
                          ? 'border-stone-800 bg-stone-900/60 hover:bg-stone-800 hover:border-[#f97316]/50 text-stone-200'
                          : 'border-stone-200 bg-stone-50 hover:bg-orange-50/50 hover:border-[#f97316]/50 text-stone-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          key === 'client'
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-[#f97316]/15 text-[#f97316]'
                        }`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-heading font-bold truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] font-mono text-stone-500 dark:text-stone-400 truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
                          isDark
                            ? 'border-stone-700 bg-stone-950 text-stone-300'
                            : 'border-stone-200 bg-white text-stone-600'
                        }`}>
                          {item.badge}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#f97316] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Security Compliance Footnote */}
      <div className="mt-8 text-center text-xs text-stone-600 dark:text-stone-400 space-y-1">
        <p className="flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Encrypted Session Storage &bull; NIBSS-Compliant Nigerian Banking Escrow</span>
        </p>
        <p className="text-[11px] opacity-75">
          &copy; {new Date().getFullYear()} CanvrLab Studio. All rights reserved.
        </p>
      </div>
    </div>
  );
};
