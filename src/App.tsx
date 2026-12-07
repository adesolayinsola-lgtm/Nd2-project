/**
 * @file src/App.tsx
 * @description Main application controller for CanvrLab. Orchestrates
 * visual proofing, multi-role views, live toasts, and cross-device sessions.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with precision in Lagos, NG.
 * All rights reserved © CanvrLab.
 *
 * @license Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CheckCircle2, AlertCircle, ShieldCheck, Wifi, WifiOff, Info, RefreshCw, X } from 'lucide-react';
import { Project, User, Role, Asset, Annotation, PinCategory, PinPriority, MarkupType, ResolutionStatus } from './server/types';
import { INITIAL_DATA } from './shared/seedData';
import { Theme } from './types/theme';
import { api, setActiveGuestToken } from './api/client';
import { supabase } from './lib/supabase';
import { useDeviceScreen } from './hooks/useDeviceScreen';
import {
  clearSessionToken,
  clearAllProjectCaches,
  getProjectsCacheKey,
  purgeLegacyTokenStorage,
  USER_STORAGE_KEY,
} from './utils/cookie';
import { Header, AppView } from './components/Header';
import { FreelancerDashboard } from './components/FreelancerDashboard';
import { ProofingCanvas } from './components/ProofingCanvas';
import { RoleSwitcherModal } from './components/RoleSwitcherModal';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { ClientApprovalModal } from './components/ClientApprovalModal';
import { VersionCompareModal } from './components/VersionCompareModal';
import { NewProjectModal } from './components/NewProjectModal';
import { UploadVersionModal } from './components/UploadVersionModal';
import { EscrowAuditModal } from './components/EscrowAuditModal';
import { HelpGuideModal } from './components/HelpGuideModal';
import { PortfolioModal } from './components/PortfolioModal';
import { PortfolioPage } from './components/PortfolioPage';
import { StatisticsPage } from './components/StatisticsPage';
import { AboutPage } from './components/AboutPage';
import { PricingPage } from './components/PricingPage';
import { DocsPage } from './components/DocsPage';
import { SecurityPage } from './components/SecurityPage';
import { StatusPage } from './components/StatusPage';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { Footer } from './components/Footer';
import { StudioMenuDrawer } from './components/StudioMenuDrawer';
import { realtime, OnlineUser, RealtimeEvent } from './utils/realtime';
import { DashboardActivityEvent } from './components/FreelancerDashboard';

export type WatermarkPattern = 'diagonal-grid' | 'crosshair-repeater' | 'center-seal' | 'micro-dot';

const DEFAULT_DESIGNER: User = {
  id: 'usr_designer_1',
  name: 'Otuyelu Adeyiyinsola',
  email: 'adesola@canvrlab.com',
  role: 'designer',
  company: 'CanvrLab Creative Studio',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
};

const DEFAULT_CLIENT: User = {
  id: 'usr_client_1',
  name: 'Steven Okoro',
  email: 'steven@okoromedia.ng',
  role: 'client',
  company: 'Okoro Ventures & Media',
  avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
};

export default function App() {
  // Real-time device screen detection (Mobile, Tablet, Laptop, Desktop, Touch, Orientation)
  const { isMobile, dimensions } = useDeviceScreen();

  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('canvrlab_theme') as Theme) || 'light';
  });

  const [isLoggedOut, setIsLoggedOut] = useState<boolean>(() => {
    return localStorage.getItem('canvrlab_logged_out') === 'true';
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [sandboxProject, setSandboxProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentRole, setCurrentRole] = useState<Role>(() => {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.role) return parsed.role;
      }
    } catch {}
    return 'designer';
  });
  const [designerUser, setDesignerUser] = useState<User>(() => {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.role === 'designer') return parsed;
      }
    } catch {}
    return DEFAULT_DESIGNER;
  });
  const [clientUser, setClientUser] = useState<User>(() => {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.role === 'client') return parsed;
      }
    } catch {}
    return DEFAULT_CLIENT;
  });
  
  // Initial interface is null (no active project open initially)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [loginInitialMode, setLoginInitialMode] = useState<'sign-in' | 'create-account'>('sign-in');
  const [currentView, setCurrentView] = useState<AppView>(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const pageParam = (urlParams.get('page') || urlParams.get('view')) as AppView | null;
      if (pageParam && ['dashboard', 'landing', 'portfolio', 'resources', 'statistics', 'about', 'pricing', 'docs', 'security', 'status', 'login'].includes(pageParam)) {
        return pageParam;
      }
    } catch {}
    return 'landing'; // Default main landing page
  });

  const handleNavigate = (view: AppView) => {
    setActiveProjectId(null);
    setSandboxProject(null);
    setCurrentView(view);
    api.trackAnalytics('page_view', { view });
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('page', view);
      window.history.pushState({}, '', url.toString());
    } catch {
      // Safe fallback
    }
  };

  // Settings & Canvas preferences
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.025);
  const [watermarkText, setWatermarkText] = useState<string>('CONFIDENTIAL REVIEW • ZERO-TRUST PROOF');
  const [watermarkPattern, setWatermarkPattern] = useState<WatermarkPattern>('diagonal-grid');
  const [showRulers, setShowRulers] = useState<boolean>(true);

  // Modals state
  const [isStudioMenuOpen, setIsStudioMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isUploadVersionModalOpen, setIsUploadVersionModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const [auditProject, setAuditProject] = useState<Project | null>(null);

  // Toast feedback & live update popup
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'info' | 'warn' | 'offline';
    title?: string;
  } | null>(null);

  // Global connectivity state
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Real-time synchronization state
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [liveActivityFeed, setLiveActivityFeed] = useState<DashboardActivityEvent[]>([]);
  const projectsRef = useRef<Project[]>(projects);

  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const isDark = theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const nextTheme: Theme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('canvrlab_theme', nextTheme);
  };

  const [isToastExiting, setIsToastExiting] = useState(false);
  const toastTimerRef = useRef<any>(null);
  const toastExitTimerRef = useRef<any>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setIsToastExiting(true);
    if (toastExitTimerRef.current) clearTimeout(toastExitTimerRef.current);
    toastExitTimerRef.current = setTimeout(() => {
      setToast(null);
      setIsToastExiting(false);
      toastExitTimerRef.current = null;
    }, 250);
  }, []);

  const showToast = useCallback((
    message: string,
    type: 'success' | 'info' | 'warn' | 'offline' = 'success',
    title?: string
  ) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (toastExitTimerRef.current) {
      clearTimeout(toastExitTimerRef.current);
      toastExitTimerRef.current = null;
    }
    setIsToastExiting(false);

    // Detect when user has no internet connection
    if (typeof navigator !== 'undefined' && !navigator.onLine && type !== 'offline') {
      setToast({
        title: 'User is offline',
        message: 'No internet connection detected. Changes will synchronize when reconnected.',
        type: 'offline',
      });
      return;
    }

    // Automatically detect server or database errors
    const lower = (message || '').toLowerCase();
    const isServerError = lower.includes('server error') || lower.includes('database error') || lower.includes('supabase');
    const resolvedTitle = title || (isServerError ? 'Server / Database Error' : undefined);

    setToast({ message, type, title: resolvedTitle });
    
    // Adaptive reading duration: slightly longer on mobile phones for comfortable thumb reading
    const duration = isMobile ? 5200 : 4200;
    toastTimerRef.current = setTimeout(() => {
      dismissToast();
    }, duration);
  }, [isMobile, dismissToast]);

  // Listen to network status changes (detect offline & online transitions)
  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      setToast({
        title: 'User is offline',
        message: 'Internet connection lost. Live updates and Supabase database sync are paused.',
        type: 'offline',
      });
    };

    const handleOnline = () => {
      setIsOnline(true);
      setToast({
        title: 'User is back online',
        message: 'Internet connection restored. Synchronized with studio & Supabase database.',
        type: 'success',
      });
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    // Initial check on mount
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setToast({
        title: 'User is offline',
        message: 'No internet connection detected. Working in offline preview mode.',
        type: 'offline',
      });
    }

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // Load projects and authenticated user from API on initial mount & handle query tokens
  useEffect(() => {
    async function init() {
      try {
        setLoading(true);
        purgeLegacyTokenStorage();
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const reviewId = urlParams.get('review');
        const pageParam = (urlParams.get('page') || urlParams.get('view')) as AppView | null;

        if (pageParam && ['dashboard', 'landing', 'portfolio', 'resources', 'statistics', 'about', 'pricing', 'docs', 'security', 'status', 'login'].includes(pageParam)) {
          setCurrentView(pageParam);
        }

        // 1. Tokenized Guest Portal entry (isolated exclusively to the single shared project)
        if (token) {
          try {
            setActiveGuestToken(token);
            const guestProj = await api.getProjectByGuestToken(token);
            setProjects([guestProj]);
            setActiveProjectId(guestProj.id);
            setCurrentRole('client');
            showToast(`Guest access granted for "${guestProj.title}" via secure token!`, 'info');
            setLoading(false);
            return;
          } catch (e: any) {
            setActiveGuestToken(null);
            console.warn('Guest token validation failed:', e);
            showToast(e?.message || 'Guest review link is invalid or expired.', 'warn');
          }
        }

        if (localStorage.getItem('canvrlab_logged_out') === 'true') {
          setIsLoggedOut(true);
          setProjects([]);
          clearAllProjectCaches();
          if (pageParam === 'dashboard') {
            setCurrentView('login');
          }
          setLoading(false);
          return;
        }

        // 2. Authoritative Session Check from SQL Server via Bearer Header / Cookies
        let authenticatedUser: User | null = null;
        try {
          const authRes = await api.getMe();
          if (authRes.authenticated && authRes.user) {
            authenticatedUser = authRes.user;
            const u = authRes.user;
            setIsLoggedOut(false);
            if (u.role === 'designer') {
              setDesignerUser(u);
              setCurrentRole('designer');
            } else {
              setClientUser(u);
              setCurrentRole('client');
            }
            try {
              localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
            } catch {}
          }
        } catch (e) {
          console.warn('Session check failed:', e);
        }

        // 2b. Demo Bypass Restoration when user entered Demo Mode without a backend token
        const isDemoModeActive = localStorage.getItem('canvrlab_demo_mode') === 'true';
        if (!authenticatedUser && isDemoModeActive) {
          let demoUser: User = DEFAULT_DESIGNER;
          try {
            const stored = localStorage.getItem(USER_STORAGE_KEY);
            if (stored) {
              const parsed = JSON.parse(stored);
              if (parsed?.id && parsed?.email) demoUser = parsed;
            }
          } catch {}
          authenticatedUser = demoUser;
          setIsLoggedOut(false);
          if (demoUser.role === 'designer') {
            setDesignerUser(demoUser);
            setCurrentRole('designer');
          } else {
            setClientUser(demoUser);
            setCurrentRole('client');
          }
        }

        if (!authenticatedUser) {
          setIsLoggedOut(true);
          setProjects([]);
          clearAllProjectCaches();
          if (pageParam === 'dashboard') {
            setCurrentView('login');
          }
          setLoading(false);
          return;
        }

        // 3. Load ONLY this authenticated user's isolated SQLite vault projects (or Demo seed fallback)
        try {
          const list = await api.getProjects();
          const ownedProjects = Array.isArray(list) ? list : [];
          if (ownedProjects.length === 0 && isDemoModeActive) {
            throw new Error('Empty demo list, use seed fallback');
          }
          setProjects(ownedProjects);
          try {
            localStorage.setItem(getProjectsCacheKey(authenticatedUser.id), JSON.stringify(ownedProjects));
          } catch {}

          if (reviewId && ownedProjects.length > 0) {
            const target = ownedProjects.find((p) => p.id === reviewId);
            if (target) {
              setActiveProjectId(target.id);
              setCurrentRole(authenticatedUser.role);
            }
          }
        } catch (listErr) {
          if (isDemoModeActive) {
            let demoProjects: Project[] = [];
            try {
              const cached = localStorage.getItem(getProjectsCacheKey(authenticatedUser.id));
              if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) demoProjects = parsed;
              }
            } catch {}
            if (demoProjects.length === 0) {
              demoProjects = JSON.parse(JSON.stringify(INITIAL_DATA.projects));
            }
            setProjects(demoProjects);
            if (reviewId && demoProjects.length > 0) {
              const target = demoProjects.find((p) => p.id === reviewId);
              if (target) {
                setActiveProjectId(target.id);
                setCurrentRole(authenticatedUser.role);
              }
            }
          } else {
            console.warn('Could not fetch user vault projects from backend:', listErr);
            setProjects([]);
          }
        }
      } catch (err: any) {
        console.error('Failed to initialize workspace session', err);
        setProjects([]);
      } finally {
        setLoading(false);
      }
    }

    init();

    const authSub = supabase
      ? supabase.auth.onAuthStateChange((event, session) => {
          if (localStorage.getItem('canvrlab_logged_out') === 'true') return;
          if (session?.user && event === 'USER_UPDATED') {
            const u = session.user;
            const name = u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'User';
            const role: Role = u.user_metadata?.role || 'designer';
            const updatedUser: User = {
              id: u.id,
              name,
              email: u.email || '',
              role,
              company: u.user_metadata?.company,
              avatar_url: u.user_metadata?.avatar_url,
            };
            if (role === 'designer') {
              setDesignerUser(updatedUser);
              setCurrentRole('designer');
            } else {
              setClientUser(updatedUser);
              setCurrentRole('client');
            }
          }
        }).data
      : null;

    return () => {
      authSub?.subscription.unsubscribe();
    };
  }, []);

  const activeAuthenticatedUser =
    isLoggedOut || localStorage.getItem('canvrlab_logged_out') === 'true'
      ? null
      : currentRole === 'designer'
      ? designerUser
      : clientUser;

  const activeUserRef = useRef<User | null>(activeAuthenticatedUser);
  useEffect(() => {
    activeUserRef.current = activeAuthenticatedUser;
  }, [activeAuthenticatedUser]);

  // Synchronize active user & project with realtime client
  useEffect(() => {
    realtime.setUser(activeAuthenticatedUser);
    realtime.setProject(activeProjectId);
  }, [activeAuthenticatedUser, activeProjectId]);

  // Subscribe to real-time events across the entire application
  useEffect(() => {
    const unsubscribe = realtime.subscribe((event: RealtimeEvent) => {
      if (event.type === 'presence:update' && event.onlineUsers) {
        setOnlineUsers(event.onlineUsers);
      }

      if (event.type === 'notification' && event.message) {
        const currentUid = activeUserRef.current?.id;
        const belongsToWorkspace =
          (event.projectId && projectsRef.current.some((p) => p.id === event.projectId)) ||
          (event.user?.id && currentUid && event.user.id === currentUid) ||
          (event.ownerId && currentUid && event.ownerId === currentUid);

        if (!belongsToWorkspace) return;

        showToast(event.message, 'info');
        setLiveActivityFeed((prev) => [
          {
            id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            type: event.category || 'presence',
            title: event.title || 'Studio Update',
            message: event.message || '',
            timestamp: 'Just now',
            actorName: event.user?.name,
            projectId: event.projectId,
          },
          ...prev.slice(0, 24),
        ]);
      }

      if (event.type === 'pin:pushed') {
        const ownsTarget = projectsRef.current.some((p) => p.id === event.projectId);
        if (!ownsTarget) return;

        const actor = event.actorName || 'Client';
        const projTitle = event.project?.title || 'Project';
        showToast(`📌 ${actor} pushed a revision marker on "${projTitle}"`, 'info');

        if (event.project) {
          setProjects((prev) => prev.map((p) => (p.id === event.projectId ? event.project! : p)));
        } else {
          api.getProjects().then((list) => {
            if (Array.isArray(list)) setProjects(list);
          }).catch(() => {});
        }

        setLiveActivityFeed((prev) => [
          {
            id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            type: 'pin',
            title: 'Revision Marker Pushed',
            message: `${actor} pushed revision marker #${event.annotation?.pin_number || ''} on "${projTitle}".`,
            timestamp: 'Just now',
            actorName: actor,
            projectId: event.projectId,
          },
          ...prev.slice(0, 24),
        ]);
      }

      if (event.type === 'project:reviewed') {
        const ownsTarget = projectsRef.current.some((p) => p.id === event.projectId);
        if (!ownsTarget) return;

        const actor = event.actorName || 'Commercial Client';
        const projTitle = event.project?.title || 'Project';
        const stageDesc = event.stage === 'approved' ? 'Approved & Released' : 'Revision Requested';
        showToast(`📋 ${actor} reviewed "${projTitle}": ${stageDesc}`, 'success');

        if (event.project) {
          setProjects((prev) => prev.map((p) => (p.id === event.projectId ? event.project! : p)));
        } else {
          api.getProjects().then((list) => {
            if (Array.isArray(list)) setProjects(list);
          }).catch(() => {});
        }

        setLiveActivityFeed((prev) => [
          {
            id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            type: 'review',
            title: 'Project Reviewed',
            message: `${actor} marked "${projTitle}" as ${stageDesc}.`,
            timestamp: 'Just now',
            actorName: actor,
            projectId: event.projectId,
          },
          ...prev.slice(0, 24),
        ]);
      }

      if (event.type === 'pin:deleted' && event.project) {
        if (!projectsRef.current.some((p) => p.id === event.projectId)) return;
        setProjects((prev) => prev.map((p) => (p.id === event.projectId ? event.project! : p)));
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Real-time Simulation Triggers
  const handleSimulateClientOnline = () => {
    const simUser: OnlineUser = {
      id: 'usr_client_sim',
      name: 'Mathew Epon',
      role: 'client',
      email: 'mathew@lumina.ng',
      projectId: projects[0]?.id,
      connectedAt: new Date().toISOString(),
    };
    setOnlineUsers((prev) => {
      const filtered = prev.filter((u) => u.id !== simUser.id);
      return [...filtered, simUser];
    });
    setLiveActivityFeed((prev) => [
      {
        id: `act_${Date.now()}`,
        type: 'presence',
        title: 'Client is Online',
        message: `${simUser.name} (Commercial Client) is now actively online in studio.`,
        timestamp: 'Just now',
        actorName: simUser.name,
      },
      ...prev.slice(0, 24),
    ]);
    showToast(`🟢 Client ${simUser.name} connected to live studio review session`, 'info');
  };

  const handleAddTeamMember = (projectId: string, memberData: { name: string; email: string; role: string }) => {
    const newMember = {
      id: `tm_${Date.now()}`,
      name: memberData.name.trim(),
      email: memberData.email.trim(),
      role: (memberData.role as any) || 'collaborator',
      status: 'online' as const,
      joinedAt: new Date().toISOString(),
      lastActiveAt: 'Active now',
    };

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          const currentMembers = p.teamMembers || p.team_members || [];
          if (currentMembers.some((m: any) => m.email && m.email.toLowerCase() === newMember.email.toLowerCase())) {
            return p;
          }
          return {
            ...p,
            teamMembers: [...currentMembers, newMember],
          };
        }
        return p;
      })
    );

    setLiveActivityFeed((prev) => [
      {
        id: `act_${Date.now()}`,
        type: 'presence',
        title: 'Team Member Invited',
        message: `${currentUser?.name || 'Workspace Lead'} added ${newMember.name} (${newMember.role.replace('_', ' ')}) to project team.`,
        timestamp: 'Just now',
        actorName: currentUser?.name || 'Workspace Lead',
        projectId,
      },
      ...prev.slice(0, 24),
    ]);

    showToast(`Invited ${newMember.name} (${newMember.role.replace('_', ' ')}) to project team!`, 'success');
  };

  const handleSimulatePushPin = async (projectId?: string) => {
    const targetProject = projects.find((p) => p.id === projectId) || projects[0];
    if (!targetProject) return;
    const activeAsset = targetProject.assets.find((a) => a.is_active) || targetProject.assets[0];
    if (!activeAsset) return;

    try {
      const pinNum = activeAsset.annotations.length + 1;
      const coordX = Math.floor(25 + Math.random() * 50);
      const coordY = Math.floor(30 + Math.random() * 40);
      const { annotation: newPin, project: updatedProject } = await api.createAnnotation(targetProject.id, activeAsset.id, {
        coord_x: coordX,
        coord_y: coordY,
        category: 'visual',
        priority: 'medium',
        created_by: 'Mathew Epon (Client)',
        initial_message: `Client revision #${pinNum}: Verify brand typography clearspace and edge margins at (${coordX}%, ${coordY}%).`,
      });

      setProjects((prev) => prev.map((p) => (p.id === updatedProject.id ? updatedProject : p)));
      showToast(`📌 Commercial Client pushed marker #${newPin.pin_number} on "${targetProject.title}"`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to simulate pin', 'warn');
    }
  };

  const handleSimulateClientReview = async (projectId?: string) => {
    const targetProject = projects.find((p) => p.id === projectId) || projects[0];
    if (!targetProject) return;

    try {
      const nextStage = targetProject.approval_stage === 'awaiting_client_review' ? 'changes_requested' : 'awaiting_client_review';
      const updated = await api.updateApprovalStage(targetProject.id, nextStage);
      if (updated) {
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      }
      showToast(`📋 Client reviewed "${targetProject.title}": Status set to ${nextStage === 'changes_requested' ? 'Revisions Requested' : 'In Review'}`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to simulate review', 'warn');
    }
  };

  const handleRoleChange = (role: Role) => {
    setCurrentRole(role);
    showToast(
      role === 'designer'
        ? 'Switched to Designer Studio'
        : 'Switched to Client Review Mode',
      'info'
    );
  };

  const handleUpdateProfiles = (designer: User, client: User) => {
    setDesignerUser(designer);
    setClientUser(client);
  };

  const currentUser = isLoggedOut || localStorage.getItem('canvrlab_logged_out') === 'true'
    ? null
    : currentRole === 'designer' ? designerUser : clientUser;

  const isDemoMode = () => localStorage.getItem('canvrlab_demo_mode') === 'true';

  const commitProjects = (nextProjects: Project[], uid?: string) => {
    setProjects(nextProjects);
    const targetId = uid || currentUser?.id;
    if (targetId) {
      try {
        localStorage.setItem(getProjectsCacheKey(targetId), JSON.stringify(nextProjects));
      } catch {}
    }
  };

  const syncAuthenticatedSession = async (user: User, redirectToDashboard = false) => {
    const demoBypass = localStorage.getItem('canvrlab_demo_mode') === 'true';
    if (!demoBypass) {
      clearAllProjectCaches();
    }
    setActiveGuestToken(null);
    setSandboxProject(null);
    setActiveProjectId(null);
    setAuditProject(null);
    setOnlineUsers([]);
    setLiveActivityFeed([]);
    localStorage.removeItem('canvrlab_logged_out');
    setIsLoggedOut(false);
    if (user.role === 'designer') {
      setDesignerUser(user);
      setCurrentRole('designer');
    } else {
      setClientUser(user);
      setCurrentRole('client');
    }
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } catch {}
    try {
      const list = await api.getProjects();
      const nextProjects = Array.isArray(list) ? list : [];
      if (nextProjects.length === 0 && demoBypass) {
        throw new Error('Empty backend projects in demo bypass');
      }
      setProjects(nextProjects);
      try {
        localStorage.setItem(getProjectsCacheKey(user.id), JSON.stringify(nextProjects));
      } catch {}
    } catch {
      if (demoBypass) {
        let demoProjects: Project[] = [];
        try {
          const cached = localStorage.getItem(getProjectsCacheKey(user.id));
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) demoProjects = parsed;
          }
        } catch {}
        if (demoProjects.length === 0) {
          demoProjects = JSON.parse(JSON.stringify(INITIAL_DATA.projects));
        }
        commitProjects(demoProjects, user.id);
      } else {
        setProjects([]);
      }
    }
    showToast(
      demoBypass
        ? `Demo workspace active as ${user.name} (Auth bypassed).`
        : `Welcome, ${user.name}! Workspace session active.`,
      'success'
    );
    if (redirectToDashboard) {
      handleNavigate('dashboard');
    }
  };

  const handleLogoutComplete = async () => {
    try {
      await api.logout();
    } catch {}
    clearSessionToken();
    clearAllProjectCaches();
    setActiveGuestToken(null);
    localStorage.removeItem('canvrlab_demo_mode');
    localStorage.setItem('canvrlab_logged_out', 'true');
    setIsLoggedOut(true);
    setProjects([]);
    setSandboxProject(null);
    setActiveProjectId(null);
    setAuditProject(null);
    setOnlineUsers([]);
    setLiveActivityFeed([]);
    setDesignerUser(DEFAULT_DESIGNER);
    setClientUser(DEFAULT_CLIENT);
    showToast('Signed out of session', 'info');
    handleNavigate('login');
  };

  const handleResetDemo = async () => {
    if (!currentUser || isLoggedOut) {
      showToast('Please sign in to load a workspace sample.', 'warn');
      handleNavigate('login');
      return;
    }
    try {
      const resetList = await api.resetDemo();
      const nextProjects = Array.isArray(resetList) ? resetList : [];
      commitProjects(nextProjects, currentUser.id);
      setActiveProjectId(null);
      setSandboxProject(null);
      showToast('Loaded sample identity project into your private workspace.', 'success');
    } catch (e: any) {
      if (isDemoMode()) {
        const seeded = JSON.parse(JSON.stringify(INITIAL_DATA.projects));
        commitProjects(seeded, currentUser.id);
        setActiveProjectId(null);
        setSandboxProject(null);
        showToast('Restored demo sample project locally.', 'success');
      } else {
        showToast(e?.message || 'Unable to load sample project.', 'warn');
      }
    }
  };

  const openProjectCanvas = useCallback(
    async (projectId: string, roleOverride?: Role) => {
      if (!projectId) return;
      setSandboxProject(null);
      if (roleOverride) {
        setCurrentRole(roleOverride);
      }
      setCurrentView('dashboard');
      setActiveProjectId(projectId);

      try {
        const freshProject = await api.getProject(projectId);
        if (freshProject?.id) {
          setProjects((prev) => {
            const exists = prev.some((p) => p.id === freshProject.id);
            return exists
              ? prev.map((p) => (p.id === freshProject.id ? freshProject : p))
              : [freshProject, ...prev];
          });
        }
      } catch (err: any) {
        if (localStorage.getItem('canvrlab_demo_mode') === 'true') {
          return;
        }
        if (!projectsRef.current.some((p) => p.id === projectId)) {
          setActiveProjectId(null);
          showToast(err?.message || 'Unable to open proofing canvas for this project.', 'warn');
        }
      }
    },
    [showToast]
  );

  const handleExploreCanvas = () => {
    if (!isLoggedOut && currentUser && projects.length > 0) {
      openProjectCanvas(projects[0].id);
      showToast(`Entered live proofing canvas for "${projects[0].title}"`, 'info');
      return;
    }

    const demoPreview = INITIAL_DATA.projects[0];
    if (demoPreview) {
      setSandboxProject(demoPreview);
      showToast(`Previewing interactive canvas sandbox: "${demoPreview.title}"`, 'info');
    }
  };

  const activeProject = sandboxProject || projects.find((p) => p.id === activeProjectId) || null;

  const handleOpenEscrowAudit = () => {
    const target = activeProject || projects[0] || INITIAL_DATA.projects[0];
    if (target) {
      setAuditProject(target);
    }
  };

  // Copy signed guest link
  const handleCopyGuestLink = (proj?: Project) => {
    const target = proj || activeProject;
    if (!target) return;
    const url = `${window.location.origin}/?review=${target.id}&token=${target.guest_token}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast(`Signed Guest Review URL copied! (${target.guest_token})`, 'success');
    }).catch(() => {
      showToast(`Signed Guest Review URL: ${url}`, 'info');
    });
  };

  // Guarded Open New Project
  const handleOpenNewProject = () => {
    const loggedOut = isLoggedOut || !currentUser || localStorage.getItem('canvrlab_logged_out') === 'true';
    if (loggedOut) {
      showToast('Please sign in or register to create a new deliverable project.', 'warn');
      handleNavigate('login');
      return;
    }
    setIsNewProjectModalOpen(true);
  };

  // Create Project (Nigerian Naira ₦)
  const handleCreateProject = async (data: any) => {
    if (!currentUser || isLoggedOut) {
      showToast('Please sign in to create a proofing project.', 'warn');
      handleNavigate('login');
      return;
    }
    try {
      const created = await api.createProject({
        ...data,
        designer_id: currentUser.id,
      });
      const updated = [created, ...projects.filter((p) => p.id !== created.id)];
      commitProjects(updated);
      setSandboxProject(null);
      setActiveProjectId(created.id);
      showToast(`Project "${created.title}" initialized with ₦${created.escrow_amount.toLocaleString('en-NG')} in escrow!`, 'success');

      if (data.auto_send_whatsapp && (data.client_whatsapp || data.client_phone)) {
        const phone = (data.client_whatsapp || data.client_phone || '').replace(/[^0-9]/g, '');
        const url = `${window.location.origin}/?review=${created.id}&token=${created.guest_token}`;
        const message = encodeURIComponent(`Hello ${created.client_name}, your design proof for "${created.title}" is ready for your review on CanvrLab Studio.\n\nClick here to review & attach pushpin notes: ${url}\n\nMilestone Escrow: ₦${created.escrow_amount.toLocaleString('en-NG')}`);
        const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      if (isDemoMode()) {
        const now = new Date().toISOString();
        const projId = `proj_demo_${Date.now()}`;
        const escrow = Number(data.escrow_amount) || 0;
        const localProj: Project = {
          id: projId,
          designer_id: currentUser.id,
          title: data.title || 'Demo Deliverable',
          category: data.category || 'Brand Identity',
          client_name: data.client_name || 'Demo Client',
          client_email: data.client_email || 'client@canvrlab.com',
          client_company: data.client_company || 'Demo Organization',
          approval_stage: 'awaiting_client_review',
          escrow_amount: escrow,
          escrow_status: escrow > 0 ? 'funded' : 'pending',
          guest_token: `pm_demo_${Math.random().toString(36).slice(2, 10)}`,
          created_at: now,
          deadline: data.deadline,
          brief: data.brief,
          assets: data.initial_file_url
            ? [
                {
                  id: `asset_demo_${Date.now()}`,
                  project_id: projId,
                  file_name: data.initial_file_name || 'Deliverable_v1.0.png',
                  media_type: data.media_type || 'raster',
                  preview_url: data.initial_file_url,
                  master_vault_key: `vault://demo/${projId}_v1`,
                  version_number: 1.0,
                  version_label: 'v1.0',
                  is_active: true,
                  uploaded_at: now,
                  metadata: {
                    dimensions: { width: 1200, height: 800 },
                    color_profile: 'sRGB',
                    format: 'PNG',
                    file_size_bytes: 512000,
                    file_size_formatted: '500 KB',
                    orientation: 'landscape',
                    dpi: 300,
                    tags: Array.isArray(data.tags) && data.tags.length > 0 ? data.tags : ['Demo'],
                  },
                  annotations: [],
                },
              ]
            : [],
          escrow_transactions: [],
        };
        const updated = [localProj, ...projects];
        commitProjects(updated);
        setSandboxProject(null);
        setActiveProjectId(localProj.id);
        showToast(`Demo project "${localProj.title}" created locally!`, 'success');
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Linear Version Ingestion
  const handleSaveNewVersion = async (fileUrl: string, fileName: string, changelog: string) => {
    if (!activeProject) return;
    try {
      const result = await api.uploadAssetVersion(activeProject.id, {
        file_url: fileUrl,
        file_name: fileName,
        changelog,
      });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Linear draft ${result.asset.version_label} ingested into CanvrLab!`, 'success');
    } catch (err: any) {
      if (isDemoMode()) {
        const nextNum = (activeProject.assets || []).length + 1;
        const newAsset: Asset = {
          id: `asset_demo_${Date.now()}`,
          project_id: activeProject.id,
          file_name: fileName,
          media_type: 'raster',
          preview_url: fileUrl,
          master_vault_key: `vault://demo/${activeProject.id}_v${nextNum}`,
          version_number: nextNum,
          version_label: `v${nextNum}.0`,
          is_active: true,
          changelog,
          uploaded_at: new Date().toISOString(),
          metadata: {
            dimensions: { width: 1200, height: 800 },
            color_profile: 'sRGB',
            format: 'Image',
            file_size_bytes: 512000,
            file_size_formatted: '500 KB',
            orientation: 'landscape',
            dpi: 300,
            tags: [`v${nextNum}.0`, 'Demo'],
          },
          annotations: [],
        };
        const updatedProj: Project = {
          ...activeProject,
          assets: [...(activeProject.assets || []).map((a) => ({ ...a, is_active: false })), newAsset],
        };
        commitProjects(projects.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        showToast(`Linear draft ${newAsset.version_label} added in demo mode!`, 'success');
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Activate Asset Version
  const handleActivateAsset = async (assetId: string) => {
    if (!activeProject) return;
    try {
      const updated = await api.setActiveAsset(activeProject.id, assetId);
      commitProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err: any) {
      if (isDemoMode()) {
        const updated: Project = {
          ...activeProject,
          assets: (activeProject.assets || []).map((a) => ({ ...a, is_active: a.id === assetId })),
        };
        commitProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Create Annotation (Pushpin, Box, Freehand)
  const handleCreatePin = async (
    assetId: string,
    data: {
      markup_type: MarkupType;
      coord_x: number;
      coord_y: number;
      box_width?: number;
      box_height?: number;
      freehand_path?: string;
      category: PinCategory;
      priority: PinPriority;
      created_by: string;
      initial_message: string;
    }
  ) => {
    if (!activeProject) return null;
    try {
      const result = await api.createAnnotation(activeProject.id, assetId, data);
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Pushpin #${result.annotation.pin_number} attached!`, 'success');
      return result.annotation;
    } catch (err: any) {
      if (isDemoMode()) {
        const now = new Date().toISOString();
        const targetAsset = (activeProject.assets || []).find((a) => a.id === assetId);
        const pinNum = (targetAsset?.annotations?.length || 0) + 1;
        const annId = `ann_demo_${Date.now()}`;
        const newAnn: Annotation = {
          id: annId,
          asset_id: assetId,
          pin_number: pinNum,
          markup_type: data.markup_type,
          coord_x: data.coord_x,
          coord_y: data.coord_y,
          box_width: data.box_width,
          box_height: data.box_height,
          freehand_path: data.freehand_path,
          category: data.category,
          priority: data.priority,
          resolution_status: 'unresolved',
          is_resolved: false,
          created_by: data.created_by,
          created_at: now,
          comments: [
            {
              id: `comm_demo_${Date.now()}`,
              annotation_id: annId,
              author_name: data.created_by,
              is_client: currentRole === 'client',
              message: data.initial_message,
              created_at: now,
            },
          ],
        };
        const updatedProj: Project = {
          ...activeProject,
          assets: (activeProject.assets || []).map((a) =>
            a.id === assetId ? { ...a, annotations: [...(a.annotations || []), newAnn] } : a
          ),
        };
        commitProjects(projects.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        showToast(`Pushpin #${pinNum} attached!`, 'success');
        return newAnn;
      }
      showToast(err.message, 'warn');
      return null;
    }
  };

  // 3-State Resolution Status
  const handleUpdateAnnotationStatus = async (pinId: string, status: ResolutionStatus) => {
    if (!activeProject) return;
    try {
      const result = await api.updateAnnotationStatus(activeProject.id, pinId, status, currentUser?.name || 'Reviewer');
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Pushpin #${result.annotation.pin_number} set to "${status.replace('_', ' ')}"!`, 'info');
    } catch (err: any) {
      if (isDemoMode()) {
        let pinNum = 1;
        const updatedProj: Project = {
          ...activeProject,
          assets: (activeProject.assets || []).map((a) => ({
            ...a,
            annotations: (a.annotations || []).map((ann) => {
              if (ann.id !== pinId) return ann;
              pinNum = ann.pin_number;
              return { ...ann, resolution_status: status, is_resolved: status === 'resolved' };
            }),
          })),
        };
        commitProjects(projects.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        showToast(`Pushpin #${pinNum} set to "${status.replace('_', ' ')}"!`, 'info');
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Re-edit Annotation Details (message, category, priority, coords)
  const handleEditAnnotation = async (
    assetId: string,
    pinId: string,
    data: {
      message?: string;
      category?: PinCategory;
      priority?: PinPriority;
      coord_x?: number;
      coord_y?: number;
    }
  ) => {
    if (!activeProject) return;
    try {
      const result = await api.editAnnotation(activeProject.id, pinId, data);
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Pushpin #${result.annotation.pin_number} updated successfully!`, 'success');
    } catch (err: any) {
      if (isDemoMode()) {
        const updatedProj: Project = {
          ...activeProject,
          assets: (activeProject.assets || []).map((a) =>
            a.id === assetId
              ? {
                  ...a,
                  annotations: (a.annotations || []).map((ann) =>
                    ann.id === pinId ? { ...ann, ...data } : ann
                  ),
                }
              : a
          ),
        };
        commitProjects(projects.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        showToast('Pushpin updated in demo workspace!', 'success');
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Add Comment
  const handleAddComment = async (pinId: string, message: string) => {
    if (!activeProject) return;
    try {
      const result = await api.addComment(activeProject.id, pinId, {
        author_name: currentUser?.name || 'Reviewer',
        is_client: currentRole === 'client',
        message,
      });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
    } catch (err: any) {
      if (isDemoMode()) {
        const updatedProj: Project = {
          ...activeProject,
          assets: (activeProject.assets || []).map((a) => ({
            ...a,
            annotations: (a.annotations || []).map((ann) =>
              ann.id === pinId
                ? {
                    ...ann,
                    comments: [
                      ...(ann.comments || []),
                      {
                        id: `comm_demo_${Date.now()}`,
                        annotation_id: pinId,
                        author_name: currentUser?.name || 'Reviewer',
                        is_client: currentRole === 'client',
                        message,
                        created_at: new Date().toISOString(),
                      },
                    ],
                  }
                : ann
            ),
          })),
        };
        commitProjects(projects.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Delete Pin (automatically renumbers remaining pins sequentially)
  const handleDeletePin = async (pinId: string) => {
    if (!activeProject) return;

    // Optimistic sequential renumbering so UI instantly reflects #1, #2, #3...
    const currentActiveAsset = activeProject.assets.find((a) => a.is_active) || activeProject.assets[0];
    if (currentActiveAsset) {
      const remainingPins = currentActiveAsset.annotations
        .filter((a) => a.id !== pinId)
        .map((a, idx) => ({ ...a, pin_number: idx + 1 }));

      const optimisticProject: Project = {
        ...activeProject,
        assets: activeProject.assets.map((a) =>
          a.id === currentActiveAsset.id
            ? { ...a, annotations: remainingPins }
            : a
        ),
      };
      commitProjects(projects.map((p) => (p.id === optimisticProject.id ? optimisticProject : p)));
    }

    try {
      const updated = await api.deletePin(activeProject.id, pinId);
      const sanitizedProject: Project = {
        ...updated,
        assets: updated.assets.map((asset) => ({
          ...asset,
          annotations: asset.annotations
            .slice()
            .sort((a, b) => a.pin_number - b.pin_number)
            .map((ann, idx) => ({ ...ann, pin_number: idx + 1 })),
        })),
      };
      commitProjects(projects.map((p) => (p.id === sanitizedProject.id ? sanitizedProject : p)));
      showToast('Pushpin removed. Remaining pins updated numerically.', 'info');
    } catch (err: any) {
      if (isDemoMode()) {
        showToast('Pushpin removed. Remaining pins updated numerically.', 'info');
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Request Revisions
  const handleRequestRevisions = async () => {
    if (!activeProject) return;
    try {
      const updated = await api.updateApprovalStage(activeProject.id, 'changes_requested');
      commitProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
      showToast(`Revisions requested. Feedback dispatched to designer!`, 'warn');
    } catch (err: any) {
      if (isDemoMode()) {
        const updated: Project = { ...activeProject, approval_stage: 'changes_requested' };
        commitProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
        showToast('Revisions requested in demo workspace!', 'warn');
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  // Formal Escrow Release & Milestone Approval (Nigerian Naira ₦)
  const handleConfirmApproval = async (
    signature: string,
    notes: string,
    reviewerDetails?: {
      client_company?: string;
      client_name?: string;
      custom_escrow_amount?: number;
    }
  ) => {
    if (!activeProject) return;
    try {
      // If client provided optional company name or adjusted fee during review, update project first
      if (reviewerDetails?.client_company || (reviewerDetails?.custom_escrow_amount && reviewerDetails.custom_escrow_amount !== activeProject.escrow_amount)) {
        try {
          await api.updateProject(activeProject.id, {
            client_company: reviewerDetails.client_company,
            client_name: reviewerDetails.client_name || signature,
            escrow_amount: reviewerDetails.custom_escrow_amount,
          });
        } catch {
          // Non-blocking
        }
      }

      const result = await api.releaseEscrow(activeProject.id, { signature, notes });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`🎉 Milestone Approved! ₦${result.transaction.amount.toLocaleString('en-NG')} disbursed to the verified designer.`, 'success');
      setAuditProject(result.project);
    } catch (err: any) {
      if (isDemoMode()) {
        const updatedProj: Project = {
          ...activeProject,
          approval_stage: 'approved',
          escrow_status: 'released',
          client_company: reviewerDetails?.client_company || activeProject.client_company,
          client_name: reviewerDetails?.client_name || activeProject.client_name,
          escrow_amount: reviewerDetails?.custom_escrow_amount || activeProject.escrow_amount,
        };
        commitProjects(projects.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
        showToast(`Milestone Approved in demo mode! ₦${updatedProj.escrow_amount.toLocaleString('en-NG')} marked released.`, 'success');
        setAuditProject(updatedProj);
        return;
      }
      showToast(err.message, 'warn');
    }
  };

  return (
    <div
      className={`${
        activeProject ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      } flex flex-col font-sans transition-colors ${
        isDark
          ? 'bg-[#080706] text-[#f7f2eb] selection:bg-[#724524] selection:text-white'
          : 'bg-[#fdfbf7] text-[#1c1611] selection:bg-[#a86224] selection:text-white'
      }`}
    >
      
      {/* Live Studio Updates & System Notifications (Minimised, Slide-Out Right, Below Header & Footer Icons) */}
      {toast && (
        <div
          className={`fixed z-[60] transition-all duration-300 pointer-events-auto ${
            isMobile
              ? 'bottom-3 left-3 right-3'
              : 'bottom-5 right-5 max-w-xs sm:max-w-sm'
          } ${
            isToastExiting
              ? 'animate-out slide-out-to-right fade-out duration-250 ease-in'
              : 'animate-in slide-in-from-right duration-300 ease-out fade-in'
          }`}
        >
          <div
            role="alert"
            className={`px-3 py-2 rounded-2xl shadow-2xl border text-xs font-semibold backdrop-blur-md relative overflow-hidden transition-all ${
              toast.type === 'offline'
                ? isDark
                  ? 'bg-[#291114]/95 border-rose-500/50 text-rose-200'
                  : 'bg-rose-50/95 border-rose-300 text-rose-950'
                : toast.type === 'success'
                ? isDark
                  ? 'bg-[#142314]/95 border-emerald-500/50 text-emerald-200'
                  : 'bg-emerald-50/95 border-emerald-300 text-emerald-900'
                : toast.type === 'warn'
                ? isDark
                  ? 'bg-[#291114]/95 border-amber-500/50 text-amber-200'
                  : 'bg-amber-50/95 border-amber-300 text-amber-950'
                : isDark
                ? 'bg-[#1c140c]/95 border-[#452b1b] text-[#f7efe6]'
                : 'bg-[#faf4ec]/95 border-[#dfc3a7] text-[#735133]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'offline' ? (
                <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-400">
                  <WifiOff className="w-3 h-3 text-rose-400 relative z-10 shrink-0" />
                </span>
              ) : toast.type === 'success' ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                </span>
              ) : toast.type === 'warn' ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                </span>
              ) : (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-[#f97316]/20 border border-[#f97316]/40 text-[#f97316]">
                  <Info className="w-3 h-3 shrink-0" />
                </span>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-heading font-bold text-[11px] truncate">
                    {toast.type === 'offline' ? 'Offline' : toast.title || 'Studio Update'}
                  </span>
                  <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-black/10 dark:bg-white/10 opacity-70 shrink-0">
                    Live
                  </span>
                </div>
                <p className="font-normal text-[11px] leading-tight opacity-90 truncate">
                  {toast.message}
                </p>
              </div>

              <button
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Offline Banner Indicator when connection is lost (Mobile Adaptive) */}
      {!isOnline && (
        <div
          className={`fixed z-[55] animate-in slide-in-from-bottom-2 fade-in transition-all ${
            isMobile
              ? 'bottom-3 left-3 right-3 max-w-none'
              : 'bottom-4 left-1/2 -translate-x-1/2'
          }`}
        >
          <div
            className={`px-4 py-2.5 rounded-2xl bg-rose-950/95 border border-rose-500/60 text-rose-200 text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 ${
              isMobile ? 'w-full max-w-md mx-auto' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 shrink-0" />
              <WifiOff className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <span className="truncate">User is offline &bull; No Internet Connection</span>
            </div>
            {isMobile && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-900/60 border border-rose-700/50 text-rose-300 shrink-0">
                Offline Mode
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main Top Header with CanvrLab branding & navigation tabs (Hidden in Canvas View) */}
      {!activeProject && (
        <Header
          currentUser={currentUser}
          currentRole={currentRole}
          isLoggedOut={isLoggedOut}
          onRoleChange={handleRoleChange}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onOpenStudioMenu={() => setIsStudioMenuOpen((prev) => !prev)}
          isStudioMenuOpen={isStudioMenuOpen}
          onOpenHelp={() => setIsHelpModalOpen(true)}
          projects={projects}
          activeProject={activeProject}
          onSelectProject={(id) => openProjectCanvas(id)}
          onGoToDashboard={() => handleNavigate('dashboard')}
          onNavigate={handleNavigate}
          onOpenAuth={(mode) => {
            setLoginInitialMode(mode);
            handleNavigate('login');
          }}
          activeView={currentView}
          onResetDemo={handleResetDemo}
          onNewProject={handleOpenNewProject}
          isInCanvasView={!!activeProject}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      )}

      {/* Client Guest Mode Header Banner: Gray-Brown Hue with Transparent Blur */}
      {currentRole === 'client' && (
        <div
          className={`border-b px-3 sm:px-4 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 shadow-2xs transition-colors shrink-0 ${
            isDark
              ? 'bg-[#18130e] border-stone-800 text-[#f5efe8]'
              : 'bg-stone-100 border-stone-200 text-stone-800'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-heading text-[11px] font-bold border border-emerald-500/30">
              Client Portal
            </span>
            <span className="font-heading font-bold text-xs">
              Client Guest Review Portal &bull; Nigeria
            </span>
            <span className="opacity-40 hidden sm:inline">&bull;</span>
            <span className="hidden md:inline">
              Reviewer: <strong>{clientUser.name}</strong> ({clientUser.company})
            </span>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px]">
            <span className="hidden sm:inline">Click artwork to attach coordinate red pushpins</span>
            <button
              onClick={() => handleRoleChange('designer')}
              className="text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer"
            >
              Switch to Designer Studio
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0">
        {loading ? (
          <div className="flex-1 min-h-[50vh] flex items-center justify-center p-8 select-none">
            <span className="font-montserrat text-lg sm:text-xl font-medium tracking-widest text-[#f97316] uppercase">
              Loading...
            </span>
          </div>
        ) : activeProject ? (
          /* Interactive Proofing Stage */
          <ProofingCanvas
            project={activeProject}
            currentRole={currentRole}
            currentUser={currentUser || designerUser || clientUser}
            theme={theme}
            onBack={() => {
              setActiveProjectId(null);
              setSandboxProject(null);
            }}
            onActivateAsset={handleActivateAsset}
            onCreatePin={handleCreatePin}
            onEditAnnotation={handleEditAnnotation}
            onUpdateAnnotationStatus={handleUpdateAnnotationStatus}
            onAddComment={handleAddComment}
            onDeletePin={handleDeletePin}
            onOpenApprovalModal={() => setIsApprovalModalOpen(true)}
            onRequestRevisions={handleRequestRevisions}
            onOpenCompareModal={() => setIsCompareModalOpen(true)}
            onOpenUploadVersion={() => setIsUploadVersionModalOpen(true)}
            onOpenEscrowAudit={() => setAuditProject(activeProject)}
            onCopyGuestLink={() => handleCopyGuestLink(activeProject)}
            onlineUsers={onlineUsers}
            onAddTeamMember={handleAddTeamMember}
          />
        ) : currentView === 'portfolio' ? (
          /* Portfolio Showcase Page */
          <PortfolioPage
            projects={projects}
            currentUser={currentUser}
            onOpenProject={(id: string) => openProjectCanvas(id)}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onNewProject={handleOpenNewProject}
            onOpenProfileSettings={() => setIsProfileModalOpen(true)}
            theme={theme}
          />
        ) : currentView === 'statistics' ? (
          /* Business & Analytics Dashboard */
          <StatisticsPage
            projects={projects}
            theme={theme}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onOpenProject={(id: string) => openProjectCanvas(id)}
          />
        ) : currentView === 'about' ? (
          /* About & Protocol Architecture Page */
          <AboutPage
            onGoToDashboard={() => handleNavigate('dashboard')}
            onGoToPortfolio={() => handleNavigate('portfolio')}
            onNewProject={handleOpenNewProject}
            theme={theme}
          />
        ) : currentView === 'pricing' ? (
          /* Tiered Pricing Matrix & Quota Comparison */
          <PricingPage
            theme={theme}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onNewProject={handleOpenNewProject}
            onSelectPlan={(planId) => {
              showToast(`Selected ${planId.toUpperCase()} tier. Invoice & checkout initialized.`, 'info');
            }}
          />
        ) : currentView === 'docs' || currentView === 'resources' ? (
          /* Developer & Creator Documentation */
          <DocsPage
            theme={theme}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onNewProject={handleOpenNewProject}
          />
        ) : currentView === 'security' ? (
          /* Trust, Encryption & NDPR Security */
          <SecurityPage
            theme={theme}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onNewProject={handleOpenNewProject}
          />
        ) : currentView === 'status' ? (
          /* Live Operational Service Status & Incident Logs */
          <StatusPage
            theme={theme}
            onGoToDashboard={() => handleNavigate('dashboard')}
          />
        ) : currentView === 'landing' ? (
          /* SaaS / Marketing Landing Page with Modular Tech Blocks */
          <LandingPage
            theme={theme}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onGoToPortfolio={() => handleNavigate('portfolio')}
            onExploreDemo={handleExploreCanvas}
            onNewProject={handleOpenNewProject}
            onOpenPricing={() => handleNavigate('pricing')}
            onOpenDocs={() => handleNavigate('docs')}
            onOpenEscrowAudit={handleOpenEscrowAudit}
          />
        ) : currentView === 'login' || isLoggedOut || !currentUser ? (
          /* Dedicated Login & Registration Page (Guarded for authenticated workspace isolation) */
          <LoginPage
            theme={theme}
            initialMode={loginInitialMode}
            onAuthSuccess={(user) => syncAuthenticatedSession(user, true)}
            onBackToStudio={() => handleNavigate('landing')}
          />
        ) : (
          /* Dashboard View: Designer or Client Hub */
          currentRole === 'designer' ? (
            <FreelancerDashboard
              projects={projects}
              currentUser={designerUser}
              theme={theme}
              onOpenProject={(id: string) => openProjectCanvas(id)}
              onOpenAsClient={(id: string) => {
                openProjectCanvas(id, 'client');
                showToast('Switched to Client Review Mode', 'info');
              }}
              onNewProject={handleOpenNewProject}
              onViewEscrowLedger={(proj) => setAuditProject(proj)}
              onCopyGuestLink={(proj) => handleCopyGuestLink(proj)}
              onlineUsers={onlineUsers}
              liveActivityFeed={liveActivityFeed}
              onSimulateClientOnline={handleSimulateClientOnline}
              onSimulateClientReview={handleSimulateClientReview}
              onSimulatePushPin={handleSimulatePushPin}
            />
          ) : (
            /* Client Guest Hub View: 60-30-10 Rule with Real-Time Updates */
            <div
              style={{ maxWidth: dimensions.pageMaxWidth }}
              className={`mx-auto px-4 py-8 sm:py-12 w-full space-y-6 ${
                isDark ? 'text-[#f7f2eb]' : 'text-[#1c1611]'
              }`}
            >
              {/* Minimal Real-time Studio Sync Status */}
              <div className="flex justify-center">
                <div className={`px-3.5 py-1.5 rounded-full border inline-flex items-center gap-2 text-[11px] font-mono shadow-2xs ${
                  isDark ? 'bg-[#140f0a] border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-700'
                }`}>
                  <span className="inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  <span className="font-bold text-emerald-500 uppercase tracking-wide">Studio Sync Active</span>
                </div>
              </div>

              <div className="text-center max-w-lg mx-auto">
                <div className="w-14 h-14 rounded-3xl bg-[#f97316]/10 border border-[#f97316]/30 text-[#f97316] flex items-center justify-center mx-auto mb-3 shadow-sm">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-heading font-black tracking-tight">
                  Client Guest Review Portal
                </h2>
                <p className={`text-xs sm:text-sm mt-1.5 font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
                  Access your contracted design deliverables, annotate coordinate pushpins, and formally release milestone escrow funds in Nigerian Naira (₦ NGN).
                </p>
              </div>

              {projects.length === 0 ? (
                <div className={`p-10 rounded-3xl border text-center ${
                  isDark ? 'bg-[#140f0a] border-stone-800 wan-dot-grid-dark' : 'bg-[#ffffff] border-stone-200 wan-dot-grid-light'
                }`}>
                  <p className="text-sm font-heading font-bold opacity-80">
                    No active proofing projects in your workspace yet.
                  </p>
                  <p className="text-xs opacity-75 mt-1 font-medium">
                    Create your own proofing project or open a signed guest review link sent by your designer.
                  </p>
                  <button
                    onClick={handleOpenNewProject}
                    className="mt-4 px-5 py-2.5 rounded-2xl font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs hover:shadow-sm transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer"
                  >
                    + Create a Proofing Project
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  {projects.map((proj) => {
                    const activeAsset = proj.assets.find((a) => a.is_active) || proj.assets[0];
                    const openPins = activeAsset ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];

                    return (
                      <div
                        key={proj.id}
                        onClick={() => openProjectCanvas(proj.id)}
                        className={`rounded-3xl border p-5 cursor-pointer transition-all hover:scale-[1.01] shadow-sm flex flex-col justify-between group ${
                          isDark
                            ? 'bg-[#140f0a] border-stone-800 hover:shadow-stone-900/40'
                            : 'bg-[#ffffff] border-stone-200 hover:shadow-md'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className={`h-44 rounded-2xl overflow-hidden border flex items-center justify-center p-3 ${
                            isDark ? 'bg-[#0d0a07] border-stone-800 wan-dot-grid-dark' : 'bg-[#ffffff] border-stone-200 wan-dot-grid-light'
                          }`}>
                            {activeAsset ? (
                              <img
                                src={activeAsset.preview_url}
                                alt={proj.title}
                                className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <div className="opacity-50 text-xs font-bold">No asset uploaded</div>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono font-black uppercase tracking-wider opacity-75">
                                {proj.category}
                              </span>
                              <span className="text-xs font-mono font-black">
                                ₦{proj.escrow_amount.toLocaleString('en-NG')} in Escrow
                              </span>
                            </div>

                            <h3 className={`text-base font-heading font-black transition-colors mt-0.5 ${
                              isDark ? 'text-white group-hover:text-amber-300' : 'text-[#1c1611] group-hover:text-[#f97316]'
                            }`}>
                              {proj.title}
                            </h3>
                            <p className={`text-xs mt-1 font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
                              Designer: <strong>{proj.designer_id === 'usr_designer_1' ? 'Otuyelu Adeyiyinsola' : 'Ola Faustina'}</strong> &bull; Version {activeAsset?.version_label}
                            </p>
                          </div>
                        </div>

                        <div className={`mt-4 pt-3 border-t flex items-center justify-between text-xs ${
                          isDark ? 'border-stone-800' : 'border-stone-200'
                        }`}>
                          <span className="text-rose-600 font-heading font-bold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            <span>{openPins.length} Open Pushpins</span>
                          </span>

                          <span className="font-heading font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform text-[#f97316]">
                            <span>Enter Review &rarr;</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )
        )}
      </main>

      {/* Global Studio & Technical SaaS Footer (Displayed across all non-canvas pages) */}
      {!activeProject && (
        <Footer
          theme={theme}
          onNavigate={handleNavigate}
          onNewProject={handleOpenNewProject}
        />
      )}

      {/* 3-Dash Studio Menu Drawer */}
      <StudioMenuDrawer
        isOpen={isStudioMenuOpen}
        onClose={() => setIsStudioMenuOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
        currentRole={currentRole}
        onSelectRole={handleRoleChange}
        onNavigate={handleNavigate}
        activeView={currentView}
        onOpenHelp={() => setIsHelpModalOpen(true)}
      />

      {/* Profile & Account Drawer / Auth Modal */}
      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={isLoggedOut ? null : currentUser}
        currentRole={currentRole}
        designerUser={designerUser}
        clientUser={clientUser}
        projects={projects}
        theme={theme}
        isLoggedOut={isLoggedOut}
        onToggleTheme={toggleTheme}
        onSelectRole={handleRoleChange}
        onUpdateProfiles={handleUpdateProfiles}
        onNavigate={handleNavigate}
        onAuthSuccess={(user) => syncAuthenticatedSession(user, false)}
        onLogoutSuccess={handleLogoutComplete}
      />

      {/* Role Switcher Modal */}
      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        currentUser={currentUser || designerUser || clientUser}
        currentRole={currentRole}
        designerUser={designerUser}
        clientUser={clientUser}
        theme={theme}
        onSelectRole={handleRoleChange}
        onUpdateProfiles={handleUpdateProfiles}
      />

      {/* New Project Modal */}
      <NewProjectModal
        isOpen={isNewProjectModalOpen}
        onClose={() => setIsNewProjectModalOpen(false)}
        currentUser={designerUser}
        theme={theme}
        onCreateProject={handleCreateProject}
      />

      {/* Client Approval & Escrow Release Modal */}
      {activeProject && (
        <ClientApprovalModal
          isOpen={isApprovalModalOpen}
          onClose={() => setIsApprovalModalOpen(false)}
          project={activeProject}
          clientUser={clientUser}
          theme={theme}
          onConfirmApproval={handleConfirmApproval}
        />
      )}

      {/* Version Comparison Modal */}
      {activeProject && (
        <VersionCompareModal
          isOpen={isCompareModalOpen}
          onClose={() => setIsCompareModalOpen(false)}
          project={activeProject}
          theme={theme}
        />
      )}

      {/* Upload Linear Asset Version Modal */}
      {activeProject && (
        <UploadVersionModal
          isOpen={isUploadVersionModalOpen}
          onClose={() => setIsUploadVersionModalOpen(false)}
          project={activeProject}
          currentUser={designerUser}
          theme={theme}
          onSaveNewVersion={handleSaveNewVersion}
        />
      )}

      {/* Escrow Audit Ledger Modal */}
      {auditProject && (
        <EscrowAuditModal
          isOpen={!!auditProject}
          onClose={() => setAuditProject(null)}
          project={auditProject}
          theme={theme}
        />
      )}

      {/* Portfolio Showcase Modal */}
      <PortfolioModal
        isOpen={isPortfolioModalOpen}
        onClose={() => setIsPortfolioModalOpen(false)}
        projects={projects}
        onSelectProject={(id) => openProjectCanvas(id)}
        theme={theme}
      />

      {/* Help & Shortcuts Guide Modal */}
      <HelpGuideModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        theme={theme}
      />

    </div>
  );
}
