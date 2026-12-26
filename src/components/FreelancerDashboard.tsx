import React, { useState, useEffect } from 'react';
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
  Image as ImageIcon,
} from 'lucide-react';
import { Project, ApprovalStage, User } from '../server/types';
import { Theme } from '../types/theme';
import { OnlineUser } from '../utils/realtime';
import { WhatsAppIcon, LedgerIcon, ClientLinkIcon } from './AppIcons';

interface ProjectCanvasPreviewProps {
  src?: string;
  title: string;
  isDark: boolean;
  className?: string;
}

const ProjectCanvasPreview: React.FC<ProjectCanvasPreviewProps> = ({
  src,
  title,
  isDark,
  className = 'max-h-full max-w-full object-contain',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center ${
          isDark ? 'text-stone-400' : 'text-stone-500'
        }`}
      >
        <div
          className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
            isDark ? 'bg-[#1a1510] border-stone-700/80 text-[#f97316]' : 'bg-white border-stone-200 text-[#f97316]'
          }`}
        >
          <ImageIcon className="w-5 h-5" />
        </div>
        <span className="text-xs font-heading font-bold truncate max-w-[180px]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${title} canvas preview`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};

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
  onlineUsers?: OnlineUser[];
  liveActivityFeed?: DashboardActivityEvent[];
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
  onlineUsers = [],
  liveActivityFeed = [],
}) => {
  const isDark = theme === 'dark';
  const { dimensions } = useDeviceScreen();
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | 'awaiting_client_review' | 'changes_requested' | 'approved'>('all');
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
  const revisionsRequestedCount = projects.filter((p) => p.approval_stage === 'changes_requested').length;
  const approvedCount = projects.filter((p) => p.approval_stage === 'approved').length;
  const totalEscrowLockedNaira = projects.reduce((acc, p) => acc + p.escrow_amount, 0);

  const totalOpenPins = projects.reduce((acc, p) => {
    const active = (p.assets || []).find((a) => a.is_active) || (p.assets || [])[0];
    if (!active || !Array.isArray(active.annotations)) return acc;
    return acc + active.annotations.filter((pin) => !pin.is_resolved).length;
  }, 0);

  const totalResolvedPins = projects.reduce((acc, p) => {
    const active = (p.assets || []).find((a) => a.is_active) || (p.assets || [])[0];
    if (!active || !Array.isArray(active.annotations)) return acc;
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
                      Awaiting Client Review Session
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
                onClick={() => setStageFilter('changes_requested')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap ${
                  stageFilter === 'changes_requested'
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                REVISIONS ({revisionsRequestedCount})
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
                {projects.length === 0 ? 'No Proofing Projects Yet' : 'No Projects Matching Filter'}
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
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          /* Projects Grid — Compact cards with 70% Canvas Preview / 30% Details & Share Actions */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map((project) => {
              const activeAsset = (project.assets || []).find((a) => a.is_active) || (project.assets || [])[0];

              return (
                <div
                  key={project.id}
                  className={`h-[320px] sm:h-[336px] rounded-[30px] border overflow-hidden transition-all duration-150 grid grid-rows-[70%_30%] group shadow-sm ${
                    isDark
                      ? 'bg-[#140f0a] border-stone-800/90 hover:border-[#f97316]/50 hover:shadow-stone-950/60'
                      : 'bg-white border-stone-200 hover:border-[#f97316]/50 hover:shadow-md'
                  }`}
                >
                  {/* Top 70%: Full-Bleed Project Image Preview */}
                  <div
                    onClick={() => onOpenProject(project.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProject(project.id);
                      }
                    }}
                    aria-label={`Open ${project.title} canvas`}
                    className={`relative w-full h-full min-h-0 overflow-hidden cursor-pointer group/thumb border-b transition-colors ${
                      isDark
                        ? 'bg-stone-900 border-stone-800/80'
                        : 'bg-stone-100 border-stone-200/80'
                    }`}
                  >
                    <ProjectCanvasPreview
                      src={activeAsset?.preview_url}
                      title={project.title}
                      isDark={isDark}
                      className="absolute inset-0 block w-full h-full object-cover object-center group-hover/thumb:scale-[1.03] transition-transform duration-300 ease-out"
                    />
                  </div>

                  {/* Bottom 30%: Project Name, Client, Live Stage/Pins, Share Links & Open Canvas */}
                  <div
                    className={`w-full h-full min-h-0 px-4 sm:px-5 py-2 flex flex-col justify-center gap-1.5 overflow-hidden ${
                      isDark ? 'bg-[#140f0a]' : 'bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          onClick={() => onOpenProject(project.id)}
                          className={`text-sm sm:text-[15px] font-heading font-black tracking-tight truncate cursor-pointer transition-colors ${
                            isDark ? 'text-white hover:text-[#f97316]' : 'text-stone-900 hover:text-[#f97316]'
                          }`}
                          title={project.title}
                        >
                          {project.title}
                        </h3>
                        <span className="shrink-0">{getStageBadge(project.approval_stage)}</span>
                      </div>
                      <p
                        className={`text-xs truncate font-medium ${
                          isDark ? 'text-[#c7b5a3]' : 'text-stone-600'
                        }`}
                        title={
                          project.client_notes
                            ? `Client note: ${project.client_notes}`
                            : `${project.client_name}${project.client_company ? ` · ${project.client_company}` : ''}`
                        }
                      >
                        {project.client_name}
                        {project.client_company ? ` · ${project.client_company}` : ''}
                        {(() => {
                          const openCount = activeAsset?.annotations?.filter((a) => !a.is_resolved).length || 0;
                          return openCount > 0 ? ` · ${openCount} open` : '';
                        })()}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {/* Share Links & Ledger */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onCopyGuestLink(project);
                          }}
                          className="w-8 h-8 rounded-xl text-white transition-all duration-140 ease-out active:scale-[0.985] bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer flex items-center justify-center shrink-0"
                          title="Copy Share Link"
                          aria-label="Copy Share Link"
                        >
                          <ClientLinkIcon className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const token = project.guest_token;
                            if (!token) return;
                            const guestUrl = `${window.location.origin}/?review=${encodeURIComponent(project.id)}&token=${encodeURIComponent(token)}`;
                            const phone = (project.client_whatsapp || project.client_phone || '').replace(/[^0-9]/g, '');
                            const message = encodeURIComponent(
                              `Hello ${project.client_name}, your design proof for "${project.title}" is ready on CanvrLab Studio.\n\nReview & attach pushpin notes: ${guestUrl}\n\nMilestone Escrow: ₦${project.escrow_amount.toLocaleString('en-NG')}`
                            );
                            const waUrl = phone
                              ? `https://wa.me/${phone}?text=${message}`
                              : `https://api.whatsapp.com/send?text=${message}`;
                            window.open(waUrl, '_blank', 'noopener,noreferrer');
                          }}
                          className="w-8 h-8 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-all duration-140 ease-out active:scale-[0.985] shadow-xs cursor-pointer flex items-center justify-center shrink-0"
                          title="Share on WhatsApp"
                          aria-label="Share on WhatsApp"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewEscrowLedger(project);
                          }}
                          className={`w-8 h-8 rounded-xl border transition-all duration-140 ease-out active:scale-[0.985] cursor-pointer flex items-center justify-center shrink-0 ${
                            isDark
                              ? 'border-stone-700 bg-stone-900 text-stone-200 hover:border-[#f97316]/60 hover:text-[#f97316]'
                              : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-[#f97316]/60 hover:text-[#f97316]'
                          }`}
                          title="Escrow Ledger (₦ NGN)"
                          aria-label="Escrow Ledger"
                        >
                          <LedgerIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => onOpenProject(project.id)}
                        className="h-8 px-3.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] hover:bg-[#ea580c] flex items-center justify-center gap-1 shadow-xs transition-all duration-140 ease-out active:scale-[0.985] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Open Canvas &rarr;</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === 'collage' ? (
          /* Artistic Collage / Masonry Arrangement Style */
          <div className="columns-1 md:columns-2 lg:columns-3 gap-5 space-y-5">
            {filteredProjects.map((project, idx) => {
              const activeAsset = (project.assets || []).find((a) => a.is_active) || (project.assets || [])[0];
              const heightClass = idx % 3 === 0 ? 'h-56 sm:h-64' : idx % 3 === 1 ? 'h-48 sm:h-52' : 'h-52 sm:h-60';

              return (
                <div
                  key={project.id}
                  className={`break-inside-avoid rounded-[30px] border overflow-hidden transition-all duration-200 group shadow-sm flex flex-col justify-between ${
                    isDark
                      ? 'bg-[#130f0a] border-stone-800 hover:border-[#f97316]/50 hover:shadow-stone-950/80'
                      : 'bg-white border-stone-200 hover:border-[#f97316]/50 hover:shadow-md'
                  }`}
                >
                  {/* Collage Spotlight Media Box — Image Preview Only */}
                  <div
                    onClick={() => onOpenProject(project.id)}
                    className={`relative ${heightClass} w-full overflow-hidden cursor-pointer border-b transition-colors ${
                      isDark
                        ? 'bg-stone-900 border-stone-800/80'
                        : 'bg-stone-100 border-stone-200/80'
                    }`}
                  >
                    <ProjectCanvasPreview
                      src={activeAsset?.preview_url}
                      title={project.title}
                      isDark={isDark}
                      className="absolute inset-0 block w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                    />
                  </div>

                  {/* Collage Details & Action Toolbar */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          onClick={() => onOpenProject(project.id)}
                          className={`text-base font-heading font-black cursor-pointer truncate transition-colors ${
                            isDark ? 'text-white hover:text-[#f97316]' : 'text-stone-900 hover:text-[#f97316]'
                          }`}
                        >
                          {project.title}
                        </h3>
                        <span className="shrink-0">{getStageBadge(project.approval_stage)}</span>
                      </div>
                      <p className={`text-xs mt-0.5 truncate font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-stone-600'}`}>
                        {project.client_name} &middot; {project.client_company}
                        {(() => {
                          const openCount = activeAsset?.annotations?.filter((a) => !a.is_resolved).length || 0;
                          return openCount > 0 ? ` · ${openCount} open` : '';
                        })()}
                      </p>
                      {project.client_notes && (
                        <p className="text-[11px] mt-1 truncate text-[#f97316] font-medium" title={project.client_notes}>
                          Note: {project.client_notes}
                        </p>
                      )}
                    </div>

                    {/* Action Toolbar */}
                    <div className="flex items-center justify-between pt-2.5 border-t border-black/5 dark:border-white/5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onCopyGuestLink(project)}
                          className="w-8 h-8 rounded-xl text-white transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer flex items-center justify-center"
                          title="Copy Share Link"
                          aria-label="Copy Share Link"
                        >
                          <ClientLinkIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const token = project.guest_token;
                            if (!token) return;
                            const guestUrl = `${window.location.origin}/?review=${encodeURIComponent(project.id)}&token=${encodeURIComponent(token)}`;
                            const phone = (project.client_whatsapp || project.client_phone || '').replace(/[^0-9]/g, '');
                            const message = encodeURIComponent(`Hello ${project.client_name}, your design proof for "${project.title}" is ready on CanvrLab Studio.\n\nReview & attach pushpin notes: ${guestUrl}\n\nMilestone Escrow: ₦${project.escrow_amount.toLocaleString('en-NG')}`);
                            const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
                            window.open(waUrl, '_blank', 'noopener,noreferrer');
                          }}
                          className="w-8 h-8 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-all active:scale-95 shadow-xs cursor-pointer flex items-center justify-center"
                          title="Share on WhatsApp"
                          aria-label="Share on WhatsApp"
                        >
                          <WhatsAppIcon className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onViewEscrowLedger(project)}
                          className={`w-8 h-8 rounded-xl border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                            isDark
                              ? 'border-stone-700 bg-stone-900 text-stone-200 hover:border-[#f97316]/60 hover:text-[#f97316]'
                              : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-[#f97316]/60 hover:text-[#f97316]'
                          }`}
                          title="Escrow Ledger"
                          aria-label="Escrow Ledger"
                        >
                          <LedgerIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => onOpenProject(project.id)}
                        className="h-8 px-3.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] hover:bg-[#ea580c] flex items-center gap-1 shadow-xs transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Open Canvas &rarr;</span>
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
              const activeAsset = (project.assets || []).find((a) => a.is_active) || (project.assets || [])[0];
              const openPins = activeAsset && Array.isArray(activeAsset.annotations) ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];

              return (
                <div
                  key={project.id}
                  className={`p-3 sm:p-4 rounded-[24px] border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group shadow-xs ${
                    isDark
                      ? 'bg-[#140f0a] border-stone-800 hover:border-[#f97316]/40'
                      : 'bg-white border-stone-200 hover:border-[#f97316]/40'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Thumbnail */}
                    <div
                      onClick={() => onOpenProject(project.id)}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border overflow-hidden shrink-0 cursor-pointer flex items-center justify-center p-1 ${
                        isDark ? 'bg-[#0b0907] border-stone-800' : 'bg-stone-100 border-stone-200'
                      }`}
                    >
                      <ProjectCanvasPreview
                        src={activeAsset?.preview_url}
                        title={project.title}
                        isDark={isDark}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 text-xs">
                        <span className="text-[11px] font-mono font-bold text-[#f97316]">
                          {project.category}
                        </span>
                        <span className="opacity-40">&middot;</span>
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
                      <p className={`text-xs truncate font-medium ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                        {project.client_name} &middot; {project.client_company} &middot; {openPins.length} open pins
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-black/5 dark:border-white/5">
                    <span className="font-mono font-bold text-xs text-amber-500 tabular-nums">
                      ₦{project.escrow_amount.toLocaleString('en-NG')}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onCopyGuestLink(project)}
                        className="w-8 h-8 rounded-xl text-white transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] shadow-xs cursor-pointer flex items-center justify-center"
                        title="Copy Share Link"
                        aria-label="Copy Share Link"
                      >
                        <ClientLinkIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const token = project.guest_token;
                          if (!token) return;
                          const guestUrl = `${window.location.origin}/?review=${encodeURIComponent(project.id)}&token=${encodeURIComponent(token)}`;
                          const phone = (project.client_whatsapp || project.client_phone || '').replace(/[^0-9]/g, '');
                          const message = encodeURIComponent(`Hello ${project.client_name}, your design proof for "${project.title}" is ready on CanvrLab Studio.\n\nReview & attach pushpin notes: ${guestUrl}\n\nMilestone Escrow: ₦${project.escrow_amount.toLocaleString('en-NG')}`);
                          const waUrl = phone ? `https://wa.me/${phone}?text=${message}` : `https://api.whatsapp.com/send?text=${message}`;
                          window.open(waUrl, '_blank', 'noopener,noreferrer');
                        }}
                        className="w-8 h-8 rounded-xl text-white bg-emerald-600 hover:bg-emerald-500 transition-all active:scale-95 shadow-xs cursor-pointer flex items-center justify-center"
                        title="Share on WhatsApp"
                        aria-label="Share on WhatsApp"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onViewEscrowLedger(project)}
                        className={`w-8 h-8 rounded-xl border transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                          isDark
                            ? 'border-stone-700 bg-stone-900 text-stone-200 hover:border-[#f97316]/60 hover:text-[#f97316]'
                            : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-[#f97316]/60 hover:text-[#f97316]'
                        }`}
                        title="Escrow Ledger"
                        aria-label="Escrow Ledger"
                      >
                        <LedgerIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onOpenProject(project.id)}
                        className="h-8 px-3.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] hover:bg-[#ea580c] transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Canvas &rarr;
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
                    const activeAsset = (proj.assets || []).find((a) => a.is_active) || (proj.assets || [])[0];
                    const openPins = activeAsset && Array.isArray(activeAsset.annotations) ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];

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
