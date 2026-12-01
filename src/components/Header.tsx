import React, { useState, useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { User, Role, Project } from '../server/types';
import { Theme } from '../types/theme';
import { useDeviceScreen } from '../hooks/useDeviceScreen';

export type AppView = 'dashboard' | 'landing' | 'portfolio' | 'statistics' | 'about' | 'pricing' | 'docs' | 'security' | 'status' | 'settings' | 'login';

const NAV_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'statistics', label: 'Statistics' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'docs', label: 'Guide' },
  { id: 'security', label: 'Security' },
] as const;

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
  activeView = 'dashboard',
}) => {
  const isDark = theme === 'dark';
  const { isMobile, isSmallMobile, isLaptop, dimensions } = useDeviceScreen();

  // Projects Switcher Dropdown
  const [isProjectsMenuOpen, setIsProjectsMenuOpen] = useState(false);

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

  const isDashboard = !activeProject && activeView === 'dashboard';

  // Centralized Gliding indicator geometry calculation
  useEffect(() => {
    const updatePosition = () => {
      const navEl = navRef.current;
      const activeTabEl = tabRefs.current[activeView];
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

    if (document.fonts) {
      document.fonts.ready.then(updatePosition);
    }

    window.addEventListener('resize', updatePosition);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timer);
      window.removeEventListener('resize', updatePosition);
    };
  }, [activeView, activeProject]);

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

  return (
    <header className="sticky top-0 z-40 px-2 sm:px-4 lg:px-6 py-2 sm:py-2.5 select-none pointer-events-none">
      <div
        style={{
          height: `${dimensions.headerHeight}px`,
          maxWidth: dimensions.pageMaxWidth,
        }}
        className={`mx-auto backdrop-blur-md rounded-2xl px-2.5 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 pointer-events-auto transition-colors ${
          isDark
            ? 'bg-[#2a241e]/95 border border-[#443a30] shadow-xl text-[#f5efe8]'
            : 'bg-white/95 border border-stone-200 shadow-sm text-stone-900'
        }`}
      >
        
        {/* Left Side: Menu Trigger, Brand Wordmark, Project Switcher & Navigation Tabs */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 min-w-0">
          
          {/* Studio Menu Drawer Trigger */}
          <button
            onClick={onOpenStudioMenu}
            className={`p-2 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0 ${
              isStudioMenuOpen
                ? 'bg-[#f97316] text-white shadow-xs'
                : isDark ? 'hover:bg-[#524941] text-[#f5efe8]' : 'hover:bg-stone-100 text-stone-800'
            }`}
            aria-label={isStudioMenuOpen ? 'Close menu' : 'Open studio menu'}
            title={isStudioMenuOpen ? 'Close menu' : 'Open studio menu'}
          >
            <span className="relative w-4 h-4 flex items-center justify-center">
              <span
                className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-out origin-left ${
                  isStudioMenuOpen
                    ? 'top-[8px] w-2.5 rotate-[-45deg]'
                    : 'top-[3px] w-4 rotate-0'
                }`}
              />
              <span
                className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-out ${
                  isStudioMenuOpen
                    ? 'top-[8px] w-4 opacity-0'
                    : 'top-[8px] w-4 opacity-100'
                }`}
              />
              <span
                className={`absolute left-0 h-[2px] rounded-full bg-current transition-all duration-300 ease-out origin-left ${
                  isStudioMenuOpen
                    ? 'top-[8px] w-2.5 rotate-[45deg]'
                    : 'top-[13px] w-4 rotate-0'
                }`}
              />
            </span>
          </button>

          {/* Brand Wordmark: Canvr is black on white background, white in dark mode */}
          <button
            onClick={() => navigateTo('dashboard')}
            className="group text-left cursor-pointer flex items-center gap-2 shrink-0"
            title="CanvrLab Studio"
          >
            <div className="flex items-center font-heading font-extrabold text-lg sm:text-xl lg:text-2xl tracking-tight">
              <span className={`${isDark ? 'text-[#f5efe8]' : 'text-black'} group-hover:text-[#f97316] transition-colors`}>Canvr</span>
              <span className="text-[#f97316]">Lab</span>
            </div>
          </button>

          {/* Active Deliverable Switcher (When in Canvas View) */}
          {activeProject && (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="relative">
                <button
                  onClick={() => setIsProjectsMenuOpen(!isProjectsMenuOpen)}
                  className={`h-8 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 rounded-xl border text-xs font-mono font-bold transition-colors cursor-pointer ${
                    isDark 
                      ? 'border-[#554c43] bg-[#2e2924] text-[#f5efe8] hover:bg-[#38312b]' 
                      : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-stone-100'
                  }`}
                >
                  {!isMobile && <span className="text-[#f97316] font-mono text-[10px]">PROJECT</span>}
                  <span className={`${isSmallMobile ? 'max-w-[80px]' : 'max-w-[115px] sm:max-w-[180px]'} truncate`}>{activeProject.title}</span>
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
              className={`relative hidden lg:flex items-center ${isLaptop ? 'gap-0.5 pl-2.5' : 'gap-1 pl-3'} border-l ${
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
                const isActive = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    onClick={() => navigateTo(tab.id as AppView)}
                    className={`relative z-10 h-7.5 ${isLaptop ? 'px-2.5' : 'px-3'} rounded-lg text-xs font-heading font-bold transition-colors duration-150 flex items-center justify-center text-center leading-none cursor-pointer select-none ${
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
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          
          {isUserUnauthenticated ? (
            /* Unauthenticated View: Sign in & Register buttons route to dedicated Login Page */
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => navigateTo('login')}
                className={`h-8.5 ${isSmallMobile ? 'px-2.5' : 'px-3.5'} rounded-xl text-xs font-heading font-semibold transition-colors duration-140 cursor-pointer ${
                  isDark 
                    ? 'text-[#f5efe8] hover:text-white hover:bg-[#524941]/60' 
                    : 'text-stone-700 hover:text-black hover:bg-stone-100'
                }`}
                title="Sign in to your account"
              >
                Sign in
              </button>
              <button
                onClick={() => navigateTo('login')}
                className={`h-8.5 ${isSmallMobile ? 'px-3' : 'px-4'} rounded-xl text-xs font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] transition-all duration-140 ease-out shadow-xs active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer flex items-center justify-center`}
                title="Register for a new account"
              >
                Register
              </button>
            </div>
          ) : (
            /* Authenticated View: Profile button with user details. NO sign in / register buttons */
            <button
              onClick={onOpenProfileModal}
              className={`h-8.5 px-2.5 sm:px-3 rounded-xl border transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer flex items-center gap-2.5 shrink-0 ${
                isDark 
                  ? 'bg-[#2e2924] border-[#554c43] hover:border-[#f97316]/50 hover:bg-[#38312b]' 
                  : 'bg-stone-50 border-stone-200 hover:border-[#f97316]/50 hover:bg-stone-100'
              }`}
              title="Profile & Workspace Settings"
            >
              <div className="h-6 w-6 rounded-lg overflow-hidden bg-[#f97316] text-white flex items-center justify-center shrink-0 font-mono font-bold text-xs shadow-xs">
                {currentUser?.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}</span>
                )}
              </div>
              <span className={`hidden sm:inline text-xs font-heading font-bold max-w-[120px] truncate ${
                isDark ? 'text-[#f5efe8]' : 'text-stone-800'
              }`}>
                {currentUser?.name || 'My Account'}
              </span>
            </button>
          )}

        </div>

      </div>
    </header>
  );
};
