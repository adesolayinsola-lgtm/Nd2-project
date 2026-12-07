import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, BookOpen, ShieldCheck, CreditCard, BarChart3 } from 'lucide-react';
import { User, Role, Project } from '../server/types';
import { Theme } from '../types/theme';
import { useDeviceScreen } from '../hooks/useDeviceScreen';

export type AppView = 'dashboard' | 'landing' | 'portfolio' | 'resources' | 'statistics' | 'about' | 'pricing' | 'docs' | 'security' | 'status' | 'settings' | 'login';

const NAV_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'landing', label: 'Product Tour' },
  { id: 'resources', label: 'Resources' },
] as const;

const RESOURCE_LINKS: Array<{
  id: AppView;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'docs', label: 'Guide', description: 'Workflow docs & proofing tips', icon: BookOpen },
  { id: 'security', label: 'Security', description: 'AES-256 vault & NDPR trust', icon: ShieldCheck },
  { id: 'pricing', label: 'Pricing', description: 'Plans & studio capabilities', icon: CreditCard },
  { id: 'statistics', label: 'Statistics', description: 'Revenue & pushpin metrics', icon: BarChart3 },
];

const RESOURCE_VIEWS: ReadonlyArray<AppView> = ['resources', 'docs', 'security', 'pricing', 'statistics'];

interface HeaderProps {
  currentUser: User | null;
  currentRole: Role;
  onRoleChange: (role: Role) => void;
  activeProject: Project | null;
  projects: Project[];
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenProfileModal: () => void;
  onOpenStudioMenu: () => void;
  isStudioMenuOpen?: boolean;
  onOpenHelp?: () => void;
  onGoToDashboard: () => void;
  onNavigate?: (view: AppView) => void;
  onOpenAuth?: (mode: 'sign-in' | 'create-account') => void;
  activeView?: AppView;
  onResetDemo?: () => void;
  isInCanvasView?: boolean;
  isLoggedOut?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  currentRole,
  isLoggedOut = false,
  onRoleChange,
  activeProject,
  projects,
  onSelectProject,
  onNewProject,
  theme,
  onToggleTheme,
  onOpenProfileModal,
  onOpenStudioMenu,
  isStudioMenuOpen = false,
  onOpenHelp,
  onGoToDashboard,
  onNavigate,
  onOpenAuth,
  activeView = 'dashboard',
}) => {
  const isDark = theme === 'dark';
  const { isMobile, isSmallMobile, isLaptop, dimensions } = useDeviceScreen();

  // Projects Switcher Dropdown
  const [isProjectsMenuOpen, setIsProjectsMenuOpen] = useState(false);

  // Resources Header Dropdown
  const [isResourcesMenuOpen, setIsResourcesMenuOpen] = useState(false);
  const resourcesBarRef = useRef<HTMLDivElement>(null);
  const mobileResourcesBarRef = useRef<HTMLDivElement>(null);
  const mobileResourcesBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsResourcesMenuOpen(false);
  }, [activeView, activeProject]);

  useEffect(() => {
    if (!isResourcesMenuOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const clickedTrigger =
        tabRefs.current.resources?.contains(target) ||
        mobileResourcesBtnRef.current?.contains(target);
      const clickedBar =
        resourcesBarRef.current?.contains(target) ||
        mobileResourcesBarRef.current?.contains(target);
      if (!clickedTrigger && !clickedBar) {
        setIsResourcesMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsResourcesMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isResourcesMenuOpen]);

  // Long full-width bar when idle; sleek floating island while scrolling, returning to long after 2s idle
  const [isScrolled, setIsScrolled] = useState(false);
  const scrollIdleTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(typeof window !== 'undefined' ? (window.scrollY || 0) : 0);

  useEffect(() => {
    const clearIdleTimer = () => {
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = null;
      }
    };

    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const moved = Math.abs(scrollTop - lastScrollYRef.current) >= 1;
      lastScrollYRef.current = scrollTop;

      if (!moved && scrollTop <= 2) return;

      clearIdleTimer();

      if (scrollTop <= 2) {
        setIsScrolled(false);
        return;
      }

      setIsScrolled(true);
      scrollIdleTimerRef.current = window.setTimeout(() => {
        setIsScrolled(false);
        scrollIdleTimerRef.current = null;
      }, 2000);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      clearIdleTimer();
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Moving Active Page Box Indicator tracking (Centralized Gliding Animation)
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    opacity: number;
  }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    opacity: 0,
  });

  // Centralized Gliding indicator geometry calculation
  useEffect(() => {
    const updatePosition = () => {
      const navEl = navRef.current;
      const resolvedTabId = RESOURCE_VIEWS.includes(activeView)
        ? 'resources'
        : activeView === 'about'
          ? 'landing'
          : activeView;
      const activeTabEl = tabRefs.current[resolvedTabId];
      if (navEl && activeTabEl && !activeProject) {
        const navRect = navEl.getBoundingClientRect();
        const tabRect = activeTabEl.getBoundingClientRect();
        setIndicatorStyle({
          left: tabRect.left - navRect.left,
          top: tabRect.top - navRect.top,
          width: tabRect.width,
          height: tabRect.height,
          opacity: 1,
        });
      } else {
        setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
      }
    };

    updatePosition();
    const frameId = requestAnimationFrame(updatePosition);
    const timer = setTimeout(updatePosition, 40);
    const settleTimer = setTimeout(updatePosition, 380);

    if (document.fonts) {
      document.fonts.ready.then(updatePosition);
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      resizeObserver = new ResizeObserver(updatePosition);
      resizeObserver.observe(navRef.current);
    }

    window.addEventListener('resize', updatePosition);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
      clearTimeout(settleTimer);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updatePosition);
    };
  }, [activeView, activeProject, isScrolled, dimensions.viewportWidth]);

  const navigateTo = (view: AppView) => {
    if (onNavigate) {
      onNavigate(view);
    } else if (view === 'dashboard') {
      onGoToDashboard();
    }
  };

  const getStageBadge = () => {
    if (!activeProject) return null;
    const stage = activeProject.approval_stage;

    if (stage === 'approved') {
      return (
        <span className="text-xs font-mono font-bold tracking-wider text-emerald-400">
          Approved
        </span>
      );
    }
    if (stage === 'changes_requested') {
      return (
        <span className="text-xs font-mono font-bold tracking-wider text-rose-400">
          Revision
        </span>
      );
    }

    return (
      <span className="text-xs font-mono font-bold tracking-wider text-amber-400">
        In Review
      </span>
    );
  };

  const isUserUnauthenticated = isLoggedOut || !currentUser;
  const outerHeight = dimensions.headerHeight + (isMobile ? 12 : 24);
  const horizontalInset = isSmallMobile ? 16 : isMobile ? 20 : isLaptop ? 32 : 48;
  const fullWidthPx = dimensions.viewportWidth;
  const floatingMaxWidthPx = dimensions.pageMaxWidth.endsWith('px')
    ? Math.min(parseInt(dimensions.pageMaxWidth, 10), Math.max(280, fullWidthPx - horizontalInset))
    : Math.max(280, fullWidthPx - horizontalInset);

  return (
    <header
      style={{ minHeight: `${outerHeight}px` }}
      className="sticky top-0 z-40 px-0 py-0 select-none pointer-events-none"
    >
      <div
        style={{
          minHeight: `${dimensions.headerHeight}px`,
          maxWidth: `${isScrolled ? floatingMaxWidthPx : fullWidthPx}px`,
          borderRadius: isScrolled ? (isMobile ? '22px' : '26px') : '0px',
          transform: `translate3d(0, ${isScrolled ? (isMobile ? 6 : 12) : 0}px, 0)`,
        }}
        className={`relative w-full mx-auto backdrop-blur-md flex flex-col justify-center pointer-events-auto border will-change-[transform,max-width,border-radius] transition-[max-width,transform,border-radius,padding,background-color,border-color,box-shadow] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isScrolled
            ? 'px-3 sm:px-5 lg:px-7'
            : 'px-4 sm:px-6 lg:px-10'
        } ${
          isDark
            ? isScrolled
              ? 'bg-[#2a241e]/95 border-[#443a30] shadow-xl text-[#f5efe8]'
              : 'bg-[#2a241e]/95 border-transparent border-b-[#443a30] shadow-sm text-[#f5efe8]'
            : isScrolled
              ? 'bg-white/95 border-stone-200 shadow-md text-stone-900'
              : 'bg-white/95 border-transparent border-b-stone-200 shadow-2xs text-stone-900'
        }`}
      >
        <div
          style={{ height: `${dimensions.headerHeight}px` }}
          className="w-full flex items-center justify-between gap-2 sm:gap-4"
        >
        
        {/* Left Side: Menu Trigger, Brand Wordmark, Project Switcher & Navigation Tabs */}
        <div className="flex items-center gap-2.5 sm:gap-4 lg:gap-5 shrink-0 min-w-0">
          
          {/* Studio Menu Drawer Trigger */}
          <button
            onClick={onOpenStudioMenu}
            className={`w-10 h-10 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0 ${
              isStudioMenuOpen
                ? 'bg-[#f97316] text-white shadow-xs'
                : isDark ? 'hover:bg-[#524941] text-[#f5efe8]' : 'hover:bg-stone-100 text-stone-800'
            }`}
            aria-label={isStudioMenuOpen ? 'Close menu' : 'Open studio menu'}
            title={isStudioMenuOpen ? 'Close menu' : 'Open studio menu'}
          >
            <span className="relative w-4.5 h-4.5 flex items-center justify-center">
              <span
                className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-out origin-left ${
                  isStudioMenuOpen
                    ? 'top-[9px] w-2.5 rotate-[-45deg]'
                    : 'top-[4px] w-4.5 rotate-0'
                }`}
              />
              <span
                className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-out ${
                  isStudioMenuOpen
                    ? 'top-[9px] w-4.5 opacity-0'
                    : 'top-[9px] w-4.5 opacity-100'
                }`}
              />
              <span
                className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-out origin-left ${
                  isStudioMenuOpen
                    ? 'top-[9px] w-2.5 rotate-[45deg]'
                    : 'top-[14px] w-4.5 rotate-0'
                }`}
              />
            </span>
          </button>

          {/* Brand Wordmark: Canvr is black on white background, white in dark mode */}
          <button
            onClick={() => navigateTo('dashboard')}
            className="group text-left cursor-pointer flex items-center gap-2 shrink-0 whitespace-nowrap"
            title="CanvrLab Studio"
          >
            <div className="flex items-center font-heading font-extrabold text-xl sm:text-2xl lg:text-[26px] tracking-tight whitespace-nowrap">
              <span className={`${isDark ? 'text-[#f5efe8]' : 'text-black'} group-hover:text-[#f97316] transition-colors`}>Canvr</span>
              <span className="text-[#f97316]">Lab</span>
            </div>
          </button>

          {/* Active Deliverable Switcher (When in Canvas View) */}
          {activeProject && (
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <button
                  onClick={() => setIsProjectsMenuOpen(!isProjectsMenuOpen)}
                  className={`h-9.5 sm:h-10 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 rounded-xl border text-xs sm:text-[13px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isDark 
                      ? 'border-[#554c43] bg-[#2e2924] text-[#f5efe8] hover:bg-[#38312b]' 
                      : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
                  }`}
                >
                  {!isMobile && <span className="text-[#f97316] font-mono text-[10px]">PROJECT</span>}
                  <span className={`${isSmallMobile ? 'max-w-[80px]' : 'max-w-[120px] sm:max-w-[190px]'} truncate`}>{activeProject.title}</span>
                  <span className="opacity-50 text-[10px]">▼</span>
                </button>

                {isProjectsMenuOpen && (
                  <div className="absolute left-0 mt-2 w-72 bg-[#2e2924] border border-[#554c43] rounded-2xl shadow-xl py-2 z-50 text-xs">
                    <div className="px-3 py-1 text-[10px] uppercase font-mono font-bold tracking-wider text-stone-400">
                      Select Deliverable
                    </div>
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          onSelectProject(p.id);
                          setIsProjectsMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          p.id === activeProject.id
                            ? 'bg-[#f97316]/20 text-[#f97316] font-bold'
                            : 'hover:bg-[#38312b] text-[#f5efe8]'
                        }`}
                      >
                        <span className="truncate">{p.title}</span>
                        <span className="text-[10px] font-mono opacity-80 shrink-0 font-bold">
                          ₦{p.escrow_amount.toLocaleString('en-NG')}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {getStageBadge()}
            </div>
          )}

          {/* Primary Navigation Tabs */}
          {!activeProject && (
            <nav
              ref={navRef}
              className={`relative hidden md:flex items-center ${isLaptop ? 'gap-1 pl-3' : 'gap-1 lg:gap-1.5 pl-3 lg:pl-4'} border-l ${
                isDark ? 'border-[#554c43]' : 'border-stone-200'
              }`}
            >
              {/* Centralized Gliding Motion Active Box Indicator (Snappy Deceleration, No Rubber Bounce) */}
              <div
                className={`absolute top-0 left-0 rounded-xl shadow-xs pointer-events-none transition-all duration-180 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isDark 
                    ? 'bg-[#585048] border border-[#6b6055]' 
                    : 'bg-stone-100 border border-stone-300'
                }`}
                style={{
                  transform: `translate3d(${indicatorStyle.left}px, ${indicatorStyle.top}px, 0)`,
                  width: `${indicatorStyle.width}px`,
                  height: `${indicatorStyle.height}px`,
                  opacity: indicatorStyle.opacity,
                }}
              />

              {NAV_TABS.map((tab) => {
                const isActive =
                  activeView === tab.id ||
                  (tab.id === 'landing' && activeView === 'about') ||
                  (tab.id === 'resources' && RESOURCE_VIEWS.includes(activeView));

                if (tab.id === 'resources') {
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      ref={(el) => {
                        tabRefs.current[tab.id] = el;
                      }}
                      onClick={() => setIsResourcesMenuOpen((prev) => !prev)}
                      aria-expanded={isResourcesMenuOpen}
                      aria-haspopup="menu"
                      className={`relative z-10 h-9.5 px-2.5 lg:px-3.5 rounded-xl text-[12.5px] lg:text-[13px] font-heading font-bold transition-colors duration-150 flex items-center justify-center gap-1 lg:gap-1.5 text-center leading-none cursor-pointer select-none whitespace-nowrap shrink-0 ${
                        isActive || isResourcesMenuOpen
                          ? isDark ? 'text-[#f5efe8]' : 'text-black'
                          : isDark ? 'text-[#d6cec5] hover:text-white' : 'text-stone-600 hover:text-black'
                      }`}
                    >
                      <span className="leading-none">{tab.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isResourcesMenuOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                      />
                    </button>
                  );
                }

                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    onClick={() => navigateTo(tab.id as AppView)}
                    className={`relative z-10 h-9.5 px-2.5 lg:px-3.5 rounded-xl text-[12.5px] lg:text-[13px] font-heading font-bold transition-colors duration-150 flex items-center justify-center text-center leading-none cursor-pointer select-none whitespace-nowrap shrink-0 ${
                      isActive
                        ? isDark ? 'text-[#f5efe8]' : 'text-black'
                        : isDark ? 'text-[#d6cec5] hover:text-white' : 'text-stone-600 hover:text-black'
                    }`}
                  >
                    <span className="leading-none">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

        </div>

        {/* Right Side: Auth Buttons (Sign In / Register) OR Profile Avatar (When Signed In) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          
          {isUserUnauthenticated ? (
            /* Unauthenticated View: Sign in & Register buttons route to dedicated Login Page */
            <div className="flex items-center gap-2">
              <button
                onClick={() => (onOpenAuth ? onOpenAuth('sign-in') : navigateTo('login'))}
                className={`h-10 ${isSmallMobile ? 'px-3' : 'px-4'} rounded-xl text-[13px] font-heading font-semibold transition-colors duration-140 cursor-pointer whitespace-nowrap shrink-0 ${
                  isDark 
                    ? 'text-[#f5efe8] hover:text-white hover:bg-[#524941]/60' 
                    : 'text-stone-700 hover:text-black hover:bg-stone-100'
                }`}
                title="Sign in to your account"
              >
                Sign in
              </button>
              <button
                onClick={() => (onOpenAuth ? onOpenAuth('create-account') : navigateTo('login'))}
                className={`h-10 ${isSmallMobile ? 'px-3.5' : 'px-4.5'} rounded-xl text-[13px] font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] transition-all duration-140 ease-out shadow-xs active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer flex items-center justify-center whitespace-nowrap shrink-0`}
                title="Register for a new account"
              >
                Register
              </button>
            </div>
          ) : (
            /* Authenticated View: Profile button with user details. NO sign in / register buttons */
            <button
              onClick={onOpenProfileModal}
              className={`h-10 px-3 sm:px-3.5 rounded-xl border transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer flex items-center gap-2.5 shrink-0 whitespace-nowrap ${
                isDark 
                  ? 'bg-[#2e2924] border-[#554c43] hover:border-[#f97316]/50 hover:bg-[#38312b]' 
                  : 'bg-stone-50 border-stone-200 hover:border-[#f97316]/50 hover:bg-stone-100'
              }`}
              title="Profile & Workspace Settings"
            >
              <div className="h-7 w-7 rounded-lg overflow-hidden bg-[#f97316] text-white flex items-center justify-center shrink-0 font-mono font-bold text-xs shadow-xs">
                {currentUser?.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}</span>
                )}
              </div>
              <span className={`hidden sm:inline text-[13px] font-heading font-bold max-w-[130px] truncate ${
                isDark ? 'text-[#f5efe8]' : 'text-stone-800'
              }`}>
                {currentUser?.name || 'My Account'}
              </span>
            </button>
          )}

        </div>
        </div>

        {/* Mobile / Compact Header Navigation Row (< md) so Dashboard, Portfolio, Product Tour & Resources remain visible */}
        {!activeProject && (
          <nav
            aria-label="Compact primary navigation"
            className={`flex md:hidden items-center justify-center gap-1 pt-1.5 pb-2 border-t overflow-x-auto no-scrollbar ${
              isDark ? 'border-[#443a30]/80' : 'border-stone-200/80'
            }`}
          >
            {NAV_TABS.map((tab) => {
              const isActive =
                activeView === tab.id ||
                (tab.id === 'landing' && activeView === 'about') ||
                (tab.id === 'resources' && RESOURCE_VIEWS.includes(activeView));

              if (tab.id === 'resources') {
                return (
                  <button
                    key={tab.id}
                    ref={mobileResourcesBtnRef}
                    type="button"
                    onClick={() => setIsResourcesMenuOpen((prev) => !prev)}
                    aria-expanded={isResourcesMenuOpen}
                    aria-haspopup="menu"
                    className={`h-8 px-2.5 rounded-lg text-xs font-heading font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive || isResourcesMenuOpen
                        ? isDark
                          ? 'bg-[#585048] text-[#f5efe8] border border-[#6b6055]'
                          : 'bg-stone-100 text-black border border-stone-300'
                        : isDark
                          ? 'text-[#d6cec5] hover:text-white'
                          : 'text-stone-600 hover:text-black'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform duration-200 ${
                        isResourcesMenuOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>
                );
              }

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(tab.id as AppView)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-heading font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'bg-[#585048] text-[#f5efe8] border border-[#6b6055]'
                        : 'bg-stone-100 text-black border border-stone-300'
                      : isDark
                        ? 'text-[#d6cec5] hover:text-white'
                        : 'text-stone-600 hover:text-black'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Compact Resources Mini Bar (< md) */}
        {!activeProject && isResourcesMenuOpen && (
          <div
            ref={mobileResourcesBarRef}
            role="menu"
            aria-label="Resources horizontal navigation"
            className={`flex md:hidden items-center justify-center flex-wrap gap-1 py-2 border-t ${
              isDark ? 'border-[#443a30]/80' : 'border-stone-200/80'
            }`}
          >
            {RESOURCE_LINKS.map((item) => {
              const Icon = item.icon;
              const isItemActive =
                activeView === item.id ||
                (activeView === 'resources' && item.id === 'docs');
              return (
                <button
                  key={item.id}
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    navigateTo(item.id);
                    setIsResourcesMenuOpen(false);
                  }}
                  className={`h-8 px-2.5 rounded-lg text-xs font-heading font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isItemActive
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : isDark
                        ? 'text-[#d6cec5] hover:bg-[#3a322a] hover:text-white'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-black'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isItemActive ? 'text-white' : 'opacity-80'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Connected & Centralized Horizontal Mini Bar Under the Main Header Bar (md+) */}
        {!activeProject && (
          <div
            ref={resourcesBarRef}
            role="menu"
            aria-label="Resources horizontal navigation"
            className={`hidden md:block absolute left-1/2 -translate-x-1/2 top-full -mt-px w-max rounded-t-none rounded-b-[20px] border border-t-0 px-2 pt-1.5 pb-1.5 shadow-lg backdrop-blur-md z-50 origin-top transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isResourcesMenuOpen
                ? 'opacity-100 translate-y-0 scale-y-100 pointer-events-auto'
                : 'opacity-0 -translate-y-1.5 scale-y-95 pointer-events-none'
            } ${
              isDark
                ? 'bg-[#2a241e]/95 border-[#443a30] text-[#f5efe8]'
                : 'bg-white/95 border-stone-200 text-stone-900'
            }`}
          >
            <div className="flex items-center gap-1">
              {RESOURCE_LINKS.map((item) => {
                const Icon = item.icon;
                const isItemActive =
                  activeView === item.id ||
                  (activeView === 'resources' && item.id === 'docs');
                return (
                  <button
                    key={item.id}
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      navigateTo(item.id);
                      setIsResourcesMenuOpen(false);
                    }}
                    title={item.description}
                    className={`h-9 px-3 rounded-xl text-[13px] font-heading font-bold flex items-center gap-2 transition-colors duration-140 cursor-pointer whitespace-nowrap shrink-0 ${
                      isItemActive
                        ? 'bg-[#f97316] text-white shadow-xs'
                        : isDark
                          ? 'text-[#d6cec5] hover:bg-[#3a322a] hover:text-white'
                          : 'text-stone-600 hover:bg-stone-100/80 hover:text-black'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isItemActive ? 'text-white' : 'opacity-80'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </header>
  );
};
