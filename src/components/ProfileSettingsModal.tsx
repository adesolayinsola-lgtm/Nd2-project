import React, { useState, useEffect, useId, useRef } from 'react';
import {
  User as UserIcon,
  Mail,
  Lock,
  LogOut,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  X,
  Briefcase,
  ArrowLeft,
  KeyRound,
  ShieldCheck,
  Upload,
  Image as ImageIcon,
  Sliders,
  FileText,
  Layers,
  ChevronRight,
  ExternalLink,
  WifiOff,
  Sun,
  Moon,
} from 'lucide-react';
import { User, Role, Project } from '../server/types';
import { Theme } from '../types/theme';
import { useFirebaseAuth } from '../contexts/FirebaseProvider';
import { formatFriendlyFirebaseError } from '../lib/firebase';
import { firestoreService } from '../services/firestoreService';
import { clearSessionToken, USER_STORAGE_KEY } from '../utils/cookie';
import { prepareImageDataUrl } from '../utils/imageUpload';
import { INITIAL_DATA } from '../shared/seedData';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User | null;
  currentRole?: Role;
  designerUser?: User;
  clientUser?: User;
  projects?: Project[];
  theme?: Theme;
  onToggleTheme?: () => void;
  onSelectRole?: (role: Role) => void;
  onUpdateProfiles?: (designer: User, client: User) => void;
  onAuthSuccess?: (user: User) => void;
  onLogoutSuccess?: () => void;
  onNavigate?: (view: any) => void;
  onOpenUpgrade?: () => void;
  isLoggedOut?: boolean;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  isOpen,
  onClose,
  currentUser: initialUser,
  currentRole: initialRole = 'designer',
  designerUser,
  clientUser,
  projects = [],
  theme = 'light',
  onToggleTheme,
  onSelectRole,
  onUpdateProfiles,
  onAuthSuccess,
  onLogoutSuccess,
  onNavigate,
  onOpenUpgrade,
  isLoggedOut = false,
}) => {
  const isDark = theme === 'dark';
  const {
    firebaseUser,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    signOutFirebase,
    refreshProfile,
  } = useFirebaseAuth();
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isSlidIn, setIsSlidIn] = useState(false);

  // Active authenticated user
  const [activeUser, setActiveUser] = useState<User | null>(initialUser || null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(Boolean(initialUser));

  // Sub-page navigation within Authenticated View: 'account' | 'portfolio-settings'
  const [activeSubTab, setActiveSubTab] = useState<'account' | 'portfolio-settings'>('account');

  // View state: 'profile' (View A: Authenticated) or 'auth' (View B: Unauthenticated)
  const [viewState, setViewState] = useState<'profile' | 'auth'>('profile');

  // Auth toggle: 'sign-in' | 'create-account' | 'forgot-password'
  const [authTab, setAuthTab] = useState<'sign-in' | 'create-account' | 'forgot-password'>('sign-in');

  // View A: Profile editing fields
  const [fullNameInput, setFullNameInput] = useState(initialUser?.name || '');
  const [emailValue, setEmailValue] = useState(initialUser?.email || '');
  const [currentRoleBadge, setCurrentRoleBadge] = useState<Role>(initialRole);
  const [avatarUrlInput, setAvatarUrlInput] = useState(initialUser?.avatar_url || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // View A - Sub-page: Portfolio Settings & Picture Upload
  const [bioInput, setBioInput] = useState(initialUser?.bio || '');
  const [headlineInput, setHeadlineInput] = useState(initialUser?.headline || '');
  const [portfolioStatement, setPortfolioStatement] = useState(initialUser?.portfolio_statement || '');
  const [portfolioLayout, setPortfolioLayout] = useState<'grid' | 'cards' | 'minimal' | 'featured'>(
    initialUser?.portfolio_layout || 'grid'
  );
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>(
    initialUser?.portfolio_project_ids || (projects.length > 0 ? projects.map((p) => p.id) : [])
  );
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // View B: Auth fields
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authSelectedRole, setAuthSelectedRole] = useState<'Creator' | 'Client'>('Creator');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccessNotice, setAuthSuccessNotice] = useState<string | null>(null);

  // Forgot password specific fields
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);

  // Accessibility IDs
  const fullNameInputId = useId();
  const emailInputId = useId();
  const avatarUrlInputId = useId();
  const bioInputId = useId();
  const headlineInputId = useId();
  const statementInputId = useId();
  const authFullNameInputId = useId();
  const authEmailInputId = useId();
  const authPasswordInputId = useId();
  const forgotEmailInputId = useId();

  // Network status
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Helper to map friendly human-readable Firebase error messages
  const formatAuthError = (err: any): string => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'User is offline: You are disconnected from the internet. Please reconnect to sign in.';
    }
    return formatFriendlyFirebaseError(err, 'Authentication request failed. Please try again.');
  };

  // Sync with initialUser prop changes & logged out state
  useEffect(() => {
    const checkLoggedOut = isLoggedOut || localStorage.getItem('canvrlab_logged_out') === 'true';
    if (checkLoggedOut) {
      setActiveUser(null);
      setIsAuthenticated(false);
      setViewState('auth');
      setAuthTab('sign-in');
    } else if (initialUser) {
      setActiveUser(initialUser);
      setIsAuthenticated(true);
      setFullNameInput(initialUser.name);
      setEmailValue(initialUser.email);
      setAvatarUrlInput(initialUser.avatar_url || '');
      setBioInput(initialUser.bio || '');
      setHeadlineInput(initialUser.headline || '');
      setPortfolioStatement(initialUser.portfolio_statement || '');
      if (initialUser.portfolio_layout) setPortfolioLayout(initialUser.portfolio_layout);
      if (initialUser.portfolio_project_ids && initialUser.portfolio_project_ids.length > 0) {
        setSelectedProjectIds(initialUser.portfolio_project_ids);
      } else if (projects.length > 0) {
        setSelectedProjectIds(projects.map((p) => p.id));
      }
      setCurrentRoleBadge(initialUser.role || initialRole);
      setViewState('profile');
    } else {
      setActiveUser(null);
      setIsAuthenticated(false);
      setViewState('auth');
      setAuthTab('sign-in');
    }
  }, [initialUser, initialRole, projects, isLoggedOut, isOpen]);

  // Network status monitoring
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auth session state is synchronized via FirebaseProvider + initialUser prop above.

  // Handle drawer animations
  useEffect(() => {
    let timer: any;
    if (isOpen) {
      setIsMounted(true);
      timer = setTimeout(() => {
        setIsSlidIn(true);
      }, 20);
    } else {
      setIsSlidIn(false);
      timer = setTimeout(() => {
        setIsMounted(false);
      }, 300);
    }
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Handle ESC key close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // File upload handler for profile picture (validates & compresses under serverless payload cap)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileErrorMsg(null);
    setIsUploadingAvatar(true);
    try {
      const prepared = await prepareImageDataUrl(file, 900 * 1024);
      setAvatarUrlInput(prepared);
      setProfileSuccessMsg('Profile picture loaded! Click "Save Changes" to apply.');
      setTimeout(() => setProfileSuccessMsg(null), 3000);
    } catch (err: any) {
      setProfileErrorMsg(err?.message || 'Could not process image file.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Toggle project inclusion in portfolio
  const toggleProjectInPortfolio = (projectId: string) => {
    setSelectedProjectIds((prev) => {
      if (prev.includes(projectId)) {
        // Prevent deselecting all projects if at least 1 should remain
        if (prev.length <= 1) return prev;
        return prev.filter((id) => id !== projectId);
      } else {
        return [...prev, projectId];
      }
    });
  };

  // View A: Save Changes action (updates Cloud Firestore user profile)
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccessMsg(null);
    setProfileErrorMsg(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setProfileErrorMsg('User is offline: You are not connected to the internet. Please reconnect to save updates.');
      return;
    }

    const updatedName = fullNameInput.trim();
    if (!updatedName) {
      setProfileErrorMsg('Full name cannot be empty.');
      return;
    }

    setIsSavingProfile(true);

    try {
      let persistedUser: User | null = null;

      if (firebaseUser) {
        persistedUser = await firestoreService.updateUserProfile(firebaseUser.uid, {
          name: updatedName,
          avatar_url: avatarUrlInput.startsWith('data:') ? '' : avatarUrlInput,
          bio: bioInput,
          headline: headlineInput,
          portfolio_statement: portfolioStatement,
          portfolio_layout: portfolioLayout,
          portfolio_project_ids: selectedProjectIds,
        });
        await refreshProfile();
      }

      const updatedUser: User = {
        ...(activeUser || ({} as User)),
        ...(persistedUser || {}),
        id: persistedUser?.id || firebaseUser?.uid || activeUser?.id || 'usr_current',
        name: persistedUser?.name || updatedName,
        email: persistedUser?.email || emailValue,
        role: currentRoleBadge,
        avatar_url: avatarUrlInput || persistedUser?.avatar_url,
        bio: persistedUser?.bio ?? bioInput,
        headline: persistedUser?.headline ?? headlineInput,
        portfolio_statement: persistedUser?.portfolio_statement ?? portfolioStatement,
        portfolio_layout: persistedUser?.portfolio_layout ?? portfolioLayout,
        portfolio_project_ids: persistedUser?.portfolio_project_ids ?? selectedProjectIds,
      };

      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      } catch {}

      setActiveUser(updatedUser);

      if (onUpdateProfiles && designerUser && clientUser) {
        if (currentRoleBadge === 'designer') {
          onUpdateProfiles(updatedUser, clientUser);
        } else {
          onUpdateProfiles(designerUser, updatedUser);
        }
      }

      setProfileSuccessMsg(
        firebaseUser
          ? 'Profile and portfolio saved to Firebase Firestore.'
          : 'Sign in to save profile changes to your cloud workspace.'
      );
      setTimeout(() => setProfileSuccessMsg(null), 3500);
    } catch (err: any) {
      setProfileErrorMsg(formatAuthError(err));
    } finally {
      setIsSavingProfile(false);
    }
  };

  // View A: Log Out action
  const handleLogOut = async () => {
    try {
      await signOutFirebase();
    } catch (err) {
      console.warn('Firebase signOut error:', err);
    }

    clearSessionToken();
    localStorage.removeItem('sb-token');
    localStorage.setItem('canvrlab_logged_out', 'true');

    setActiveUser(null);
    setIsAuthenticated(false);
    setViewState('auth');
    setAuthTab('sign-in');
    setAuthError(null);
    setAuthSuccessNotice('Signed out successfully');

    if (onLogoutSuccess) onLogoutSuccess();
    onClose();
    if (onNavigate) {
      onNavigate('login');
    }
  };

  // View B: Google Sign-In via Firebase Popup
  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthSuccessNotice(null);
    setGoogleLoading(true);
    try {
      const assignedRole: Role = authSelectedRole === 'Creator' ? 'designer' : 'client';
      const user = await signInWithGoogle(assignedRole);
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));

      setActiveUser(user);
      setIsAuthenticated(true);
      setFullNameInput(user.name);
      setEmailValue(user.email);
      setAvatarUrlInput(user.avatar_url || '');
      setCurrentRoleBadge(user.role);
      setViewState('profile');

      if (onAuthSuccess) onAuthSuccess(user);
      if (onSelectRole) onSelectRole(user.role);
      setAuthSuccessNotice(`Welcome, ${user.name}! Signed in with Google.`);
      setTimeout(() => setAuthSuccessNotice(null), 2500);
    } catch (err: any) {
      setAuthError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  // View B: Sign In action via Firebase Auth
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccessNotice(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('User is offline: You currently do not have an active internet connection. Please reconnect to sign in.');
      return;
    }

    const email = authEmail.trim();
    const password = authPassword;

    if (!email || !password) {
      setAuthError('Please enter both your email address and password.');
      return;
    }

    setAuthLoading(true);

    try {
      const authenticatedUser = await signInWithEmail(email, password);
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authenticatedUser));

      setActiveUser(authenticatedUser);
      setIsAuthenticated(true);
      setFullNameInput(authenticatedUser.name);
      setEmailValue(authenticatedUser.email);
      setAvatarUrlInput(authenticatedUser.avatar_url || '');
      setCurrentRoleBadge(authenticatedUser.role);
      setViewState('profile');

      if (onAuthSuccess) onAuthSuccess(authenticatedUser);
      if (onSelectRole) onSelectRole(authenticatedUser.role);

      setAuthSuccessNotice('Signed in successfully.');
      setTimeout(() => {
        setAuthSuccessNotice(null);
      }, 2000);
    } catch (err: any) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  // View B: Create Account action via Firebase Auth
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccessNotice(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('User is offline: You currently do not have an active internet connection. Please reconnect to create an account.');
      return;
    }

    const fullName = authFullName.trim();
    const email = authEmail.trim().toLowerCase();
    const password = authPassword;
    const assignedRole: Role = authSelectedRole === 'Creator' ? 'designer' : 'client';

    if (!fullName) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!email) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setAuthError('Password must be at least 6 characters long.');
      return;
    }

    setAuthLoading(true);

    try {
      const newUser = await registerWithEmail(fullName, email, password, assignedRole);
      localStorage.removeItem('canvrlab_logged_out');
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));

      setActiveUser(newUser);
      setIsAuthenticated(true);
      setFullNameInput(newUser.name);
      setEmailValue(newUser.email);
      setAvatarUrlInput(newUser.avatar_url || '');
      setCurrentRoleBadge(newUser.role);
      setViewState('profile');

      if (onAuthSuccess) onAuthSuccess(newUser);
      if (onSelectRole) onSelectRole(newUser.role);

      setProfileSuccessMsg('Account created! Verify your email to enable Firestore cloud saves, or use Google Sign-In.');
      setTimeout(() => setProfileSuccessMsg(null), 5000);
    } catch (err: any) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  // View B: Forgot Password via Firebase Auth
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const email = forgotPasswordEmail.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Please enter a valid account email address.');
      return;
    }

    setForgotPasswordLoading(true);

    try {
      await sendPasswordReset(email);
      setForgotPasswordSuccess(true);
    } catch (err: any) {
      setAuthError(formatAuthError(err));
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const displayName = activeUser?.name || fullNameInput || 'User';
  const displayEmail = activeUser?.email || emailValue || '';
  const isCreatorRole = currentRoleBadge === 'designer' || currentRoleBadge === ('creator' as any);

  // User's own strictly isolated projects
  const userJobs = activeUser
    ? projects.filter((p) => {
        if (isCreatorRole) {
          return p.designer_id === activeUser.id;
        }
        return (
          p.designer_id === activeUser.id ||
          (Boolean(activeUser.email) &&
            Boolean(p.client_email) &&
            p.client_email!.toLowerCase() === activeUser.email.toLowerCase())
        );
      })
    : [];

  if (!isMounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden transition-all duration-300 ease-out flex justify-end ${
        isSlidIn
          ? 'bg-black/75 backdrop-blur-sm opacity-100 pointer-events-auto'
          : 'bg-black/0 backdrop-blur-none opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      {/* Drawer strictly anchored to the RIGHT inside the UI */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-headline"
        className={`w-screen max-w-md h-full shadow-2xl flex flex-col border-l transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] select-none origin-right ${
          isDark
            ? 'bg-[#1a1511] text-[#f5efe8] border-[#3b322a]'
            : 'bg-white text-stone-900 border-orange-500/20'
        } ${
          isSlidIn ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Warm Orange Header Accent Line */}
        <div className="h-1 w-full bg-[#f97316] shrink-0" />

        {/* Top Header Bar */}
        <div className={`px-6 py-4.5 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'bg-[#211b16] border-[#3b322a]' : 'bg-orange-500/[0.03] border-orange-500/10'
        }`}>
          <div>
            <h2 id="modal-headline" className={`text-sm font-semibold tracking-tight flex items-center gap-2 ${
              isDark ? 'text-[#f5efe8]' : 'text-stone-900'
            }`}>
              <span className="font-heading font-black">
                {isAuthenticated && viewState === 'profile'
                  ? activeSubTab === 'portfolio-settings'
                    ? 'Portfolio & Showcase'
                    : 'Profile Settings'
                  : authTab === 'forgot-password'
                  ? 'Password Recovery'
                  : 'Account & Workspace'}
              </span>
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
              {isAuthenticated && viewState === 'profile'
                ? activeSubTab === 'portfolio-settings'
                  ? 'Curate your showcase projects, biography, and portfolio view'
                  : 'Manage your personal details, theme, and account settings'
                : authTab === 'forgot-password'
                ? 'Request a secure email password recovery link'
                : 'Sign in with your email credentials to access your deliverables'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className={`p-1.5 rounded-xl border border-transparent transition-all focus:outline-none cursor-pointer ${
                  isDark
                    ? 'text-amber-400 hover:bg-[#2c251f] hover:border-[#493e34]'
                    : 'text-stone-500 hover:text-stone-900 hover:bg-orange-50 hover:border-orange-500/20'
                }`}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
              </button>
            )}

            <button
              onClick={onClose}
              className={`p-1.5 rounded-xl border border-transparent transition-all focus:outline-none cursor-pointer ${
                isDark
                  ? 'text-stone-400 hover:text-[#f5efe8] hover:bg-[#2c251f] hover:border-[#493e34]'
                  : 'text-stone-400 hover:text-stone-900 hover:bg-orange-50 hover:border-orange-500/20'
              }`}
              aria-label="Close drawer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-page Navigation Tabs for Authenticated Users */}
        {isAuthenticated && viewState === 'profile' && (
          <div className="px-6 pt-3 pb-0 shrink-0">
            <div className={`p-1 rounded-xl border grid grid-cols-2 gap-1 text-xs font-semibold ${
              isDark ? 'bg-[#241e19] border-[#3b322a]' : 'bg-orange-500/[0.06] border-orange-500/15'
            }`}>
              <button
                type="button"
                onClick={() => setActiveSubTab('account')}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'account'
                    ? 'bg-[#f97316] text-white shadow-sm shadow-orange-500/30'
                    : isDark
                    ? 'text-stone-400 hover:text-[#f5efe8]'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>Account Info</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('portfolio-settings')}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'portfolio-settings'
                    ? 'bg-[#f97316] text-white shadow-sm shadow-orange-500/30'
                    : isDark
                    ? 'text-stone-400 hover:text-[#f5efe8]'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Portfolio &amp; Jobs</span>
              </button>
            </div>
          </div>
        )}

        {/* Drawer Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* ======================================================== */}
          {/* VIEW A: AUTHENTICATED (User Profile & Account Drawer)    */}
          {/* ======================================================== */}
          {isAuthenticated && viewState === 'profile' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Profile Card */}
              <div className={`p-4.5 rounded-2xl border shadow-sm flex items-center gap-4 relative overflow-hidden ${
                isDark ? 'bg-[#241e19] border-[#3b322a]' : 'bg-white border-orange-500/20'
              }`}>
                <div className="relative shrink-0">
                  {avatarUrlInput || activeUser?.avatar_url ? (
                    <img
                      src={avatarUrlInput || activeUser?.avatar_url}
                      alt={displayName}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-orange-500/30 shadow-sm"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-[#f97316] text-white flex items-center justify-center font-bold text-lg shadow-sm">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <span className={`text-sm font-bold truncate block ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>
                    {displayName}
                  </span>
                  <p className={`text-xs font-mono truncate mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                    {displayEmail}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[11px] font-mono">
                    <span className={`font-semibold ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                      Plan:{' '}
                      <strong className="text-[#f97316]">
                        {activeUser?.plan_tier === 'agency'
                          ? 'Studio & Agency'
                          : activeUser?.plan_tier === 'pro'
                          ? 'Freelancer Pro'
                          : 'Starter Solo'}
                      </strong>
                    </span>
                    {onOpenUpgrade && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenUpgrade();
                        }}
                        className="text-[#f97316] font-bold hover:underline cursor-pointer"
                      >
                        {activeUser?.plan_tier && activeUser.plan_tier !== 'starter' ? 'Manage' : 'Upgrade'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Toast / Notification Banners */}
              {profileSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <Check className="w-4 h-4 shrink-0 text-[#00ff88]" />
                  <span>{profileSuccessMsg}</span>
                </div>
              )}

              {profileErrorMsg && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{profileErrorMsg}</span>
                </div>
              )}

              {/* SUB-PAGE 1: Standard Account Settings */}
              {activeSubTab === 'account' && (
                <form onSubmit={handleSaveChanges} className="space-y-4">
                  {/* Appearance: Light & Dark Mode */}
                  {onToggleTheme && (
                    <div className="space-y-2">
                      <span className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                        Appearance
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (theme !== 'light') onToggleTheme();
                          }}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            theme === 'light'
                              ? 'bg-[#f97316] border-[#f97316] text-white shadow-sm'
                              : isDark
                              ? 'bg-[#241e19] border-[#3b322a] text-stone-300 hover:bg-[#2d2620]'
                              : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <Sun className="w-4 h-4" />
                          <span>Light Mode</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (theme !== 'dark') onToggleTheme();
                          }}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            theme === 'dark'
                              ? 'bg-[#f97316] border-[#f97316] text-white shadow-sm'
                              : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <Moon className="w-4 h-4" />
                          <span>Dark Mode</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Profile Picture Uploader */}
                  <div className="space-y-2">
                    <label className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Profile Picture
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingAvatar}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                          isDark
                            ? 'bg-[#241e19] hover:bg-[#2d2620] border-[#3b322a] text-[#f5efe8]'
                            : 'bg-orange-50 hover:bg-orange-100 border-orange-500/20 text-orange-950'
                        }`}
                      >
                        {isUploadingAvatar ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#f97316]" />
                        ) : (
                          <Upload className="w-4 h-4 text-[#f97316]" />
                        )}
                        <span>Upload Image</span>
                      </button>

                      {avatarUrlInput && (
                        <button
                          type="button"
                          onClick={() => setAvatarUrlInput('')}
                          className="text-xs text-stone-400 hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className={`text-[11px] ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                      Or paste an image URL directly:
                    </div>
                    <input
                      id={avatarUrlInputId}
                      type="url"
                      value={avatarUrlInput}
                      onChange={(e) => setAvatarUrlInput(e.target.value)}
                      placeholder="https://images.unsplash.com/... or https://..."
                      className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl px-3.5 py-2 text-xs outline-none transition-colors font-mono ${
                        isDark
                          ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                          : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                      }`}
                    />
                  </div>

                  {/* Full Name Field */}
                  <div className="space-y-1.5">
                    <label htmlFor={fullNameInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={fullNameInputId}
                        type="text"
                        value={fullNameInput}
                        onChange={(e) => setFullNameInput(e.target.value)}
                        placeholder="Your full name"
                        className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors ${
                          isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                            : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Email Field (Read-only) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={emailInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                        Email Address
                      </label>
                      <span className="text-[10px] text-stone-400 font-mono flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Read-only
                      </span>
                    </div>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={emailInputId}
                        type="email"
                        value={emailValue}
                        disabled
                        readOnly
                        className={`w-full border rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-mono cursor-not-allowed select-none ${
                          isDark
                            ? 'bg-[#14100d] border-[#332b24] text-stone-400'
                            : 'bg-stone-100 border-stone-200 text-stone-500'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Primary & Secondary Action Buttons */}
                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="w-full bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSavingProfile ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleLogOut}
                      className={`w-full border text-xs font-medium py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        isDark
                          ? 'bg-[#241e19] hover:bg-rose-950/40 text-stone-300 hover:text-rose-300 border-[#3b322a] hover:border-rose-500/40'
                          : 'bg-stone-50 hover:bg-rose-50 text-stone-600 hover:text-rose-600 border-stone-200 hover:border-rose-200'
                      }`}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </form>
              )}

              {/* SUB-PAGE 2: Portfolio & Jobs Settings */}
              {activeSubTab === 'portfolio-settings' && (
                <form onSubmit={handleSaveChanges} className="space-y-5 animate-in fade-in">
                  {/* Headline / Title */}
                  <div className="space-y-1.5">
                    <label htmlFor={headlineInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Professional Headline
                    </label>
                    <input
                      id={headlineInputId}
                      type="text"
                      value={headlineInput}
                      onChange={(e) => setHeadlineInput(e.target.value)}
                      placeholder="e.g. Senior Brand & Vector Systems Designer"
                      className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors ${
                        isDark
                          ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                          : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                      }`}
                    />
                  </div>

                  {/* Bio / About text input */}
                  <div className="space-y-1.5">
                    <label htmlFor={bioInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      About Me / Biography
                    </label>
                    <textarea
                      id={bioInputId}
                      rows={3}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="Describe your design background, tools, and technical specialties..."
                      className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl px-3.5 py-2 text-xs outline-none transition-colors resize-none leading-relaxed ${
                        isDark
                          ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                          : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                      }`}
                    />
                  </div>

                  {/* Custom Portfolio Statement text */}
                  <div className="space-y-1.5">
                    <label htmlFor={statementInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Portfolio Statement &amp; Introduction
                    </label>
                    <textarea
                      id={statementInputId}
                      rows={2}
                      value={portfolioStatement}
                      onChange={(e) => setPortfolioStatement(e.target.value)}
                      placeholder="Custom message shown to clients at the top of your portfolio..."
                      className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl px-3.5 py-2 text-xs outline-none transition-colors resize-none leading-relaxed ${
                        isDark
                          ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                          : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                      }`}
                    />
                  </div>

                  {/* How User Wants Portfolio to Look (Layout style) */}
                  <div className="space-y-2">
                    <label className={`block text-xs font-medium flex items-center justify-between ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      <span>Portfolio Layout Style</span>
                      <span className="text-[10px] text-[#f97316] font-mono uppercase font-bold">
                        {portfolioLayout}
                      </span>
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        { id: 'grid', label: '2-Column Grid', desc: 'Standard visual showcase' },
                        { id: 'cards', label: 'Case Cards', desc: 'Detailed specs & badges' },
                        { id: 'minimal', label: 'Minimal List', desc: 'Compact typography view' },
                        { id: 'featured', label: 'Hero Featured', desc: 'Large banner focus' },
                      ].map((style) => (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => setPortfolioLayout(style.id as any)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            portfolioLayout === style.id
                              ? isDark
                                ? 'bg-[#f97316]/15 border-[#f97316] text-[#f97316] shadow-xs'
                                : 'bg-orange-50 border-[#f97316] text-[#f97316] shadow-xs'
                              : isDark
                              ? 'bg-[#241e19] border-[#3b322a] text-stone-300 hover:bg-[#2d2620]'
                              : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          <div className={`font-semibold text-[11px] ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>{style.label}</div>
                          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>{style.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Select Projects to Include in Portfolio (Only jobs the user performs) */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                        Include In Portfolio ({selectedProjectIds.length} of {userJobs.length})
                      </label>
                      <button
                        type="button"
                        onClick={() => setSelectedProjectIds(userJobs.map((p) => p.id))}
                        className="text-[10px] text-[#f97316] font-bold hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                    </div>
                    <p className={`text-[11px] ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                      Choose which of your performed deliverables appear publicly on your portfolio.
                    </p>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {userJobs.length === 0 ? (
                        <div className={`p-3 text-center text-xs text-stone-400 border border-dashed rounded-xl ${
                          isDark ? 'border-[#3b322a]' : 'border-stone-200'
                        }`}>
                          No jobs found. Create deliverables in the studio to showcase them.
                        </div>
                      ) : (
                        userJobs.map((proj) => {
                          const isSelected = selectedProjectIds.includes(proj.id);
                          const asset = (proj.assets || [])[0];

                          return (
                            <div
                              key={proj.id}
                              onClick={() => toggleProjectInPortfolio(proj.id)}
                              className={`p-2.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                                isSelected
                                  ? isDark
                                    ? 'bg-[#f97316]/15 border-[#f97316]/60 text-[#f5efe8]'
                                    : 'bg-orange-50/60 border-[#f97316]/60 text-stone-900'
                                  : isDark
                                  ? 'bg-[#241e19] border-[#3b322a] text-stone-300 hover:bg-[#2d2620]'
                                  : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {asset?.preview_url ? (
                                  <img
                                    src={asset.preview_url}
                                    alt={proj.title}
                                    className={`w-8 h-8 rounded-lg object-cover shrink-0 border ${isDark ? 'border-[#3b322a]' : 'border-stone-200'}`}
                                  />
                                ) : (
                                  <div className={`w-8 h-8 rounded-lg border text-[#f97316] shrink-0 flex items-center justify-center text-xs font-heading font-black ${
                                    isDark ? 'bg-[#2d2620] border-[#493e34]' : 'bg-orange-50 border-orange-200'
                                  }`}>
                                    {proj.title.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className={`text-xs font-semibold truncate ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>
                                    {proj.title}
                                  </div>
                                  <div className={`text-[10px] font-mono ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                                    ₦{proj.escrow_amount.toLocaleString('en-NG')} &bull; {proj.category}
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'bg-[#f97316] border-[#f97316] text-white'
                                    : isDark ? 'border-stone-600' : 'border-stone-300'
                                }`}
                              >
                                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Actions for Portfolio */}
                  <div className="pt-2 space-y-2">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="w-full bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSavingProfile ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving Portfolio Settings...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Apply Portfolio Settings</span>
                        </>
                      )}
                    </button>

                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('portfolio');
                          onClose();
                        }}
                        className={`w-full border text-xs font-medium py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          isDark
                            ? 'bg-[#241e19] hover:bg-[#2d2620] text-stone-200 border-[#3b322a] hover:border-orange-500/40'
                            : 'bg-stone-50 hover:bg-orange-50 text-stone-700 hover:text-stone-900 border-stone-200 hover:border-orange-500/30'
                        }`}
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#f97316]" />
                        <span>View Live Portfolio Page</span>
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW B: UNAUTHENTICATED (Auth Modal / Sign In & Sign Up) */}
          {/* ======================================================== */}
          {(!isAuthenticated || viewState === 'auth') && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Offline notice when user has lost internet connectivity */}
              {!isOnline && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs flex items-center justify-between shadow-sm animate-in fade-in">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 shrink-0" />
                    <WifiOff className="w-4 h-4 text-rose-600 shrink-0" />
                    <div>
                      <span className="font-heading font-black block text-[11px] uppercase tracking-wider text-rose-700">User is offline</span>
                      <span className="text-[11px] text-rose-800">Internet connection unavailable</span>
                    </div>
                  </div>
                  <span className="text-[10px] bg-rose-200/90 text-rose-900 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                    Offline
                  </span>
                </div>
              )}

              {/* Tab Navigation (Sign In | Create Account) */}
              {authTab !== 'forgot-password' ? (
                <div className={`p-1 rounded-xl border grid grid-cols-2 gap-1 ${
                  isDark ? 'bg-[#241e19] border-[#3b322a]' : 'bg-orange-500/[0.06] border-orange-500/15'
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('sign-in');
                      setAuthError(null);
                      setAuthSuccessNotice(null);
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg transition-all text-center cursor-pointer ${
                      authTab === 'sign-in'
                        ? 'bg-[#f97316] text-white shadow-sm shadow-orange-500/25'
                        : isDark ? 'text-stone-400 hover:text-[#f5efe8]' : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Sign In
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('create-account');
                      setAuthError(null);
                      setAuthSuccessNotice(null);
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg transition-all text-center cursor-pointer ${
                      authTab === 'create-account'
                        ? 'bg-[#f97316] text-white shadow-sm shadow-orange-500/25'
                        : isDark ? 'text-stone-400 hover:text-[#f5efe8]' : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              ) : (
                <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('sign-in');
                      setAuthError(null);
                      setForgotPasswordSuccess(false);
                    }}
                    className={`p-1.5 rounded-lg border transition-colors flex items-center gap-1 cursor-pointer ${
                      isDark
                        ? 'bg-[#241e19] border-[#3b322a] hover:text-[#f5efe8] hover:bg-[#2d2620]'
                        : 'bg-stone-50 border-stone-200 hover:text-stone-900 hover:bg-orange-50'
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              )}

              {/* Inline Human-Readable Error Notice */}
              {authError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                  <span className="leading-relaxed">{authError}</span>
                </div>
              )}

              {/* Inline Success Notice */}
              {authSuccessNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                  <Check className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span className="leading-relaxed">{authSuccessNotice}</span>
                </div>
              )}

              {/* Primary Google Sign-In via Firebase Auth */}
              {authTab !== 'forgot-password' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={googleLoading || authLoading}
                    className={`w-full py-2.5 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer disabled:opacity-50 ${
                      isDark
                        ? 'border-[#3b322a] bg-[#241e19] hover:bg-[#2d2620] text-[#f5efe8]'
                        : 'border-stone-300 bg-white hover:bg-stone-50 text-stone-900'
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
                  <div className="relative flex items-center">
                    <div className={`flex-grow border-t ${isDark ? 'border-[#3b322a]' : 'border-stone-200'}`} />
                    <span className="shrink mx-3 text-[10px] font-mono uppercase tracking-wider text-stone-400">
                      or use email
                    </span>
                    <div className={`flex-grow border-t ${isDark ? 'border-[#3b322a]' : 'border-stone-200'}`} />
                  </div>
                </div>
              )}

              {/* Link to Dedicated Login Page */}
              <div className={`mb-4 p-3 rounded-xl border flex items-center justify-between text-xs ${
                isDark ? 'bg-[#241e19] border-[#3b322a]' : 'bg-orange-500/[0.05] border-orange-500/15'
              }`}>
                <span className={isDark ? 'text-stone-300' : 'text-stone-600'}>Prefer dedicated view?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigate) onNavigate('login');
                  }}
                  className="font-heading font-bold text-[#f97316] hover:underline cursor-pointer"
                >
                  Go to Login Page &rarr;
                </button>
              </div>

              {/* Form 1: Sign In */}
              {authTab === 'sign-in' && (
                <form onSubmit={handleSignIn} className="space-y-4">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <label htmlFor={authEmailInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={authEmailInputId}
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="name@company.com"
                        className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors ${
                          isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                            : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={authPasswordInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('forgot-password');
                          setForgotPasswordEmail(authEmail);
                          setAuthError(null);
                        }}
                        className="text-[11px] text-[#f97316] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={authPasswordInputId}
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-10 py-2.5 text-xs outline-none transition-colors font-mono ${
                          isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                            : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Sign In Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {authLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing In...</span>
                        </>
                      ) : (
                        <span>Sign In</span>
                      )}
                    </button>
                  </div>

                  {/* Switch Helper */}
                  <div className="text-center pt-2">
                    <p className="text-xs text-stone-500">
                      Don&apos;t have an account yet?{' '}
                      <button
                        type="button"
                        onClick={() => setAuthTab('create-account')}
                        className="text-[#f97316] hover:underline font-medium cursor-pointer"
                      >
                        Create Account
                      </button>
                    </p>
                  </div>
                </form>
              )}

              {/* Form 2: Create Account */}
              {authTab === 'create-account' && (
                <form onSubmit={handleCreateAccount} className="space-y-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label htmlFor={authFullNameInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={authFullNameInputId}
                        type="text"
                        required
                        value={authFullName}
                        onChange={(e) => setAuthFullName(e.target.value)}
                        placeholder="e.g. Jaga Kelvin"
                        className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors ${
                          isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                            : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label htmlFor={authEmailInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={authEmailInputId}
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="name@company.com"
                        className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors ${
                          isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                            : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label htmlFor={authPasswordInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Create Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                      <input
                        id={authPasswordInputId}
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-10 py-2.5 text-xs outline-none transition-colors font-mono ${
                          isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                            : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Role Selector */}
                  <div className="space-y-1.5">
                    <label className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                      Workspace Intent
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAuthSelectedRole('Creator')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          authSelectedRole === 'Creator'
                            ? isDark
                              ? 'bg-[#f97316]/15 border-[#f97316] text-[#f97316] shadow-xs'
                              : 'bg-orange-50 border-[#f97316] text-[#f97316] shadow-xs'
                            : isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-stone-300 hover:bg-[#2d2620]'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <div className={`font-semibold text-xs ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>Creator / Designer</div>
                        <div className={`text-[11px] mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>Upload work &amp; proofs</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAuthSelectedRole('Client')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          authSelectedRole === 'Client'
                            ? isDark
                              ? 'bg-[#f97316]/15 border-[#f97316] text-[#f97316] shadow-xs'
                              : 'bg-orange-50 border-[#f97316] text-[#f97316] shadow-xs'
                            : isDark
                            ? 'bg-[#241e19] border-[#3b322a] text-stone-300 hover:bg-[#2d2620]'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <div className={`font-semibold text-xs ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>Client / Commercial</div>
                        <div className={`text-[11px] mt-0.5 ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>Review &amp; fund escrow</div>
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {authLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating Account...</span>
                        </>
                      ) : (
                        <span>Create Account</span>
                      )}
                    </button>
                  </div>

                  {/* Switch Helper */}
                  <div className="text-center pt-2">
                    <p className="text-xs text-stone-500">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => setAuthTab('sign-in')}
                        className="text-[#f97316] hover:underline font-medium cursor-pointer"
                      >
                        Sign In
                      </button>
                    </p>
                  </div>
                </form>
              )}

              {/* Form 3: Forgot Password (Only action sending email confirmation!) */}
              {authTab === 'forgot-password' && (
                <div className="space-y-4">
                  {forgotPasswordSuccess ? (
                    <div className={`p-4 rounded-2xl border space-y-3 text-center animate-in fade-in ${
                      isDark ? 'bg-[#241e19] border-[#3b322a]' : 'bg-orange-50/50 border-orange-200'
                    }`}>
                      <div className={`w-12 h-12 rounded-2xl border text-[#f97316] mx-auto flex items-center justify-center shadow-xs ${
                        isDark ? 'bg-[#2d2620] border-[#493e34]' : 'bg-orange-100 border-orange-300'
                      }`}>
                        <Mail className="w-6 h-6" />
                      </div>
                      <h3 className={`text-sm font-semibold ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>
                        Password Reset Link Sent
                      </h3>
                      <p className={`text-xs leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                        We sent a secure recovery link to{' '}
                        <span className={`font-mono font-medium ${isDark ? 'text-[#f5efe8]' : 'text-stone-900'}`}>{forgotPasswordEmail}</span>.
                        Please check your inbox (and spam folder) to set a new password.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('sign-in');
                          setForgotPasswordSuccess(false);
                        }}
                        className={`w-full mt-2 border text-xs font-semibold py-2.5 px-4 rounded-xl transition-all cursor-pointer ${
                          isDark
                            ? 'bg-[#1a1511] hover:bg-[#2d2620] text-[#f5efe8] border-[#3b322a]'
                            : 'bg-white hover:bg-stone-50 text-stone-800 border-stone-200'
                        }`}
                      >
                        Return to Sign In
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                      <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                        isDark
                          ? 'bg-[#241e19] border-[#3b322a] text-stone-300'
                          : 'bg-orange-50 border-orange-200 text-stone-700'
                      }`}>
                        <KeyRound className="w-4 h-4 text-[#f97316] shrink-0 mt-0.5" />
                        <span>
                          Only password recovery sends an email verification link. Enter your email below to receive instructions.
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor={forgotEmailInputId} className={`block text-xs font-medium ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                          Account Email
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                          <input
                            id={forgotEmailInputId}
                            type="email"
                            required
                            value={forgotPasswordEmail}
                            onChange={(e) => setForgotPasswordEmail(e.target.value)}
                            placeholder="name@company.com"
                            className={`w-full border hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors ${
                              isDark
                                ? 'bg-[#241e19] border-[#3b322a] text-[#f5efe8] placeholder-stone-500'
                                : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={forgotPasswordLoading}
                          className="w-full bg-[#f97316] hover:bg-[#ea580c] active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-xs py-2.5 px-4 rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {forgotPasswordLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Sending Link...</span>
                            </>
                          ) : (
                            <span>Send Recovery Link</span>
                          )}
                        </button>
                      </div>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setAuthTab('sign-in')}
                          className="text-xs text-stone-500 hover:text-stone-900 transition-colors cursor-pointer"
                        >
                          Cancel &amp; return to Sign In
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Clean Footer Indicator */}
        <div className={`px-6 py-2 border-t shrink-0 ${
          isDark ? 'bg-[#211b16] border-[#3b322a]' : 'bg-orange-500/[0.02] border-orange-500/10'
        }`} />
      </aside>
    </div>
  );
};
