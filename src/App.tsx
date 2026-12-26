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
import { CheckCircle2, AlertCircle, ShieldCheck, WifiOff, Info, X } from 'lucide-react';
import { Project, User, Role, Asset, Annotation, PinCategory, PinPriority, MarkupType, ResolutionStatus, PlanTier, BillingCycle } from './server/types';
import { Theme } from './types/theme';
import { useFirebaseAuth } from './contexts/FirebaseProvider';
import { auth, formatFriendlyFirebaseError } from './lib/firebase';
import { firestoreService } from './services/firestoreService';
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
import { AdobeExportModal } from './components/AdobeExportModal';
import { PaywallModal } from './components/PaywallModal';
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
  const { firebaseUser, appUser, authReady, signOutFirebase, refreshProfile } = useFirebaseAuth();
  // Real-time device screen detection (Mobile, Tablet, Laptop, Desktop, Touch, Orientation)
  const { isMobile, dimensions } = useDeviceScreen();

  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('canvrlab_theme') as Theme) || 'light';
  });

  const [isLoggedOut, setIsLoggedOut] = useState<boolean>(() => {
    return localStorage.getItem('canvrlab_logged_out') === 'true';
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [guestReviewToken, setGuestReviewToken] = useState<string | null>(null);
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
    setGuestReviewToken(null);
    setCurrentView(view);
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
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isUploadVersionModalOpen, setIsUploadVersionModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const [isAdobeExportOpen, setIsAdobeExportOpen] = useState(false);
  const [paywallState, setPaywallState] = useState<{
    open: boolean;
    reason?: string;
    initialPlan: PlanTier;
    initialCycle: BillingCycle;
    key: number;
  }>({ open: false, initialPlan: 'pro', initialCycle: 'monthly', key: 0 });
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
  const lastLocalMutationAtRef = useRef<number>(0);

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
    const isServerError = lower.includes('server error') || lower.includes('database error') || lower.includes('firestore');
    const resolvedTitle = title || (isServerError ? 'Database Notice' : undefined);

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
        message: 'Internet connection lost. Live updates and Firebase Firestore sync are paused.',
        type: 'offline',
      });
    };

    const handleOnline = () => {
      setIsOnline(true);
      setToast({
        title: 'User is back online',
        message: 'Internet connection restored. Synchronized with Firebase Firestore.',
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

  // Load projects from Firebase Firestore once Firebase Auth readiness gate opens
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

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

        // 1. Tokenized Guest Portal entry via Firestore sharedReviews (zero-login capability URL)
        if (token) {
          try {
            const guestProj = await firestoreService.getSharedReviewByToken(token);
            if (cancelled) return;
            if (guestProj) {
              setGuestReviewToken(token);
              setIsLoggedOut(false);
              setProjects([guestProj]);
              setActiveProjectId(guestProj.id);
              setCurrentRole('client');
              showToast(`Guest review opened for "${guestProj.title}".`, 'info');
              setLoading(false);
              return;
            }
            showToast('This client review link is invalid or has expired.', 'warn');
          } catch (e: any) {
            console.warn('Guest token validation failed:', e);
            showToast(e?.message || 'Guest review link is invalid or expired.', 'warn');
          }
        }

        if (localStorage.getItem('canvrlab_logged_out') === 'true' && !firebaseUser) {
          setIsLoggedOut(true);
          setProjects([]);
          clearAllProjectCaches();
          if (pageParam === 'dashboard') {
            setCurrentView('login');
          }
          setLoading(false);
          return;
        }

        // 2. Authenticated Firebase User
        if (firebaseUser && appUser) {
          localStorage.removeItem('canvrlab_logged_out');
          setIsLoggedOut(false);
          if (appUser.role === 'designer') {
            setDesignerUser(appUser);
            setCurrentRole('designer');
          } else {
            setClientUser(appUser);
            setCurrentRole('client');
          }
          try {
            localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(appUser));
          } catch {}

          if (firebaseUser.emailVerified) {
            try {
              const ownedProjects = await firestoreService.listUserProjects();
              if (cancelled) return;
              setProjects(ownedProjects);
              try {
                localStorage.setItem(getProjectsCacheKey(appUser.id), JSON.stringify(ownedProjects));
              } catch {}
              if (reviewId && ownedProjects.length > 0) {
                const target = ownedProjects.find((p) => p.id === reviewId);
                if (target) {
                  setActiveProjectId(target.id);
                  setCurrentRole(appUser.role);
                }
              }
            } catch (listErr) {
              console.warn('Could not fetch projects from Firestore:', listErr);
              setProjects([]);
            }
          } else {
            setProjects([]);
          }
          setLoading(false);
          return;
        }

        // 4. Signed out
        setIsLoggedOut(true);
        setProjects([]);
        clearAllProjectCaches();
        if (pageParam === 'dashboard') {
          setCurrentView('login');
        }
      } catch (err: any) {
        console.error('Failed to initialize workspace session', err);
        setProjects([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, appUser]);

  // Real-time Firestore sync for Guest Review Portal (reflects designer updates & client saves live)
  useEffect(() => {
    if (!guestReviewToken) return;
    const unsubscribe = firestoreService.subscribeToSharedReview(
      guestReviewToken,
      (freshProj) => {
        setProjects([freshProj]);
      },
      (err) => {
        console.warn('Guest review realtime sync notice:', err);
      }
    );
    return () => unsubscribe();
  }, [guestReviewToken]);

  // Real-time Firestore sync for Designer Dashboard & Canvas (reflects client corrections instantaneously)
  useEffect(() => {
    if (guestReviewToken || !authReady || !firebaseUser?.uid || !firebaseUser.emailVerified) {
      return;
    }
    let hasInitialBatch = false;
    const unsubscribe = firestoreService.subscribeToUserProjects(
      firebaseUser.uid,
      (nextProjects) => {
        const prevList = projectsRef.current;
        if (hasInitialBatch) {
          const isRecentLocal = Date.now() - lastLocalMutationAtRef.current < 1500;
          for (const nextProj of nextProjects) {
            const prevProj = prevList.find((p) => p.id === nextProj.id);
            if (!prevProj) continue;

            const prevPinCount = (prevProj.assets || []).reduce(
              (acc, a) => acc + (a.annotations?.length || 0),
              0
            );
            const nextPinCount = (nextProj.assets || []).reduce(
              (acc, a) => acc + (a.annotations?.length || 0),
              0
            );
            const prevCommentCount = (prevProj.assets || []).reduce(
              (acc, a) =>
                acc +
                (a.annotations || []).reduce((cAcc, ann) => cAcc + (ann.comments?.length || 0), 0),
              0
            );
            const nextCommentCount = (nextProj.assets || []).reduce(
              (acc, a) =>
                acc +
                (a.annotations || []).reduce((cAcc, ann) => cAcc + (ann.comments?.length || 0), 0),
              0
            );

            const stageChanged = prevProj.approval_stage !== nextProj.approval_stage;
            const notesChanged = (prevProj.client_notes || '') !== (nextProj.client_notes || '');

            if (!isRecentLocal && nextPinCount > prevPinCount) {
              const delta = nextPinCount - prevPinCount;
              const msg = `${nextProj.client_name || 'Client'} added ${delta} new revision marker${delta > 1 ? 's' : ''} on "${nextProj.title}".`;
              showToast(msg, 'info', 'Live Client Feedback');
              setLiveActivityFeed((prev) => [
                {
                  id: `act_pin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  type: 'pin',
                  title: 'New Client Marker',
                  message: msg,
                  timestamp: 'Just now',
                  actorName: nextProj.client_name || 'Client',
                  projectId: nextProj.id,
                },
                ...prev.slice(0, 24),
              ]);
            } else if (!isRecentLocal && nextCommentCount > prevCommentCount) {
              const msg = `${nextProj.client_name || 'Client'} commented on "${nextProj.title}".`;
              showToast(msg, 'info', 'Live Comment');
              setLiveActivityFeed((prev) => [
                {
                  id: `act_comm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  type: 'pin',
                  title: 'New Comment',
                  message: msg,
                  timestamp: 'Just now',
                  actorName: nextProj.client_name || 'Client',
                  projectId: nextProj.id,
                },
                ...prev.slice(0, 24),
              ]);
            }

            if (
              !isRecentLocal &&
              ((stageChanged && nextProj.approval_stage === 'changes_requested') ||
                (nextProj.approval_stage === 'changes_requested' && notesChanged))
            ) {
              const summaryText = nextProj.client_notes
                ? `${nextProj.client_name || 'Client'} saved corrections on "${nextProj.title}": "${nextProj.client_notes}"`
                : `${nextProj.client_name || 'Client'} saved & sent corrections on "${nextProj.title}".`;
              showToast(summaryText, 'warn', 'Client Corrections Saved');
              setLiveActivityFeed((prev) => [
                {
                  id: `act_rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  type: 'review',
                  title: 'Client Corrections Saved',
                  message: summaryText,
                  timestamp: 'Just now',
                  actorName: nextProj.client_name || 'Client',
                  projectId: nextProj.id,
                },
                ...prev.slice(0, 24),
              ]);
            } else if (!isRecentLocal && stageChanged && nextProj.approval_stage === 'approved') {
              const msg = `${nextProj.client_name || 'Client'} approved "${nextProj.title}"!`;
              showToast(msg, 'success', 'Milestone Approved');
              setLiveActivityFeed((prev) => [
                {
                  id: `act_app_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  type: 'review',
                  title: 'Milestone Approved',
                  message: msg,
                  timestamp: 'Just now',
                  actorName: nextProj.client_name || 'Client',
                  projectId: nextProj.id,
                },
                ...prev.slice(0, 24),
              ]);
            }
          }
        }
        hasInitialBatch = true;
        setProjects(nextProjects);
        try {
          localStorage.setItem(getProjectsCacheKey(firebaseUser.uid), JSON.stringify(nextProjects));
        } catch {}
      },
      (err) => {
        console.warn('Firestore live projects listener notice:', err);
      }
    );

    return () => unsubscribe();
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified, guestReviewToken, showToast]);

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
        } else if (auth.currentUser?.emailVerified) {
          firestoreService.listUserProjects().then((list) => {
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
        } else if (auth.currentUser?.emailVerified) {
          firestoreService.listUserProjects().then((list) => {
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

  const handleAddTeamMember = async (
    projectId: string,
    memberData: { name: string; email: string; role: string }
  ) => {
    const cleanName = memberData.name.trim();
    const cleanEmail = memberData.email.trim().toLowerCase();
    if (!cleanName || !cleanEmail) return;

    const targetProject = projectsRef.current.find((p) => p.id === projectId);
    if (!targetProject) return;

    const currentMembers = Array.isArray(targetProject.teamMembers)
      ? targetProject.teamMembers
      : Array.isArray(targetProject.team_members)
      ? targetProject.team_members
      : [];

    if (currentMembers.some((m: any) => m?.email && String(m.email).toLowerCase() === cleanEmail)) {
      showToast('This team member is already added to the project.', 'info');
      return;
    }

    if (currentMembers.length >= 25) {
      showToast('Maximum of 25 team members per project reached.', 'warn');
      return;
    }

    const newMember = {
      id: `tm_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      role: (memberData.role as any) || 'collaborator',
      status: 'online' as const,
      joined_at: new Date().toISOString(),
      last_active_at: 'Active now',
    };

    const nextMembers = [...currentMembers, newMember];
    lastLocalMutationAtRef.current = Date.now();
    commitProjects(
      projectsRef.current.map((p) =>
        p.id === projectId ? { ...p, teamMembers: nextMembers, team_members: nextMembers } : p
      )
    );

    if (firebaseUser?.emailVerified && !guestReviewToken) {
      try {
        const updated = await firestoreService.updateProjectTeamMembers(projectId, nextMembers);
        commitProjects(projectsRef.current.map((p) => (p.id === updated.id ? updated : p)));
      } catch (err: any) {
        commitProjects(
          projectsRef.current.map((p) =>
            p.id === projectId ? { ...p, teamMembers: currentMembers, team_members: currentMembers } : p
          )
        );
        showToast(formatFriendlyFirebaseError(err, 'Unable to save team member.'), 'warn');
        return;
      }
    }

    setLiveActivityFeed((prev) => [
      {
        id: `act_${Date.now()}`,
        type: 'presence',
        title: 'Team Member Added',
        message: `${currentUser?.name || 'Workspace Lead'} added ${newMember.name} (${newMember.role.replace('_', ' ')}) to project team.`,
        timestamp: 'Just now',
        actorName: currentUser?.name || 'Workspace Lead',
        projectId,
      },
      ...prev.slice(0, 24),
    ]);

    showToast(`Added ${newMember.name} (${newMember.role.replace('_', ' ')}) to project team!`, 'success');
  };

  const handleRemoveTeamMember = async (projectId: string, memberId: string) => {
    const targetProject = projectsRef.current.find((p) => p.id === projectId);
    if (!targetProject) return;

    const currentMembers = Array.isArray(targetProject.teamMembers)
      ? targetProject.teamMembers
      : Array.isArray(targetProject.team_members)
      ? targetProject.team_members
      : [];

    const removed = currentMembers.find((m: any) => m?.id === memberId);
    const nextMembers = currentMembers.filter((m: any) => m?.id !== memberId);
    lastLocalMutationAtRef.current = Date.now();
    commitProjects(
      projectsRef.current.map((p) =>
        p.id === projectId ? { ...p, teamMembers: nextMembers, team_members: nextMembers } : p
      )
    );

    if (firebaseUser?.emailVerified && !guestReviewToken) {
      try {
        const updated = await firestoreService.updateProjectTeamMembers(projectId, nextMembers);
        commitProjects(projectsRef.current.map((p) => (p.id === updated.id ? updated : p)));
      } catch (err: any) {
        commitProjects(
          projectsRef.current.map((p) =>
            p.id === projectId ? { ...p, teamMembers: currentMembers, team_members: currentMembers } : p
          )
        );
        showToast(formatFriendlyFirebaseError(err, 'Unable to remove team member.'), 'warn');
        return;
      }
    }

    showToast(`Removed ${removed?.name || 'team member'} from project.`, 'info');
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

  const currentPlan: PlanTier = appUser?.plan_tier || designerUser?.plan_tier || 'starter';

  const openPaywall = useCallback(
    (reason?: string, initialPlan: PlanTier = 'pro', initialCycle: BillingCycle = 'monthly') => {
      setPaywallState((prev) => ({
        open: true,
        reason,
        initialPlan,
        initialCycle,
        key: prev.key + 1,
      }));
    },
    []
  );

  const handleConfirmPlan = useCallback(
    async (params: { planTier: PlanTier; billingCycle: BillingCycle; subscriptionRef?: string }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        showToast('Please sign in with a verified account to activate a paid plan.', 'warn');
        handleNavigate('login');
        throw new Error('Sign in with a verified account to complete your upgrade.');
      }
      const updatedUser = await firestoreService.updateUserSubscription(firebaseUser.uid, params);
      try {
        await refreshProfile();
      } catch {
        // Profile already updated in local state below
      }
      if (updatedUser.role === 'client') {
        setClientUser(updatedUser);
      } else {
        setDesignerUser(updatedUser);
      }
      try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      } catch {}
      showToast(
        `${params.planTier.toUpperCase()} plan (${params.billingCycle}) is now active on your account.`,
        'success'
      );
    },
    [firebaseUser, refreshProfile, showToast]
  );

  const commitProjects = (nextProjects: Project[], uid?: string) => {
    setProjects(nextProjects);
    const targetId = uid || currentUser?.id;
    if (targetId && !guestReviewToken) {
      try {
        localStorage.setItem(getProjectsCacheKey(targetId), JSON.stringify(nextProjects));
      } catch {}
    }
  };

  const syncAuthenticatedSession = async (user: User, redirectToDashboard = false) => {
    clearAllProjectCaches();
    setGuestReviewToken(null);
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
    if (firebaseUser?.emailVerified) {
      try {
        const nextProjects = await firestoreService.listUserProjects();
        commitProjects(nextProjects, user.id);
      } catch (err) {
        console.warn('Firestore project load notice:', err);
        setProjects([]);
      }
    } else {
      setProjects([]);
    }

    showToast(`Welcome, ${user.name}! Connected to Firebase Firestore.`, 'success');
    if (redirectToDashboard) {
      handleNavigate('dashboard');
    }
  };

  const handleLogoutComplete = async () => {
    try {
      await signOutFirebase();
    } catch {}
    clearSessionToken();
    clearAllProjectCaches();
    setGuestReviewToken(null);
    localStorage.setItem('canvrlab_logged_out', 'true');
    setIsLoggedOut(true);
    setProjects([]);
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
    if (!currentUser || isLoggedOut || !firebaseUser?.emailVerified) {
      showToast('Please sign in with a verified account to load a sample project.', 'warn');
      handleNavigate('login');
      return;
    }
    try {
      const nextProjects = await firestoreService.seedSampleProject();
      commitProjects(nextProjects, currentUser.id);
      setActiveProjectId(null);
      showToast('Loaded sample identity project into Firebase Firestore.', 'success');
    } catch (e: any) {
      showToast(formatFriendlyFirebaseError(e, 'Unable to load sample project.'), 'warn');
    }
  };

  const openProjectCanvas = useCallback(
    async (projectId: string, roleOverride?: Role) => {
      if (!projectId) return;
      if (roleOverride) {
        setCurrentRole(roleOverride);
      }
      setCurrentView('dashboard');
      setActiveProjectId(projectId);

      if (guestReviewToken || !firebaseUser?.emailVerified) {
        return;
      }

      try {
        const freshProject = await firestoreService.getProjectById(projectId);
        if (freshProject?.id) {
          setProjects((prev) => {
            const exists = prev.some((p) => p.id === freshProject.id);
            return exists
              ? prev.map((p) => (p.id === freshProject.id ? freshProject : p))
              : [freshProject, ...prev];
          });
        }
      } catch (err: any) {
        if (!projectsRef.current.some((p) => p.id === projectId)) {
          setActiveProjectId(null);
          showToast(formatFriendlyFirebaseError(err, 'Unable to open proofing canvas for this project.'), 'warn');
        }
      }
    },
    [showToast, firebaseUser, guestReviewToken]
  );

  const handleExploreCanvas = () => {
    if (!isLoggedOut && currentUser && projects.length > 0) {
      openProjectCanvas(projects[0].id);
      showToast(`Entered live proofing canvas for "${projects[0].title}"`, 'info');
      return;
    }
    if (!isLoggedOut && currentUser) {
      handleOpenNewProject();
      return;
    }
    showToast('Sign in to open your live proofing canvas.', 'info');
    handleNavigate('login');
  };

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;

  const handleOpenEscrowAudit = () => {
    const target = activeProject || projects[0];
    if (target) {
      setAuditProject(target);
    } else {
      showToast('Create or open a project to view its escrow ledger.', 'info');
    }
  };

  // Publish & copy zero-login client review link backed by Firestore sharedReviews
  const handleCopyGuestLink = async (proj?: Project) => {
    const target = proj || activeProject;
    if (!target) return;

    if (guestReviewToken) {
      const url = window.location.href;
      navigator.clipboard.writeText(url).then(() => {
        showToast('Client review link copied.', 'success');
      }).catch(() => {
        showToast(`Client Review URL: ${url}`, 'info');
      });
      return;
    }

    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to publish a live client review link.', 'warn');
      return;
    }

    try {
      const token = await firestoreService.publishSharedReview(target, currentUser?.name);
      if (token !== target.guest_token) {
        setProjects((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, guest_token: token } : p))
        );
      }
      const url = `${window.location.origin}/?review=${encodeURIComponent(target.id)}&token=${encodeURIComponent(token)}`;
      navigator.clipboard.writeText(url).then(() => {
        showToast('Client review link published & copied!', 'success');
      }).catch(() => {
        showToast(`Client Review URL: ${url}`, 'info');
      });
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to publish client review link.'), 'warn');
    }
  };

  // Guarded Open New Project (enforces Starter Solo 3-project limit)
  const handleOpenNewProject = () => {
    const loggedOut = isLoggedOut || !currentUser || localStorage.getItem('canvrlab_logged_out') === 'true';
    if (loggedOut) {
      showToast('Please sign in or register to create a new deliverable project.', 'warn');
      handleNavigate('login');
      return;
    }
    if (currentPlan === 'starter' && projects.length >= 3) {
      openPaywall(
        'Starter Solo supports up to 3 active deliverable projects. Upgrade to Freelancer Pro for unlimited projects and Adobe Creative Cloud exports.'
      );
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
    if (!firebaseUser?.emailVerified) {
      showToast('Please verify your email or sign in with Google to save projects.', 'warn');
      return;
    }
    if (currentPlan === 'starter' && projects.length >= 3) {
      openPaywall(
        'Starter Solo supports up to 3 active deliverable projects. Upgrade to Freelancer Pro for unlimited projects.'
      );
      return;
    }
    try {
      const created = await firestoreService.createProject({
        title: data.title,
        category: data.category,
        client_name: data.client_name,
        client_email: data.client_email,
        client_company: data.client_company,
        client_phone: data.client_phone,
        client_whatsapp: data.client_whatsapp,
        escrow_amount: Number(data.escrow_amount) || 0,
        deadline: data.deadline,
        brief: data.brief,
        initial_file_url: data.initial_file_url,
        initial_file_name: data.initial_file_name,
        media_type: data.media_type,
        tags: data.tags,
      });
      const updated = [created, ...projects.filter((p) => p.id !== created.id)];
      commitProjects(updated);
      setActiveProjectId(created.id);
      showToast(`Project "${created.title}" saved with ₦${created.escrow_amount.toLocaleString('en-NG')} in escrow!`, 'success');

      if (data.auto_send_whatsapp && (data.client_whatsapp || data.client_phone)) {
        let shareToken = created.guest_token;
        try {
          shareToken = await firestoreService.publishSharedReview(created, currentUser?.name);
        } catch {
          // Non-blocking
        }
        const phone = (data.client_whatsapp || data.client_phone || '').replace(/[^0-9]/g, '');
        const url = `${window.location.origin}/?review=${encodeURIComponent(created.id)}&token=${encodeURIComponent(shareToken)}`;
        const message = encodeURIComponent(`Hello ${created.client_name}, your design proof for "${created.title}" is ready for your review on CanvrLab Studio.\n\nClick here to review & attach pushpin notes: ${url}\n\nMilestone Escrow: ₦${created.escrow_amount.toLocaleString('en-NG')}`);
        const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to create project.'), 'warn');
    }
  };

  // Linear Version Ingestion
  const handleSaveNewVersion = async (fileUrl: string, fileName: string, changelog: string) => {
    if (!activeProject) return;
    lastLocalMutationAtRef.current = Date.now();
    if (guestReviewToken) {
      showToast('Only the studio designer can upload new versions.', 'info');
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to upload versions.', 'warn');
      return;
    }
    try {
      const result = await firestoreService.addAssetVersion(activeProject.id, {
        file_url: fileUrl,
        file_name: fileName,
        changelog,
      });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Linear draft ${result.asset.version_label} saved!`, 'success');
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to upload asset version.'), 'warn');
    }
  };

  // Activate Asset Version
  const handleActivateAsset = async (assetId: string) => {
    if (!activeProject) return;
    if (guestReviewToken) {
      const updated: Project = {
        ...activeProject,
        assets: (activeProject.assets || []).map((a) => ({ ...a, is_active: a.id === assetId })),
      };
      setProjects([updated]);
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to switch versions.', 'warn');
      return;
    }
    try {
      const updated = await firestoreService.setActiveAsset(activeProject.id, assetId);
      commitProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to switch active version.'), 'warn');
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
    lastLocalMutationAtRef.current = Date.now();
    if (guestReviewToken) {
      try {
        const updatedProj = await firestoreService.submitGuestReviewPin(guestReviewToken, assetId, {
          ...data,
          created_by: data.created_by || activeProject.client_name || 'Client Reviewer',
        });
        setProjects([updatedProj]);
        const targetAsset = updatedProj.assets.find((a) => a.id === assetId);
        const createdPin = targetAsset?.annotations[targetAsset.annotations.length - 1] || null;
        showToast(
          createdPin ? `Pushpin #${createdPin.pin_number} submitted!` : 'Feedback submitted!',
          'success'
        );
        return createdPin;
      } catch (err: any) {
        showToast(formatFriendlyFirebaseError(err, 'Unable to submit review pin.'), 'warn');
        return null;
      }
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to attach pushpins.', 'warn');
      return null;
    }
    try {
      const result = await firestoreService.createAnnotation(activeProject.id, assetId, {
        ...data,
        is_client: currentRole === 'client',
      });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Pushpin #${result.annotation.pin_number} attached!`, 'success');
      return result.annotation;
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to attach pushpin.'), 'warn');
      return null;
    }
  };

  // 3-State Resolution Status
  const handleUpdateAnnotationStatus = async (pinId: string, status: ResolutionStatus) => {
    if (!activeProject) return;
    if (guestReviewToken) {
      showToast('Only the studio designer can update pin resolution status.', 'info');
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to update pin status.', 'warn');
      return;
    }
    try {
      const result = await firestoreService.updateAnnotationStatus(activeProject.id, pinId, status, currentUser?.name || 'Reviewer');
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Pushpin #${result.annotation.pin_number} set to "${status.replace('_', ' ')}"!`, 'info');
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to update pushpin status.'), 'warn');
    }
  };

  // Re-edit Annotation Details (category, priority, coords)
  const handleEditAnnotation = async (
    _assetId: string,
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
    if (guestReviewToken) {
      showToast('Only the studio designer can edit existing annotations.', 'info');
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to edit pushpins.', 'warn');
      return;
    }
    try {
      const result = await firestoreService.editAnnotation(activeProject.id, pinId, {
        category: data.category,
        priority: data.priority,
        coord_x: data.coord_x,
        coord_y: data.coord_y,
      });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Pushpin #${result.annotation.pin_number} updated successfully!`, 'success');
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to update pushpin.'), 'warn');
    }
  };

  // Add Comment
  const handleAddComment = async (pinId: string, message: string) => {
    if (!activeProject) return;
    lastLocalMutationAtRef.current = Date.now();
    if (guestReviewToken) {
      try {
        const updatedProj = await firestoreService.submitGuestComment(guestReviewToken, pinId, {
          author_name: activeProject.client_name || currentUser?.name || 'Client Reviewer',
          message,
        });
        setProjects([updatedProj]);
      } catch (err: any) {
        showToast(formatFriendlyFirebaseError(err, 'Unable to post comment.'), 'warn');
      }
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to post comments.', 'warn');
      return;
    }
    try {
      const result = await firestoreService.addComment(activeProject.id, pinId, {
        author_name: currentUser?.name || 'Reviewer',
        is_client: currentRole === 'client',
        message,
      });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to post comment.'), 'warn');
    }
  };

  // Delete Pin (automatically renumbers remaining pins sequentially)
  const handleDeletePin = async (pinId: string) => {
    if (!activeProject) return;
    if (guestReviewToken) {
      showToast('Only the studio designer can remove pushpins.', 'info');
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to delete pushpins.', 'warn');
      return;
    }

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
      const updated = await firestoreService.deleteAnnotation(activeProject.id, pinId);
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
      showToast(formatFriendlyFirebaseError(err, 'Unable to delete pushpin.'), 'warn');
    }
  };

  // Request Revisions
  const handleRequestRevisions = async () => {
    if (!activeProject) return;
    lastLocalMutationAtRef.current = Date.now();
    if (guestReviewToken) {
      try {
        const updated = await firestoreService.submitGuestRevisionRequest(guestReviewToken);
        setProjects([updated]);
        showToast('Revisions requested. Your feedback has been saved for the designer.', 'warn');
      } catch (err: any) {
        showToast(formatFriendlyFirebaseError(err, 'Unable to request revisions.'), 'warn');
      }
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to request revisions.', 'warn');
      return;
    }
    try {
      const updated = await firestoreService.updateApprovalStage(activeProject.id, 'changes_requested');
      commitProjects(projects.map((p) => (p.id === updated.id ? updated : p)));
      showToast('Revisions requested. Feedback status updated.', 'warn');
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to request revisions.'), 'warn');
    }
  };

  // Save & Send All Client Corrections (flushes optional draft pin + summary note, syncs live)
  const handleSaveClientCorrections = async (payload: {
    summaryNote?: string;
    pendingPin?: {
      assetId: string;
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
    };
  }) => {
    if (!activeProject) return;
    lastLocalMutationAtRef.current = Date.now();

    if (guestReviewToken) {
      try {
        const updated = await firestoreService.submitGuestBatchCorrections(guestReviewToken, {
          summary_note: payload.summaryNote,
          reviewer_name: activeProject.client_name,
          pending_pin: payload.pendingPin,
        });
        setProjects([updated]);
        showToast('All corrections saved and synced to the designer dashboard in real time!', 'success');
      } catch (err: any) {
        showToast(formatFriendlyFirebaseError(err, 'Unable to save corrections.'), 'warn');
      }
      return;
    }

    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to save corrections.', 'warn');
      return;
    }

    try {
      if (payload.pendingPin) {
        await firestoreService.createAnnotation(activeProject.id, payload.pendingPin.assetId, {
          ...payload.pendingPin,
          is_client: true,
        });
      }
      const updated = await firestoreService.saveClientCorrectionsToProject(activeProject.id, {
        summary_note: payload.summaryNote,
        reviewer_name: currentUser?.name || activeProject.client_name,
      });
      commitProjects(projectsRef.current.map((p) => (p.id === updated.id ? updated : p)));
      setLiveActivityFeed((prev) => [
        {
          id: `act_save_${Date.now()}`,
          type: 'review',
          title: 'Client Corrections Saved',
          message: payload.summaryNote
            ? `Saved corrections on "${updated.title}": "${payload.summaryNote}"`
            : `Saved all corrections on "${updated.title}".`,
          timestamp: 'Just now',
          actorName: currentUser?.name || updated.client_name,
          projectId: updated.id,
        },
        ...prev.slice(0, 24),
      ]);
      showToast('All corrections saved & synced to your Designer Dashboard!', 'success');
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to save corrections.'), 'warn');
    }
  };

  // Designer Save & Submit (saves open notes/pins, updates client review portal & dashboard in real time)
  const handleDesignerSaveAndSubmit = async (payload?: {
    pendingPin?: {
      assetId: string;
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
    };
  }) => {
    if (!activeProject || guestReviewToken) return;
    lastLocalMutationAtRef.current = Date.now();

    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to save and submit work.', 'warn');
      return;
    }

    try {
      if (payload?.pendingPin) {
        await firestoreService.createAnnotation(activeProject.id, payload.pendingPin.assetId, {
          ...payload.pendingPin,
          is_client: false,
        });
      }

      const updated = await firestoreService.saveAndSubmitDesignerWork(
        activeProject.id,
        currentUser?.name || designerUser.name
      );
      commitProjects(projectsRef.current.map((p) => (p.id === updated.id ? updated : p)));
      setLiveActivityFeed((prev) => [
        {
          id: `act_submit_${Date.now()}`,
          type: 'version',
          title: 'Deliverable Saved & Submitted',
          message: `Saved and submitted updates on "${updated.title}" for client review.`,
          timestamp: 'Just now',
          actorName: currentUser?.name || designerUser.name,
          projectId: updated.id,
        },
        ...prev.slice(0, 24),
      ]);
      showToast('Work saved and submitted for client review!', 'success');
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to save and submit work.'), 'warn');
    }
  };

  // Formal Escrow Release & Milestone Approval (Client Only - Nigerian Naira ₦)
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
    if (!guestReviewToken && currentRole !== 'client') {
      showToast('Only the client can approve deliverables and release escrow.', 'warn');
      return;
    }
    lastLocalMutationAtRef.current = Date.now();
    if (guestReviewToken) {
      try {
        const updated = await firestoreService.submitGuestApproval(guestReviewToken, {
          signature,
          notes,
          client_company: reviewerDetails?.client_company,
          client_name: reviewerDetails?.client_name,
        });
        setProjects([updated]);
        showToast(`Milestone approved and signed by ${signature}.`, 'success');
        setAuditProject(updated);
      } catch (err: any) {
        showToast(formatFriendlyFirebaseError(err, 'Unable to submit approval.'), 'warn');
      }
      return;
    }
    if (!firebaseUser?.emailVerified) {
      showToast('Verify your email or sign in with Google to release milestone escrow.', 'warn');
      return;
    }
    try {
      if (
        reviewerDetails?.client_company ||
        (reviewerDetails?.custom_escrow_amount &&
          reviewerDetails.custom_escrow_amount !== activeProject.escrow_amount)
      ) {
        try {
          await firestoreService.updateProjectDetails(activeProject.id, {
            client_company: reviewerDetails.client_company,
            client_name: reviewerDetails.client_name || signature,
            escrow_amount: reviewerDetails.custom_escrow_amount,
          });
        } catch {
          // Non-blocking
        }
      }

      const result = await firestoreService.releaseEscrow(activeProject.id, { signature, notes });
      commitProjects(projects.map((p) => (p.id === result.project.id ? result.project : p)));
      showToast(`Milestone Approved! ₦${result.transaction.amount.toLocaleString('en-NG')} disbursed to the verified designer.`, 'success');
      setAuditProject(result.project);
    } catch (err: any) {
      showToast(formatFriendlyFirebaseError(err, 'Unable to release milestone escrow.'), 'warn');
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
            <span className="font-mono text-[11px] font-bold text-emerald-500">
              Client Portal
            </span>
            <span className="opacity-40">&bull;</span>
            <span className="hidden md:inline">
              Reviewer:{' '}
              <strong>
                {guestReviewToken && activeProject?.client_name
                  ? activeProject.client_name
                  : clientUser.name}
              </strong>{' '}
              {(guestReviewToken ? activeProject?.client_company : clientUser.company)
                ? `(${guestReviewToken ? activeProject?.client_company : clientUser.company})`
                : ''}
            </span>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px]">
            <span className="hidden sm:inline">Click artwork to attach coordinate pushpins</span>
            {!guestReviewToken && (
              <button
                onClick={() => handleRoleChange('designer')}
                className="text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer"
              >
                Switch to Designer Studio
              </button>
            )}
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
            currentUser={
              guestReviewToken
                ? {
                    id: `guest_${activeProject.id}`,
                    name: activeProject.client_name || 'Client Reviewer',
                    email: activeProject.client_email || '',
                    role: 'client',
                    company: activeProject.client_company || '',
                  }
                : currentUser || designerUser || clientUser
            }
            theme={theme}
            onBack={() => {
              setActiveProjectId(null);
              if (guestReviewToken) {
                setGuestReviewToken(null);
                handleNavigate('landing');
              }
            }}
            onActivateAsset={handleActivateAsset}
            onCreatePin={handleCreatePin}
            onEditAnnotation={handleEditAnnotation}
            onUpdateAnnotationStatus={handleUpdateAnnotationStatus}
            onAddComment={handleAddComment}
            onDeletePin={handleDeletePin}
            onOpenApprovalModal={() => {
              if (currentRole === 'client') {
                setIsApprovalModalOpen(true);
              }
            }}
            onRequestRevisions={handleRequestRevisions}
            onSaveClientCorrections={handleSaveClientCorrections}
            onDesignerSaveAndSubmit={handleDesignerSaveAndSubmit}
            onOpenCompareModal={() => setIsCompareModalOpen(true)}
            onOpenUploadVersion={() => setIsUploadVersionModalOpen(true)}
            onOpenEscrowAudit={() => setAuditProject(activeProject)}
            onCopyGuestLink={() => handleCopyGuestLink(activeProject)}
            onlineUsers={onlineUsers}
            onAddTeamMember={guestReviewToken ? undefined : handleAddTeamMember}
            onRemoveTeamMember={guestReviewToken ? undefined : handleRemoveTeamMember}
            planTier={currentPlan}
            onOpenAdobeExport={
              guestReviewToken
                ? undefined
                : () => {
                    if (currentPlan === 'starter') {
                      openPaywall(
                        'Adobe Creative Cloud exports (Photoshop/Illustrator JSX, Acrobat XFDF, SVG overlay, CSV & UXP) are available on Freelancer Pro and Studio & Agency plans.'
                      );
                    } else {
                      setIsAdobeExportOpen(true);
                    }
                  }
            }
            onRequestUpgrade={(reason) => openPaywall(reason)}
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
            currentPlan={currentPlan}
            onGoToDashboard={() => handleNavigate('dashboard')}
            onNewProject={handleOpenNewProject}
            onSelectPlan={(planId, billingCycle) => {
              if (planId === 'starter') {
                showToast('You are on the Starter Solo free tier.', 'info');
                return;
              }
              if (isLoggedOut || !currentUser || !firebaseUser?.emailVerified) {
                showToast('Sign in with a verified account to upgrade your plan.', 'info');
                handleNavigate('login');
                return;
              }
              openPaywall(
                `Activate ${planId === 'agency' ? 'Studio & Agency' : 'Freelancer Pro'} (${billingCycle} billing) for your studio.`,
                planId,
                billingCycle
              );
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
                              Designer: <strong>Verified Studio Designer</strong> &bull; Version {activeAsset?.version_label}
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
        onOpenUpgrade={() => openPaywall('Upgrade or switch your CanvrLab subscription tier.')}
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

      {/* Client Approval & Escrow Release Modal (Client Only) */}
      {activeProject && currentRole === 'client' && (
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
          planTier={currentPlan}
          onRequestUpgrade={(reason) => openPaywall(reason)}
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

      {/* Adobe Creative Cloud & Spec Export Modal */}
      {activeProject && (
        <AdobeExportModal
          isOpen={isAdobeExportOpen}
          onClose={() => setIsAdobeExportOpen(false)}
          project={activeProject}
          asset={activeProject.assets.find((a) => a.is_active) || activeProject.assets[0] || null}
          theme={theme}
          onExportSuccess={(label) => showToast(`Exported ${label}!`, 'success')}
        />
      )}

      {/* Escrow Audit Ledger Modal */}
      {auditProject && (
        <EscrowAuditModal
          isOpen={!!auditProject}
          onClose={() => setAuditProject(null)}
          project={auditProject}
          theme={theme}
          canExportCsv={currentPlan !== 'starter'}
          onRequestUpgrade={(reason) => openPaywall(reason)}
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

      {/* Active Subscription Upgrade & Paywall Modal */}
      <PaywallModal
        key={paywallState.key}
        isOpen={paywallState.open}
        onClose={() => setPaywallState((prev) => ({ ...prev, open: false }))}
        currentPlan={currentPlan}
        reason={paywallState.reason}
        initialPlan={paywallState.initialPlan}
        initialCycle={paywallState.initialCycle}
        userEmail={firebaseUser?.email || currentUser?.email}
        theme={theme}
        onConfirmPlan={handleConfirmPlan}
      />

    </div>
  );
}
