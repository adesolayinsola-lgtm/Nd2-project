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
  Wifi,
  WifiOff,
} from 'lucide-react';
import { User, Role, Project } from '../server/types';
import { Theme } from '../types/theme';
import { supabase, checkSupabaseHealth } from '../lib/supabase';
import { api } from '../api/client';
import { clearSessionToken, saveSessionToken, USER_STORAGE_KEY } from '../utils/cookie';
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
  onSelectRole,
  onUpdateProfiles,
  onAuthSuccess,
  onLogoutSuccess,
  onNavigate,
  isLoggedOut = false,
}) => {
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

  // Network & Database status
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(true);

  // Helper to map friendly human-readable error messages and surface any server/database errors
  const formatAuthError = (err: any): string => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'User is offline: You are disconnected from the internet. Please reconnect to sign in.';
    }
    if (!err) return 'An unexpected error occurred. Please try again.';
    const msg = typeof err === 'string' ? err : err.message || '';
    const lower = msg.toLowerCase();

    // Explicitly allow and surface any server error or Supabase database error
    if (
      err?.status >= 500 ||
      err?.code === '500' ||
      err?.code === 'SUPABASE_SERVER_ERROR' ||
      err?.code?.startsWith?.('PGRST') ||
      err?.code?.startsWith?.('28') ||
      err?.code?.startsWith?.('42') ||
      err?.code?.startsWith?.('08') ||
      lower.includes('server error') ||
      lower.includes('database error') ||
      lower.includes('internal server') ||
      lower.includes('supabase database') ||
      lower.includes('schema cache') ||
      lower.includes('postgrest') ||
      lower.includes('postgres') ||
      lower.includes('500') ||
      lower.includes('502') ||
      lower.includes('503') ||
      lower.includes('504')
    ) {
      const codeTag = err?.code ? ` [Code: ${err.code}]` : '';
      return `${msg}${codeTag}`;
    }

    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('offline')) {
      return 'User is offline or connection unreachable. Please check your internet connection.';
    }
    if (lower.includes('invalid login credentials') || lower.includes('invalid_grant')) {
      return 'Invalid email or password. Please verify your credentials.';
    }
    if (lower.includes('user already registered') || lower.includes('already exists')) {
      return 'An account with this email is already registered. Please sign in instead.';
    }
    if (lower.includes('password should be at least') || lower.includes('weak_password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment before trying again.';
    }
    if (lower.includes('valid email')) {
      return 'Please enter a valid email address.';
    }
    return msg || 'Authentication request failed. Please check your network connection.';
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

  // Network status and Supabase health monitoring
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      checkSupabaseHealth().then((status) => {
        setSupabaseConnected(status.connected);
      });
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSupabaseConnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setSupabaseConnected(false);
    } else {
      checkSupabaseHealth().then((status) => {
        setSupabaseConnected(status.connected);
        if (!status.online) setIsOnline(false);
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load active session from Supabase & listen to Auth state changes
  useEffect(() => {
    let isSubscribed = true;

    async function checkSupabaseSession() {
      const checkLoggedOut = isLoggedOut || localStorage.getItem('canvrlab_logged_out') === 'true';
      if (checkLoggedOut) {
        if (isSubscribed) {
          setActiveUser(null);
          setIsAuthenticated(false);
          setViewState('auth');
          setAuthTab('sign-in');
        }
        return;
      }

      if (!supabase) {
        if (!initialUser && isSubscribed) {
          setIsAuthenticated(false);
          setViewState('auth');
        }
        return;
      }

      try {
        const { data: { user: sbUser }, error } = await supabase.auth.getUser();
        if (error || !sbUser) {
          if (!initialUser && isSubscribed) {
            setIsAuthenticated(false);
            setViewState('auth');
          }
          return;
        }

        // Fetch profile data directly from profiles table
        let resolvedName =
          sbUser.user_metadata?.full_name ||
          sbUser.user_metadata?.name ||
          sbUser.email?.split('@')[0] ||
          'User';
        let resolvedRole: Role = sbUser.user_metadata?.role || initialRole || 'designer';
        let resolvedAvatar = sbUser.user_metadata?.avatar_url || '';
        let resolvedBio = sbUser.user_metadata?.bio || '';
        let resolvedHeadline = sbUser.user_metadata?.headline || '';
        let resolvedStatement = sbUser.user_metadata?.portfolio_statement || '';
        let resolvedLayout = sbUser.user_metadata?.portfolio_layout || 'grid';
        let resolvedProjectIds = sbUser.user_metadata?.portfolio_project_ids || [];

        try {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', sbUser.id)
            .single();

          if (profileData) {
            if (profileData.full_name) resolvedName = profileData.full_name;
            if (profileData.role) resolvedRole = profileData.role as Role;
            if (profileData.avatar_url) resolvedAvatar = profileData.avatar_url;
            if (profileData.bio) resolvedBio = profileData.bio;
            if (profileData.headline) resolvedHeadline = profileData.headline;
            if (profileData.portfolio_statement) resolvedStatement = profileData.portfolio_statement;
            if (profileData.portfolio_layout) resolvedLayout = profileData.portfolio_layout;
            if (profileData.portfolio_project_ids) resolvedProjectIds = profileData.portfolio_project_ids;
          }
        } catch {
          // Schema fallback
        }

        if (isSubscribed) {
          const matchedUser: User = {
            id: sbUser.id,
            name: resolvedName,
            email: sbUser.email || '',
            role: resolvedRole,
            company:
              sbUser.user_metadata?.company ||
              (resolvedRole === 'designer' ? 'CanvrLab Studio' : 'Client Workspace'),
            avatar_url: resolvedAvatar,
            bio: resolvedBio,
            headline: resolvedHeadline,
            portfolio_statement: resolvedStatement,
            portfolio_layout: resolvedLayout,
            portfolio_project_ids: resolvedProjectIds.length > 0 ? resolvedProjectIds : (projects.map(p => p.id)),
          };
          setActiveUser(matchedUser);
          setIsAuthenticated(true);
          setFullNameInput(resolvedName);
          setEmailValue(sbUser.email || '');
          setAvatarUrlInput(resolvedAvatar);
          setBioInput(resolvedBio);
          setHeadlineInput(resolvedHeadline);
          setPortfolioStatement(resolvedStatement);
          setPortfolioLayout(resolvedLayout);
          if (resolvedProjectIds.length > 0) {
            setSelectedProjectIds(resolvedProjectIds);
          }
          setCurrentRoleBadge(resolvedRole);
          setViewState('profile');
        }
      } catch (err) {
        console.warn('Supabase auth state inspection:', err);
      }
    }

    checkSupabaseSession();

    // Listen to real-time auth state updates (including OAuth redirect callbacks)
    const authListener = supabase
      ? supabase.auth.onAuthStateChange(async (event, session) => {
          if (!isSubscribed || !supabase) return;

      if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session?.user) {
        const sbUser = session.user;
        let resolvedName =
          sbUser.user_metadata?.full_name ||
          sbUser.user_metadata?.name ||
          sbUser.email?.split('@')[0] ||
          'User';
        let resolvedRole: Role = sbUser.user_metadata?.role || 'designer';
        let resolvedAvatar = sbUser.user_metadata?.avatar_url || '';

        try {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', sbUser.id)
            .single();

          if (profileData) {
            if (profileData.full_name) resolvedName = profileData.full_name;
            if (profileData.role) resolvedRole = profileData.role as Role;
            if (profileData.avatar_url) resolvedAvatar = profileData.avatar_url;
          } else {
            // Upsert OAuth profile if absent
            await supabase.from('profiles').upsert({
              id: sbUser.id,
              full_name: resolvedName,
              role: resolvedRole,
              avatar_url: resolvedAvatar,
            });
          }
        } catch {
          // Ignore
        }

        const newUser: User = {
          id: sbUser.id,
          name: resolvedName,
          email: sbUser.email || '',
          role: resolvedRole,
          company: sbUser.user_metadata?.company,
          avatar_url: resolvedAvatar,
        };

        setActiveUser(newUser);
        setIsAuthenticated(true);
        setFullNameInput(resolvedName);
        setEmailValue(sbUser.email || '');
        setAvatarUrlInput(resolvedAvatar);
        setCurrentRoleBadge(resolvedRole);
        setViewState('profile');

        if (onAuthSuccess) onAuthSuccess(newUser);
        if (onSelectRole) onSelectRole(resolvedRole);
      } else if (event === 'SIGNED_OUT') {
        setActiveUser(null);
        setIsAuthenticated(false);
        setViewState('auth');
      }
    }).data
      : null;

    return () => {
      isSubscribed = false;
      authListener?.subscription.unsubscribe();
    };
  }, [initialUser, initialRole, onAuthSuccess, onSelectRole, projects]);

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

  // View A: Save Changes action (updates Supabase profiles & auth metadata)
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
      let targetId = activeUser?.id;

      if (supabase) {
        try {
          const { data: { user: currentUserSession } } = await supabase.auth.getUser();
          if (currentUserSession) {
            targetId = currentUserSession.id;
          }
        } catch {
          // Session fallback
        }
      }

      const updatePayload: any = {
        full_name: updatedName,
        avatar_url: avatarUrlInput,
        bio: bioInput,
        headline: headlineInput,
        portfolio_statement: portfolioStatement,
        portfolio_layout: portfolioLayout,
        portfolio_project_ids: selectedProjectIds,
      };

      if (targetId && supabase) {
        // 1. Perform a real update against Supabase profiles table
        try {
          await supabase
            .from('profiles')
            .update(updatePayload)
            .eq('id', targetId);
        } catch (dbErr) {
          console.warn('Supabase profiles update notice:', dbErr);
        }

        // 2. Sync user metadata
        try {
          await supabase.auth.updateUser({
            data: updatePayload,
          });
        } catch {
          // Non-blocking
        }
      }

      // Update backend SQL user record permanently in database
      if (activeUser?.id) {
        try {
          await api.updateUser(activeUser.id, {
            name: updatedName,
            avatar_url: avatarUrlInput,
            bio: bioInput,
            headline: headlineInput,
            portfolio_statement: portfolioStatement,
            portfolio_layout: portfolioLayout,
            portfolio_project_ids: selectedProjectIds,
          });
        } catch {
          // Fallback
        }
      }

      const updatedUser: User = {
        ...(activeUser || ({} as User)),
        id: targetId || activeUser?.id || 'usr_current',
        name: updatedName,
        email: emailValue,
        role: currentRoleBadge,
        avatar_url: avatarUrlInput,
        bio: bioInput,
        headline: headlineInput,
        portfolio_statement: portfolioStatement,
        portfolio_layout: portfolioLayout,
        portfolio_project_ids: selectedProjectIds,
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

      setProfileSuccessMsg('Profile and portfolio updated successfully');
      setTimeout(() => setProfileSuccessMsg(null), 3500);
    } catch (err: any) {
      setProfileErrorMsg(err.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // View A: Log Out action
  const handleLogOut = async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('Supabase signOut error:', err);
      }
    }

    try {
      await api.logout();
    } catch {
      // Non-blocking
    }

    clearSessionToken();
    localStorage.removeItem('sb-token');
    localStorage.removeItem('canvrlab_demo_mode');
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

  // View B: Sign In action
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
      localStorage.removeItem('canvrlab_demo_mode');
      const loginRes = await api.login({ email, password });

      if (!loginRes?.user || !loginRes?.token) {
        throw new Error('Authentication server did not return a valid session token.');
      }

      const authenticatedUser: User = loginRes.user;

      localStorage.removeItem('canvrlab_logged_out');
      saveSessionToken(loginRes.token);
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

  // Instant Demo Bypass inside Profile drawer (works offline or if auth backend is unavailable)
  const handleQuickDemoAccess = async (accountKey: 'designer' | 'client' | 'studio-lead') => {
    setAuthError(null);
    setAuthSuccessNotice(null);
    setAuthLoading(true);

    const demoEmail =
      accountKey === 'designer'
        ? 'adesola@canvrlab.com'
        : accountKey === 'client'
        ? 'steven@okoromedia.ng'
        : 'adesolayinsola@gmail.com';
    const targetRole: Role = accountKey === 'client' ? 'client' : 'designer';
    const seedUser =
      INITIAL_DATA.users.find((u) => u.email === demoEmail) ||
      INITIAL_DATA.users.find((u) => u.role === targetRole) ||
      INITIAL_DATA.users[0];
    let resolvedUser: User = { ...seedUser, email: demoEmail, role: targetRole };

    try {
      const res = await Promise.race([
        api.login({ email: demoEmail, password: 'canvrlab_demo_2026' }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);
      if (res && res.user && res.token) {
        saveSessionToken(res.token);
        resolvedUser = res.user;
      }
    } catch {
      // Bypass backend auth seamlessly
    } finally {
      setAuthLoading(false);
    }

    localStorage.setItem('canvrlab_demo_mode', 'true');
    localStorage.removeItem('canvrlab_logged_out');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(resolvedUser));

    setActiveUser(resolvedUser);
    setIsAuthenticated(true);
    setFullNameInput(resolvedUser.name);
    setEmailValue(resolvedUser.email);
    setAvatarUrlInput(resolvedUser.avatar_url || '');
    setCurrentRoleBadge(resolvedUser.role);
    setViewState('profile');

    if (onAuthSuccess) onAuthSuccess(resolvedUser);
    if (onSelectRole) onSelectRole(resolvedUser.role);
    onClose();
  };

  // View B: Create Account action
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
      const regRes = await api.register({
        name: fullName,
        email,
        password,
        role: assignedRole,
      });

      if (!regRes?.user || !regRes?.token) {
        throw new Error('Account registration did not issue a valid session token.');
      }

      const newUser: User = regRes.user;
      localStorage.removeItem('canvrlab_demo_mode');
      localStorage.removeItem('canvrlab_logged_out');
      saveSessionToken(regRes.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));

      // Non-blocking Supabase sync
      if (supabase) {
        try {
          await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName,
                role: assignedRole,
              },
            },
          });
        } catch {
          // Non-blocking
        }
      }

      setActiveUser(newUser);
      setIsAuthenticated(true);
      setFullNameInput(newUser.name);
      setEmailValue(newUser.email);
      setAvatarUrlInput(newUser.avatar_url || '');
      setCurrentRoleBadge(newUser.role);
      setViewState('profile');

      if (onAuthSuccess) onAuthSuccess(newUser);
      if (onSelectRole) onSelectRole(newUser.role);

      setProfileSuccessMsg('Welcome! Your account is active and workspace ready.');
      setTimeout(() => setProfileSuccessMsg(null), 3500);
    } catch (err: any) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  // View B: Google Sign-In with Supabase OAuth & backend SSO verification
  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthSuccessNotice(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('User is offline: Google Sign-In requires an active internet connection.');
      setAuthLoading(false);
      return;
    }

    try {
      if (!supabase) {
        throw new Error('Supabase OAuth not configured; falling back to app SSO verification.');
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        throw error;
      }
    } catch {
      try {
        const sessionData = supabase ? (await supabase.auth.getSession()).data : null;
        const accessToken = sessionData?.session?.access_token;
        const userEmail = authEmail.trim().toLowerCase();

        if (!accessToken && (!userEmail || !userEmail.includes('@'))) {
          throw new Error('Please enter your Google account email or use standard email and password sign-in.');
        }

        const userName = userEmail ? userEmail.split('@')[0] : 'Studio User';
        const formattedName = userName.charAt(0).toUpperCase() + userName.slice(1);

        const gRes = await api.loginWithGoogle({
          email: userEmail || undefined,
          name: formattedName,
          role: authSelectedRole === 'Creator' ? 'designer' : 'client',
          access_token: accessToken || undefined,
        });

        if (!gRes?.user || !gRes?.token) {
          throw new Error('Google sign-in could not be verified by the server.');
        }

        const googleUser: User = gRes.user;
        localStorage.removeItem('canvrlab_demo_mode');
        localStorage.removeItem('canvrlab_logged_out');
        saveSessionToken(gRes.token);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(googleUser));

        setActiveUser(googleUser);
        setIsAuthenticated(true);
        setFullNameInput(googleUser.name);
        setEmailValue(googleUser.email);
        setAvatarUrlInput(googleUser.avatar_url || '');
        setCurrentRoleBadge(googleUser.role);
        setViewState('profile');

        if (onAuthSuccess) onAuthSuccess(googleUser);
        if (onSelectRole) onSelectRole(googleUser.role);

        setAuthSuccessNotice(`Authenticated as ${googleUser.email} via Google Auth.`);
        setTimeout(() => setAuthSuccessNotice(null), 2500);
      } catch (fallbackErr: any) {
        setAuthError(formatAuthError(fallbackErr));
      }
    } finally {
      setAuthLoading(false);
    }
  };

  // View B: Forgot Password (Sends email recovery link with polished feedback)
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const email = forgotPasswordEmail.trim();
    if (!email) {
      setAuthError('Please enter your account email address.');
      return;
    }

    setForgotPasswordLoading(true);

    try {
      if (supabase) {
        try {
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
        } catch (sbErr) {
          console.warn('Supabase reset password notice:', sbErr);
        }
      }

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
        className={`w-screen max-w-md h-full shadow-2xl flex flex-col bg-white text-stone-900 border-l border-orange-500/20 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] select-none origin-right ${
          isSlidIn ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Warm Orange Header Accent Line */}
        <div className="h-1 w-full bg-[#f97316] shrink-0" />

        {/* Top Header Bar (White with Orange accents) */}
        <div className="px-6 py-4.5 bg-orange-500/[0.03] border-b border-orange-500/10 flex items-center justify-between shrink-0">
          <div>
            <h2 id="modal-headline" className="text-sm font-semibold tracking-tight text-stone-900 flex items-center gap-2">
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
            <p className="text-xs text-stone-500 mt-0.5">
              {isAuthenticated && viewState === 'profile'
                ? activeSubTab === 'portfolio-settings'
                  ? 'Curate your showcase projects, biography, and portfolio view'
                  : 'Manage your personal details and account settings'
                : authTab === 'forgot-password'
                ? 'Request a secure email password recovery link'
                : 'Sign in with your email credentials to access your deliverables'}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-900 hover:bg-orange-50 border border-transparent hover:border-orange-500/20 transition-all focus:outline-none cursor-pointer"
            aria-label="Close drawer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-page Navigation Tabs for Authenticated Users */}
        {isAuthenticated && viewState === 'profile' && (
          <div className="px-6 pt-3 pb-0 shrink-0">
            <div className="p-1 rounded-xl bg-orange-500/[0.06] border border-orange-500/15 grid grid-cols-2 gap-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveSubTab('account')}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeSubTab === 'account'
                    ? 'bg-[#f97316] text-white shadow-sm shadow-orange-500/30'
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
              {/* Profile Card with Translucent White Opacity & Clean Warm Orange Accents */}
              <div className="p-4.5 rounded-2xl bg-white border border-orange-500/20 shadow-sm flex items-center gap-4 relative overflow-hidden">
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
                  <span className="text-sm font-bold text-stone-900 truncate block">
                    {displayName}
                  </span>
                  <p className="text-xs text-stone-500 font-mono truncate mt-0.5">
                    {displayEmail}
                  </p>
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
                  {/* Profile Picture Uploader */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-stone-700">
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
                        className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-500/20 text-orange-950 text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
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
                          className="text-xs text-stone-400 hover:text-rose-500 transition-colors"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Or paste an image URL directly:
                    </div>
                    <input
                      id={avatarUrlInputId}
                      type="url"
                      value={avatarUrlInput}
                      onChange={(e) => setAvatarUrlInput(e.target.value)}
                      placeholder="https://images.unsplash.com/... or https://..."
                      className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl px-3.5 py-2 text-xs outline-none transition-colors font-mono"
                    />
                  </div>

                  {/* Full Name Field */}
                  <div className="space-y-1.5">
                    <label htmlFor={fullNameInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Email Field (Read-only) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={emailInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-100 border border-stone-200 text-stone-500 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-mono cursor-not-allowed select-none"
                      />
                    </div>
                  </div>

                  {/* Active Workspace Role Selector */}
                  <div className="space-y-1.5 pt-1">
                    <label className="block text-xs font-medium text-stone-700">
                      Active Workspace Role
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentRoleBadge('designer');
                          if (onSelectRole) onSelectRole('designer');
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          currentRoleBadge === 'designer'
                            ? 'bg-[#f97316] text-white border-transparent shadow-xs'
                            : 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-stone-100'
                        }`}
                      >
                        <div className="font-heading font-bold text-xs flex items-center justify-between">
                          <span>Designer</span>
                          {currentRoleBadge === 'designer' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span className={`text-[10px] mt-0.5 block ${currentRoleBadge === 'designer' ? 'text-white/80' : 'text-stone-500'}`}>
                          Upload &amp; manage deliverable proofs
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCurrentRoleBadge('client');
                          if (onSelectRole) onSelectRole('client');
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          currentRoleBadge === 'client'
                            ? 'bg-[#f97316] text-white border-transparent shadow-xs'
                            : 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-stone-100'
                        }`}
                      >
                        <div className="font-heading font-bold text-xs flex items-center justify-between">
                          <span>Client Reviewer</span>
                          {currentRoleBadge === 'client' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span className={`text-[10px] mt-0.5 block ${currentRoleBadge === 'client' ? 'text-white/80' : 'text-stone-500'}`}>
                          Stick pushpins &amp; sign approvals
                        </span>
                      </button>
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
                      className="w-full bg-stone-50 hover:bg-rose-50 text-stone-600 hover:text-rose-600 border border-stone-200 hover:border-rose-200 text-xs font-medium py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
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
                    <label htmlFor={headlineInputId} className="block text-xs font-medium text-stone-700">
                      Professional Headline
                    </label>
                    <input
                      id={headlineInputId}
                      type="text"
                      value={headlineInput}
                      onChange={(e) => setHeadlineInput(e.target.value)}
                      placeholder="e.g. Senior Brand & Vector Systems Designer"
                      className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl px-3.5 py-2.5 text-xs outline-none transition-colors"
                    />
                  </div>

                  {/* Bio / About text input */}
                  <div className="space-y-1.5">
                    <label htmlFor={bioInputId} className="block text-xs font-medium text-stone-700">
                      About Me / Biography
                    </label>
                    <textarea
                      id={bioInputId}
                      rows={3}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="Describe your design background, tools, and technical specialties..."
                      className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl px-3.5 py-2 text-xs outline-none transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {/* Custom Portfolio Statement text */}
                  <div className="space-y-1.5">
                    <label htmlFor={statementInputId} className="block text-xs font-medium text-stone-700">
                      Portfolio Statement &amp; Introduction
                    </label>
                    <textarea
                      id={statementInputId}
                      rows={2}
                      value={portfolioStatement}
                      onChange={(e) => setPortfolioStatement(e.target.value)}
                      placeholder="Custom message shown to clients at the top of your portfolio..."
                      className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl px-3.5 py-2 text-xs outline-none transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {/* How User Wants Portfolio to Look (Layout style) */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-stone-700 flex items-center justify-between">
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
                              ? 'bg-orange-50 border-[#f97316] text-[#f97316] shadow-xs'
                              : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-semibold text-[11px] text-stone-900">{style.label}</div>
                          <div className="text-[10px] text-stone-500 mt-0.5">{style.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Select Projects to Include in Portfolio (Only jobs the user performs) */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-stone-700">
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
                    <p className="text-[11px] text-stone-500">
                      Choose which of your performed deliverables appear publicly on your portfolio.
                    </p>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {userJobs.length === 0 ? (
                        <div className="p-3 text-center text-xs text-stone-400 border border-dashed border-stone-200 rounded-xl">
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
                                  ? 'bg-orange-50/60 border-[#f97316]/60 text-stone-900'
                                  : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {asset?.preview_url ? (
                                  <img
                                    src={asset.preview_url}
                                    alt={proj.title}
                                    className="w-8 h-8 rounded-lg object-cover shrink-0 border border-stone-200"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 text-[#f97316] shrink-0 flex items-center justify-center text-xs font-heading font-black">
                                    {proj.title.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold truncate text-stone-900">
                                    {proj.title}
                                  </div>
                                  <div className="text-[10px] text-stone-500 font-mono">
                                    ₦{proj.escrow_amount.toLocaleString('en-NG')} &bull; {proj.category}
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'bg-[#f97316] border-[#f97316] text-white'
                                    : 'border-stone-300'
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
                        className="w-full bg-stone-50 hover:bg-orange-50 text-stone-700 hover:text-stone-900 border border-stone-200 hover:border-orange-500/30 text-xs font-medium py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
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
                <div className="p-1 rounded-xl bg-orange-500/[0.06] border border-orange-500/15 grid grid-cols-2 gap-1">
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
                        : 'text-stone-600 hover:text-stone-900'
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
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-stone-600">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('sign-in');
                      setAuthError(null);
                      setForgotPasswordSuccess(false);
                    }}
                    className="p-1.5 rounded-lg bg-stone-50 border border-stone-200 hover:text-stone-900 hover:bg-orange-50 transition-colors flex items-center gap-1 cursor-pointer"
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

              {/* Instant Demo Access (Bypass Auth) */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-heading font-bold text-stone-800">
                    Instant Demo Workspace (No Login Required)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => handleQuickDemoAccess('designer')}
                    className="px-2.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-[#f97316] hover:text-[#f97316] text-stone-800 text-[11px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Creator: Israel
                  </button>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => handleQuickDemoAccess('client')}
                    className="px-2.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-[#f97316] hover:text-[#f97316] text-stone-800 text-[11px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Client: Steven
                  </button>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => handleQuickDemoAccess('studio-lead')}
                    className="col-span-2 px-2.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-[#f97316] hover:text-[#f97316] text-stone-800 text-[11px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Studio Lead: Adesola Yinsola
                  </button>
                </div>
              </div>

              {/* Link to Dedicated Login Page */}
              <div className="mb-4 p-3 rounded-xl bg-orange-500/[0.05] border border-orange-500/15 flex items-center justify-between text-xs">
                <span className="text-stone-600">Prefer dedicated view?</span>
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
                    <label htmlFor={authEmailInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={authPasswordInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-10 py-2.5 text-xs outline-none transition-colors font-mono"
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
                    <label htmlFor={authFullNameInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label htmlFor={authEmailInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label htmlFor={authPasswordInputId} className="block text-xs font-medium text-stone-700">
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
                        className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-10 py-2.5 text-xs outline-none transition-colors font-mono"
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
                    <label className="block text-xs font-medium text-stone-700">
                      Workspace Intent
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAuthSelectedRole('Creator')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          authSelectedRole === 'Creator'
                            ? 'bg-orange-50 border-[#f97316] text-[#f97316] shadow-xs'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <div className="font-semibold text-xs text-stone-900">Creator / Designer</div>
                        <div className="text-[11px] text-stone-500 mt-0.5">Upload work &amp; proofs</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setAuthSelectedRole('Client')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          authSelectedRole === 'Client'
                            ? 'bg-orange-50 border-[#f97316] text-[#f97316] shadow-xs'
                            : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <div className="font-semibold text-xs text-stone-900">Client / Commercial</div>
                        <div className="text-[11px] text-stone-500 mt-0.5">Review &amp; fund escrow</div>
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
                    <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-200 space-y-3 text-center animate-in fade-in">
                      <div className="w-12 h-12 rounded-2xl bg-orange-100 border border-orange-300 text-[#f97316] mx-auto flex items-center justify-center shadow-xs">
                        <Mail className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-semibold text-stone-900">
                        Password Reset Link Sent
                      </h3>
                      <p className="text-xs text-stone-600 leading-relaxed">
                        We sent a secure recovery link to{' '}
                        <span className="text-stone-900 font-mono font-medium">{forgotPasswordEmail}</span>.
                        Please check your inbox (and spam folder) to set a new password.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('sign-in');
                          setForgotPasswordSuccess(false);
                        }}
                        className="w-full mt-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 text-xs font-semibold py-2.5 px-4 rounded-xl transition-all cursor-pointer"
                      >
                        Return to Sign In
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 text-xs text-stone-700 flex items-start gap-2.5">
                        <KeyRound className="w-4 h-4 text-[#f97316] shrink-0 mt-0.5" />
                        <span>
                          Only password recovery sends an email verification link. Enter your email below to receive instructions.
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor={forgotEmailInputId} className="block text-xs font-medium text-stone-700">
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
                            className="w-full bg-stone-50 border border-stone-200 hover:border-orange-500/30 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316]/50 text-stone-900 placeholder-stone-400 rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition-colors"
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
        <div className="px-6 py-2 bg-orange-500/[0.02] border-t border-orange-500/10 shrink-0" />
      </aside>
    </div>
  );
};
