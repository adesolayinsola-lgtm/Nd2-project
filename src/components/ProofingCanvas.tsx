import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Check,
  CheckCircle2,
  MapPin,
  Square,
  Pencil,
  Hand,
  Ruler,
  Grid,
  Eye,
  EyeOff,
  Send,
  Trash2,
  Edit3,
  ArrowLeft,
  ArrowRight,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Info,
  Share2,
  Columns,
  AlertTriangle,
  MessageSquare,
  ShieldAlert,
  Layers,
  AlertCircle,
  Clock,
  Users,
  UserPlus,
  Download,
  Save,
} from 'lucide-react';
import { 
  Project, 
  Asset, 
  Annotation, 
  User, 
  Role, 
  PinCategory, 
  PinPriority, 
  MarkupType, 
  ResolutionStatus,
  PlanTier,
} from '../server/types';
import { Theme } from '../types/theme';
import { PinCommentThread } from './PinCommentThread';
import { AuthenticPushPin } from './AuthenticPushPin';
import { CanvasRuler } from './CanvasRuler';
import { api } from '../api/client';
import { useDeviceScreen } from '../hooks/useDeviceScreen';
import { computeAssetSHA256 } from '../utils/adobeExport';

interface ProofingCanvasProps {
  project: Project;
  currentRole: Role;
  currentUser: User;
  theme: Theme;
  onBack: () => void;
  onActivateAsset: (assetId: string) => void;
  onCreatePin: (assetId: string, data: {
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
  }) => Promise<Annotation | null | undefined> | void;
  onUpdateAnnotationStatus: (pinId: string, status: ResolutionStatus) => void;
  onEditAnnotation?: (assetId: string, pinId: string, data: { message?: string; category?: PinCategory; priority?: PinPriority }) => void;
  onAddComment: (pinId: string, message: string) => void;
  onDeletePin: (pinId: string) => void;
  onOpenApprovalModal: () => void;
  onRequestRevisions: () => void;
  onSaveClientCorrections?: (payload: {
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
  }) => Promise<void>;
  onDesignerSaveAndSubmit?: (payload?: {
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
  }) => Promise<void>;
  onOpenCompareModal: () => void;
  onOpenUploadVersion: () => void;
  onOpenEscrowAudit?: () => void;
  onCopyGuestLink: () => void;
  watermarkText?: string;
  watermarkPattern?: string;
  onlineUsers?: any[];
  onAddTeamMember?: (projectId: string, memberData: { name: string; email: string; role: string }) => void;
  onRemoveTeamMember?: (projectId: string, memberId: string) => void;
  planTier?: PlanTier;
  onOpenAdobeExport?: () => void;
  onRequestUpgrade?: (reason: string) => void;
}

export const ProofingCanvas: React.FC<ProofingCanvasProps> = ({
  project,
  currentRole,
  currentUser,
  theme,
  onBack,
  onActivateAsset,
  onCreatePin,
  onUpdateAnnotationStatus,
  onEditAnnotation,
  onAddComment,
  onDeletePin,
  onOpenApprovalModal,
  onRequestRevisions,
  onSaveClientCorrections,
  onDesignerSaveAndSubmit,
  onOpenCompareModal,
  onOpenUploadVersion,
  onOpenEscrowAudit,
  onCopyGuestLink,
  watermarkText = 'CANVRLAB REVIEW DRAFT • ZERO-TRUST PROOF',
  watermarkPattern = 'diagonal-grid',
  onlineUsers = [],
  onAddTeamMember,
  onRemoveTeamMember,
  planTier = 'starter',
  onOpenAdobeExport,
  onRequestUpgrade,
}) => {
  const isDark = theme === 'dark';
  const isProPlan = planTier === 'pro' || planTier === 'agency';
  const activeAsset: Asset | undefined = project.assets?.find((a) => a.is_active) || project.assets?.[0];
  const [imageLoadError, setImageLoadError] = useState(false);
  const [computedSha256, setComputedSha256] = useState<string>('Calculating...');
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    let active = true;
    if (!activeAsset?.preview_url) {
      setComputedSha256('No active asset');
      return;
    }
    setComputedSha256('Computing SHA-256...');
    computeAssetSHA256(activeAsset.preview_url).then((hash) => {
      if (active) setComputedSha256(hash);
    });
    return () => {
      active = false;
    };
  }, [activeAsset?.preview_url]);

  useEffect(() => {
    setImageLoadError(false);
  }, [activeAsset?.id, activeAsset?.preview_url]);

  // Auto Device Detection & Calibrated Dimensions
  const {
    deviceType,
    isMobile,
    isSmallMobile,
    isTablet,
    isLaptop,
    isCompactHeight,
    orientation,
    dimensions,
  } = useDeviceScreen();

  // Tool Modes
  const [toolMode, setToolMode] = useState<MarkupType | 'pan'>('pin');
  const [showPins, setShowPins] = useState(true);
  const [showWatermark, setShowWatermark] = useState(project.approval_stage !== 'approved');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.10);
  const [currentWatermarkText, setCurrentWatermarkText] = useState<string>(
    watermarkText === 'CANVRLAB REVIEW DRAFT • ZERO-TRUST PROOF' ? 'PROOFING REVIEW DRAFT' : watermarkText
  );
  const [currentWatermarkPattern, setCurrentWatermarkPattern] = useState<'diagonal-grid' | 'crosshair-repeater' | 'center-seal' | 'micro-dot'>(
    (watermarkPattern as any) || 'diagonal-grid'
  );
  const [isWatermarkMenuOpen, setIsWatermarkMenuOpen] = useState(false);

  // Onion Layering Versioning (multi-version translucent canvas overlay)
  const [isOnionMode, setIsOnionMode] = useState(false);
  const [isOnionPanelOpen, setIsOnionPanelOpen] = useState(false);
  const [selectedOnionAssetIds, setSelectedOnionAssetIds] = useState<string[]>([]);
  const [onionOpacity, setOnionOpacity] = useState<number>(0.45);
  const [activeLayerOpacity, setActiveLayerOpacity] = useState<number>(1.0);
  const [onionBlendMode, setOnionBlendMode] = useState<'normal' | 'difference' | 'multiply'>('normal');
  const [showGhostPins, setShowGhostPins] = useState<boolean>(true);
  const [isPeekingOnion, setIsPeekingOnion] = useState<boolean>(false);

  const projectAssets: Asset[] = Array.isArray(project.assets) ? project.assets : [];
  const rawTeamMembers = (project as any).teamMembers || (project as any).team_members;
  const teamMembersList: any[] = Array.isArray(rawTeamMembers) ? rawTeamMembers : [];
  const otherAssetVersions: Asset[] = projectAssets.filter((a) => a.id !== activeAsset?.id);
  const activeOnionAssets: Asset[] = otherAssetVersions.filter((a) => selectedOnionAssetIds.includes(a.id));

  useEffect(() => {
    setSelectedOnionAssetIds((prev) => {
      const validOtherIds = new Set(otherAssetVersions.map((a) => a.id));
      const filtered = prev.filter((id) => validOtherIds.has(id));
      if (isOnionMode && filtered.length === 0 && otherAssetVersions.length > 0) {
        return [otherAssetVersions[otherAssetVersions.length - 1].id];
      }
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [activeAsset?.id, projectAssets.length, isOnionMode]);

  const toggleOnionMode = () => {
    if (!isOnionMode) {
      if (selectedOnionAssetIds.length === 0 && otherAssetVersions.length > 0) {
        setSelectedOnionAssetIds([otherAssetVersions[otherAssetVersions.length - 1].id]);
      }
      setIsOnionMode(true);
      setIsOnionPanelOpen(true);
    } else {
      setIsOnionMode(false);
      setIsPeekingOnion(false);
    }
  };

  const toggleOnionAsset = (assetId: string) => {
    setSelectedOnionAssetIds((prev) => {
      const exists = prev.includes(assetId);
      const next = exists ? prev.filter((id) => id !== assetId) : [...prev, assetId];
      if (next.length > 0) {
        setIsOnionMode(true);
      } else {
        setIsOnionMode(false);
        setIsPeekingOnion(false);
      }
      return next;
    });
  };

  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [editModePinId, setEditModePinId] = useState<string | null>(null);
  const [inlineBubbleReplyText, setInlineBubbleReplyText] = useState('');
  const [activeTab, setActiveTab] = useState<'feedback' | 'inspect'>('feedback');
  const [isMobileToolsSheetOpen, setIsMobileToolsSheetOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isProjectDetailsOpen, setIsProjectDetailsOpen] = useState(false);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isSaveCorrectionsOpen, setIsSaveCorrectionsOpen] = useState(false);
  const [correctionSummaryNote, setCorrectionSummaryNote] = useState(project.client_notes || '');
  const [isSavingCorrections, setIsSavingCorrections] = useState(false);
  const [correctionsJustSaved, setCorrectionsJustSaved] = useState(false);
  const [isSavingDesignerWork, setIsSavingDesignerWork] = useState(false);
  const [designerJustSubmitted, setDesignerJustSubmitted] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'owner' | 'lead_designer' | 'art_director' | 'copywriter' | 'collaborator'>('collaborator');

  // Dimension Rulers & Sizing Grid
  const [showRulers, setShowRulers] = useState(true);
  const [showGridLines, setShowGridLines] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; pixelX: number; pixelY: number } | null>(null);

  // New annotation creation states
  const [pendingCoords, setPendingCoords] = useState<{
    x: number;
    y: number;
    boxWidth?: number;
    boxHeight?: number;
    freehandPath?: string;
  } | null>(null);
  const [pendingText, setPendingText] = useState('');
  const [pendingCategory, setPendingCategory] = useState<PinCategory>('visual');
  const [pendingPriority, setPendingPriority] = useState<PinPriority>('medium');

  // Moveable revision box offset & drag state
  const [popoverOffset, setPopoverOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingPopover, setIsDraggingPopover] = useState(false);

  // Bulletproof Window-level Drag Handler for Moveable Revision Box
  const handlePopoverDragStart = (e: React.MouseEvent | React.PointerEvent | React.TouchEvent) => {
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const startX = clientX;
    const startY = clientY;
    const initialOffsetX = popoverOffset.x;
    const initialOffsetY = popoverOffset.y;

    setIsDraggingPopover(true);

    const onMove = (moveEv: MouseEvent | PointerEvent | TouchEvent) => {
      const currentX = 'touches' in moveEv ? moveEv.touches[0].clientX : moveEv.clientX;
      const currentY = 'touches' in moveEv ? moveEv.touches[0].clientY : moveEv.clientY;
      const dx = currentX - startX;
      const dy = currentY - startY;
      setPopoverOffset({
        x: initialOffsetX + dx,
        y: initialOffsetY + dy,
      });
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      setIsDraggingPopover(false);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
  };

  // Moveable selected pin detail pop out box offset & drag state
  const [detailPopoverOffset, setDetailPopoverOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleDetailPopoverDragStart = (e: React.MouseEvent | React.PointerEvent | React.TouchEvent) => {
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const startX = clientX;
    const startY = clientY;
    const initialOffsetX = detailPopoverOffset.x;
    const initialOffsetY = detailPopoverOffset.y;

    const onMove = (moveEv: MouseEvent | PointerEvent | TouchEvent) => {
      const currentX = 'touches' in moveEv ? moveEv.touches[0].clientX : moveEv.clientX;
      const currentY = 'touches' in moveEv ? moveEv.touches[0].clientY : moveEv.clientY;
      const dx = currentX - startX;
      const dy = currentY - startY;
      setDetailPopoverOffset({
        x: initialOffsetX + dx,
        y: initialOffsetY + dy,
      });
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
  };

  // Drawing box or freehand state
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentBox, setCurrentBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [freehandPoints, setFreehandPoints] = useState<{ x: number; y: number }[]>([]);

  // Pan / Drag State for moving image/vector in canvas
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Spacebar pan listener
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        setIsSpacePressed(true);
      }
      if (e.key === 'Escape') {
        setPendingCoords(null);
        setPopoverOffset({ x: 0, y: 0 });
        setIsOnionPanelOpen(false);
        setIsWatermarkMenuOpen(false);
      }
      if (e.key === 'p' || e.key === 'P') {
        if (!['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
          setToolMode('pin');
        }
      }
      if (e.key === 'h' || e.key === 'H') {
        if (!['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
          setToolMode('pan');
        }
      }
      if (e.key === 'o' || e.key === 'O') {
        if (!['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
          setIsOnionPanelOpen((prev) => !prev);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        setIsPanning(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Reset popover offset whenever a new pin coordinate is selected
  useEffect(() => {
    if (pendingCoords) {
      setPopoverOffset({ x: 0, y: 0 });
    }
  }, [pendingCoords?.x, pendingCoords?.y]);

  // Sidebar state
  const [pinFilter, setPinFilter] = useState<'all' | 'unresolved' | 'resolved'>('all');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Interactive Direct-Manipulation Scaling by dragging edges/corners
  type ResizeHandle = 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  const [resizingHandle, setResizingHandle] = useState<ResizeHandle | null>(null);

  const handleResizeStart = (e: React.MouseEvent | React.TouchEvent, handle: ResizeHandle) => {
    e.stopPropagation();
    e.preventDefault();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const startX = clientX;
    const startY = clientY;
    const startZoom = zoomLevel;

    setResizingHandle(handle);

    const onMove = (moveEv: MouseEvent | TouchEvent) => {
      moveEv.preventDefault();
      const currentX = 'touches' in moveEv ? moveEv.touches[0].clientX : moveEv.clientX;
      const currentY = 'touches' in moveEv ? moveEv.touches[0].clientY : moveEv.clientY;
      const deltaX = currentX - startX;
      const deltaY = currentY - startY;

      let scaleFactor = 0;
      if (handle === 'right') {
        scaleFactor = deltaX / 220;
      } else if (handle === 'left') {
        scaleFactor = -deltaX / 220;
      } else if (handle === 'bottom') {
        scaleFactor = deltaY / 180;
      } else if (handle === 'top') {
        scaleFactor = -deltaY / 180;
      } else if (handle === 'bottom-right') {
        scaleFactor = (deltaX + deltaY) / 300;
      } else if (handle === 'bottom-left') {
        scaleFactor = (-deltaX + deltaY) / 300;
      } else if (handle === 'top-right') {
        scaleFactor = (deltaX - deltaY) / 300;
      } else if (handle === 'top-left') {
        scaleFactor = (-deltaX - deltaY) / 300;
      }

      const newZoom = Math.max(0.25, Math.min(3.5, parseFloat((startZoom + scaleFactor).toFixed(2))));
      setZoomLevel(newZoom);
    };

    const onEnd = () => {
      setResizingHandle(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };

    window.addEventListener('mousemove', onMove, { passive: false });
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const assetWidth = activeAsset?.metadata?.dimensions?.width || 1100;
  const assetHeight = activeAsset?.metadata?.dimensions?.height || 750;

  // Reset zoom/pan when active asset or screen dimensions change; CSS maxWidth/maxHeight handles device fitting
  const autoFitArtworkToScreen = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    autoFitArtworkToScreen();
  }, [activeAsset?.id, deviceType, orientation]);

  const nextPinNumber = activeAsset && Array.isArray(activeAsset.annotations) && activeAsset.annotations.length > 0
    ? Math.max(...activeAsset.annotations.map((p) => p.pin_number)) + 1
    : 1;

  // Coordinate normalization relative to rendered artwork
  const getNormalizedCoords = (clientX: number, clientY: number) => {
    if (!imageRef.current) return { x: 0, y: 0, pixelX: 0, pixelY: 0 };
    const rect = imageRef.current.getBoundingClientRect();
    const rawX = ((clientX - rect.left) / rect.width) * 100;
    const rawY = ((clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(0, Math.min(100, parseFloat(rawX.toFixed(2))));
    const clampedY = Math.max(0, Math.min(100, parseFloat(rawY.toFixed(2))));
    const pixelX = Math.round((clampedX / 100) * assetWidth);
    const pixelY = Math.round((clampedY / 100) * assetHeight);

    return {
      x: clampedX,
      y: clampedY,
      pixelX,
      pixelY,
    };
  };

  // Canvas Mouse Down: handles Move artwork (Pan), Pin, Box, or Freehand
  const handleStageMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 && e.button !== 1) return;

    // Check if target or any ancestor is an interactive element, pin, popover, or comment thread
    const target = e.target as HTMLElement;
    if (
      target.closest('[data-pin="true"]') ||
      target.closest('[data-pin-bubble="true"]') ||
      target.closest('[data-popover="true"]') ||
      target.closest('[data-pin-comment-thread="true"]') ||
      target.closest('button') ||
      target.closest('input') ||
      target.closest('textarea') ||
      target.closest('select') ||
      target.closest('form') ||
      target.closest('[data-interactive="true"]')
    ) {
      return;
    }

    // If a pin detail/comment bubble is currently open
    if (selectedPinId) {
      setSelectedPinId(null);
      if (toolMode !== 'pin') {
        return;
      }
    }

    // If a pending pushpin dialog is open and user clicks on empty canvas, cancel it and return
    if (pendingCoords) {
      setPendingCoords(null);
      setPendingText('');
      setPopoverOffset({ x: 0, y: 0 });
      return;
    }

    // Pan / Move Artwork
    if (toolMode === 'pan' || e.button === 1 || isSpacePressed || (zoomLevel > 1 && e.altKey)) {
      setIsPanning(true);
      panStartRef.current = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };
      return;
    }

    if (!imageRef.current) return;
    const { x, y } = getNormalizedCoords(e.clientX, e.clientY);

    if (toolMode === 'pin') {
      setPendingCoords({ x, y });
      setPendingText('');
      setPopoverOffset({ x: 0, y: 0 });
      setSelectedPinId(null);
    } else if (toolMode === 'box') {
      setIsDrawing(true);
      setDrawStart({ x, y });
      setCurrentBox({ x, y, w: 0, h: 0 });
    } else if (toolMode === 'freehand') {
      setIsDrawing(true);
      setFreehandPoints([{ x, y }]);
    }
  };

  // Canvas Touch Start for Mobile
  const handleStageTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const target = e.target as HTMLElement;

      // Check if target or any ancestor is an interactive element, pin, popover, or comment thread
      if (
        target.closest('[data-pin="true"]') ||
        target.closest('[data-pin-bubble="true"]') ||
        target.closest('[data-popover="true"]') ||
        target.closest('[data-pin-comment-thread="true"]') ||
        target.closest('button') ||
        target.closest('input') ||
        target.closest('textarea') ||
        target.closest('select') ||
        target.closest('form') ||
        target.closest('[data-interactive="true"]')
      ) {
        return;
      }

      // If a pin detail/comment bubble is currently open
      if (selectedPinId) {
        setSelectedPinId(null);
        if (toolMode !== 'pin') {
          return;
        }
      }

      // If a pending pushpin dialog is open and user clicks on empty canvas, cancel it and return
      if (pendingCoords) {
        setPendingCoords(null);
        setPendingText('');
        setPopoverOffset({ x: 0, y: 0 });
        return;
      }

      if (toolMode === 'pan') {
        setIsPanning(true);
        panStartRef.current = { x: touch.clientX - panOffset.x, y: touch.clientY - panOffset.y };
        return;
      }
      if (!imageRef.current) return;
      const { x, y } = getNormalizedCoords(touch.clientX, touch.clientY);

      if (toolMode === 'pin') {
        setPendingCoords({ x, y });
        setPendingText('');
        setPopoverOffset({ x: 0, y: 0 });
        setSelectedPinId(null);
      } else if (toolMode === 'box') {
        setIsDrawing(true);
        setDrawStart({ x, y });
        setCurrentBox({ x, y, w: 0, h: 0 });
      } else if (toolMode === 'freehand') {
        setIsDrawing(true);
        setFreehandPoints([{ x, y }]);
      }
    }
  };

  // Canvas Mouse Move: tracks coordinates, dragging artwork, or drawing
  const handleStageMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStartRef.current.x,
        y: e.clientY - panStartRef.current.y,
      });
      return;
    }

    if (imageRef.current) {
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      setCursorPos(coords);

      if (isDrawing) {
        if (toolMode === 'box' && drawStart) {
          const minX = Math.min(drawStart.x, coords.x);
          const minY = Math.min(drawStart.y, coords.y);
          const w = Math.abs(coords.x - drawStart.x);
          const h = Math.abs(coords.y - drawStart.y);
          setCurrentBox({ x: minX, y: minY, w, h });
        } else if (toolMode === 'freehand') {
          setFreehandPoints((prev) => [...prev, { x: coords.x, y: coords.y }]);
        }
      }
    }
  };

  // Canvas Touch Move for Mobile
  const handleStageTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      if (isPanning) {
        setPanOffset({
          x: touch.clientX - panStartRef.current.x,
          y: touch.clientY - panStartRef.current.y,
        });
        return;
      }

      if (imageRef.current && isDrawing) {
        const coords = getNormalizedCoords(touch.clientX, touch.clientY);
        if (toolMode === 'box' && drawStart) {
          const minX = Math.min(drawStart.x, coords.x);
          const minY = Math.min(drawStart.y, coords.y);
          const w = Math.abs(coords.x - drawStart.x);
          const h = Math.abs(coords.y - drawStart.y);
          setCurrentBox({ x: minX, y: minY, w, h });
        } else if (toolMode === 'freehand') {
          setFreehandPoints((prev) => [...prev, { x: coords.x, y: coords.y }]);
        }
      }
    }
  };

  // Canvas End Handling
  const handleStageEnd = () => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (isDrawing) {
      setIsDrawing(false);
      if (!activeAsset) {
        setDrawStart(null);
        setCurrentBox(null);
        setFreehandPoints([]);
        return;
      }
      if (toolMode === 'box' && currentBox && currentBox.w > 1 && currentBox.h > 1) {
        onCreatePin(activeAsset.id, {
          markup_type: 'box',
          coord_x: currentBox.x,
          coord_y: currentBox.y,
          box_width: currentBox.w,
          box_height: currentBox.h,
          category: 'visual',
          priority: 'medium',
          created_by: currentUser.name,
          initial_message: 'Box Annotation',
        });
      } else if (toolMode === 'freehand' && freehandPoints.length > 2) {
        const pathData = freehandPoints.reduce((acc, pt, i) => {
          return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
        }, '');
        onCreatePin(activeAsset.id, {
          markup_type: 'freehand',
          coord_x: freehandPoints[0].x,
          coord_y: freehandPoints[0].y,
          freehand_path: pathData,
          category: 'visual',
          priority: 'medium',
          created_by: currentUser.name,
          initial_message: 'Freehand Markup',
        });
      }
      setDrawStart(null);
      setCurrentBox(null);
      setFreehandPoints([]);
    }
  };

  // Global Window Drawing & Panning Listener for seamless drawing anywhere
  useEffect(() => {
    if (!isDrawing && !isPanning) return;

    const handleWindowMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;

      if (isPanning) {
        setPanOffset({
          x: clientX - panStartRef.current.x,
          y: clientY - panStartRef.current.y,
        });
        return;
      }

      if (imageRef.current && isDrawing) {
        const coords = getNormalizedCoords(clientX, clientY);
        setCursorPos(coords);

        if (toolMode === 'box' && drawStart) {
          const minX = Math.min(drawStart.x, coords.x);
          const minY = Math.min(drawStart.y, coords.y);
          const w = Math.abs(coords.x - drawStart.x);
          const h = Math.abs(coords.y - drawStart.y);
          setCurrentBox({ x: minX, y: minY, w, h });
        } else if (toolMode === 'freehand') {
          setFreehandPoints((prev) => [...prev, { x: coords.x, y: coords.y }]);
        }
      }
    };

    const handleWindowUp = () => {
      handleStageEnd();
    };

    window.addEventListener('mousemove', handleWindowMove);
    window.addEventListener('mouseup', handleWindowUp);
    window.addEventListener('touchmove', handleWindowMove);
    window.addEventListener('touchend', handleWindowUp);

    return () => {
      window.removeEventListener('mousemove', handleWindowMove);
      window.removeEventListener('mouseup', handleWindowUp);
      window.removeEventListener('touchmove', handleWindowMove);
      window.removeEventListener('touchend', handleWindowUp);
    };
  }, [isDrawing, isPanning, toolMode, drawStart, currentBox, freehandPoints]);

  // Wheel Zoom support
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey || isSpacePressed) {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 0.15 : -0.15;
      setZoomLevel((prev) => Math.max(0.4, Math.min(3.0, parseFloat((prev + zoomFactor).toFixed(2)))));
    }
  };

  // Handle Pin Submission
  const handleCreateAnnotationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCoords || !pendingText.trim() || !activeAsset) return;

    const coordsToSave = { ...pendingCoords };
    const textToSave = pendingText.trim();
    const categoryToSave = pendingCategory;
    const priorityToSave = pendingPriority;

    setPendingCoords(null);
    setPendingText('');
    setPopoverOffset({ x: 0, y: 0 });
    // Keep current toolMode ('pin') so user can easily add multiple pins to the canvas!

    const created = await onCreatePin(activeAsset.id, {
      markup_type: coordsToSave.boxWidth ? 'box' : coordsToSave.freehandPath ? 'freehand' : 'pin',
      coord_x: coordsToSave.x,
      coord_y: coordsToSave.y,
      box_width: coordsToSave.boxWidth,
      box_height: coordsToSave.boxHeight,
      freehand_path: coordsToSave.freehandPath,
      category: categoryToSave,
      priority: priorityToSave,
      created_by: currentUser.name,
      initial_message: textToSave,
    });

    if (created && (created as any).id) {
      setSelectedPinId((created as any).id);
      setIsSidebarOpen(true);
    }
  };

  const allAnnotations = activeAsset && Array.isArray(activeAsset.annotations)
    ? [...activeAsset.annotations].sort((a, b) => a.pin_number - b.pin_number)
    : [];

  // Auto-select newly added pin and open its comment thread
  const prevAnnotationsCountRef = useRef(allAnnotations.length);
  useEffect(() => {
    if (allAnnotations.length > prevAnnotationsCountRef.current) {
      const newest = allAnnotations[allAnnotations.length - 1];
      if (newest) {
        setSelectedPinId(newest.id);
        setIsSidebarOpen(true);
      }
    }
    prevAnnotationsCountRef.current = allAnnotations.length;
  }, [allAnnotations.length]);
  const filteredPins = allAnnotations.filter((p) => {
    if (pinFilter === 'unresolved') return !p.is_resolved;
    if (pinFilter === 'resolved') return p.is_resolved;
    return true;
  });

  const selectedPin = allAnnotations.find((p) => p.id === selectedPinId) || null;

  // Dedicated pin selection handler that opens detail/comment bubble without triggering create pin
  const handleSelectPin = (pinId: string) => {
    setSelectedPinId(pinId);
    setEditModePinId(null);
    setPendingCoords(null); // Ensure create-pin popover is closed
    setDetailPopoverOffset({ x: 0, y: 0 });
    setInlineBubbleReplyText('');
  };

  const handleInlineBubbleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPin || !inlineBubbleReplyText.trim()) return;
    onAddComment(selectedPin.id, inlineBubbleReplyText.trim());
    setInlineBubbleReplyText('');
  };

  useEffect(() => {
    setCorrectionSummaryNote(project.client_notes || '');
  }, [project.id, project.client_notes]);

  const handleOpenSaveCorrections = () => {
    setCorrectionSummaryNote(project.client_notes || '');
    setIsSaveCorrectionsOpen(true);
  };

  const handleConfirmSaveCorrections = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSavingCorrections) return;
    setIsSavingCorrections(true);
    try {
      // Flush any pending inline bubble reply
      if (selectedPin && inlineBubbleReplyText.trim()) {
        await Promise.resolve(onAddComment(selectedPin.id, inlineBubbleReplyText.trim()));
        setInlineBubbleReplyText('');
      }

      const pendingPinPayload =
        pendingCoords && pendingText.trim() && activeAsset
          ? {
              assetId: activeAsset.id,
              markup_type: (pendingCoords.boxWidth
                ? 'box'
                : pendingCoords.freehandPath
                ? 'freehand'
                : 'pin') as MarkupType,
              coord_x: pendingCoords.x,
              coord_y: pendingCoords.y,
              box_width: pendingCoords.boxWidth,
              box_height: pendingCoords.boxHeight,
              freehand_path: pendingCoords.freehandPath,
              category: pendingCategory,
              priority: pendingPriority,
              created_by: currentUser.name,
              initial_message: pendingText.trim(),
            }
          : undefined;

      if (onSaveClientCorrections) {
        await onSaveClientCorrections({
          summaryNote: correctionSummaryNote.trim() || undefined,
          pendingPin: pendingPinPayload,
        });
      } else {
        if (pendingPinPayload) {
          await onCreatePin(pendingPinPayload.assetId, pendingPinPayload);
        }
        await Promise.resolve(onRequestRevisions());
      }

      if (pendingPinPayload) {
        setPendingCoords(null);
        setPendingText('');
        setPopoverOffset({ x: 0, y: 0 });
      }
      setIsSaveCorrectionsOpen(false);
      setCorrectionsJustSaved(true);
      setTimeout(() => setCorrectionsJustSaved(false), 3200);
    } finally {
      setIsSavingCorrections(false);
    }
  };

  const handleDesignerSaveAndSubmit = async () => {
    if (isSavingDesignerWork) return;
    setIsSavingDesignerWork(true);
    try {
      if (selectedPin && inlineBubbleReplyText.trim()) {
        await Promise.resolve(onAddComment(selectedPin.id, inlineBubbleReplyText.trim()));
        setInlineBubbleReplyText('');
      }

      const pendingPinPayload =
        pendingCoords && pendingText.trim() && activeAsset
          ? {
              assetId: activeAsset.id,
              markup_type: (pendingCoords.boxWidth
                ? 'box'
                : pendingCoords.freehandPath
                ? 'freehand'
                : 'pin') as MarkupType,
              coord_x: pendingCoords.x,
              coord_y: pendingCoords.y,
              box_width: pendingCoords.boxWidth,
              box_height: pendingCoords.boxHeight,
              freehand_path: pendingCoords.freehandPath,
              category: pendingCategory,
              priority: pendingPriority,
              created_by: currentUser.name,
              initial_message: pendingText.trim(),
            }
          : undefined;

      if (onDesignerSaveAndSubmit) {
        await onDesignerSaveAndSubmit({ pendingPin: pendingPinPayload });
      } else if (pendingPinPayload) {
        await onCreatePin(pendingPinPayload.assetId, pendingPinPayload);
      }

      if (pendingPinPayload) {
        setPendingCoords(null);
        setPendingText('');
        setPopoverOffset({ x: 0, y: 0 });
      }
      setDesignerJustSubmitted(true);
      setTimeout(() => setDesignerJustSubmitted(false), 3200);
    } finally {
      setIsSavingDesignerWork(false);
    }
  };

  const isApproved = project.approval_stage === 'approved';
  const resolvedCount = allAnnotations.filter((a) => a.is_resolved).length;
  const unresolvedCount = allAnnotations.filter((a) => !a.is_resolved).length;

  const getStageBadge = () => {
    const stage = project.approval_stage;
    if (stage === 'approved') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          Approved ✓
        </span>
      );
    }
    if (stage === 'changes_requested') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
          Revision
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
        In Review
      </span>
    );
  };

  return (
    <div className={`flex-1 min-h-0 flex flex-col overflow-hidden select-none transition-colors ${
      isDark ? 'bg-[#080706] text-[#f7f2eb]' : 'bg-[#fdfbf7] text-[#1c1611]'
    }`}>
      
      {/* 1. Studio Top Control Bar (Responsive for Mobile Wrapping & Compact Laptop Widths) */}
      <div className="min-h-14 py-2 md:py-0 md:h-14 px-2.5 sm:px-4 lg:px-5 bg-[#2e2924] border-b border-[#554c43] text-[#f5efe8] flex flex-wrap md:flex-nowrap items-center justify-between gap-2 sm:gap-3 shrink-0 transition-colors">
        
        {/* Left: Back & High-Contrast Project Title + Version Selector + Compartment Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 md:flex-initial">
          <button
            onClick={onBack}
            className="p-1.5 px-2 sm:px-2.5 rounded-xl text-xs font-heading font-bold flex items-center gap-1.5 transition-all active:scale-95 bg-[#f97316] hover:bg-[#ea580c] text-white shadow-xs cursor-pointer shrink-0"
            title="Return to Projects Studio"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Projects</span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-x-auto no-scrollbar">
            {/* High Contrast Project Title */}
            <span
              className={`text-xs sm:text-sm lg:text-base font-heading font-black text-white tracking-tight truncate ${
                isSmallMobile ? 'max-w-[100px]' : isMobile ? 'max-w-[135px]' : isLaptop ? 'max-w-[160px]' : 'max-w-[240px]'
              }`}
              style={{ fontFamily: "'Clash Display', -apple-system, sans-serif" }}
            >
              {project.title}
            </span>

            {/* Version Switcher Buttons */}
            <div className="flex items-center gap-1 p-0.5 rounded-xl border border-[#554c43] bg-[#221d18]">
              {(project.assets || []).map((asset) => (
                <button
                  key={asset.id}
                  onClick={() => onActivateAsset(asset.id)}
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-heading font-bold transition-all cursor-pointer ${
                    asset.id === activeAsset?.id
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : 'text-stone-300 hover:text-white'
                  }`}
                  title={`${asset.version_label} - ${asset.file_name}`}
                >
                  {asset.version_label}
                </button>
              ))}

              {currentRole === 'designer' && (
                <button
                  onClick={onOpenUploadVersion}
                  className="px-1.5 py-0.5 rounded-lg hover:bg-orange-500/20 text-xs font-bold text-stone-300 hover:text-white flex items-center gap-1 cursor-pointer"
                  title="Upload revised asset draft"
                >
                  <Plus className="w-3 h-3" />
                  <span>Ver</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOnionPanelOpen((prev) => !prev)}
                className={`px-2 py-0.5 rounded-lg text-xs font-heading font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  isOnionMode && activeOnionAssets.length > 0
                    ? 'bg-[#f97316]/25 text-[#fb923c] border border-[#f97316]/50'
                    : isOnionPanelOpen
                    ? 'bg-[#585048] text-white'
                    : 'text-stone-300 hover:text-white hover:bg-white/10'
                }`}
                title="Onion Layering Versioning [O]"
              >
                <Layers className="w-3 h-3" />
                <span className="hidden sm:inline">Onion</span>
                {isOnionMode && activeOnionAssets.length > 0 && (
                  <span className="text-[10px] font-mono font-black tabular-nums px-1 rounded bg-[#f97316] text-white">
                    {activeOnionAssets.length}
                  </span>
                )}
              </button>
            </div>

            {/* Subtly Placed Stage Badge */}
            <span className="hidden sm:inline-flex shrink-0">{getStageBadge()}</span>

            {/* Slide-down compartment trigger */}
            <button
              onClick={() => setIsProjectDetailsOpen(!isProjectDetailsOpen)}
              className={`px-2 sm:px-2.5 py-1 rounded-xl border text-xs font-heading font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                isProjectDetailsOpen
                  ? 'bg-[#585048] text-white border-[#6b6055]'
                  : 'bg-[#221d18] border-[#554c43] text-stone-300 hover:text-white'
              }`}
              title="Toggle Project Details Compartment"
            >
              <span>{isSmallMobile ? 'Info' : 'Details'}</span>
              <span className="text-[10px] opacity-70">{isProjectDetailsOpen ? '▲' : '▼'}</span>
            </button>

            {/* Team Members Button */}
            <button
              onClick={() => setIsTeamModalOpen(true)}
              className="hidden sm:flex px-2.5 py-1 rounded-xl border border-[#554c43] bg-[#221d18] text-stone-200 hover:text-white hover:bg-[#2d2722] text-xs font-heading font-bold items-center gap-1.5 transition-all cursor-pointer shadow-xs shrink-0"
              title="Manage Project Team Members"
            >
              {teamMembersList.length > 0 ? (
                <>
                  <div className="flex -space-x-1.5 items-center">
                    {teamMembersList.slice(0, 3).map((member: any, idx: number) => (
                      <div
                        key={member.id || member.email || idx}
                        className="w-5 h-5 rounded-full bg-[#f97316] text-white flex items-center justify-center text-[10px] font-black ring-1 ring-black"
                      >
                        {member.name ? String(member.name).charAt(0).toUpperCase() : 'M'}
                      </div>
                    ))}
                  </div>
                  <span className="hidden lg:inline">Team ({teamMembersList.length})</span>
                </>
              ) : (
                <>
                  <Users className="w-3.5 h-3.5 text-stone-300" />
                  <span className="hidden lg:inline">Team</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
          {onOpenAdobeExport && (
            <button
              onClick={onOpenAdobeExport}
              className="px-2 sm:px-2.5 py-1.5 rounded-xl border border-[#554c43] bg-[#221d18] text-stone-200 hover:text-white hover:bg-[#2d2722] text-xs font-heading font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
              title="Export to Adobe (JSX, XFDF, SVG, CSV, UXP)"
            >
              <Download className="w-3.5 h-3.5 text-[#f97316]" />
              <span className="hidden lg:inline">Export</span>
            </button>
          )}

          {onOpenEscrowAudit && (
            <button
              onClick={onOpenEscrowAudit}
              className="hidden sm:flex px-2.5 py-1.5 rounded-xl border border-[#554c43] bg-[#221d18] text-amber-300 hover:text-white hover:bg-[#2d2722] text-xs font-mono font-bold items-center gap-1.5 transition-all cursor-pointer shrink-0"
              title="Inspect Escrow Verification Ledger"
            >
              <span>₦{Number(project.escrow_amount || 0).toLocaleString('en-NG')}</span>
              <span className="opacity-60 text-[10px]">Ledger</span>
            </button>
          )}

          {/* Client-only Approve Button & Save Corrections vs Designer Save & Submit + Share */}
          {currentRole === 'client' ? (
            <>
              <button
                onClick={onOpenApprovalModal}
                disabled={isApproved}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-white text-xs font-heading font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer shrink-0 ${
                  isApproved
                    ? 'bg-emerald-700 opacity-90 cursor-default'
                    : 'bg-emerald-600 hover:bg-emerald-500 ring-2 ring-emerald-400/40'
                }`}
                title="Approve deliverable"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isApproved ? 'Approved ✓' : isSmallMobile ? 'OK' : 'Approve'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenSaveCorrections}
                disabled={isApproved || isSavingCorrections}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-white text-xs font-heading font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer shrink-0 disabled:opacity-50 ${
                  correctionsJustSaved
                    ? 'bg-emerald-600'
                    : 'bg-[#f97316] hover:bg-[#ea580c]'
                }`}
                title="Save all corrections and update the designer dashboard in real time"
              >
                {correctionsJustSaved ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSmallMobile ? 'Saved' : 'Corrections Saved'}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isSmallMobile
                        ? `Save (${unresolvedCount + (pendingCoords && pendingText.trim() ? 1 : 0)})`
                        : `Save Corrections${unresolvedCount + (pendingCoords && pendingText.trim() ? 1 : 0) > 0 ? ` (${unresolvedCount + (pendingCoords && pendingText.trim() ? 1 : 0)})` : ''}`}
                    </span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleDesignerSaveAndSubmit}
                disabled={isSavingDesignerWork}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-xl text-white text-xs font-heading font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer shrink-0 disabled:opacity-60 ${
                  designerJustSubmitted
                    ? 'bg-emerald-600'
                    : 'bg-[#f97316] hover:bg-[#ea580c]'
                }`}
                title="Save your proofing updates and submit to the client review portal"
              >
                {designerJustSubmitted ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{isSmallMobile ? 'Saved' : 'Saved & Submitted'}</span>
                  </>
                ) : isSavingDesignerWork ? (
                  <>
                    <Save className="w-3.5 h-3.5 animate-pulse" />
                    <span>{isSmallMobile ? 'Saving...' : 'Submitting...'}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSmallMobile ? 'Save' : 'Save & Submit'}</span>
                  </>
                )}
              </button>

              <button
                onClick={onCopyGuestLink}
                className="w-8 h-8 rounded-xl flex items-center justify-center transition-all active:scale-95 bg-[#221d18] border border-[#554c43] hover:border-[#f97316] text-stone-200 hover:text-white shadow-xs cursor-pointer shrink-0"
                title="Publish & copy client review link"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Feedback Drawer Toggle */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`p-1.5 px-2 sm:px-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              isSidebarOpen 
                ? 'bg-[#f97316] text-white border-transparent shadow-xs'
                : 'bg-[#221d18] border-[#554c43] text-stone-300 hover:text-white'
            }`}
            title={isSidebarOpen ? 'Collapse feedback drawer' : 'Open feedback drawer'}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Feedback</span>
          </button>

        </div>
      </div>

      {/* Slide-Down Compartment Drawer (Hidden by default, clean & organized) */}
      {isProjectDetailsOpen && (
        <div className={`px-4 py-3 border-b shrink-0 transition-all animate-in fade-in slide-in-from-top-2 ${
          isDark ? 'bg-[#18130e] border-stone-800 text-[#f5efe8]' : 'bg-[#faf8f5] border-stone-200 text-[#2e2924]'
        }`}>
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs font-sans">
            <div className="flex items-center gap-5 flex-wrap">
              <div>
                <span className="text-[10px] font-mono text-stone-400 block uppercase font-bold">File</span>
                <span className="font-bold text-[#f97316]">{activeAsset?.file_name || 'No asset uploaded'}</span>
              </div>
              <div className="h-6 w-px bg-[#554c43]/30 hidden sm:block" />
              <div>
                <span className="text-[10px] font-mono text-stone-400 block uppercase font-bold">Dimensions</span>
                <span className="font-semibold">{assetWidth} × {assetHeight} px • {activeAsset?.metadata?.format || 'SVG'}</span>
              </div>
              <div className="h-6 w-px bg-[#554c43]/30 hidden sm:block" />
              <div>
                <span className="text-[10px] font-mono text-stone-400 block uppercase font-bold">Escrow Custody</span>
                <span className="font-bold text-amber-500 font-mono">₦{Number(project.escrow_amount || 0).toLocaleString('en-NG')}</span>
              </div>
              <div className="h-6 w-px bg-[#554c43]/30 hidden sm:block" />
              <div>
                <span className="text-[10px] font-mono text-stone-400 block uppercase font-bold">Reviewer</span>
                <span className="font-semibold">{project.client_name}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onOpenEscrowAudit && (
                <button
                  onClick={onOpenEscrowAudit}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Escrow Ledger</span>
                </button>
              )}
              <button
                onClick={() => setIsInfoModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Technical Specs</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Main Review Stage: Moveable & Pannable Canvas with Left Floating Vertical Tool Island */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        
        {/* Adaptive Tool Dock: Bottom Horizontal Dock on Mobile, Compact/Full Left Island on Tablet/Laptop/Desktop */}
        {(() => {
          const isBottomDock = dimensions.toolbarLayout === 'bottom-dock';
          const isCompactRail = isBottomDock || isLaptop || isTablet || isCompactHeight;
          const btnSize = isCompactRail
            ? 'w-9 h-9 rounded-xl shrink-0'
            : 'w-11 h-11 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl shrink-0';
          const iconSize = isCompactRail ? 'w-4 h-4' : 'w-5 h-5';

          return (
            <div
              className={
                isBottomDock
                  ? 'fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-row items-center gap-1.5 p-1.5 rounded-2xl max-w-[95vw] overflow-x-auto bg-[#1a1510]/95 backdrop-blur-xl border border-stone-700/70 shadow-2xl text-white select-none'
                  : `absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center ${
                      isCompactRail ? 'gap-1.5 p-2 rounded-2xl' : 'gap-2.5 p-3 rounded-3xl'
                    } bg-[#1a1510]/95 backdrop-blur-xl border border-stone-700/70 shadow-2xl text-white select-none transition-all max-h-[calc(100%-1.5rem)] overflow-y-auto`
              }
            >
              {/* Tool Modes Group */}
              <div className={`flex ${isBottomDock ? 'flex-row' : 'flex-col'} gap-1 p-1 rounded-xl bg-black/30 border border-white/5 shrink-0`}>
                <button
                  onClick={() => {
                    setToolMode('pin');
                    setPendingCoords(null);
                    setSelectedPinId(null);
                  }}
                  className={`relative group ${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    toolMode === 'pin'
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Pushpin Tool [P]"
                >
                  <MapPin className={iconSize} />
                </button>

                <button
                  onClick={() => {
                    setToolMode('box');
                    setPendingCoords(null);
                    setSelectedPinId(null);
                  }}
                  className={`relative group ${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    toolMode === 'box'
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Box Annotation [B]"
                >
                  <Square className={iconSize} />
                </button>

                <button
                  onClick={() => {
                    setToolMode('freehand');
                    setPendingCoords(null);
                    setSelectedPinId(null);
                  }}
                  className={`relative group ${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    toolMode === 'freehand'
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Freehand Draw [F]"
                >
                  <Pencil className={iconSize} />
                </button>

                <button
                  onClick={() => {
                    setToolMode('pan');
                    setPendingCoords(null);
                  }}
                  className={`relative group ${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    toolMode === 'pan'
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                  title="Pan / Move Canvas [H]"
                >
                  <Hand className={iconSize} />
                </button>
              </div>

              <div className={isBottomDock ? 'w-px h-7 bg-stone-700/60 shrink-0' : 'w-8 h-px bg-stone-700/60 my-0.5 shrink-0'} />

              {/* Zoom Controls */}
              <div className={`flex ${isBottomDock ? 'flex-row' : 'flex-col'} items-center gap-1 shrink-0`}>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(2.5, parseFloat((z + 0.25).toFixed(2))))}
                  className={`${btnSize} flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer`}
                  title="Zoom In"
                >
                  <ZoomIn className={iconSize} />
                </button>

                <button
                  onClick={() => {
                    setZoomLevel(1);
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  className={`${isCompactRail ? 'w-9 h-7 text-[10px]' : 'w-11 h-8 text-[11px]'} rounded-lg font-mono font-bold text-amber-400 hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0`}
                  title="Reset Zoom (100%)"
                >
                  {Math.round(zoomLevel * 100)}%
                </button>

                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.5, parseFloat((z - 0.25).toFixed(2))))}
                  className={`${btnSize} flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer`}
                  title="Zoom Out"
                >
                  <ZoomOut className={iconSize} />
                </button>
              </div>

              <div className={isBottomDock ? 'w-px h-7 bg-stone-700/60 shrink-0' : 'w-8 h-px bg-stone-700/60 my-0.5 shrink-0'} />

              {/* Canvas View Toggles */}
              <div className={`flex ${isBottomDock ? 'flex-row' : 'flex-col'} gap-1 p-1 rounded-xl bg-black/20 border border-white/5 shrink-0`}>
                <button
                  onClick={() => setShowRulers(!showRulers)}
                  className={`${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    showRulers
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50 shadow-xs'
                      : 'text-stone-400 hover:text-white hover:bg-white/10'
                  }`}
                  title="Toggle Metric Rulers [R]"
                >
                  <Ruler className={iconSize} />
                </button>

                <button
                  onClick={() => setShowGridLines(!showGridLines)}
                  className={`${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    showGridLines
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50 shadow-xs'
                      : 'text-stone-400 hover:text-white hover:bg-white/10'
                  }`}
                  title="Toggle Sizing Grid [G]"
                >
                  <Grid className={iconSize} />
                </button>

                <button
                  onClick={() => setShowPins(!showPins)}
                  className={`${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                    showPins
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 shadow-xs'
                      : 'text-stone-400 hover:text-white hover:bg-white/10'
                  }`}
                  title={showPins ? 'Hide Pins' : 'Show Pins'}
                >
                  {showPins ? <Eye className={iconSize} /> : <EyeOff className={iconSize} />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsOnionPanelOpen((prev) => !prev)}
                  className={`${btnSize} flex items-center justify-center transition-all cursor-pointer relative ${
                    isOnionMode && activeOnionAssets.length > 0
                      ? 'bg-[#f97316]/25 text-[#fb923c] border border-[#f97316]/60 shadow-xs'
                      : isOnionPanelOpen
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50'
                      : 'text-stone-400 hover:text-white hover:bg-white/10'
                  }`}
                  title="Onion Layering Versioning [O]"
                >
                  <Layers className={iconSize} />
                  {isOnionMode && activeOnionAssets.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#f97316] text-[9px] font-mono font-black text-white flex items-center justify-center tabular-nums">
                      {activeOnionAssets.length}
                    </span>
                  )}
                </button>

                {/* Watermark Popover Trigger */}
                <div className="relative">
                  <button
                    onClick={() => setIsWatermarkMenuOpen(!isWatermarkMenuOpen)}
                    className={`${btnSize} flex items-center justify-center transition-all cursor-pointer ${
                      showWatermark || isWatermarkMenuOpen
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50 shadow-xs'
                        : 'text-stone-400 hover:text-white hover:bg-white/10'
                    }`}
                    title="Watermark Settings"
                  >
                    <ShieldAlert className={iconSize} />
                  </button>

                  {isWatermarkMenuOpen && (
                    <div
                      className={`${
                        isBottomDock
                          ? 'fixed bottom-16 left-1/2 -translate-x-1/2 w-[min(18rem,calc(100vw-1.5rem))]'
                          : 'absolute left-12 bottom-0 w-72'
                      } p-4 rounded-2xl border shadow-2xl z-50 text-xs space-y-4 animate-in fade-in`}
                      style={{
                        backgroundColor: isDark ? '#18120c' : '#ffffff',
                        borderColor: isDark ? '#44403c' : '#d6d3d1',
                        color: isDark ? '#f7f2eb' : '#1c1917',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10">
                        <span className="font-heading font-bold text-xs text-amber-500">Watermark Settings</span>
                        <button
                          onClick={() => setIsWatermarkMenuOpen(false)}
                          className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-stone-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[11px]">Watermark Overlay</span>
                          <button
                            onClick={() => setShowWatermark(!showWatermark)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold cursor-pointer ${
                              showWatermark ? 'bg-amber-500 text-stone-950' : 'bg-stone-500/20 text-stone-400'
                            }`}
                          >
                            {showWatermark ? 'ON' : 'OFF'}
                          </button>
                        </div>

                        {showWatermark && (
                          <div className="space-y-3">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono opacity-80">
                                <span>Opacity</span>
                                <span>{Math.round(watermarkOpacity * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min="0.01"
                                max="0.40"
                                step="0.01"
                                value={watermarkOpacity}
                                onChange={(e) => setWatermarkOpacity(parseFloat(e.target.value))}
                                className="w-full accent-amber-500 cursor-pointer h-1.5"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <span className="text-[10px] font-mono uppercase tracking-wider opacity-70 block">Pattern</span>
                              <div className="grid grid-cols-2 gap-1.5">
                                {([
                                  { id: 'diagonal-grid', label: 'Diagonal Grid', pro: false },
                                  { id: 'crosshair-repeater', label: 'Crosshair', pro: true },
                                  { id: 'center-seal', label: 'Center Seal', pro: true },
                                  { id: 'micro-dot', label: 'Micro-Dot', pro: true },
                                ] as const).map((pat) => {
                                  const locked = pat.pro && !isProPlan;
                                  return (
                                    <button
                                      key={pat.id}
                                      type="button"
                                      onClick={() => {
                                        if (locked && onRequestUpgrade) {
                                          setIsWatermarkMenuOpen(false);
                                          onRequestUpgrade('Advanced watermark patterns (Crosshair, Center Seal, Micro-Dot) are available on Freelancer Pro and Studio & Agency plans.');
                                          return;
                                        }
                                        setCurrentWatermarkPattern(pat.id);
                                      }}
                                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-mono font-bold transition-colors cursor-pointer text-left truncate ${
                                        currentWatermarkPattern === pat.id
                                          ? 'border-[#f97316] bg-[#f97316]/15 text-[#f97316]'
                                          : isDark
                                          ? 'border-stone-700 text-stone-300 hover:border-stone-500'
                                          : 'border-stone-300 text-stone-700 hover:border-stone-400'
                                      }`}
                                    >
                                      {pat.label}{locked ? ' · Pro' : ''}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
        
        {/* The Central Canvas Review Stage */}
        <div 
          ref={containerRef}
          onContextMenu={(e) => {
            e.preventDefault();
          }}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageEnd}
          onTouchStart={handleStageTouchStart}
          onTouchMove={handleStageTouchMove}
          onTouchEnd={handleStageEnd}
          onWheel={handleWheel}
          style={{
            padding: `${dimensions.canvasPadding}px`,
            paddingBottom: isMobile ? `${dimensions.canvasPadding + 56}px` : `${dimensions.canvasPadding}px`,
          }}
          className={`flex-1 min-h-0 relative overflow-hidden flex items-center justify-center transition-colors wan-dot-grid-canvas-white ${
            toolMode === 'pan' || isSpacePressed
              ? isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : toolMode === 'pin'
              ? 'cursor-pointer'
              : 'cursor-default'
          }`}
        >
          {/* Floating Onion Layering Versioning Inspector Panel */}
          {isOnionPanelOpen && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className={`${
                isMobile
                  ? 'fixed inset-x-3 bottom-16 z-40 max-h-[62vh] overflow-y-auto'
                  : 'absolute top-3 right-3 z-40 w-80 max-h-[calc(100%-1.5rem)] overflow-y-auto'
              } rounded-2xl border shadow-2xl p-4 space-y-3.5 text-xs select-none animate-in fade-in duration-150 ${
                isDark
                  ? 'bg-[#16110c]/95 border-stone-700/80 text-[#f7f2eb] backdrop-blur-xl'
                  : 'bg-white/95 border-stone-200 text-[#1c1611] backdrop-blur-xl'
              }`}
            >
              {/* Panel Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-black/10 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#f97316]/15 text-[#f97316] flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-heading font-black text-xs leading-tight">Onion Layering</h4>
                    <p className="text-[10px] opacity-65 font-mono">Version Stack &amp; Diff Overlay</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={otherAssetVersions.length === 0}
                    onClick={toggleOnionMode}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-40 ${
                      isOnionMode && activeOnionAssets.length > 0
                        ? 'bg-[#f97316] text-white shadow-xs'
                        : isDark
                        ? 'bg-stone-800 text-stone-300 hover:text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    {isOnionMode && activeOnionAssets.length > 0 ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOnionPanelOpen(false)}
                    className="p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    title="Close Onion Panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {otherAssetVersions.length === 0 ? (
                <div className={`p-3.5 rounded-xl border border-dashed text-center space-y-2.5 ${
                  isDark ? 'border-stone-700 bg-black/20' : 'border-stone-300 bg-stone-50'
                }`}>
                  <p className="font-heading font-bold text-xs">Single Version Active</p>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    Upload a second revision to layer previous versions directly over the active canvas.
                  </p>
                  {currentRole === 'designer' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOnionPanelOpen(false);
                        onOpenUploadVersion();
                      }}
                      className="w-full py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Upload New Version</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Blend Mode Segmented Selector */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider opacity-75">
                      <span>Layer Blend Mode</span>
                      <span className="font-bold text-[#f97316]">
                        {onionBlendMode === 'normal' ? 'Ghost Skin' : onionBlendMode === 'difference' ? 'Pixel Diff' : 'Trace'}
                      </span>
                    </div>
                    <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl border ${
                      isDark ? 'bg-black/35 border-stone-800' : 'bg-stone-100 border-stone-200'
                    }`}>
                      {([
                        { id: 'normal', label: 'Ghost' },
                        { id: 'difference', label: 'Diff' },
                        { id: 'multiply', label: 'Trace' },
                      ] as const).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => {
                            setOnionBlendMode(mode.id);
                            if (!isOnionMode) toggleOnionMode();
                          }}
                          className={`py-1.5 rounded-lg text-[11px] font-heading font-bold transition-all cursor-pointer ${
                            onionBlendMode === mode.id
                              ? 'bg-[#f97316] text-white shadow-xs'
                              : isDark
                              ? 'text-stone-400 hover:text-white'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Opacity Sliders */}
                  <div className={`p-3 rounded-xl border space-y-2.5 ${
                    isDark ? 'bg-black/25 border-stone-800' : 'bg-stone-50 border-stone-200'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="opacity-80">Onion Ghost Opacity</span>
                        <span className="font-bold text-[#f97316] tabular-nums">{Math.round(onionOpacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.08"
                        max="1"
                        step="0.02"
                        value={onionOpacity}
                        onChange={(e) => {
                          setOnionOpacity(parseFloat(e.target.value));
                          if (!isOnionMode) toggleOnionMode();
                        }}
                        className="w-full accent-[#f97316] cursor-pointer h-1.5"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="opacity-80">Active Top Opacity</span>
                        <span className="font-bold tabular-nums">{Math.round(activeLayerOpacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.15"
                        max="1"
                        step="0.05"
                        value={activeLayerOpacity}
                        onChange={(e) => setActiveLayerOpacity(parseFloat(e.target.value))}
                        className="w-full accent-stone-500 cursor-pointer h-1.5"
                      />
                    </div>

                    {/* Quick Presets & A/B Peek */}
                    <div className="flex items-center justify-between gap-1.5 pt-1">
                      {[0.25, 0.5, 0.75].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setOnionOpacity(preset);
                            if (!isOnionMode) toggleOnionMode();
                          }}
                          className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                            Math.abs(onionOpacity - preset) < 0.03
                              ? 'border-[#f97316] text-[#f97316] bg-[#f97316]/10'
                              : isDark
                              ? 'border-stone-800 text-stone-400 hover:text-white'
                              : 'border-stone-200 text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          {Math.round(preset * 100)}%
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setIsPeekingOnion((p) => !p)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                          isPeekingOnion
                            ? 'bg-amber-500 text-stone-950 border-amber-400'
                            : isDark
                            ? 'border-stone-700 text-stone-300 hover:bg-stone-800'
                            : 'border-stone-300 text-stone-700 hover:bg-stone-200'
                        }`}
                        title="Solo selected onion version at 100% for instant A/B check"
                      >
                        {isPeekingOnion ? 'Peeking' : 'A/B Peek'}
                      </button>
                    </div>
                  </div>

                  {/* Version Layer Stack */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider opacity-75">
                      <span>Version Stack ({projectAssets.length})</span>
                      <button
                        type="button"
                        onClick={() => setShowGhostPins((p) => !p)}
                        className={`text-[10px] font-bold cursor-pointer ${
                          showGhostPins ? 'text-amber-500' : 'opacity-60 hover:opacity-100'
                        }`}
                      >
                        {showGhostPins ? 'Ghost Pins: ON' : 'Ghost Pins: OFF'}
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                      {[...projectAssets]
                        .sort((a, b) => b.version_number - a.version_number)
                        .map((asset) => {
                          const isActive = asset.id === activeAsset?.id;
                          const isChecked = !isActive && isOnionMode && selectedOnionAssetIds.includes(asset.id);
                          return (
                            <div
                              key={asset.id}
                              onClick={() => {
                                if (!isActive) toggleOnionAsset(asset.id);
                              }}
                              className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                                isActive
                                  ? isDark
                                    ? 'bg-[#f97316]/12 border-[#f97316]/50'
                                    : 'bg-orange-50 border-[#f97316]/50'
                                  : isChecked
                                  ? isDark
                                    ? 'bg-amber-500/10 border-amber-500/40 cursor-pointer'
                                    : 'bg-amber-50 border-amber-400/50 cursor-pointer'
                                  : isDark
                                  ? 'bg-black/20 border-stone-800 hover:border-stone-700 cursor-pointer'
                                  : 'bg-white border-stone-200 hover:border-stone-300 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {isActive ? (
                                  <span className="w-4 h-4 rounded-md bg-[#f97316] text-white flex items-center justify-center shrink-0">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </span>
                                ) : (
                                  <span
                                    className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      isChecked
                                        ? 'bg-amber-500 border-amber-500 text-stone-950'
                                        : isDark
                                        ? 'border-stone-600'
                                        : 'border-stone-300'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                                  </span>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-bold text-[11px] tabular-nums">
                                      {asset.version_label}
                                    </span>
                                    {isActive && (
                                      <span className="text-[9px] font-mono uppercase font-black text-[#f97316]">
                                        Active
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] opacity-70 truncate max-w-[140px]">
                                    {asset.file_name}
                                  </p>
                                </div>
                              </div>

                              {!isActive && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onActivateAsset(asset.id);
                                  }}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 cursor-pointer transition-colors ${
                                    isDark
                                      ? 'bg-stone-800 hover:bg-[#f97316] text-stone-300 hover:text-white'
                                      : 'bg-stone-100 hover:bg-[#f97316] text-stone-700 hover:text-white'
                                  }`}
                                  title={`Switch active canvas to ${asset.version_label}`}
                                >
                                  Set Active
                                </button>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Footer Action to Side-by-Side Diff Modal */}
                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-black/10 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOnionPanelOpen(false);
                        onOpenCompareModal();
                      }}
                      className={`flex-1 py-1.5 px-2.5 rounded-xl border text-[11px] font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isDark
                          ? 'border-stone-700 hover:border-[#f97316] text-stone-200 hover:text-[#f97316]'
                          : 'border-stone-200 hover:border-[#f97316] text-stone-700 hover:text-[#f97316]'
                      }`}
                    >
                      <Columns className="w-3.5 h-3.5" />
                      <span>Side-by-Side Diff</span>
                    </button>

                    {isOnionMode && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsOnionMode(false);
                          setIsPeekingOnion(false);
                        }}
                        className="py-1.5 px-2.5 rounded-xl text-[11px] font-mono font-bold text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Active Onion Mode Status Chip (Non-blocking, top-left of canvas) */}
          {isOnionMode && activeOnionAssets.length > 0 && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setIsOnionPanelOpen(true);
              }}
              className={`absolute top-3 left-3 lg:left-20 z-20 px-3 py-1.5 rounded-xl border shadow-lg text-[11px] font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
                isDark
                  ? 'bg-[#1a1510]/90 border-[#f97316]/50 text-[#fb923c] backdrop-blur-md'
                  : 'bg-white/90 border-[#f97316]/50 text-[#c2410c] backdrop-blur-md'
              }`}
              title="Click to adjust Onion Layering settings"
            >
              <Layers className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
              <span className="tabular-nums">
                Onion: {activeOnionAssets.map((a) => a.version_label).join(' + ')} ({Math.round((isPeekingOnion ? 1 : onionOpacity) * 100)}% &bull;{' '}
                {onionBlendMode === 'normal' ? 'Ghost' : onionBlendMode === 'difference' ? 'Diff' : 'Trace'})
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOnionMode(false);
                  setIsPeekingOnion(false);
                }}
                className="p-0.5 rounded hover:bg-black/15 dark:hover:bg-white/15 cursor-pointer"
                title="Turn off Onion Layering"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          
          {/* Zoom / Pan Stage Container - Moveable Artwork */}
          <div
            className="relative transition-transform duration-75 select-none my-auto mx-auto"
            style={{
              transform: `scale(${zoomLevel}) translate(${panOffset.x / zoomLevel}px, ${panOffset.y / zoomLevel}px)`,
              transformOrigin: 'center center',
            }}
          >
            
            {/* Asset Frame & Ruler Anchor */}
            <div className="relative shadow-2xl rounded-2xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#120d08]">
              
              {/* 1. Sizing Grid & Pixel Metric Rulers */}
              <CanvasRuler
                width={assetWidth}
                height={assetHeight}
                showRulers={showRulers}
                showGridLines={showGridLines}
                theme={theme}
                cursorPos={cursorPos}
              />

              {/* 2. The Main Rendered Image Asset (Calibrated to Detected Screen Dimensions) */}
              {!activeAsset || !activeAsset.preview_url || imageLoadError ? (
                <div
                  style={{
                    width: isMobile ? 'min(90vw, 420px)' : 'min(76vw, 760px)',
                    height: isMobile ? '280px' : '440px',
                  }}
                  className={`rounded-2xl flex flex-col items-center justify-center p-6 text-center gap-3 ${
                    isDark ? 'bg-[#120d08] text-stone-300' : 'bg-stone-50 text-stone-700'
                  }`}
                >
                  <AlertCircle className="w-8 h-8 text-[#f97316]" />
                  <div className="space-y-1">
                    <p className="font-heading font-bold text-sm">
                      {!activeAsset ? 'No deliverable asset uploaded yet' : 'Unable to decode asset preview'}
                    </p>
                    <p className="text-xs opacity-70 max-w-sm">
                      {!activeAsset
                        ? 'Upload your initial design draft to start attaching coordinate pushpins.'
                        : `${activeAsset.file_name} could not be rendered in browser preview.`}
                    </p>
                  </div>
                  {imageLoadError ? (
                    <button
                      type="button"
                      onClick={() => setImageLoadError(false)}
                      className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry Render</span>
                    </button>
                  ) : currentRole === 'designer' ? (
                    <button
                      type="button"
                      onClick={onOpenUploadVersion}
                      className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Upload First Asset</span>
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="relative">
                  <img
                    ref={imageRef}
                    src={activeAsset.preview_url}
                    alt={activeAsset.file_name || 'Proof asset'}
                    draggable={false}
                    onLoad={(e) => {
                      setImageLoadError(false);
                      const el = e.currentTarget;
                      if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                        setNaturalSize({ width: el.naturalWidth, height: el.naturalHeight });
                      }
                    }}
                    onError={() => setImageLoadError(true)}
                    style={{
                      maxHeight: dimensions.canvasMaxHeight,
                      maxWidth: dimensions.canvasMaxWidth,
                      opacity:
                        isOnionMode && activeOnionAssets.length > 0
                          ? isPeekingOnion
                            ? 0.12
                            : activeLayerOpacity
                          : 1,
                    }}
                    className="w-auto h-auto object-contain pointer-events-none rounded-2xl block transition-opacity duration-150"
                  />

                  {/* Onion Layering Translucent Version Overlays */}
                  {isOnionMode &&
                    activeOnionAssets.map((onionAsset, layerIdx) => (
                      <img
                        key={onionAsset.id}
                        src={onionAsset.preview_url}
                        alt={`Onion layer ${onionAsset.version_label}`}
                        draggable={false}
                        style={{
                          opacity: isPeekingOnion ? 1 : onionOpacity,
                          mixBlendMode: onionBlendMode,
                          zIndex: 4 + layerIdx,
                        }}
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none rounded-2xl transition-opacity duration-150"
                      />
                    ))}
                </div>
              )}

              {/* 3. Subtle Watermark Overlay */}
              {showWatermark && (
                <div
                  className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden select-none rounded-2xl transition-opacity z-10"
                  style={{ opacity: watermarkOpacity }}
                >
                  {currentWatermarkPattern === 'diagonal-grid' && (
                    <div className="w-[160%] h-[160%] flex flex-col justify-around rotate-[-22deg] select-none pointer-events-none">
                      {[0, 1, 2, 3, 4, 5].map((row) => (
                        <div key={row} className="whitespace-nowrap font-heading text-sm sm:text-lg tracking-widest uppercase text-rose-500 font-black opacity-90 flex justify-around gap-8">
                          <span>{currentWatermarkText || `CANVRLAB REVIEW DRAFT • ${project.client_name}`}</span>
                          <span>•</span>
                          <span>{currentWatermarkText || `CANVRLAB REVIEW DRAFT • ${project.client_name}`}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {currentWatermarkPattern === 'crosshair-repeater' && (
                    <div className="w-full h-full grid grid-cols-3 grid-rows-3 p-6 gap-4 select-none pointer-events-none">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <div key={i} className="flex flex-col items-center justify-center border border-dashed border-rose-500/40 rounded-xl p-2 text-rose-500">
                          <span className="text-base font-black font-mono">+</span>
                          <span className="text-[9px] font-heading font-black tracking-wider uppercase text-center mt-1">
                            {currentWatermarkText || 'CANVRLAB PROOF'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {currentWatermarkPattern === 'center-seal' && (
                    <div className="p-8 rounded-full border-4 border-dashed border-rose-500 text-rose-500 flex flex-col items-center justify-center text-center shadow-2xl rotate-[-12deg]">
                      <div className="text-xl sm:text-2xl font-black font-heading tracking-widest uppercase">
                        PROOFING REVIEW
                      </div>
                      <div className="text-xs font-mono font-bold tracking-wider mt-1 text-rose-400">
                        {currentWatermarkText || `CONFIDENTIAL • ${project.client_name}`}
                      </div>
                      <div className="w-24 h-0.5 bg-rose-500 my-2" />
                      <div className="text-[10px] font-mono tracking-widest uppercase">
                        REVIEW DRAFT ONLY
                      </div>
                    </div>
                  )}

                  {currentWatermarkPattern === 'micro-dot' && (
                    <div className="w-full h-full flex flex-wrap items-center justify-between p-4 gap-6 select-none opacity-80">
                      {[...Array(24)].map((_, i) => (
                        <div key={i} className="text-[9px] font-mono font-bold text-rose-500 uppercase tracking-tighter">
                          &#8226; {currentWatermarkText || 'CANVRLAB PROOF'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4. Box Drawing In-Progress Preview */}
              {isDrawing && toolMode === 'box' && currentBox && (
                <div
                  className="absolute border-2 border-amber-500 bg-amber-500/20 rounded pointer-events-none"
                  style={{
                    left: `${currentBox.x}%`,
                    top: `${currentBox.y}%`,
                    width: `${currentBox.w}%`,
                    height: `${currentBox.h}%`,
                  }}
                />
              )}

              {/* 5. Freehand Markup Stroke In-Progress Preview */}
              {isDrawing && toolMode === 'freehand' && freehandPoints.length > 1 && (
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                  <path
                    d={freehandPoints.reduce((acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`), '')}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="0.8"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              {/* 5b. Onion Layer Ghost Pins (from stacked comparison versions) */}
              {showPins && showGhostPins && isOnionMode && activeOnionAssets.length > 0 && (
                <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 18 }}>
                  {activeOnionAssets.flatMap((onionAsset) =>
                    (onionAsset.annotations || []).map((ghostPin) => (
                      <div
                        key={`ghost_${onionAsset.id}_${ghostPin.id}`}
                        style={{
                          left: `${ghostPin.coord_x}%`,
                          top: `${ghostPin.coord_y}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 opacity-65"
                      >
                        <div className="px-1.5 py-0.5 rounded-full border border-dashed border-sky-400 bg-sky-950/85 text-sky-200 text-[9px] font-mono font-bold whitespace-nowrap shadow-sm">
                          {onionAsset.version_label} #{ghostPin.pin_number}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 6. Spatial Annotations Layer */}
              {showPins && (
                <div className="absolute inset-0 pointer-events-auto">
                  {allAnnotations.map((pin) => {
                    const isSelected = selectedPinId === pin.id;
                    const isResolved = pin.is_resolved;

                    return (
                      <React.Fragment key={pin.id}>
                        {/* Box overlay */}
                        {pin.markup_type === 'box' && pin.box_width && pin.box_height && (
                          <div
                            data-pin="true"
                            data-pin-id={pin.id}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectPin(pin.id);
                            }}
                            className={`absolute border-2 rounded transition-all cursor-pointer ${
                              isSelected
                                ? 'border-amber-400 bg-amber-400/20 shadow-lg'
                                : isResolved
                                ? 'border-emerald-500/40 bg-emerald-500/10'
                                : 'border-rose-500 bg-rose-500/15 hover:bg-rose-500/25'
                            }`}
                            style={{
                              left: `${pin.coord_x}%`,
                              top: `${pin.coord_y}%`,
                              width: `${pin.box_width}%`,
                              height: `${pin.box_height}%`,
                            }}
                          />
                        )}

                        {/* Freehand overlay */}
                        {pin.markup_type === 'freehand' && pin.freehand_path && (
                          <svg 
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="absolute inset-0 w-full h-full pointer-events-none"
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                          >
                            <path
                              d={pin.freehand_path}
                              fill="none"
                              stroke={isResolved ? '#10b981' : isSelected ? '#f59e0b' : '#ef4444'}
                              strokeWidth={isSelected ? '1.2' : '0.8'}
                              vectorEffect="non-scaling-stroke"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="pointer-events-auto cursor-pointer"
                              data-pin="true"
                              data-pin-id={pin.id}
                              onMouseDown={(e) => e.stopPropagation()}
                              onTouchStart={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectPin(pin.id);
                              }}
                            />
                          </svg>
                        )}

                        {/* Authentic 3D Pushpin Marker anchored firmly at (coord_x, coord_y) */}
                        <div
                          data-pin="true"
                          data-pin-id={pin.id}
                          className="absolute pointer-events-auto cursor-pointer"
                          style={{
                            left: `${pin.coord_x}%`,
                            top: `${pin.coord_y}%`,
                            zIndex: isSelected ? 50 : 25,
                          }}
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectPin(pin.id);
                          }}
                        >
                          <AuthenticPushPin
                            pinNumber={pin.pin_number}
                            status={pin.resolution_status}
                            isSelected={isSelected}
                            coordX={pin.coord_x}
                            coordY={pin.coord_y}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectPin(pin.id);
                            }}
                            title={`Pin #${pin.pin_number} • ${pin.created_by} • ${pin.comments[0]?.message || ''}`}
                          />
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* 7. Pending Pushpin Popover Creator - Moveable Revision Box with Cancel (✖) */}
              {pendingCoords && (
                <div
                  data-popover="true"
                  className="absolute pointer-events-auto"
                  style={{
                    left: `${pendingCoords.x}%`,
                    top: `${pendingCoords.y}%`,
                    zIndex: 60,
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                >
                  {/* Pushpin Needle Tip Fixed at Exact Point */}
                  <AuthenticPushPin
                    pinNumber={nextPinNumber}
                    status="unresolved"
                    isSelected={true}
                    coordX={pendingCoords.x}
                    coordY={pendingCoords.y}
                  />

                  {/* Moveable Revision Box (Bottom Sheet on Mobile, Coordinate-Anchored Popover on Desktop/Laptop) */}
                  <div
                    style={
                      isMobile
                        ? undefined
                        : { transform: `translate(${popoverOffset.x}px, ${popoverOffset.y}px)` }
                    }
                    className={`${
                      isMobile
                        ? 'fixed inset-x-3 bottom-20 z-[70] max-w-md mx-auto w-auto'
                        : `w-84 ${
                            pendingCoords.y > 65 ? '-translate-y-full -mt-16' : 'mt-4'
                          } ${
                            pendingCoords.x > 70
                              ? '-translate-x-3/4'
                              : pendingCoords.x < 30
                              ? '-translate-x-1/4'
                              : '-translate-x-1/2'
                          }`
                    } rounded-2xl border shadow-2xl p-4 transition-shadow ${
                      isDark
                        ? 'liquid-glass-card-dark border-white/15 text-[#f7f2eb]'
                        : 'liquid-glass-card border-stone-200/80 text-[#1c1611]'
                    }`}
                  >
                    {/* Header: Revision Title & Cancel ✖️ (Movable by dragging header, no move icon) */}
                    <div 
                      onMouseDown={handlePopoverDragStart}
                      onTouchStart={handlePopoverDragStart}
                      className="flex items-center justify-between pb-2.5 border-b border-black/10 dark:border-white/10 mb-3 select-none cursor-grab active:cursor-grabbing"
                      title="Click & drag header to reposition window"
                    >
                      <div className="flex items-center gap-2 pointer-events-none">
                        <span className="font-heading text-xs font-black">
                          Revision #{nextPinNumber}
                        </span>
                        <span className="text-[10px] font-mono opacity-80 font-bold">
                          ({pendingCoords.x}%, {pendingCoords.y}%)
                        </span>
                      </div>

                      <div 
                        className="flex items-center gap-1.5" 
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                      >
                        {/* Cancel ✖️ Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setPendingCoords(null);
                            setPendingText('');
                            setPopoverOffset({ x: 0, y: 0 });
                          }}
                          className="text-stone-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/15 transition-colors cursor-pointer"
                          title="Cancel & Close"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <form 
                      onSubmit={handleCreateAnnotationSubmit} 
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      className="space-y-3"
                    >
                      <div>
                        <textarea
                          autoFocus
                          rows={3}
                          value={pendingText}
                          onChange={(e) => setPendingText(e.target.value)}
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          placeholder="Describe specific revision needed on this exact coordinate point..."
                          className={`w-full rounded-xl p-2.5 text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] select-text ${
                            isDark
                              ? 'bg-[#0f0c08]/80 border-stone-800 text-stone-100 placeholder-[#a89584]'
                              : 'bg-white/80 border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                          }`}
                        />
                      </div>

                      {/* Category & Priority */}
                      <div className="flex items-center gap-2">
                        <select
                          value={pendingCategory}
                          onChange={(e) => setPendingCategory(e.target.value as PinCategory)}
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          className={`flex-1 rounded-lg p-1.5 text-[11px] font-bold border ${
                            isDark ? 'bg-[#0f0c08]/90 border-stone-800 text-stone-200' : 'bg-white/90 border-stone-200 text-stone-800'
                          }`}
                        >
                          <option value="visual">Artwork</option>
                          <option value="copy">Typography / Copy</option>
                          <option value="layout">Layout / Clearspace</option>
                          <option value="color">Color / Swatch</option>
                        </select>

                        <select
                          value={pendingPriority}
                          onChange={(e) => setPendingPriority(e.target.value as PinPriority)}
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          className={`flex-1 rounded-lg p-1.5 text-[11px] font-bold border ${
                            isDark ? 'bg-[#0f0c08]/90 border-stone-800 text-stone-200' : 'bg-white/90 border-stone-200 text-stone-800'
                          }`}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingCoords(null);
                            setPopoverOffset({ x: 0, y: 0 });
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold opacity-75 hover:opacity-100 flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="submit"
                          disabled={!pendingText.trim()}
                          className="px-4 py-1.5 rounded-xl text-xs font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs disabled:opacity-50 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Add Revision</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* 8. Selected Pushpin Detail & Comment Bubble - Floating directly at pin coordinates */}
              {selectedPin && !pendingCoords && (
                <div
                  data-pin-bubble="true"
                  className="absolute pointer-events-auto"
                  style={{
                    left: `${selectedPin.coord_x}%`,
                    top: `${selectedPin.coord_y}%`,
                    zIndex: 65,
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                >
                  <div
                    style={
                      isMobile
                        ? undefined
                        : { transform: `translate(${detailPopoverOffset.x}px, ${detailPopoverOffset.y}px)` }
                    }
                    className={`${
                      isMobile
                        ? 'fixed inset-x-3 bottom-20 z-[70] max-w-md mx-auto w-auto'
                        : `w-80 sm:w-92 ${
                            selectedPin.coord_y > 60 ? '-translate-y-full -mt-14' : 'mt-4'
                          } ${
                            selectedPin.coord_x > 70
                              ? '-translate-x-3/4'
                              : selectedPin.coord_x < 30
                              ? '-translate-x-1/4'
                              : '-translate-x-1/2'
                          }`
                    } rounded-2xl border shadow-2xl p-4 transition-all animate-in fade-in zoom-in-95 duration-150 ${
                      isDark
                        ? 'liquid-glass-card-dark border-white/15 text-[#f7f2eb]'
                        : 'liquid-glass-card border-stone-200/80 text-[#1c1611]'
                    }`}
                  >
                    {/* Header: Click & drag header to reposition window (No move icon) */}
                    <div 
                      onMouseDown={handleDetailPopoverDragStart}
                      onTouchStart={handleDetailPopoverDragStart}
                      className="flex items-center justify-between pb-2.5 border-b border-black/10 dark:border-white/10 mb-2.5 select-none cursor-grab active:cursor-grabbing"
                      title="Click & drag header to reposition window"
                    >
                      <div className="flex items-center gap-2 pointer-events-none">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-heading font-black text-white shadow-xs ${
                            selectedPin.resolution_status === 'resolved'
                              ? 'bg-emerald-600'
                              : selectedPin.resolution_status === 'in_progress'
                              ? 'bg-orange-600'
                              : 'bg-rose-600'
                          }`}
                        >
                          #{selectedPin.pin_number}
                        </span>
                        <div className="leading-tight">
                          <span className="font-heading text-xs font-bold block truncate max-w-[130px]">
                            {selectedPin.created_by}
                          </span>
                          <span className="text-[10px] font-mono opacity-80 font-bold">
                            ({selectedPin.coord_x}%, {selectedPin.coord_y}%)
                          </span>
                        </div>
                      </div>

                      <div 
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setIsSidebarOpen(true)}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold text-[#f97316] bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 cursor-pointer flex items-center gap-1"
                          title="View full thread in drawer"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Drawer</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeletePin(selectedPin.id);
                            setSelectedPinId(null);
                          }}
                          className="text-stone-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/15 transition-colors cursor-pointer"
                          title="Delete Pushpin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedPinId(null)}
                          className="text-stone-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/15 transition-colors cursor-pointer"
                          title="Close detail bubble"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Quick Status Toggle */}
                    <div className="flex items-center justify-between gap-1 pb-2 mb-2 border-b border-black/5 dark:border-white/5 text-[11px]">
                      <span className="font-heading font-bold opacity-75 text-[10px] uppercase tracking-wider">
                        Status:
                      </span>
                      <div className="flex items-center gap-2">
                        {(['unresolved', 'in_progress', 'resolved'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdateAnnotationStatus(selectedPin.id, st)}
                            className={`py-0.5 px-1.5 text-[10px] font-heading font-bold transition-all cursor-pointer flex items-center gap-1 ${
                              selectedPin.resolution_status === st
                                ? st === 'resolved'
                                  ? 'text-emerald-500 font-extrabold'
                                  : st === 'in_progress'
                                  ? 'text-orange-500 font-extrabold'
                                  : 'text-rose-500 font-extrabold'
                                : 'opacity-60 hover:opacity-100 text-stone-400 hover:text-stone-200'
                            }`}
                          >
                            {st === 'resolved' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            <span>{st === 'unresolved' ? 'Open' : st === 'in_progress' ? 'Fixing' : 'Resolved'}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Note / Comments content */}
                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1 text-xs mb-3">
                      {/* Initial note */}
                      {selectedPin.comments[0] && (
                        <div className={`p-2.5 rounded-xl border ${
                          isDark ? 'bg-black/40 border-stone-800' : 'bg-white/80 border-stone-200'
                        }`}>
                          <p className="font-medium leading-relaxed select-text">
                            {selectedPin.comments[0].message}
                          </p>
                          <span className="text-[9px] font-mono opacity-50 block mt-1">
                            {new Date(selectedPin.comments[0].created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      )}

                      {/* Replies */}
                      {selectedPin.comments.slice(1).map((reply) => (
                        <div
                          key={reply.id}
                          className={`p-2 rounded-xl border text-xs ml-2 ${
                            isDark ? 'bg-white/5 border-stone-800' : 'bg-stone-50 border-stone-200'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold opacity-75 mb-0.5">
                            <span>{reply.author_name}</span>
                            <span className="font-mono text-[9px] font-normal opacity-60">
                              {new Date(reply.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="font-medium leading-relaxed select-text">{reply.message}</p>
                        </div>
                      ))}
                    </div>

                    {/* Quick Inline Reply Input */}
                    <form 
                      onSubmit={handleInlineBubbleReply} 
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 pt-1 border-t border-black/5 dark:border-white/5"
                    >
                      <input
                        type="text"
                        value={inlineBubbleReplyText}
                        onChange={(e) => setInlineBubbleReplyText(e.target.value)}
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        placeholder="Add a comment..."
                        className={`flex-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] select-text ${
                          isDark
                            ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                            : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={!inlineBubbleReplyText.trim()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        className="px-3 py-1.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-40 text-white font-heading font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Reply</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* 7. Interactive Direct-Manipulation Edge & Corner Re-Scalability Handles */}
              {/* Left Edge Handle */}
              <div
                onMouseDown={(e) => handleResizeStart(e, 'left')}
                onTouchStart={(e) => handleResizeStart(e, 'left')}
                className="absolute top-0 -left-2.5 w-5 h-full cursor-ew-resize flex items-center justify-center group z-30 select-none"
                title="Drag side edge to scale artwork size"
              >
                <div className="w-1.5 h-12 rounded-full bg-stone-400/40 group-hover:bg-[#f97316] group-hover:h-20 transition-all shadow-sm" />
              </div>

              {/* Right Edge Handle */}
              <div
                onMouseDown={(e) => handleResizeStart(e, 'right')}
                onTouchStart={(e) => handleResizeStart(e, 'right')}
                className="absolute top-0 -right-2.5 w-5 h-full cursor-ew-resize flex items-center justify-center group z-30 select-none"
                title="Drag side edge to scale artwork size"
              >
                <div className="w-1.5 h-12 rounded-full bg-stone-400/40 group-hover:bg-[#f97316] group-hover:h-20 transition-all shadow-sm" />
              </div>

              {/* Top Edge Handle */}
              <div
                onMouseDown={(e) => handleResizeStart(e, 'top')}
                onTouchStart={(e) => handleResizeStart(e, 'top')}
                className="absolute -top-2.5 left-0 w-full h-5 cursor-ns-resize flex items-center justify-center group z-30 select-none"
                title="Drag top edge to scale artwork size"
              >
                <div className="h-1.5 w-12 rounded-full bg-stone-400/40 group-hover:bg-[#f97316] group-hover:w-20 transition-all shadow-sm" />
              </div>

              {/* Bottom Edge Handle */}
              <div
                onMouseDown={(e) => handleResizeStart(e, 'bottom')}
                onTouchStart={(e) => handleResizeStart(e, 'bottom')}
                className="absolute -bottom-2.5 left-0 w-full h-5 cursor-ns-resize flex items-center justify-center group z-30 select-none"
                title="Drag bottom edge to scale artwork size"
              >
                <div className="h-1.5 w-12 rounded-full bg-stone-400/40 group-hover:bg-[#f97316] group-hover:w-20 transition-all shadow-sm" />
              </div>

              {/* Corner Knobs */}
              <div
                onMouseDown={(e) => handleResizeStart(e, 'top-left')}
                onTouchStart={(e) => handleResizeStart(e, 'top-left')}
                className="absolute -top-2 -left-2 w-4 h-4 rounded-full border-2 border-white dark:border-[#3e3832] bg-[#f97316] hover:scale-125 active:scale-150 transition-transform shadow-md cursor-nwse-resize z-40"
                title="Drag corner to scale artwork proportionally"
              />
              <div
                onMouseDown={(e) => handleResizeStart(e, 'top-right')}
                onTouchStart={(e) => handleResizeStart(e, 'top-right')}
                className="absolute -top-2 -right-2 w-4 h-4 rounded-full border-2 border-white dark:border-[#3e3832] bg-[#f97316] hover:scale-125 active:scale-150 transition-transform shadow-md cursor-nesw-resize z-40"
                title="Drag corner to scale artwork proportionally"
              />
              <div
                onMouseDown={(e) => handleResizeStart(e, 'bottom-left')}
                onTouchStart={(e) => handleResizeStart(e, 'bottom-left')}
                className="absolute -bottom-2 -left-2 w-4 h-4 rounded-full border-2 border-white dark:border-[#3e3832] bg-[#f97316] hover:scale-125 active:scale-150 transition-transform shadow-md cursor-nesw-resize z-40"
                title="Drag corner to scale artwork proportionally"
              />
              <div
                onMouseDown={(e) => handleResizeStart(e, 'bottom-right')}
                onTouchStart={(e) => handleResizeStart(e, 'bottom-right')}
                className="absolute -bottom-2 -right-2 w-4 h-4 rounded-full border-2 border-white dark:border-[#3e3832] bg-[#f97316] hover:scale-125 active:scale-150 transition-transform shadow-md cursor-nwse-resize z-40"
                title="Drag corner to scale artwork proportionally"
              />

              {/* Live Scaling HUD Indicator when Resizing */}
              {resizingHandle && (
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-black/90 text-white border border-amber-400/50 shadow-2xl font-mono text-xs font-bold flex items-center gap-2 pointer-events-none z-50 animate-in fade-in">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>Scale: {Math.round(zoomLevel * 100)}%</span>
                  <span className="text-[10px] text-amber-300 capitalize opacity-80">({resizingHandle} edge)</span>
                </div>
              )}

            </div>

          </div>

          {/* Floating Instructions Bottom Pill (Desktop / Tablet, non-intrusive) */}
          <div className={`absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full border shadow-xl backdrop-blur-md text-xs font-semibold hidden md:flex items-center gap-2.5 pointer-events-none transition-colors z-10 max-w-[90vw] ${
            isDark
              ? 'bg-[#18120c]/90 border-white/10 text-stone-300'
              : 'bg-white/90 border-stone-200 text-stone-700'
          }`}>
            <span className="truncate">
              {toolMode === 'pin' && 'Click anywhere on the artwork to attach a revision marker.'}
              {toolMode === 'box' && 'Click & drag across artwork to highlight a rectangular revision zone.'}
              {toolMode === 'freehand' && 'Draw freehand markup strokes directly on canvas.'}
              {toolMode === 'pan' && 'Pan / Select mode. Click any marker to open & reply to comments, or drag canvas to move.'}
            </span>
          </div>

        </div>

        {/* 4. Collapsible Feedback Drawer (Overlay Sheet on Mobile, Calibrated Side Panel on Tablet/Laptop/Desktop) */}
        {isSidebarOpen && (
          <div 
            data-pin-comment-thread="true"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            style={isMobile ? undefined : { width: `${dimensions.sidebarWidth}px` }}
            className={`${
              isMobile
                ? 'fixed inset-0 z-50 w-full'
                : 'border-l shrink-0 z-30'
            } flex flex-col shadow-2xl transition-all ${
              isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-white border-stone-200'
            }`}
          >
            
            {/* Drawer Header */}
            <div className="p-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#f97316]" />
                <h3 className="font-heading text-sm font-black">
                  Revisions ({allAnnotations.length})
                </h3>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="p-1.5 rounded-lg opacity-75 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Tabs - Clean Text & Icons Without Colored Boxes */}
            <div className="px-4 py-2 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
              <button
                onClick={() => setPinFilter('all')}
                className={`py-1.5 px-2 text-xs font-heading font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                  pinFilter === 'all'
                    ? 'text-[#f97316] border-[#f97316]'
                    : 'text-stone-400 hover:text-stone-200 border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All ({allAnnotations.length})</span>
              </button>

              <button
                onClick={() => setPinFilter('unresolved')}
                className={`py-1.5 px-2 text-xs font-heading font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                  pinFilter === 'unresolved'
                    ? 'text-rose-500 border-rose-500'
                    : 'text-stone-400 hover:text-stone-200 border-transparent opacity-75 hover:opacity-100'
                }`}
                title="Filter open revisions"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                <span>({allAnnotations.filter((a) => !a.is_resolved).length})</span>
              </button>

              <button
                onClick={() => setPinFilter('resolved')}
                className={`py-1.5 px-2 text-xs font-heading font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
                  pinFilter === 'resolved'
                    ? 'text-emerald-500 border-emerald-500'
                    : 'text-stone-400 hover:text-stone-200 border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Done ({allAnnotations.filter((a) => a.is_resolved).length})</span>
              </button>
            </div>

            {/* Content: Selected Pin Thread or Full Pins List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {selectedPin ? (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <button
                      onClick={() => {
                        setSelectedPinId(null);
                        setEditModePinId(null);
                      }}
                      className="text-xs font-bold text-[#f97316] flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to all revisions</span>
                    </button>
                    <button
                      onClick={() => {
                        setEditModePinId(editModePinId === selectedPin.id ? null : selectedPin.id);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#f97316]/20 border border-[#f97316]/40 text-[#f97316] hover:bg-[#f97316] hover:text-white transition-all text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{editModePinId === selectedPin.id ? 'Viewing Thread' : 'Edit Revision'}</span>
                    </button>
                  </div>
                  <PinCommentThread
                    pin={selectedPin}
                    currentUser={currentUser}
                    currentRole={currentRole}
                    defaultEditMode={editModePinId === selectedPin.id}
                    onClose={() => {
                      setSelectedPinId(null);
                      setEditModePinId(null);
                    }}
                    onUpdateStatus={(status) => onUpdateAnnotationStatus(selectedPin.id, status)}
                    onAddComment={(msg) => onAddComment(selectedPin.id, msg)}
                    onEditPin={(data) => {
                      if (onEditAnnotation && activeAsset) {
                        onEditAnnotation(activeAsset.id, selectedPin.id, data);
                      }
                      setEditModePinId(null);
                    }}
                    onDelete={() => {
                      onDeletePin(selectedPin.id);
                      setSelectedPinId(null);
                      setEditModePinId(null);
                    }}
                    theme={theme}
                  />
                </div>
              ) : filteredPins.length === 0 ? (
                <div className="text-center py-12 opacity-60">
                  <p className="font-heading font-bold text-xs">No revisions found</p>
                  <p className="text-[11px] mt-1">Click on the artwork to attach feedback.</p>
                </div>
              ) : (
                filteredPins.map((pin) => (
                  <div
                    key={pin.id}
                    onClick={() => {
                      setSelectedPinId(pin.id);
                      setEditModePinId(null);
                    }}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all group hover:scale-[1.01] ${
                      isDark ? 'liquid-glass-card-dark' : 'liquid-glass-card'
                    } ${
                      selectedPinId === pin.id ? 'border-[#f97316] ring-1 ring-[#f97316]/40' : 'border-stone-200/60 dark:border-stone-800'
                    }`}
                  >
                    {/* Header Row: Number Badge, Author, Status, Coordinates */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-heading font-black text-white shrink-0 shadow-xs ${
                          pin.is_resolved ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}>
                          #{pin.pin_number}
                        </span>
                        <span className="font-heading font-bold text-xs truncate max-w-[110px]">{pin.created_by}</span>
                        <span className={`text-[10px] font-mono font-bold shrink-0 flex items-center gap-1 ${
                          pin.is_resolved 
                            ? 'text-emerald-500'
                            : pin.resolution_status === 'in_progress'
                            ? 'text-orange-500'
                            : 'text-rose-500'
                        }`}>
                          {pin.is_resolved ? <CheckCircle2 className="w-3 h-3" /> : pin.resolution_status === 'in_progress' ? <Clock className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                          <span>{pin.is_resolved ? 'Resolved' : pin.resolution_status === 'in_progress' ? 'Fixing' : 'Open'}</span>
                        </span>
                      </div>

                      <span className="text-[10px] font-mono opacity-60 font-semibold shrink-0">
                        {pin.coord_x}%, {pin.coord_y}%
                      </span>
                    </div>

                    {/* Feedback Comment Message Preview */}
                    <p className="text-xs font-medium line-clamp-2 mb-2.5 opacity-90 leading-relaxed">
                      {pin.comments[0]?.message || 'No comment provided'}
                    </p>

                    {/* Optimized Action Bar with icons & labels properly arranged */}
                    <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5 text-[10px]">
                      <div className="flex items-center gap-1 text-stone-400">
                        <MessageSquare className="w-3 h-3 text-[#f97316]" />
                        <span className="font-mono font-semibold">{pin.comments.length} {pin.comments.length === 1 ? 'comment' : 'comments'}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPinId(pin.id);
                            setEditModePinId(pin.id);
                          }}
                          className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-white transition-all font-heading font-bold flex items-center gap-1 border border-amber-400/20 shadow-2xs cursor-pointer"
                          title="Edit this revision request"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePin(pin.id);
                            if (selectedPinId === pin.id) setSelectedPinId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-all font-heading font-bold flex items-center gap-1 border border-rose-500/20 cursor-pointer"
                          title="Delete this revision"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {currentRole === 'client' && !isApproved && (
              <div className="p-3.5 border-t border-black/10 dark:border-white/10 shrink-0 space-y-2">
                <button
                  type="button"
                  onClick={handleOpenSaveCorrections}
                  disabled={isSavingCorrections}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    Save &amp; Send All Corrections ({unresolvedCount + (pendingCoords && pendingText.trim() ? 1 : 0)})
                  </span>
                </button>
                <p className="text-[10px] text-center opacity-65 font-mono">
                  Syncs all pushpins &amp; notes to the designer dashboard in real time
                </p>
              </div>
            )}

          </div>
        )}

      </div>

      {/* Asset Intelligence & Technical Metadata Extracted Modal */}
      {isInfoModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => setIsInfoModalOpen(false)}
        >
          <div 
            className={`w-full max-w-lg rounded-3xl border shadow-2xl p-6 space-y-5 transition-all animate-in zoom-in-95 ${
              isDark ? 'bg-[#140f0a] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div>
                  <h3 className="font-heading font-black text-sm">
                    Extracted Asset Technical Information
                  </h3>
                  <p className="text-[11px] opacity-70">
                    Metadata parsed from source vector master.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsInfoModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-stone-400 hover:text-white transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metadata Grid (Derived from real asset properties & natural dimensions) */}
            {(() => {
              const effW = naturalSize?.width || assetWidth;
              const effH = naturalSize?.height || assetHeight;
              const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
              const divisor = effW > 0 && effH > 0 ? gcd(effW, effH) : 1;
              const dpi = Number(activeAsset?.metadata?.dpi) || 72;
              const dataUrlMime = activeAsset?.preview_url?.startsWith('data:')
                ? activeAsset.preview_url.slice(5).split(';')[0]
                : '';
              const ext = (activeAsset?.file_name || '').split('.').pop()?.toLowerCase() || '';
              const inferredMime =
                dataUrlMime ||
                (ext === 'svg' ? 'image/svg+xml' :
                 ext === 'png' ? 'image/png' :
                 ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
                 ext === 'webp' ? 'image/webp' :
                 ext === 'pdf' ? 'application/pdf' :
                 activeAsset?.media_type === 'vector' ? 'image/svg+xml' : 'image/png');
              const isVector = inferredMime.includes('svg') || activeAsset?.media_type === 'vector';
              const approxKb = activeAsset?.metadata?.file_size_bytes
                ? `${Math.max(1, Math.round(activeAsset.metadata.file_size_bytes / 1024))} KB`
                : activeAsset?.metadata?.file_size_formatted || '—';

              return (
                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#1c150e] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-[#f97316]">Pixel Dimensions</div>
                    <div className="font-bold text-sm mt-0.5">{effW} × {effH} px</div>
                    <div className="text-[10px] opacity-60 mt-0.5">{((effW * effH) / 1000000).toFixed(2)} Megapixels</div>
                  </div>

                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#1c150e] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-[#f97316]">File Format &amp; MIME</div>
                    <div className="font-bold text-sm mt-0.5">{activeAsset?.metadata?.format || ext.toUpperCase() || 'PNG'}</div>
                    <div className="text-[10px] opacity-60 mt-0.5 truncate">{inferredMime}</div>
                  </div>

                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#1c150e] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-[#f97316]">Print Spec &amp; DPI</div>
                    <div className="font-bold text-sm mt-0.5">{dpi} DPI</div>
                    <div className="text-[10px] opacity-60 mt-0.5">{(effW / dpi).toFixed(1)} × {(effH / dpi).toFixed(1)} in</div>
                  </div>

                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#1c150e] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-[#f97316]">Color Profile</div>
                    <div className="font-bold text-sm mt-0.5">{activeAsset?.metadata?.color_profile || 'sRGB'}</div>
                    <div className="text-[10px] opacity-60 mt-0.5">Size: {approxKb}</div>
                  </div>

                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#1c150e] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-[#f97316]">Aspect Ratio</div>
                    <div className="font-bold text-sm mt-0.5">
                      {Math.round(effW / divisor)}:{Math.round(effH / divisor)}
                    </div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      {effW === effH ? 'Square' : effW > effH ? 'Landscape' : 'Portrait'}
                    </div>
                  </div>

                  <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#1c150e] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                    <div className="text-[10px] uppercase font-bold text-[#f97316]">Asset Rendering</div>
                    <div className="font-bold text-sm mt-0.5">{isVector ? 'Vector Paths' : 'Raster Pixels'}</div>
                    <div className="text-[10px] opacity-60 mt-0.5">
                      {isVector ? 'Resolution-Independent' : `${activeAsset?.version_label || 'v1.0'} Stored`}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Live Computed Checksum & Vault Hash */}
            <div className={`p-3.5 rounded-xl border space-y-1 text-xs font-mono ${
              isDark ? 'bg-[#100c08] border-stone-800' : 'bg-stone-100 border-stone-200'
            }`}>
              <div className="text-[10px] uppercase font-bold opacity-75">SHA-256 Live Asset Verification Digest</div>
              <div className="text-[10px] text-amber-500 font-bold break-all select-all">
                {computedSha256}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] font-mono opacity-70">
                Active Asset: <strong>{activeAsset?.file_name || 'None'}</strong>
              </span>
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#f97316] text-white font-heading font-bold text-xs hover:bg-[#ea580c] transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close Inspector</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Project Team Members & Real-time Presence Modal */}
      {isTeamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 select-none">
          <div 
            className={`w-full max-w-xl rounded-3xl border shadow-2xl flex flex-col overflow-hidden max-h-[88vh] ${
              isDark ? 'bg-[#140f0a] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between bg-[#3e3832] text-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#f97316] text-white flex items-center justify-center shadow-md">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading font-black text-base text-white">Project Team &amp; Presence</h3>
                  </div>
                  <p className="text-[11px] font-mono text-stone-300">
                    Workspace Collaborators &amp; Access Controls
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsTeamModalOpen(false)}
                className="p-2 rounded-xl hover:bg-white/10 text-stone-300 hover:text-white transition-colors cursor-pointer"
                title="Close Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Active Team List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-heading font-black">
                  <span>
                    TEAM MEMBERS ({teamMembersList.length})
                  </span>
                  <span className="text-[10px] font-mono opacity-65">
                    {teamMembersList.length === 0 ? 'None added' : `${teamMembersList.length} added`}
                  </span>
                </div>

                {teamMembersList.length === 0 ? (
                  <div
                    className={`p-5 rounded-2xl border border-dashed text-center space-y-1.5 ${
                      isDark ? 'bg-[#18130e] border-stone-800 text-stone-400' : 'bg-stone-50 border-stone-300 text-stone-500'
                    }`}
                  >
                    <Users className="w-5 h-5 mx-auto opacity-60" />
                    <p className="font-heading font-bold text-xs">No team members added yet</p>
                    <p className="text-[11px]">
                      {onAddTeamMember
                        ? 'Add collaborators below whenever you want to include team members on this project.'
                        : 'No extra team members have been added to this project.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {teamMembersList.map((member: any) => {
                      const isOnline =
                        member.status === 'online' ||
                        onlineUsers.some((u: any) => u.email === member.email || u.name === member.name);
                      return (
                        <div
                          key={member.id || member.email}
                          className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                            isDark ? 'bg-[#18130e] border-stone-800' : 'bg-stone-50 border-stone-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-[#f97316] text-white flex items-center justify-center font-heading font-black text-sm shadow-xs shrink-0">
                              {member.name ? String(member.name).charAt(0).toUpperCase() : 'M'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-heading font-bold text-xs truncate">{member.name}</span>
                                <span className="text-[10px] font-mono font-bold uppercase text-[#f97316]">
                                  {String(member.role || 'collaborator').replace('_', ' ')}
                                </span>
                              </div>
                              <p className="text-[11px] opacity-70 truncate font-mono">{member.email}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <span
                                className={`text-[10px] font-mono font-bold block ${
                                  isOnline ? 'text-emerald-500' : 'text-stone-400'
                                }`}
                              >
                                {isOnline ? 'Online' : 'Offline'}
                              </span>
                            </div>
                            {onRemoveTeamMember && member.id && (
                              <button
                                type="button"
                                onClick={() => onRemoveTeamMember(project.id, member.id)}
                                className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                                title={`Remove ${member.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add New Team Member Form */}
              {onAddTeamMember && (
                <div
                  className={`p-4 rounded-2xl border space-y-3 ${
                    isDark ? 'bg-[#18130e] border-stone-800' : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-heading font-black text-xs text-[#f97316]">
                    <UserPlus className="w-4 h-4" />
                    <span>Add Team Member</span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newMemberName.trim() || !newMemberEmail.trim()) return;
                      onAddTeamMember(project.id, {
                        name: newMemberName.trim(),
                        email: newMemberEmail.trim(),
                        role: newMemberRole,
                      });
                      setNewMemberName('');
                      setNewMemberEmail('');
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] font-mono font-bold uppercase opacity-70 block mb-1">Full Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Jaga Kelvin"
                          value={newMemberName}
                          onChange={(e) => setNewMemberName(e.target.value)}
                          required
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                            isDark ? 'bg-[#0f0c08] border-stone-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-mono font-bold uppercase opacity-70 block mb-1">Email Address</label>
                        <input
                          type="email"
                          placeholder="jaga@faustinastudio.ng"
                          value={newMemberEmail}
                          onChange={(e) => setNewMemberEmail(e.target.value)}
                          required
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                            isDark ? 'bg-[#0f0c08] border-stone-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="w-full sm:w-1/2">
                        <label className="text-[10px] font-mono font-bold uppercase opacity-70 block mb-1">Team Role</label>
                        <select
                          value={newMemberRole}
                          onChange={(e: any) => setNewMemberRole(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                            isDark ? 'bg-[#0f0c08] border-stone-800 text-white' : 'bg-white border-stone-300 text-stone-900'
                          }`}
                        >
                          <option value="collaborator">Collaborator</option>
                          <option value="lead_designer">Lead Designer</option>
                          <option value="art_director">Art Director</option>
                          <option value="copywriter">Copywriter</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 self-end"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add Member</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between bg-black/5 dark:bg-black/20 text-xs">
              <span className="text-[11px] font-mono opacity-70">
                CanvrLab Multi-User Engine • Real-time Sync
              </span>
              <button
                onClick={() => setIsTeamModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#3e3832] text-white font-heading font-bold text-xs hover:bg-[#4e4740] transition-all cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save & Send All Client Corrections Modal */}
      {isSaveCorrectionsOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150 select-none"
          onClick={() => !isSavingCorrections && setIsSaveCorrectionsOpen(false)}
        >
          <div
            className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden ${
              isDark ? 'bg-[#140f0a] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between bg-[#2e2924] text-white">
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4 text-[#f97316]" />
                <div>
                  <h3 className="font-heading font-black text-sm text-white">
                    Save &amp; Send Corrections
                  </h3>
                  <p className="text-[11px] font-mono text-stone-300">
                    Sync review notes directly to {project.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSavingCorrections}
                onClick={() => setIsSaveCorrectionsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-stone-300 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSaveCorrections} className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3 font-mono">
                <span className="opacity-75">Active correction markers</span>
                <span className="font-bold text-[#f97316]">
                  {unresolvedCount + (pendingCoords && pendingText.trim() ? 1 : 0)} open ({allAnnotations.length + (pendingCoords && pendingText.trim() ? 1 : 0)} total)
                </span>
              </div>

              {pendingCoords && pendingText.trim() && (
                <div className="flex items-center gap-2 text-[11px] text-amber-500 font-medium">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Your open draft note on the canvas will also be saved and sent.</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-75 block">
                  Overall Correction Summary (Optional)
                </label>
                <textarea
                  rows={3}
                  value={correctionSummaryNote}
                  onChange={(e) => setCorrectionSummaryNote(e.target.value)}
                  placeholder="Summarize the key changes needed or add final instructions for the designer..."
                  className={`w-full rounded-2xl p-3 text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] select-text ${
                    isDark
                      ? 'bg-[#0b0907] border-stone-800 text-stone-100 placeholder-stone-500'
                      : 'bg-stone-50 border-stone-200 text-stone-900 placeholder-stone-400'
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSavingCorrections}
                  onClick={() => setIsSaveCorrectionsOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold opacity-75 hover:opacity-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCorrections}
                  className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingCorrections ? 'Syncing...' : 'Save & Send to Designer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
