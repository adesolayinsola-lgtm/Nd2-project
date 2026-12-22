import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Lock, Mail, User, ArrowLeft, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Palette, UserCheck } from 'lucide-react';
import { Theme } from '../types/theme';
import { User as UserType, Role } from '../server/types';
import { useFirebaseAuth } from '../contexts/FirebaseProvider';
import { formatFriendlyFirebaseError } from '../lib/firebase';
import { USER_STORAGE_KEY } from '../utils/cookie';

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
  const { signInWithGoogle, signInWithEmail, registerWithEmail, sendPasswordReset } = useFirebaseAuth();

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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
  }, [initialMode]);

  // Handle Google Sign-In via Firebase Popup Auth (configured out of the box)
  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
    setGoogleLoading(true);
    try {
      const user = await signInWithGoogle(selectedRole);
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      setSuccessMsg(`Welcome, ${user.name}! Connected to Firebase.`);
      setTimeout(() => {
        onAuthSuccess(user);
      }, 200);
    } catch (err: any) {
      setErrorCode(err?.code || null);
      setErrorMsg(formatFriendlyFirebaseError(err, 'Google sign-in failed.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  // Handle Email + Password Sign In / Registration via Firebase Auth
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorCode(null);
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
        const user = await signInWithEmail(cleanEmail, password);
        localStorage.removeItem('canvrlab_logged_out');
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        setSuccessMsg(`Welcome back, ${user.name}!`);
        setTimeout(() => {
          onAuthSuccess(user);
        }, 200);
      } else if (mode === 'create-account') {
        const user = await registerWithEmail(fullName.trim(), cleanEmail, password, selectedRole);
        localStorage.removeItem('canvrlab_logged_out');
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        setSuccessMsg(`Account created! Check ${cleanEmail} to verify your email for cloud saves, or use Google Sign-In.`);
        setTimeout(() => {
          onAuthSuccess(user);
        }, 500);
      }
    } catch (err: any) {
      const code: string = err?.code || '';
      const expectedCodes = new Set([
        'auth/operation-not-allowed',
        'auth/email-already-in-use',
        'auth/invalid-credential',
        'auth/wrong-password',
        'auth/user-not-found',
        'auth/weak-password',
        'auth/too-many-requests',
        'auth/popup-closed-by-user',
      ]);
      if (!expectedCodes.has(code)) {
        console.error('[Firebase Auth Error]:', err);
      }
      setErrorCode(code || null);
      setErrorMsg(formatFriendlyFirebaseError(err, 'Authentication failed. Please verify your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password Submit via Firebase Auth
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordReset(cleanEmail);
      setForgotSuccess(true);
    } catch (err: any) {
      setErrorMsg(formatFriendlyFirebaseError(err, 'Unable to process password recovery request.'));
    } finally {
      setLoading(false);
    }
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
            <div className="leading-snug space-y-2">
              <p>{errorMsg}</p>
              {(errorCode === 'auth/email-already-in-use' || errorCode === 'auth/operation-not-allowed') && (
                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={googleLoading || loading}
                    className="font-heading font-bold text-[#f97316] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Continue with Google &rarr;
                  </button>
                  {errorCode === 'auth/email-already-in-use' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('sign-in');
                        setErrorMsg(null);
                        setErrorCode(null);
                      }}
                      className="font-heading font-bold text-stone-700 dark:text-stone-200 hover:underline cursor-pointer"
                    >
                      Switch to Sign In
                    </button>
                  )}
                </div>
              )}
            </div>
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
            {/* Primary Google Sign-In via Firebase Authentication */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
              className={`w-full py-2.5 px-4 rounded-xl border font-heading font-bold text-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50 ${
                isDark
                  ? 'bg-white text-stone-900 border-stone-200 hover:bg-stone-100'
                  : 'bg-white text-stone-900 border-stone-300 hover:bg-stone-50 shadow-xs'
              }`}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            <div className="relative flex items-center py-0.5">
              <div className={`flex-grow border-t ${isDark ? 'border-stone-800' : 'border-stone-200'}`} />
              <span className="shrink mx-3 text-[10px] font-mono uppercase tracking-wider text-stone-500">
                or continue with email
              </span>
              <div className={`flex-grow border-t ${isDark ? 'border-stone-800' : 'border-stone-200'}`} />
            </div>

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
          </div>
        )}
      </div>

      {/* Security Compliance Footnote */}
      <div className="mt-8 text-center text-xs text-stone-600 dark:text-stone-400 space-y-1">
        <p className="flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Secured by Firebase Authentication &amp; Cloud Firestore</span>
        </p>
        <p className="text-[11px] opacity-75">
          &copy; {new Date().getFullYear()} CanvrLab Studio. All rights reserved.
        </p>
      </div>
    </div>
  );
};
