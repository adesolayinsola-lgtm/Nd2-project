import React, { useState } from 'react';
import { useDeviceScreen } from '../hooks/useDeviceScreen';
import { 
  LayoutGrid, 
  LayoutTemplate, 
  Rows, 
  List, 
  Radio, 
  Wifi, 
  Users, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  RefreshCw, 
  ChevronRight, 
  Eye, 
  ShieldCheck, 
  MessageSquare,
  Activity,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Project, ApprovalStage, User } from '../server/types';
import { Theme } from '../types/theme';
import { OnlineUser } from '../utils/realtime';
import { WhatsAppIcon, LedgerIcon, ClientLinkIcon } from './AppIcons';

export type ArrangementStyle = 'grid' | 'collage' | 'compact' | 'table';

export interface DashboardActivityEvent {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  actorName?: string;
  projectId?: string;
}

interface FreelancerDashboardProps {
  currentUser: User;
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onOpenAsClient?: (projectId: string) => void;
  onNewProject: () => void;
  onCopyGuestLink: (project: Project) => void;
  onViewEscrowLedger: (project: Project) => void;
  theme: Theme;
  onLoadGoogleDemo?: () => void;
  onlineUsers?: OnlineUser[];
  liveActivityFeed?: DashboardActivityEvent[];
  onSimulateClientOnline?: () => void;
  onSimulateClientReview?: (projectId?: string) => void;
  onSimulatePushPin?: (projectId?: string) => void;
}

export const FreelancerDashboard: React.FC<FreelancerDashboardProps> = ({
  currentUser,
  projects,
  onOpenProject,
  onOpenAsClient,
  onNewProject,
  onCopyGuestLink,
  onViewEscrowLedger,
  theme,
  onLoadGoogleDemo,
  onlineUsers = [],
  liveActivityFeed = [],
  onSimulateClientOnline,
  onSimulateClientReview,
  onSimulatePushPin,
}) => {
  const isDark = theme === 'dark';
  const { dimensions } = useDeviceScreen();
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | 'awaiting_client_review' | 'approved'>('all');
  const [viewMode, setViewMode] = useState<ArrangementStyle>('grid');
  const [isActivityFeedOpen, setIsActivityFeedOpen] = useState(false);

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = 
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.client_company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    if (stageFilter === 'all') return true;
    return p.approval_stage === stageFilter;
  });

  const totalProjects = projects.length;
  const awaitingClientCount = projects.filter((p) => p.approval_stage === 'awaiting_client_review').length;
  const approvedCount = projects.filter((p) => p.approval_stage === 'approved').length;
  const totalEscrowLockedNaira = projects.reduce((acc, p) => acc + p.escrow_amount, 0);

  const totalOpenPins = projects.reduce((acc, p) => {
    const active = p.assets.find((a) => a.is_active) || p.assets[0];
    if (!active) return acc;
    return acc + active.annotations.filter((pin) => !pin.is_resolved).length;
  }, 0);

  const totalResolvedPins = projects.reduce((acc, p) => {
    const active = p.assets.find((a) => a.is_active) || p.assets[0];
    if (!active) return acc;
    return acc + active.annotations.filter((pin) => pin.is_resolved).length;
  }, 0);

  const getStageBadge = (stage: ApprovalStage) => {
    switch (stage) {
      case 'approved':
        return (
          <span className="text-xs font-mono font-bold text-emerald-500 tracking-wide">
            Approved
          </span>
        );
      case 'changes_requested':
        return (
          <span className="text-xs font-mono font-bold text-rose-500 tracking-wide">
            Revision
          </span>
        );
      default:
        return (
          <span className="text-xs font-mono font-bold text-amber-500 tracking-wide">
            In Review
          </span>
        );
    }
  };

  return (
    <div
      style={{
        paddingLeft: `${dimensions.pagePaddingX}px`,
        paddingRight: `${dimensions.pagePaddingX}px`,
      }}
      className={`min-h-[calc(100dvh-4rem)] py-4 sm:py-6 lg:py-8 transition-colors select-none ${
        isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
      }`}
    >
      <div style={{ maxWidth: dimensions.pageMaxWidth }} className="mx-auto space-y-8 sm:space-y-10">
        
        {/* 1. Welcome Back User Island Box */}
        <div className={`p-6 sm:p-8 rounded-3xl border transition-all shadow-sm ${
          isDark 
            ? 'bg-[#140f0a] border-stone-800 text-stone-100' 
            : 'bg-white border-stone-200 text-stone-900 shadow-2xs'
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                Studio Workspace &bull; {currentUser?.company || 'CanvrLab Creative'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
                Welcome back, {currentUser?.name || 'Designer'}
              </h1>
              <p className={`text-xs sm:text-sm font-medium ${
                isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
              }`}>
                Here is the current overview of your client proofing pipeline, spatial pushpins, and escrow balances.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2 md:pt-0">
              <div className={`px-4 py-2 rounded-2xl border text-xs font-mono font-bold ${
                isDark ? 'bg-[#1c150e] border-stone-800 text-stone-300' : 'bg-stone-50 border-stone-200 text-stone-700'
              }`}>
                Role: <span className="text-[#f97316] uppercase">{currentUser?.role || 'designer'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Real-Time Studio Sync & Activity Feed (Merged & Minimized) */}
        <div className="space-y-2">
          <div className={`rounded-2xl border p-2.5 sm:p-3 transition-all shadow-xs flex flex-wrap md:flex-nowrap items-center justify-between gap-3 ${
            isDark ? 'bg-[#120e0a] border-stone-800' : 'bg-white border-stone-200'
          }`}>
            {/* Left: Studio Sync & Live Presence Cluster */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shrink-0" />
                <div className="flex items-center gap-1.5 font-heading font-bold text-xs">
                  <span className="text-emerald-500 uppercase tracking-wider">Studio Sync Active</span>
                  <span className="text-stone-400 font-mono text-[11px] hidden sm:inline">• Realtime Stream</span>
                </div>
              </div>

              {/* Compact Collaborator Presence Avatars */}
              <div className="flex items-center -space-x-1.5 pl-1">
                {/* Active user */}
                <div 
                  className="w-6 h-6 rounded-full bg-[#f97316] text-white flex items-center justify-center font-heading font-black text-[10px] ring-2 ring-white dark:ring-[#120e0a] cursor-default"
                  title={`You (${currentUser?.role || 'designer'}) - Online`}
                >
                  {currentUser?.name ? currentUser.name.charAt(0) : 'U'}
                </div>

                {/* Online peers */}
                {onlineUsers
                  .filter((u) => u.id !== currentUser?.id)
                  .map((u) => (
                    <div
                      key={u.id}
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-heading font-black text-[10px] text-white ring-2 ring-white dark:ring-[#120e0a] cursor-default ${
                        u.role === 'client' ? 'bg-[#0284c7]' : 'bg-[#10b981]'
                      }`}
                      title={`${u.name} (${u.role}) - Online`}
                    >
                      {u.name.charAt(0)}
                    </div>
                  ))}

                {/* Default client if nobody else online */}
                {onlineUsers.filter((u) => u.id !== currentUser?.id).length === 0 && (
                  <div
                    className="w-6 h-6 rounded-full bg-stone-700 text-stone-300 flex items-center justify-center font-heading font-bold text-[9px] ring-2 ring-white dark:ring-[#120e0a] cursor-default opacity-80"
                    title="Awaiting Commercial Client Session"
                  >
                    C
                  </div>
                )}
              </div>

              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20 shrink-0">
                {onlineUsers.length || 1} Live
              </span>
            </div>

            {/* Center: Real-Time Event Ticker (Merged Latest Event) */}
            <div className="flex-1 min-w-0 sm:min-w-[200px] flex items-center gap-2 overflow-hidden px-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#f97316] font-bold shrink-0 flex items-center gap-1">
                <Activity className="w-3 h-3 shrink-0" />
                <span className="hidden lg:inline">Latest:</span>
              </span>
              <p className="text-[11px] font-medium text-stone-600 dark:text-stone-300 truncate">
                {liveActivityFeed.length > 0 ? (
                  <span>
                    <span className="font-semibold">{liveActivityFeed[0].message}</span>
                    <span className="text-stone-400 text-[10px] ml-1.5 font-mono">({liveActivityFeed[0].timestamp})</span>
                  </span>
                ) : (
                  <span className="font-mono text-stone-400">All studio projects and spatial pins synchronized.</span>
                )}
              </p>
            </div>

            {/* Right: Minimized Toggle Button */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsActivityFeedOpen(!isActivityFeedOpen)}
                className={`p-1.5 px-2.5 rounded-xl border text-[11px] font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActivityFeedOpen
                    ? 'bg-[#f97316] text-white border-transparent shadow-xs'
                    : 'bg-stone-100 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:text-[#f97316]'
                }`}
                title={isActivityFeedOpen ? 'Minimize Activity Feed' : 'Expand Activity Feed'}
              >
                <span>{isActivityFeedOpen ? 'Minimize' : 'Activity Feed'}</span>
                <span className="text-[9px] px-1 py-0.2 rounded bg-black/10 dark:bg-white/10 font-bold">
                  {liveActivityFeed.length}
                </span>
                {isActivityFeedOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Expanded Drawer: Collaborators Status + Live Event History */}
          {isActivityFeedOpen && (
            <div className={`p-3 rounded-2xl border transition-all animate-in slide-in-from-top-1 fade-in duration-200 space-y-3 ${
              isDark ? 'bg-[#0f0b07] border-stone-800/90' : 'bg-stone-50/90 border-stone-200'
            }`}>
              {/* Online Collaborators Horizontal Row */}
              <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-black/5 dark:border-white/5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold mr-1">
                  Active Users:
                </span>

                {/* You */}
                <div className={`px-2.5 py-1 rounded-xl border flex items-center gap-2 text-xs ${
                  isDark ? 'bg-[#18130e] border-stone-800' : 'bg-white border-stone-200 shadow-2xs'
                }`}>
                  <div className="w-5 h-5 rounded-full bg-[#f97316] text-white flex items-center justify-center font-heading font-black text-[9px]">
                    {currentUser?.name ? currentUser.name.charAt(0) : 'U'}
                  </div>
                  <span className="font-heading font-bold text-[11px]">{currentUser?.name || 'User'}</span>
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-500/20 text-amber-400 font-bold uppercase">
                    You ({currentUser?.role || 'designer'})
                  </span>
                  <span className="text-emerald-400 font-mono text-[9px] font-bold">● Live</span>
                </div>

                {/* Peers */}
                {onlineUsers
                  .filter((u) => u.id !== currentUser?.id)
                  .map((u) => {
                    const viewingProject = projects.find((p) => p.id === u.projectId);
                    return (
                      <div
                        key={u.id}
                        className={`px-2.5 py-1 rounded-xl border flex items-center gap-2 text-xs ${
                          isDark ? 'bg-[#18130e] border-stone-800' : 'bg-white border-stone-200 shadow-2xs'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center font-heading font-black text-[9px] text-white ${
                          u.role === 'client' ? 'bg-[#0284c7]' : 'bg-[#10b981]'
                        }`}>
                          {u.name.charAt(0)}
                        </div>
                        <span className="font-heading font-bold text-[11px]">{u.name}</span>
                        <span className={`text-[9px] font-mono px-1 py-0.2 rounded font-bold uppercase ${
                          u.role === 'client' ? 'bg-sky-500/20 text-sky-400' : 'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {u.role === 'client' ? 'Client' : 'Designer'}
                        </span>
                        {viewingProject && (
                          <span className="text-[10px] text-stone-400 truncate max-w-[120px]">
                            Reviewing {viewingProject.title}
                          </span>
                        )}
                        <span className="text-emerald-400 font-mono text-[9px] font-bold">● Active</span>
                      </div>
                    );
                  })}

                {/* Default awaiting client */}
                {onlineUsers.filter((u) => u.id !== currentUser?.id).length === 0 && (
                  <div className={`px-2.5 py-1 rounded-xl border border-dashed flex items-center gap-2 text-xs opacity-75 ${
                    isDark ? 'bg-[#18130e]/40 border-stone-800' : 'bg-stone-50/50 border-stone-200'
                  }`}>
                    <div className="w-5 h-5 rounded-full bg-stone-700 text-stone-300 flex items-center justify-center font-heading font-bold text-[9px]">
                      C
                    </div>
                    <span className="text-[11px] text-stone-400 font-mono">
                      Commercial Client (Adebayo Ogunlesi) • Awaiting Review Session
                    </span>
                  </div>
                )}
              </div>

              {/* Stream List */}
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                {liveActivityFeed.length === 0 ? (
                  <p className="text-[11px] text-stone-400 py-3 text-center font-mono">
                    No recent studio events. Pins and milestone changes will stream here.
                  </p>
                ) : (
                  liveActivityFeed.map((ev) => (
                    <div
                      key={ev.id}
                      className={`p-2 px-2.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] transition-colors ${
                        isDark ? 'bg-[#18130e] border-stone-800/80' : 'bg-white border-stone-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                          ev.type === 'pin'
                            ? 'bg-rose-500/20 text-rose-400'
                            : ev.type === 'review'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}>
                          {ev.type === 'pin' ? (
                            <MapPin className="w-3 h-3" />
                          ) : ev.type === 'review' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Wifi className="w-3 h-3" />
                          )}
                        </span>
                        <div className="min-w-0 flex items-center gap-2 flex-wrap sm:flex-nowrap">
                          <span className="font-heading font-semibold text-[11px] truncate">
                            {ev.message}
                          </span>
                          <span className="text-[9px] text-stone-400 font-mono shrink-0">
                            {ev.actorName ? `${ev.actorName} • ` : ''}{ev.timestamp}
                          </span>
                        </div>
                      </div>

                      {ev.projectId && (
                        <button
                          onClick={() => onOpenProject(ev.projectId!)}
                          className="px-2 py-0.5 rounded-lg bg-[#f97316]/10 hover:bg-[#f97316] text-[#f97316] hover:text-white transition-all text-[9px] font-heading font-bold shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ChevronRight className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Four Rectangular Metric Boxes */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          
          {/* Rectangular Box 1: Active Deliverables */}
          <div className={`p-5 sm:p-6 rounded-2xl border transition-all shadow-xs flex flex-col justify-between ${
            isDark 
              ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700' 
              : 'bg-white border-stone-200 hover:border-stone-300'
          }`}>
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-70">
                Active Deliverables
              </div>
              <div className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-[#f97316] mt-2">
                {totalProjects.toString().padStart(2, '0')}
              </div>
            </div>
            <div className="text-[11px] font-mono opacity-60 mt-4 pt-3 border-t border-black/5 dark:border-white/5">
              {projects.length} Total Projects Cataloged
            </div>
          </div>

          {/* Rectangular Box 2: Vault Escrow Locked */}
          <div className={`p-5 sm:p-6 rounded-2xl border transition-all shadow-xs flex flex-col justify-between ${
            isDark 
              ? 'bg-[#140f0a] border-stone-800 hover:border-amber-500/40' 
              : 'bg-white border-stone-200 hover:border-amber-500/40'
          }`}>
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-70">
                Escrow Custody (₦)
              </div>
              <div className="text-2xl sm:text-3xl font-mono font-black tracking-tight text-amber-500 mt-2 truncate font-heading">
                ₦{totalEscrowLockedNaira.toLocaleString('en-NG')}
              </div>
            </div>
            <div className="text-[11px] font-mono opacity-60 mt-4 pt-3 border-t border-black/5 dark:border-white/5">
              Milestone Funds in Custody
            </div>
          </div>

          {/* Rectangular Box 3: Open Pushpins */}
          <div className={`p-5 sm:p-6 rounded-2xl border transition-all shadow-xs flex flex-col justify-between ${
            isDark 
              ? 'bg-[#140f0a] border-stone-800 hover:border-rose-500/40' 
              : 'bg-white border-stone-200 hover:border-rose-500/40'
          }`}>
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-70">
                Open Pushpins
              </div>
              <div className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-rose-500 mt-2">
                {totalOpenPins.toString().padStart(2, '0')}
              </div>
            </div>
            <div className="text-[11px] font-mono opacity-60 mt-4 pt-3 border-t border-black/5 dark:border-white/5">
              {totalResolvedPins} Resolved Hotspots
            </div>
          </div>

          {/* Rectangular Box 4: Milestones Released */}
          <div className={`p-5 sm:p-6 rounded-2xl border transition-all shadow-xs flex flex-col justify-between ${
            isDark 
              ? 'bg-[#140f0a] border-stone-800 hover:border-emerald-500/40' 
              : 'bg-white border-stone-200 hover:border-emerald-500/40'
          }`}>
            <div>
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-70">
                Milestones Released
              </div>
              <div className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-emerald-500 mt-2">
                {approvedCount.toString().padStart(2, '0')}
              </div>
            </div>
            <div className="text-[11px] font-mono opacity-60 mt-4 pt-3 border-t border-black/5 dark:border-white/5">
              Completed Disbursements
            </div>
          </div>

        </div>

        {/* 3. Action Bar & Search/Filter Controls */}
        <div className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-2xs'
        }`}>
          
          {/* Create a Proofing Project Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={onNewProject}
              className="px-5 py-2.5 rounded-xl font-heading text-xs font-bold text-white shadow-xs hover:shadow-sm transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] bg-[#f97316] hover:bg-[#ea580c] whitespace-nowrap cursor-pointer"
            >
              + CREATE PROOFING PROJECT
            </button>
          </div>

          {/* Search & Segmented Filter Tabs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            
            {/* Segmented Filter Buttons */}
            <div className={`flex items-center gap-1 p-1 rounded-xl border text-xs font-mono overflow-x-auto ${
              isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-50 border-stone-200'
            }`}>
              <button
                onClick={() => setStageFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                  stageFilter === 'all'
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                ALL ({projects.length})
              </button>
              <button
                onClick={() => setStageFilter('awaiting_client_review')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                  stageFilter === 'awaiting_client_review'
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                IN REVIEW ({awaitingClientCount})
              </button>
              <button
                onClick={() => setStageFilter('approved')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                  stageFilter === 'approved'
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                APPROVED ({approvedCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className={`w-full px-3 py-2 rounded-xl text-xs font-mono border focus:outline-none focus:ring-2 focus:ring-[#f97316] transition-all ${
                  isDark
                    ? 'bg-[#0f0c08] border-stone-800 text-stone-100 placeholder-stone-500'
                    : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                }`}
              />
            </div>

            {/* Project Arrangement Styles Switcher */}
            <div className={`flex items-center p-1 rounded-xl border shrink-0 text-xs font-mono font-bold ${
              isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-50 border-stone-200'
            }`}>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-60 hover:opacity-100 text-current'
                }`}
                title="Standard Grid Layout"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">GRID</span>
              </button>
              <button
                onClick={() => setViewMode('collage')}
                className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'collage' ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-60 hover:opacity-100 text-current'
                }`}
                title="Artistic Collage Moodboard Layout"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">COLLAGE</span>
              </button>
              <button
                onClick={() => setViewMode('compact')}
                className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'compact' ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-60 hover:opacity-100 text-current'
                }`}
                title="Compact Row Stream"
              >
                <Rows className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">COMPACT</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'table' ? 'bg-[#f97316] text-white shadow-xs' : 'opacity-60 hover:opacity-100 text-current'
                }`}
                title="Ledger Table View"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">LIST</span>
              </button>
            </div>

          </div>

        </div>

        {/* 4. Projects Display Section */}
        {filteredProjects.length === 0 ? (
          <div className={`p-8 sm:p-14 rounded-3xl border text-center space-y-4 transition-colors ${
            isDark 
              ? 'bg-[#140f0a] border-stone-800' 
              : 'bg-white border-stone-200 shadow-sm'
          }`}>
            <div className="text-amber-500 font-heading font-bold text-xs uppercase tracking-widest">
              Workspace Empty
            </div>

            <div className="max-w-md mx-auto">
              <h3 className="text-xl font-heading font-black tracking-tight">
                No Projects Matching Filter
              </h3>
              <p className={`text-xs mt-1.5 font-medium leading-relaxed ${
                isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
              }`}>
                Create a new design proofing project to attach pushpins and escrow milestones.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={onNewProject}
                className="px-5 py-2.5 rounded-2xl font-heading text-xs font-bold text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs hover:shadow-sm transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer"
              >
                + Create a Proofing Project
              </button>

              {(onLoadGoogleDemo) && (
                <button
                  onClick={onLoadGoogleDemo}
                  className="px-4 py-2.5 rounded-2xl text-xs font-heading font-bold transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] bg-[#f97316] hover:bg-[#ea580c] text-white shadow-xs cursor-pointer"
                >
                  Load Lumina Demo Project
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          /* Projects Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredProjects.map((project) => {
              const activeAsset = project.assets.find((a) => a.is_active) || project.assets[0];
              const openPins = activeAsset ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];
              const resolvedPins = activeAsset ? activeAsset.annotations.filter((p) => p.is_resolved) : [];

              return (
                <div
                  key={project.id}
                  className={`rounded-3xl border overflow-hidden transition-all flex flex-col justify-between group shadow-sm ${
                    isDark
                      ? 'bg-[#130f0a] border-stone-800/90 hover:border-amber-500/40 hover:shadow-stone-900/60'
                      : 'bg-white border-stone-200 hover:border-amber-500/40 hover:shadow-md'
                  }`}
                >
                  <div className="p-5 sm:p-6 space-y-4">
                    
                    {/* Visual Asset Stage Box */}
                    <div 
                      onClick={() => onOpenProject(project.id)}
                      className={`h-52 rounded-2xl overflow-hidden border cursor-pointer flex items-center justify-center p-3 relative group/thumb transition-colors ${
                        isDark 
                          ? 'bg-[#0b0907] border-stone-800/80 wan-dot-grid-dark' 
                          : 'bg-stone-50 border-stone-200 wan-dot-grid-light'
                      }`}
                    >
                      {activeAsset ? (
                        <img
                          src={activeAsset.preview_url}
                          alt={project.title}
                          className="max-h-full max-w-full object-contain group-hover/thumb:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="text-xs opacity-50 font-mono font-bold">NO_ASSET_LOADED</div>
                      )}

                      {/* Technical Specs HUD Badge */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shadow-sm backdrop-blur-md bg-black/75 text-stone-200 border-white/10">
                          {activeAsset ? activeAsset.version_label : 'v1.0'} &bull; SVG MASTER
                        </span>
                      </div>

                      {/* Bottom Resolution Specs */}
                      <div className="absolute bottom-2.5 left-2.5 text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-black/80 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                        <span>1920×1080 px</span>
                        <span className="opacity-40">&bull;</span>
                        <span>300 DPI</span>
                      </div>
                    </div>

                    {/* Meta info & Escrow */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-mono font-black uppercase tracking-wider text-[#f97316]">
                          {project.category}
                        </span>

                        <span className="text-xs font-mono font-black text-amber-500 font-heading">
                          ₦{project.escrow_amount.toLocaleString('en-NG')} in Escrow
                        </span>
                      </div>

                      <h3 
                        onClick={() => onOpenProject(project.id)}
                        className={`text-lg font-heading font-black cursor-pointer transition-colors ${
                          isDark ? 'text-white hover:text-[#f97316]' : 'text-stone-900 hover:text-[#f97316]'
                        }`}
                      >
                        {project.title}
                      </h3>

                      <p className={`text-xs mt-1 font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
                        Reviewer: <strong>{project.client_name}</strong> &bull; {project.client_company}
                      </p>
                    </div>

                    {/* Status & Open Pins */}
                    <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/5">
                      {getStageBadge(project.approval_stage)}

                      <span className="text-xs font-mono font-bold text-rose-500 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span>{openPins.length} Open Pins ({resolvedPins.length} Fixed)</span>
                      </span>
                    </div>

                    {/* Team Members & Active Workspace Row */}
                    <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5 text-xs">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-1.5 items-center">
                          {(() => {
                            const rawMembers = (project as any).teamMembers || (project as any).team_members;
                            const membersList = Array.isArray(rawMembers) && rawMembers.length > 0
                              ? rawMembers
                              : [
                                  { id: '1', name: (project as any).freelancer_name || (project as any).freelancerName || 'Elena Vance', role: 'designer' }
                                ];
                            return membersList.slice(0, 5).map((m: any, idx: number) => (
                              <div 
                                key={m.id || m.email || idx} 
                                className="w-6 h-6 rounded-full bg-[#f97316] text-white flex items-center justify-center font-heading font-black text-[10px] ring-2 ring-white dark:ring-[#140f0a] shadow-xs"
                                title={`${m.name} (${m.role ? m.role.replace('_', ' ') : 'Team Member'})`}
                              >
                                {m.name ? m.name.charAt(0).toUpperCase() : 'T'}
                              </div>
                            ));
                          })()}
                        </div>
                        <span className={`text-[11px] font-mono font-bold ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                          {(() => {
                            const rawMembers = (project as any).teamMembers || (project as any).team_members;
                            const count = Array.isArray(rawMembers) && rawMembers.length > 0 ? rawMembers.length : 1;
                            return `${count} ${count === 1 ? 'Team Member' : 'Team Members'}`;
                          })()}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-emerald-500 font-bold flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Active Studio Sync</span>
                      </span>
                    </div>

                  </div>

                  {/* Card Footer Actions */}
                  <div className={`p-4 border-t flex items-center justify-between text-xs transition-colors ${
                    isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-[#faf9f6] border-stone-200'
                  }`}>
                    <div className="flex items-center gap-2">
                      
                      {/* Escrow Ledger Button */}
                      <button
                        onClick={() => onViewEscrowLedger(project)}
                        className="p-2 rounded-xl text-white transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer flex items-center justify-center"
                        title="Escrow Ledger (₦ NGN)"
                        aria-label="Escrow Ledger"
                      >
                        <LedgerIcon className="w-4 h-4" />
                      </button>

                      {/* Client Portal Button */}
                      <button
                        onClick={() => onCopyGuestLink(project)}
                        className="p-2 rounded-xl text-white transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer flex items-center justify-center"
                        title="Copy Client Guest Review Link"
                        aria-label="Copy Client Guest Link"
                      >
                        <ClientLinkIcon className="w-4 h-4" />
                      </button>

                      {/* WhatsApp Share */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const token = project.guest_token || 'pm_sec_lumina88x';
                          const guestUrl = `${window.location.origin}?review=${project.id}&token=${token}`;
                          const phone = (project.client_whatsapp || project.client_phone || '').replace(/[^0-9]/g, '');
                          const message = encodeURIComponent(`Hello ${project.client_name}, your design proof for "${project.title}" is ready on CanvrLab Studio.\n\nReview & attach pushpin notes: ${guestUrl}\n\nMilestone Escrow: ₦${project.escrow_amount.toLocaleString('en-NG')}`);
                          const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
                          window.open(waUrl, '_blank', 'noopener,noreferrer');
                        }}
                        className="p-2 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] shadow-xs cursor-pointer flex items-center justify-center"
                        title="Share on WhatsApp"
                        aria-label="Share on WhatsApp"
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => onOpenProject(project.id)}
                      className="px-4 py-1.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] hover:bg-[#ea580c] flex items-center gap-1 shadow-xs transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer"
                    >
                      <span>Open Canvas &rarr;</span>
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        ) : viewMode === 'collage' ? (
          /* Artistic Collage / Masonry Arrangement Style */
          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredProjects.map((project, idx) => {
              const activeAsset = project.assets.find((a) => a.is_active) || project.assets[0];
              const openPins = activeAsset ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];
              const resolvedPins = activeAsset ? activeAsset.annotations.filter((p) => p.is_resolved) : [];
              // Varied heights for visual collage rhythm
              const heightClass = idx % 3 === 0 ? 'h-72 sm:h-80' : idx % 3 === 1 ? 'h-60 sm:h-64' : 'h-64 sm:h-72';

              return (
                <div
                  key={project.id}
                  className={`break-inside-avoid rounded-3xl border overflow-hidden transition-all duration-300 group shadow-sm flex flex-col justify-between ${
                    isDark 
                      ? 'bg-[#130f0a] border-stone-800 hover:border-amber-500/50 hover:shadow-stone-900/80' 
                      : 'bg-white border-stone-200 hover:border-amber-500/50 hover:shadow-md'
                  }`}
                >
                  {/* Collage Spotlight Media Box */}
                  <div 
                    onClick={() => onOpenProject(project.id)}
                    className={`relative ${heightClass} w-full overflow-hidden cursor-pointer flex items-center justify-center p-4 transition-colors ${
                      isDark ? 'bg-[#0a0806] wan-dot-grid-dark' : 'bg-stone-100 wan-dot-grid-light'
                    }`}
                  >
                    {activeAsset?.preview_url ? (
                      <img
                        src={activeAsset.preview_url}
                        alt={project.title}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                    ) : (
                      <div className="font-mono text-xs font-bold opacity-40">NO ASSET</div>
                    )}

                    {/* Top Floating Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                      <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-xl bg-black/75 backdrop-blur-md text-amber-300 border border-white/10 shadow-xs">
                        {project.category} &bull; {activeAsset?.version_label || 'v1.0'}
                      </span>

                      {/* Plain text stage indicator */}
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md">
                        {getStageBadge(project.approval_stage)}
                      </span>
                    </div>

                    {/* Bottom Floating Escrow Capsule */}
                    <div className="absolute bottom-3 left-3 px-3 py-1 rounded-xl bg-black/80 backdrop-blur-md text-white font-mono text-xs font-bold border border-amber-500/30 flex items-center gap-1.5">
                      <span className="text-amber-400 font-heading">₦{project.escrow_amount.toLocaleString('en-NG')}</span>
                      <span className="text-[10px] opacity-70">Escrow</span>
                    </div>

                    {/* Open Pins Badge */}
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-xl bg-black/80 backdrop-blur-md font-mono text-[10px] font-bold text-rose-400 border border-rose-500/30 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      <span>{openPins.length} Pins</span>
                    </div>
                  </div>

                  {/* Collage Details & Action Toolbar */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div>
                      <h3 
                        onClick={() => onOpenProject(project.id)}
                        className={`text-base font-heading font-black cursor-pointer truncate transition-colors ${
                          isDark ? 'text-white hover:text-[#f97316]' : 'text-stone-900 hover:text-[#f97316]'
                        }`}
                      >
                        {project.title}
                      </h3>
                      <p className={`text-xs mt-0.5 truncate font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
                        Reviewer: <strong>{project.client_name}</strong> &bull; {project.client_company}
                      </p>
                    </div>

                    {/* Action Toolbar */}
                    <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onViewEscrowLedger(project)}
                          className="p-1.5 rounded-xl text-white transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer"
                          title="Escrow Ledger"
                          aria-label="Escrow Ledger"
                        >
                          <LedgerIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onCopyGuestLink(project)}
                          className="p-1.5 rounded-xl text-white transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer"
                          title="Copy Client Guest Link"
                          aria-label="Copy Client Guest Link"
                        >
                          <ClientLinkIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const token = project.guest_token || 'pm_sec_lumina88x';
                            const guestUrl = `${window.location.origin}?review=${project.id}&token=${token}`;
                            const phone = (project.client_whatsapp || project.client_phone || '').replace(/[^0-9]/g, '');
                            const message = encodeURIComponent(`Hello ${project.client_name}, your design proof for "${project.title}" is ready on CanvrLab Studio.\n\nReview & attach pushpin notes: ${guestUrl}\n\nMilestone Escrow: ₦${project.escrow_amount.toLocaleString('en-NG')}`);
                            const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
                            window.open(waUrl, '_blank', 'noopener,noreferrer');
                          }}
                          className="p-1.5 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-all active:scale-95 shadow-xs cursor-pointer"
                          title="Share on WhatsApp"
                          aria-label="Share on WhatsApp"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => onOpenProject(project.id)}
                        className="px-3 py-1.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] hover:bg-[#ea580c] flex items-center gap-1 shadow-xs transition-all active:scale-95"
                      >
                        <span>Open &rarr;</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === 'compact' ? (
          /* Compact Stream Row Arrangement Style */
          <div className="space-y-3">
            {filteredProjects.map((project) => {
              const activeAsset = project.assets.find((a) => a.is_active) || project.assets[0];
              const openPins = activeAsset ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];

              return (
                <div
                  key={project.id}
                  className={`p-3 sm:p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group shadow-xs ${
                    isDark 
                      ? 'bg-[#140f0a] border-stone-800 hover:border-amber-500/40' 
                      : 'bg-white border-stone-200 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Thumbnail */}
                    <div 
                      onClick={() => onOpenProject(project.id)}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl border overflow-hidden shrink-0 cursor-pointer flex items-center justify-center p-1 ${
                        isDark ? 'bg-[#0b0907] border-stone-800' : 'bg-stone-100 border-stone-200'
                      }`}
                    >
                      {activeAsset?.preview_url ? (
                        <img 
                          src={activeAsset.preview_url} 
                          alt={project.title} 
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <span className="font-mono text-[9px] opacity-40">NO ASSET</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-mono font-bold text-[#f97316] uppercase">
                          {project.category}
                        </span>
                        <span className="opacity-40 text-[10px]">&bull;</span>
                        {getStageBadge(project.approval_stage)}
                      </div>
                      <h3 
                        onClick={() => onOpenProject(project.id)}
                        className={`text-sm sm:text-base font-heading font-black truncate cursor-pointer transition-colors ${
                          isDark ? 'text-white hover:text-[#f97316]' : 'text-stone-900 hover:text-[#f97316]'
                        }`}
                      >
                        {project.title}
                      </h3>
                      <p className={`text-[11px] truncate font-medium ${isDark ? 'text-stone-400' : 'text-stone-500'}`}>
                        {project.client_name} ({project.client_company}) &bull; {openPins.length} open pins
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/5 dark:border-white/5">
                    <span className="font-mono font-bold text-xs text-amber-500 font-heading">
                      ₦{project.escrow_amount.toLocaleString('en-NG')}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onViewEscrowLedger(project)}
                        className="p-1.5 rounded-xl text-white transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer"
                        title="Escrow Ledger"
                        aria-label="Escrow Ledger"
                      >
                        <LedgerIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onCopyGuestLink(project)}
                        className="p-1.5 rounded-xl text-white transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer"
                        title="Copy Client Guest Link"
                        aria-label="Copy Client Guest Link"
                      >
                        <ClientLinkIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const token = project.guest_token || 'pm_sec_lumina88x';
                          const guestUrl = `${window.location.origin}?review=${project.id}&token=${token}`;
                          const phone = (project.client_whatsapp || project.client_phone || '').replace(/[^0-9]/g, '');
                          const message = encodeURIComponent(`Hello ${project.client_name}, your design proof for "${project.title}" is ready on CanvrLab Studio.\n\nReview & attach pushpin notes: ${guestUrl}\n\nMilestone Escrow: ₦${project.escrow_amount.toLocaleString('en-NG')}`);
                          const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
                          window.open(waUrl, '_blank', 'noopener,noreferrer');
                        }}
                        className="p-1.5 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-all active:scale-95 shadow-xs cursor-pointer"
                        title="Share on WhatsApp"
                        aria-label="Share on WhatsApp"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onOpenProject(project.id)}
                        className="px-3 py-1.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] hover:bg-[#ea580c] transition-all shadow-xs"
                      >
                        Open &rarr;
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Technical Specification Table View */
          <div className={`rounded-3xl border overflow-hidden shadow-sm ${
            isDark ? 'bg-[#120e0a] border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-900'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className={`border-b ${isDark ? 'bg-[#1a140d] border-stone-800 text-stone-400' : 'bg-stone-50 border-stone-200 text-stone-600'}`}>
                    <th className="p-4 font-bold">ASSET_IDENTIFIER</th>
                    <th className="p-4 font-bold">CLIENT_ORGANIZATION</th>
                    <th className="p-4 font-bold">DISCIPLINE</th>
                    <th className="p-4 font-bold">STAGE_STATUS</th>
                    <th className="p-4 font-bold">ESCROW_NGN</th>
                    <th className="p-4 font-bold">HOTSPOTS</th>
                    <th className="p-4 font-bold text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {filteredProjects.map((proj) => {
                    const activeAsset = proj.assets.find((a) => a.is_active) || proj.assets[0];
                    const openPins = activeAsset ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];

                    return (
                      <tr 
                        key={proj.id}
                        className="hover:bg-amber-500/5 transition-colors cursor-pointer"
                        onClick={() => onOpenProject(proj.id)}
                      >
                        <td className="p-4 font-bold text-[#f97316]">
                          <span className="truncate max-w-[200px] block">{proj.title}</span>
                        </td>
                        <td className="p-4 font-medium">
                          {proj.client_name} ({proj.client_company})
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded bg-[#f97316]/15 text-[#f97316] font-bold text-[10px]">
                            {proj.category}
                          </span>
                        </td>
                        <td className="p-4">
                          {getStageBadge(proj.approval_stage)}
                        </td>
                        <td className="p-4 font-bold text-amber-500 font-heading">
                          ₦{proj.escrow_amount.toLocaleString('en-NG')}
                        </td>
                        <td className="p-4 font-bold text-rose-500">
                          {openPins.length} Open
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenProject(proj.id);
                            }}
                            className="px-3 py-1 rounded-lg bg-[#f97316] text-white font-heading font-bold text-xs hover:bg-[#ea580c] transition-all"
                          >
                            Launch &rarr;
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
