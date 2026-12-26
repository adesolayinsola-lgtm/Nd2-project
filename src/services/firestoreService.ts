/**
 * @file src/services/firestoreService.ts
 * @description Schema-strict Cloud Firestore persistence layer for CanvrLab.
 * Enforces every structural bound and validation constraint declared in
 * `firebase-blueprint.json` and `firestore.rules`.
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
  runTransaction,
  Timestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../lib/firebase';
import {
  User,
  Role,
  Project,
  Asset,
  Annotation,
  Comment,
  EscrowTransaction,
  ApprovalStage,
  PinCategory,
  PinPriority,
  MarkupType,
  ResolutionStatus,
  MediaType,
  TechnicalMetadata,
  PlanTier,
  BillingCycle,
  PlanStatus,
  ProjectTeamMember,
} from '../server/types';
import { INITIAL_DATA } from '../shared/seedData';

const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const inFlightEnsureProfile = new Map<string, Promise<User>>();

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  const raw = `${prefix}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
  return raw.slice(0, 64);
}

function safeStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : '';
  return (s || fallback).slice(0, maxLen);
}

function safeEmail(val: unknown, fallback = 'client@canvrlab.com'): string {
  const s = safeStr(val, 200, fallback).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? s : fallback;
}

function safeNum(val: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function tsToIso(val: any): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function makeTxHash(): string {
  let out = '0x';
  const chars = '0123456789abcdef';
  for (let i = 0; i < 40; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeGuestToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let tok = 'cl_';
  for (let i = 0; i < 20; i++) {
    tok += chars[Math.floor(Math.random() * chars.length)];
  }
  return tok;
}

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required. Please sign in with Google to save changes to Firebase.');
  }
  return uid;
}

/**
 * Compresses oversized data URLs client-side so asset previews fit comfortably
 * under Firestore's 1MB document limit (and our 750,000-char blueprint rule).
 */
async function ensureFirestoreSafePreviewUrl(rawUrl: string): Promise<string> {
  if (!rawUrl) {
    throw new Error('Asset preview URL is required.');
  }
  if (!rawUrl.startsWith('data:image/') || rawUrl.length <= 650000) {
    if (rawUrl.length > 740000) {
      throw new Error('Image is too large for Firestore (max ~740KB encoded). Please use a smaller image.');
    }
    return rawUrl;
  }

  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to compress image for Firestore storage.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        for (const q of [0.8, 0.65, 0.5, 0.35]) {
          const compressed = canvas.toDataURL('image/jpeg', q);
          if (compressed.length <= 680000) {
            resolve(compressed);
            return;
          }
        }
        reject(new Error('Compressed image still exceeds Firestore size limit. Please upload a smaller image.'));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Unable to process uploaded image.'));
    img.src = rawUrl;
  });
}

function compactMetadata(meta?: Partial<TechnicalMetadata>, mediaType: MediaType = 'raster'): Record<string, any> {
  return {
    width: safeNum(meta?.dimensions?.width, 1, 20000, 1200),
    height: safeNum(meta?.dimensions?.height, 1, 20000, 800),
    colorProfile: safeStr(meta?.color_profile, 60, 'sRGB'),
    format: safeStr(meta?.format, 32, mediaType === 'vector' ? 'SVG' : 'PNG'),
    fileSizeBytes: safeNum(meta?.file_size_bytes, 0, 500000000, 512000),
    fileSizeFormatted: safeStr(meta?.file_size_formatted, 32, '500 KB'),
    orientation: meta?.orientation || 'landscape',
    dpi: safeNum(meta?.dpi, 72, 1200, 300),
    tags: Array.isArray(meta?.tags) ? meta!.tags.slice(0, 10).map((t) => safeStr(t, 40)).filter(Boolean) : ['Design'],
  };
}

function mapDocToUser(id: string, data: Record<string, any>): User {
  return {
    id,
    name: data.name || 'Studio User',
    email: data.email || '',
    role: data.role === 'client' ? 'client' : 'designer',
    company: data.company || undefined,
    avatar_url: data.avatarUrl || undefined,
    bio: data.bio || undefined,
    headline: data.headline || undefined,
    portfolio_statement: data.portfolioStatement || undefined,
    portfolio_layout: data.portfolioLayout || 'grid',
    portfolio_project_ids: Array.isArray(data.portfolioProjectIds) ? data.portfolioProjectIds : undefined,
    auth_provider: data.authProvider === 'google' ? 'google' : 'email',
    plan_tier: (['starter', 'pro', 'agency'].includes(data.planTier) ? data.planTier : 'starter') as PlanTier,
    billing_cycle: (data.billingCycle === 'annual' ? 'annual' : 'monthly') as BillingCycle,
    plan_status: (['active', 'trialing', 'past_due', 'canceled'].includes(data.planStatus) ? data.planStatus : 'active') as PlanStatus,
    subscription_ref: data.subscriptionRef || undefined,
    plan_updated_at: data.planUpdatedAt ? tsToIso(data.planUpdatedAt) : undefined,
    created_at: tsToIso(data.createdAt),
    last_login_at: tsToIso(data.updatedAt),
  };
}

function mapSubcollectionsToProject(
  projectId: string,
  pData: Record<string, any>,
  assetsDocs: Array<{ id: string; data: Record<string, any> }>,
  annDocs: Array<{ id: string; data: Record<string, any> }>,
  commentDocs: Array<{ id: string; data: Record<string, any> }>,
  txDocs: Array<{ id: string; data: Record<string, any> }>
): Project {
  const commentsByAnn = new Map<string, Comment[]>();
  for (const c of commentDocs) {
    const annId = String(c.data.annotationId || '');
    const list = commentsByAnn.get(annId) || [];
    list.push({
      id: c.id,
      annotation_id: annId,
      author_name: c.data.authorName || 'Reviewer',
      is_client: Boolean(c.data.isClient),
      message: c.data.message || '',
      created_at: tsToIso(c.data.createdAt),
    });
    commentsByAnn.set(annId, list);
  }

  const annsByAsset = new Map<string, Annotation[]>();
  for (const a of annDocs) {
    const assetId = String(a.data.assetId || '');
    const list = annsByAsset.get(assetId) || [];
    const comments = (commentsByAnn.get(a.id) || []).sort((x, y) =>
      x.created_at.localeCompare(y.created_at)
    );
    list.push({
      id: a.id,
      asset_id: assetId,
      pin_number: Number(a.data.pinNumber) || 1,
      markup_type: (a.data.markupType as MarkupType) || 'pin',
      coord_x: Number(a.data.coordX) || 0,
      coord_y: Number(a.data.coordY) || 0,
      box_width: a.data.boxWidth !== undefined ? Number(a.data.boxWidth) : undefined,
      box_height: a.data.boxHeight !== undefined ? Number(a.data.boxHeight) : undefined,
      freehand_path: a.data.freehandPath || undefined,
      category: (a.data.category as PinCategory) || 'visual',
      priority: (a.data.priority as PinPriority) || 'medium',
      resolution_status: (a.data.resolutionStatus as ResolutionStatus) || 'unresolved',
      is_resolved: Boolean(a.data.isResolved),
      created_by: a.data.createdBy || 'Reviewer',
      created_at: tsToIso(a.data.createdAt),
      resolved_by: a.data.resolvedBy || undefined,
      comments,
    });
    annsByAsset.set(assetId, list);
  }

  const assets: Asset[] = assetsDocs
    .map((as) => {
      const m = as.data.metadata || {};
      const anns = (annsByAsset.get(as.id) || []).sort((x, y) => x.pin_number - y.pin_number);
      return {
        id: as.id,
        project_id: projectId,
        file_name: as.data.fileName || 'Deliverable.png',
        media_type: (as.data.mediaType as MediaType) || 'raster',
        preview_url: as.data.previewUrl || '',
        master_vault_key: as.data.masterVaultKey || `vault://masters/${projectId}_${as.id}`,
        version_number: Number(as.data.versionNumber) || 1,
        version_label: as.data.versionLabel || 'v1.0',
        is_active: Boolean(as.data.isActive),
        changelog: as.data.changelog || undefined,
        uploaded_at: tsToIso(as.data.createdAt),
        metadata: {
          dimensions: { width: Number(m.width) || 1200, height: Number(m.height) || 800 },
          color_profile: m.colorProfile || 'sRGB',
          format: m.format || 'PNG',
          file_size_bytes: Number(m.fileSizeBytes) || 0,
          file_size_formatted: m.fileSizeFormatted || '500 KB',
          orientation: m.orientation || 'landscape',
          dpi: Number(m.dpi) || 300,
          tags: Array.isArray(m.tags) ? m.tags : ['Design'],
        },
        annotations: anns,
      };
    })
    .sort((a, b) => a.version_number - b.version_number);

  const transactions: EscrowTransaction[] = txDocs
    .map((t) => ({
      id: t.id,
      project_id: projectId,
      amount: Number(t.data.amount) || 0,
      currency: t.data.currency || 'NGN',
      status: (t.data.status as any) || 'pending',
      tx_hash: t.data.txHash || '',
      signature: t.data.signature || undefined,
      client_name: t.data.clientName || undefined,
      notes: t.data.notes || undefined,
      timestamp: tsToIso(t.data.createdAt),
    }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const teamMembers: ProjectTeamMember[] = Array.isArray(pData.teamMembers)
    ? pData.teamMembers.slice(0, 25).map((m: any) => ({
        id: safeStr(m?.id, 64, makeSafeId('tm')),
        name: safeStr(m?.name, 120, 'Collaborator'),
        email: safeEmail(m?.email, ''),
        role: (['owner', 'lead_designer', 'reviewer', 'client', 'collaborator', 'art_director', 'copywriter'].includes(m?.role)
          ? m.role
          : 'collaborator') as ProjectTeamMember['role'],
        status: m?.status === 'offline' || m?.status === 'idle' ? m.status : 'online',
        joined_at: safeStr(m?.joined_at || m?.joinedAt, 64, new Date().toISOString()),
        last_active_at: safeStr(m?.last_active_at || m?.lastActiveAt, 64, ''),
      }))
    : [];

  return {
    id: projectId,
    designer_id: pData.designerId || '',
    title: pData.title || 'Untitled Project',
    category: pData.category || 'Brand Identity',
    client_name: pData.clientName || 'Client',
    client_email: pData.clientEmail || '',
    client_company: pData.clientCompany || '',
    client_phone: pData.clientPhone || undefined,
    client_whatsapp: pData.clientWhatsapp || undefined,
    approval_stage: (pData.approvalStage as ApprovalStage) || 'awaiting_client_review',
    escrow_amount: Number(pData.escrowAmount) || 0,
    escrow_status: (pData.escrowStatus as any) || 'pending',
    guest_token: pData.guestToken || '',
    created_at: tsToIso(pData.createdAt),
    updated_at: tsToIso(pData.updatedAt),
    deadline: pData.deadline || undefined,
    brief: pData.brief || undefined,
    escrow_tx_hash: pData.escrowTxHash || undefined,
    assets,
    escrow_transactions: transactions,
    team_members: teamMembers,
    teamMembers,
  };
}

function isValidSharedToken(token: unknown): token is string {
  return typeof token === 'string' && token.length >= 16 && ID_PATTERN.test(token);
}

function mergeSharedReviewIntoProject(
  base: Project,
  sharedData: Record<string, any> | null | undefined
): Project {
  if (!sharedData) return base;

  const feedback: any[] = Array.isArray(sharedData.guestFeedback) ? sharedData.guestFeedback : [];
  const defaultReviewer = sharedData.clientName || base.client_name || 'Client Reviewer';

  const mergedAssets: Asset[] = (base.assets || []).map((asset) => {
    const baseAnns: Annotation[] = (asset.annotations || []).map((ann) => ({
      ...ann,
      comments: [...(ann.comments || [])],
    }));

    const guestPins = feedback.filter((item) => item?.kind === 'pin' && item.assetId === asset.id);
    for (const gp of guestPins) {
      if (baseAnns.some((x) => x.id === gp.id)) continue;
      baseAnns.push({
        id: String(gp.id),
        asset_id: asset.id,
        pin_number: baseAnns.length + 1,
        markup_type: (gp.markupType as MarkupType) || 'pin',
        coord_x: Number(gp.coordX) || 0,
        coord_y: Number(gp.coordY) || 0,
        box_width: gp.boxWidth !== undefined ? Number(gp.boxWidth) : undefined,
        box_height: gp.boxHeight !== undefined ? Number(gp.boxHeight) : undefined,
        freehand_path: gp.freehandPath || undefined,
        category: (gp.category as PinCategory) || 'visual',
        priority: (gp.priority as PinPriority) || 'medium',
        resolution_status: 'unresolved',
        is_resolved: false,
        created_by: gp.authorName || defaultReviewer,
        created_at: gp.createdAt || new Date().toISOString(),
        comments: [
          {
            id: `comm_${gp.id}`,
            annotation_id: String(gp.id),
            author_name: gp.authorName || defaultReviewer,
            is_client: true,
            message: String(gp.message || ''),
            created_at: gp.createdAt || new Date().toISOString(),
          },
        ],
      });
    }

    const guestComments = feedback.filter((item) => item?.kind === 'comment');
    for (const gc of guestComments) {
      const targetPin = baseAnns.find((x) => x.id === gc.annotationId);
      if (!targetPin) continue;
      if (targetPin.comments.some((c) => c.id === gc.id)) continue;
      targetPin.comments.push({
        id: String(gc.id),
        annotation_id: String(gc.annotationId),
        author_name: gc.authorName || defaultReviewer,
        is_client: true,
        message: String(gc.message || ''),
        created_at: gc.createdAt || new Date().toISOString(),
      });
    }

    return {
      ...asset,
      annotations: baseAnns,
    };
  });

  const sharedUpdatedIso = tsToIso(sharedData.updatedAt);
  const sharedMs = Date.parse(sharedUpdatedIso) || 0;
  const baseMs = Date.parse(base.updated_at || '') || 0;
  const sharedStage = sharedData.approvalStage as ApprovalStage | undefined;
  const shouldAdoptSharedStage =
    sharedStage === 'approved' ||
    (sharedStage === 'changes_requested' &&
      (base.approval_stage === 'awaiting_client_review' || sharedMs >= baseMs - 1000)) ||
    (sharedStage && ['awaiting_client_review', 'changes_requested', 'approved'].includes(sharedStage) && sharedMs > baseMs);

  const mergedEscrowStatus =
    sharedData.escrowStatus === 'released' ? 'released' : base.escrow_status;

  const hasReleasedTx = (base.escrow_transactions || []).some((tx) => tx.status === 'released');
  const mergedTransactions: EscrowTransaction[] =
    mergedEscrowStatus === 'released' && !hasReleasedTx
      ? [
          {
            id: `tx_shared_${base.id}`,
            project_id: base.id,
            amount: Number(sharedData.escrowAmount ?? base.escrow_amount) || 0,
            currency: 'NGN',
            status: 'released',
            tx_hash: sharedData.escrowTxHash || base.escrow_tx_hash || 'verified-client-signoff',
            signature: sharedData.clientSignature || sharedData.clientName || base.client_name,
            client_name: sharedData.clientName || base.client_name,
            notes: sharedData.clientNotes || 'Client sign-off submitted via guest review link.',
            timestamp: sharedUpdatedIso,
          },
          ...(base.escrow_transactions || []),
        ]
      : base.escrow_transactions || [];

  return {
    ...base,
    client_name: sharedData.clientName || base.client_name,
    client_company: sharedData.clientCompany ?? base.client_company,
    approval_stage: shouldAdoptSharedStage && sharedStage ? sharedStage : base.approval_stage,
    escrow_status: mergedEscrowStatus,
    client_notes: sharedData.clientNotes || base.client_notes,
    client_signature: sharedData.clientSignature || base.client_signature,
    updated_at: sharedMs > baseMs ? sharedUpdatedIso : base.updated_at,
    assets: mergedAssets,
    escrow_transactions: mergedTransactions,
  };
}

function reportSnapshotError(
  error: unknown,
  operationType: OperationType,
  path: string,
  onError?: (err: unknown) => void
) {
  try {
    handleFirestoreError(error, operationType, path);
  } catch (formatted) {
    onError?.(formatted);
  }
}

export const firestoreService = {
  // ---------------------------------------------------------------------------
  // USERS (Strictly Owner-Only PII Profile)
  // ---------------------------------------------------------------------------
  async getUserProfile(uid: string): Promise<User | null> {
    if (!uid || !ID_PATTERN.test(uid)) return null;
    const path = `users/${uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return null;
      return mapDocToUser(snap.id, snap.data());
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async ensureUserProfile(params: {
    uid: string;
    name: string;
    email: string;
    role?: Role;
    company?: string;
    avatarUrl?: string;
    authProvider: 'google' | 'email';
  }): Promise<User> {
    const uid = params.uid;
    const path = `users/${uid}`;

    const existingPromise = inFlightEnsureProfile.get(uid);
    if (existingPromise) {
      return existingPromise;
    }

    const work = (async (): Promise<User> => {
      let currentOp: OperationType = OperationType.GET;
      try {
        const ref = doc(db, 'users', uid);

        // Fast read first to avoid unnecessary write transactions for returning users
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          return mapDocToUser(existingSnap.id, existingSnap.data());
        }

        const cleanName = safeStr(params.name, 120, 'Studio User');
        const cleanEmail = safeEmail(params.email);
        const role: Role = params.role === 'client' ? 'client' : 'designer';
        const payload: Record<string, any> = {
          id: uid,
          name: cleanName,
          email: cleanEmail,
          role,
          authProvider: params.authProvider,
          company: safeStr(params.company, 160, role === 'designer' ? 'Creative Studio' : 'Client Organization'),
          avatarUrl: safeStr(params.avatarUrl, 2000, ''),
          portfolioLayout: 'grid',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        // Atomic create prevents race condition when onAuthStateChanged & signInWithPopup fire together
        currentOp = OperationType.CREATE;
        return await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          if (snap.exists()) {
            return mapDocToUser(snap.id, snap.data());
          }
          tx.set(ref, payload);
          return mapDocToUser(uid, {
            ...payload,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        });
      } catch (error) {
        handleFirestoreError(error, currentOp, path);
      } finally {
        inFlightEnsureProfile.delete(uid);
      }
    })();

    inFlightEnsureProfile.set(uid, work);
    return work;
  },

  async updateUserProfile(uid: string, updates: Partial<User>): Promise<User> {
    const activeUid = requireUid();
    if (activeUid !== uid) {
      throw new Error('You can only update your own profile.');
    }
    const path = `users/${uid}`;
    try {
      const ref = doc(db, 'users', uid);
      const safeUpdate: Record<string, any> = { updatedAt: serverTimestamp() };
      if (updates.name !== undefined) safeUpdate.name = safeStr(updates.name, 120, 'Studio User');
      if (updates.company !== undefined) safeUpdate.company = safeStr(updates.company, 160);
      if (updates.avatar_url !== undefined) safeUpdate.avatarUrl = safeStr(updates.avatar_url, 2000);
      if (updates.bio !== undefined) safeUpdate.bio = safeStr(updates.bio, 1000);
      if (updates.headline !== undefined) safeUpdate.headline = safeStr(updates.headline, 200);
      if (updates.portfolio_statement !== undefined) {
        safeUpdate.portfolioStatement = safeStr(updates.portfolio_statement, 1000);
      }
      if (
        updates.portfolio_layout &&
        ['grid', 'cards', 'minimal', 'featured'].includes(updates.portfolio_layout)
      ) {
        safeUpdate.portfolioLayout = updates.portfolio_layout;
      }
      if (Array.isArray(updates.portfolio_project_ids)) {
        safeUpdate.portfolioProjectIds = updates.portfolio_project_ids
          .map((x) => safeStr(x, 128))
          .filter(Boolean)
          .slice(0, 50);
      }

      await updateDoc(ref, safeUpdate);
      const snap = await getDoc(ref);
      return mapDocToUser(snap.id, snap.data() || {});
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateUserSubscription(
    uid: string,
    params: {
      planTier: PlanTier;
      billingCycle: BillingCycle;
      subscriptionRef?: string;
    }
  ): Promise<User> {
    const activeUid = requireUid();
    if (activeUid !== uid) {
      throw new Error('You can only update your own subscription.');
    }
    const path = `users/${uid}`;
    try {
      const ref = doc(db, 'users', uid);
      const subRef = params.subscriptionRef
        ? safeStr(params.subscriptionRef, 128)
        : `sub_${params.planTier}_${Date.now().toString(36)}`;
      await updateDoc(ref, {
        planTier: params.planTier,
        billingCycle: params.billingCycle,
        planStatus: 'active',
        subscriptionRef: subRef,
        planUpdatedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await this.logAuditEvent({
        actorName: auth.currentUser?.displayName || 'Workspace Owner',
        role: 'designer',
        eventType: 'subscription.update',
        description: `Plan switched to ${params.planTier.toUpperCase()} (${params.billingCycle}) — Ref: ${subRef}`,
      });
      const snap = await getDoc(ref);
      return mapDocToUser(snap.id, snap.data() || {});
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // AUDIT LOGS (Append-only, User-scoped)
  // ---------------------------------------------------------------------------
  async logAuditEvent(params: {
    actorName: string;
    role: Role;
    eventType: string;
    description: string;
  }): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const logId = makeSafeId('log');
    const path = `auditLogs/${logId}`;
    try {
      await setDoc(doc(db, 'auditLogs', logId), {
        id: logId,
        userId: uid,
        actorName: safeStr(params.actorName, 120, 'Studio User'),
        role: params.role === 'client' ? 'client' : 'designer',
        eventType: safeStr(params.eventType, 80, 'workspace.event'),
        description: safeStr(params.description, 500, 'Workspace action recorded.'),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking audit log write
    }
  },

  // ---------------------------------------------------------------------------
  // PROJECTS & SUBCOLLECTIONS
  // ---------------------------------------------------------------------------
  async getProjectById(projectId: string): Promise<Project | null> {
    const uid = requireUid();
    const path = `projects/${projectId}`;
    try {
      const pSnap = await getDoc(doc(db, 'projects', projectId));
      if (!pSnap.exists()) return null;

      const pData = pSnap.data();
      const guestToken = pData.guestToken;

      const [assetsSnap, annsSnap, commentsSnap, txSnap, sharedSnap] = await Promise.all([
        getDocs(query(collection(db, 'projects', projectId, 'assets'), where('designerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'projects', projectId, 'annotations'), where('designerId', '==', uid), limit(200))),
        getDocs(query(collection(db, 'projects', projectId, 'comments'), where('designerId', '==', uid), limit(500))),
        getDocs(query(collection(db, 'projects', projectId, 'transactions'), where('designerId', '==', uid), limit(50))),
        isValidSharedToken(guestToken)
          ? getDoc(doc(db, 'sharedReviews', guestToken)).catch(() => null)
          : Promise.resolve(null),
      ]);

      const base = mapSubcollectionsToProject(
        pSnap.id,
        pData,
        assetsSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
        annsSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
        commentsSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
        txSnap.docs.map((d) => ({ id: d.id, data: d.data() }))
      );

      if (sharedSnap && sharedSnap.exists()) {
        return mergeSharedReviewIntoProject(base, sharedSnap.data());
      }
      return base;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async listUserProjects(): Promise<Project[]> {
    const uid = requireUid();
    const path = 'projects';
    try {
      const snap = await getDocs(
        query(collection(db, 'projects'), where('designerId', '==', uid), limit(50))
      );
      const loaded = await Promise.all(
        snap.docs.map((d) => this.getProjectById(d.id))
      );
      return loaded
        .filter((p): p is Project => Boolean(p))
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createProject(data: {
    title: string;
    category?: string;
    client_name: string;
    client_email: string;
    client_company?: string;
    client_phone?: string;
    client_whatsapp?: string;
    escrow_amount?: number;
    deadline?: string;
    brief?: string;
    initial_file_url?: string;
    initial_file_name?: string;
    media_type?: MediaType;
    tags?: string[];
  }): Promise<Project> {
    const uid = requireUid();
    const projectId = makeSafeId('proj');
    const path = `projects/${projectId}`;
    const escrowAmount = safeNum(data.escrow_amount, 0, 1000000000, 0);
    const guestToken = makeGuestToken();
    const txHash = makeTxHash();

    try {
      const projectPayload: Record<string, any> = {
        id: projectId,
        designerId: uid,
        title: safeStr(data.title, 200, 'Untitled Proofing Project'),
        category: safeStr(data.category, 100, 'Brand Identity'),
        clientName: safeStr(data.client_name, 120, 'Client Reviewer'),
        clientEmail: safeEmail(data.client_email),
        clientCompany: safeStr(data.client_company, 160, 'Client Organization'),
        approvalStage: 'awaiting_client_review',
        escrowAmount,
        escrowStatus: escrowAmount > 0 ? 'funded' : 'pending',
        guestToken,
        assetCount: data.initial_file_url ? 1 : 0,
        pinCount: 0,
        resolvedPinCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (data.client_phone) projectPayload.clientPhone = safeStr(data.client_phone, 40);
      if (data.client_whatsapp) projectPayload.clientWhatsapp = safeStr(data.client_whatsapp, 40);
      if (data.deadline) projectPayload.deadline = safeStr(data.deadline, 64);
      if (data.brief) projectPayload.brief = safeStr(data.brief, 3000);
      if (escrowAmount > 0) projectPayload.escrowTxHash = txHash;

      await setDoc(doc(db, 'projects', projectId), projectPayload);

      if (data.initial_file_url) {
        const safePreview = await ensureFirestoreSafePreviewUrl(data.initial_file_url);
        const assetId = makeSafeId('asset');
        const mediaType: MediaType = data.media_type || 'raster';
        await setDoc(doc(db, 'projects', projectId, 'assets', assetId), {
          id: assetId,
          projectId,
          designerId: uid,
          fileName: safeStr(data.initial_file_name, 240, 'Deliverable_v1.0.png'),
          mediaType,
          previewUrl: safePreview,
          masterVaultKey: `vault://masters/${projectId}_v1`,
          versionNumber: 1.0,
          versionLabel: 'v1.0',
          isActive: true,
          changelog: 'Initial deliverable draft uploaded to Firebase Firestore.',
          metadata: compactMetadata({ tags: data.tags || ['v1.0'] }, mediaType),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (escrowAmount > 0) {
        const txId = makeSafeId('tx');
        await setDoc(doc(db, 'projects', projectId, 'transactions', txId), {
          id: txId,
          projectId,
          designerId: uid,
          amount: escrowAmount,
          currency: 'NGN',
          status: 'funded',
          txHash,
          clientName: safeStr(data.client_name, 120, 'Client'),
          notes: safeStr(`Milestone escrow locked: NGN ${escrowAmount.toLocaleString('en-NG')}`, 1000),
          createdAt: serverTimestamp(),
        });
      }

      await this.logAuditEvent({
        actorName: auth.currentUser?.displayName || 'Studio Creator',
        role: 'designer',
        eventType: 'project.create',
        description: `Created project "${projectPayload.title}" in Firestore.`,
      });

      const created = await this.getProjectById(projectId);
      if (!created) throw new Error('Created project could not be reloaded from Firestore.');
      return created;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateProjectDetails(
    projectId: string,
    updates: {
      title?: string;
      category?: string;
      client_name?: string;
      client_company?: string;
      client_email?: string;
      client_phone?: string;
      escrow_amount?: number;
    }
  ): Promise<Project> {
    requireUid();
    const path = `projects/${projectId}`;
    try {
      const ref = doc(db, 'projects', projectId);
      const payload: Record<string, any> = { updatedAt: serverTimestamp() };
      if (updates.title !== undefined) payload.title = safeStr(updates.title, 200);
      if (updates.category !== undefined) payload.category = safeStr(updates.category, 100);
      if (updates.client_name !== undefined) payload.clientName = safeStr(updates.client_name, 120);
      if (updates.client_company !== undefined) payload.clientCompany = safeStr(updates.client_company, 160);
      if (updates.client_email !== undefined) payload.clientEmail = safeEmail(updates.client_email);
      if (updates.client_phone !== undefined) payload.clientPhone = safeStr(updates.client_phone, 40);
      if (updates.escrow_amount !== undefined) {
        payload.escrowAmount = safeNum(updates.escrow_amount, 0, 1000000000, 0);
      }

      await updateDoc(ref, payload);
      const updated = await this.getProjectById(projectId);
      if (!updated) throw new Error('Project not found.');
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateProjectTeamMembers(
    projectId: string,
    members: Array<{
      id?: string;
      name: string;
      email: string;
      role: string;
      status?: string;
      joined_at?: string;
      last_active_at?: string;
    }>
  ): Promise<Project> {
    requireUid();
    const path = `projects/${projectId}`;
    try {
      const sanitized = (Array.isArray(members) ? members : [])
        .slice(0, 25)
        .filter((m) => typeof m?.name === 'string' && m.name.trim() && typeof m?.email === 'string' && m.email.trim())
        .map((m) => ({
          id: safeStr(m.id, 64, makeSafeId('tm')),
          name: safeStr(m.name, 120, 'Collaborator'),
          email: safeEmail(m.email, 'member@studio.workspace'),
          role: ['owner', 'lead_designer', 'reviewer', 'client', 'collaborator', 'art_director', 'copywriter'].includes(m.role)
            ? m.role
            : 'collaborator',
          status: m.status === 'offline' || m.status === 'idle' ? m.status : 'online',
          joinedAt: safeStr(m.joined_at, 64, new Date().toISOString()),
          lastActiveAt: safeStr(m.last_active_at, 64, 'Active now'),
        }));

      await updateDoc(doc(db, 'projects', projectId), {
        teamMembers: sanitized,
        updatedAt: serverTimestamp(),
      });

      const updated = await this.getProjectById(projectId);
      if (!updated) throw new Error('Project not found.');
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async updateApprovalStage(projectId: string, stage: ApprovalStage): Promise<Project> {
    requireUid();
    const path = `projects/${projectId}`;
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        approvalStage: stage,
        updatedAt: serverTimestamp(),
      });
      const updated = await this.getProjectById(projectId);
      if (!updated) throw new Error('Project not found.');
      await this.syncSharedReviewIfPublished({ ...updated, approval_stage: stage }).catch(() => {});
      return { ...updated, approval_stage: stage };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async addAssetVersion(
    projectId: string,
    payload: {
      file_url: string;
      file_name: string;
      changelog?: string;
      media_type?: MediaType;
    }
  ): Promise<{ asset: Asset; project: Project }> {
    const uid = requireUid();
    const path = `projects/${projectId}/assets`;
    try {
      const existingAssetsSnap = await getDocs(
        query(collection(db, 'projects', projectId, 'assets'), where('designerId', '==', uid), limit(50))
      );
      const maxVer = existingAssetsSnap.docs.reduce(
        (max, d) => Math.max(max, Number(d.data().versionNumber) || 0),
        0
      );
      const nextVer = maxVer + 1.0;
      const safePreview = await ensureFirestoreSafePreviewUrl(payload.file_url);
      const assetId = makeSafeId('asset');
      const mediaType: MediaType = payload.media_type || 'raster';

      const batch = writeBatch(db);
      for (const d of existingAssetsSnap.docs) {
        if (d.data().isActive) {
          batch.update(d.ref, { isActive: false, updatedAt: serverTimestamp() });
        }
      }
      batch.set(doc(db, 'projects', projectId, 'assets', assetId), {
        id: assetId,
        projectId,
        designerId: uid,
        fileName: safeStr(payload.file_name, 240, `Version_v${nextVer}.0.png`),
        mediaType,
        previewUrl: safePreview,
        masterVaultKey: `vault://masters/${projectId}_v${nextVer}`,
        versionNumber: nextVer,
        versionLabel: `v${nextVer}.0`,
        isActive: true,
        changelog: safeStr(payload.changelog, 1000, `Revision v${nextVer}.0`),
        metadata: compactMetadata({ tags: [`v${nextVer}.0`] }, mediaType),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'projects', projectId), {
        assetCount: existingAssetsSnap.size + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const updatedProject = await this.getProjectById(projectId);
      const asset = updatedProject?.assets.find((a) => a.id === assetId);
      if (!updatedProject || !asset) throw new Error('Failed to load newly uploaded version.');
      await this.syncSharedReviewIfPublished(updatedProject).catch(() => {});
      return { asset, project: updatedProject };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async setActiveAsset(projectId: string, assetId: string): Promise<Project> {
    const uid = requireUid();
    const path = `projects/${projectId}/assets`;
    try {
      const snap = await getDocs(
        query(collection(db, 'projects', projectId, 'assets'), where('designerId', '==', uid), limit(50))
      );
      const batch = writeBatch(db);
      for (const d of snap.docs) {
        const shouldBeActive = d.id === assetId;
        if (Boolean(d.data().isActive) !== shouldBeActive) {
          batch.update(d.ref, { isActive: shouldBeActive, updatedAt: serverTimestamp() });
        }
      }
      await batch.commit();
      const updated = await this.getProjectById(projectId);
      if (!updated) throw new Error('Project not found.');
      await this.syncSharedReviewIfPublished(updated).catch(() => {});
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async createAnnotation(
    projectId: string,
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
      is_client?: boolean;
    }
  ): Promise<{ annotation: Annotation; project: Project }> {
    const uid = requireUid();
    const path = `projects/${projectId}/annotations`;
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'projects', projectId, 'annotations'), where('designerId', '==', uid), limit(200))
      );
      const assetPins = existingSnap.docs.filter((d) => d.data().assetId === assetId);
      const nextPinNumber =
        assetPins.reduce((max, d) => Math.max(max, Number(d.data().pinNumber) || 0), 0) + 1;

      const annId = makeSafeId('ann');
      const commId = makeSafeId('comm');

      const annPayload: Record<string, any> = {
        id: annId,
        projectId,
        assetId,
        designerId: uid,
        pinNumber: nextPinNumber,
        markupType: data.markup_type || 'pin',
        coordX: safeNum(data.coord_x, 0, 100, 50),
        coordY: safeNum(data.coord_y, 0, 100, 50),
        category: data.category || 'visual',
        priority: data.priority || 'medium',
        resolutionStatus: 'unresolved',
        isResolved: false,
        createdBy: safeStr(data.created_by, 120, 'Reviewer'),
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (data.box_width !== undefined) annPayload.boxWidth = safeNum(data.box_width, 0, 100, 10);
      if (data.box_height !== undefined) annPayload.boxHeight = safeNum(data.box_height, 0, 100, 10);
      if (data.freehand_path) annPayload.freehandPath = safeStr(data.freehand_path, 10000);

      const batch = writeBatch(db);
      batch.set(doc(db, 'projects', projectId, 'annotations', annId), annPayload);
      batch.set(doc(db, 'projects', projectId, 'comments', commId), {
        id: commId,
        projectId,
        annotationId: annId,
        designerId: uid,
        authorName: safeStr(data.created_by, 120, 'Reviewer'),
        authorUid: uid,
        isClient: Boolean(data.is_client),
        message: safeStr(data.initial_message, 2000, 'Feedback note attached.'),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'projects', projectId), {
        pinCount: existingSnap.size + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const updatedProject = await this.getProjectById(projectId);
      const foundAnn = updatedProject?.assets
        .flatMap((a) => a.annotations)
        .find((a) => a.id === annId);
      if (!updatedProject || !foundAnn) throw new Error('Annotation could not be reloaded.');
      await this.syncSharedReviewIfPublished(updatedProject).catch(() => {});
      return { annotation: foundAnn, project: updatedProject };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async promoteGuestPinIfNeeded(projectId: string, annotationId: string): Promise<boolean> {
    const uid = requireUid();
    const existingAnn = await getDoc(doc(db, 'projects', projectId, 'annotations', annotationId));
    if (existingAnn.exists()) return true;

    const projSnap = await getDoc(doc(db, 'projects', projectId));
    if (!projSnap.exists()) return false;
    const guestToken = projSnap.data().guestToken;
    if (!isValidSharedToken(guestToken)) return false;

    const sharedSnap = await getDoc(doc(db, 'sharedReviews', guestToken));
    if (!sharedSnap.exists()) return false;
    const sData = sharedSnap.data();
    const feedback: any[] = Array.isArray(sData.guestFeedback) ? sData.guestFeedback : [];
    const gp = feedback.find((item) => item?.kind === 'pin' && item.id === annotationId);
    if (!gp) return false;

    const existingAnnsSnap = await getDocs(
      query(collection(db, 'projects', projectId, 'annotations'), where('designerId', '==', uid), limit(200))
    );
    const sameAssetCount = existingAnnsSnap.docs.filter((d) => d.data().assetId === gp.assetId).length;
    const nextPinNum = sameAssetCount + 1;

    const batch = writeBatch(db);
    const annPayload: Record<string, any> = {
      id: annotationId,
      projectId,
      assetId: gp.assetId,
      designerId: uid,
      pinNumber: nextPinNum,
      markupType: (gp.markupType as MarkupType) || 'pin',
      coordX: safeNum(gp.coordX, 0, 100, 50),
      coordY: safeNum(gp.coordY, 0, 100, 50),
      category: (gp.category as PinCategory) || 'visual',
      priority: (gp.priority as PinPriority) || 'medium',
      resolutionStatus: 'unresolved',
      isResolved: false,
      createdBy: safeStr(gp.authorName, 120, sData.clientName || 'Client Reviewer'),
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (gp.boxWidth !== undefined) annPayload.boxWidth = safeNum(gp.boxWidth, 0, 100, 10);
    if (gp.boxHeight !== undefined) annPayload.boxHeight = safeNum(gp.boxHeight, 0, 100, 10);
    if (gp.freehandPath) annPayload.freehandPath = safeStr(gp.freehandPath, 10000);
    batch.set(doc(db, 'projects', projectId, 'annotations', annotationId), annPayload);

    const initCommId = makeSafeId('comm');
    batch.set(doc(db, 'projects', projectId, 'comments', initCommId), {
      id: initCommId,
      projectId,
      annotationId,
      designerId: uid,
      authorName: safeStr(gp.authorName, 120, sData.clientName || 'Client Reviewer'),
      authorUid: uid,
      isClient: true,
      message: safeStr(gp.message, 2000, 'Client feedback attached.'),
      createdAt: serverTimestamp(),
    });

    const guestReplies = feedback.filter((item) => item?.kind === 'comment' && item.annotationId === annotationId);
    for (const gc of guestReplies) {
      const replyId = ID_PATTERN.test(String(gc.id || '')) ? String(gc.id) : makeSafeId('comm');
      batch.set(doc(db, 'projects', projectId, 'comments', replyId), {
        id: replyId,
        projectId,
        annotationId,
        designerId: uid,
        authorName: safeStr(gc.authorName, 120, sData.clientName || 'Client Reviewer'),
        authorUid: uid,
        isClient: true,
        message: safeStr(gc.message, 2000, 'Client note'),
        createdAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'projects', projectId), {
      pinCount: existingAnnsSnap.size + 1,
      updatedAt: serverTimestamp(),
    });

    const remainingFeedback = feedback.filter(
      (item) => !(item?.id === annotationId || (item?.kind === 'comment' && item.annotationId === annotationId))
    );
    batch.update(doc(db, 'sharedReviews', guestToken), {
      guestFeedback: remainingFeedback,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  },

  async updateAnnotationStatus(
    projectId: string,
    annotationId: string,
    status: ResolutionStatus,
    resolvedBy: string
  ): Promise<{ annotation: Annotation; project: Project }> {
    const path = `projects/${projectId}/annotations/${annotationId}`;
    try {
      await this.promoteGuestPinIfNeeded(projectId, annotationId);
      await updateDoc(doc(db, 'projects', projectId, 'annotations', annotationId), {
        resolutionStatus: status,
        isResolved: status === 'resolved',
        resolvedBy: safeStr(resolvedBy, 120, 'Reviewer'),
        updatedAt: serverTimestamp(),
      });
      const updatedProject = await this.getProjectById(projectId);
      const foundAnn = updatedProject?.assets
        .flatMap((a) => a.annotations)
        .find((a) => a.id === annotationId);
      if (!updatedProject || !foundAnn) throw new Error('Annotation not found.');
      await this.syncSharedReviewIfPublished(updatedProject).catch(() => {});
      return { annotation: foundAnn, project: updatedProject };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async editAnnotation(
    projectId: string,
    annotationId: string,
    data: {
      category?: PinCategory;
      priority?: PinPriority;
      coord_x?: number;
      coord_y?: number;
    }
  ): Promise<{ annotation: Annotation; project: Project }> {
    const path = `projects/${projectId}/annotations/${annotationId}`;
    try {
      await this.promoteGuestPinIfNeeded(projectId, annotationId);
      const payload: Record<string, any> = { updatedAt: serverTimestamp() };
      if (data.category !== undefined) payload.category = data.category;
      if (data.priority !== undefined) payload.priority = data.priority;
      if (data.coord_x !== undefined) payload.coordX = safeNum(data.coord_x, 0, 100, 50);
      if (data.coord_y !== undefined) payload.coordY = safeNum(data.coord_y, 0, 100, 50);

      await updateDoc(doc(db, 'projects', projectId, 'annotations', annotationId), payload);
      const updatedProject = await this.getProjectById(projectId);
      const foundAnn = updatedProject?.assets
        .flatMap((a) => a.annotations)
        .find((a) => a.id === annotationId);
      if (!updatedProject || !foundAnn) throw new Error('Annotation not found.');
      await this.syncSharedReviewIfPublished(updatedProject).catch(() => {});
      return { annotation: foundAnn, project: updatedProject };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async addComment(
    projectId: string,
    annotationId: string,
    data: { author_name: string; is_client: boolean; message: string }
  ): Promise<{ comment: Comment; project: Project }> {
    const uid = requireUid();
    const commId = makeSafeId('comm');
    const path = `projects/${projectId}/comments/${commId}`;
    try {
      await this.promoteGuestPinIfNeeded(projectId, annotationId);
      await setDoc(doc(db, 'projects', projectId, 'comments', commId), {
        id: commId,
        projectId,
        annotationId,
        designerId: uid,
        authorName: safeStr(data.author_name, 120, 'Reviewer'),
        authorUid: uid,
        isClient: Boolean(data.is_client),
        message: safeStr(data.message, 2000),
        createdAt: serverTimestamp(),
      });
      const updatedProject = await this.getProjectById(projectId);
      if (!updatedProject) throw new Error('Project not found.');
      const comment = updatedProject.assets
        .flatMap((a) => a.annotations)
        .flatMap((a) => a.comments)
        .find((c) => c.id === commId);
      if (!comment) throw new Error('Comment could not be reloaded.');
      await this.syncSharedReviewIfPublished(updatedProject).catch(() => {});
      return { comment, project: updatedProject };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteAnnotation(projectId: string, annotationId: string): Promise<Project> {
    const uid = requireUid();
    const path = `projects/${projectId}/annotations/${annotationId}`;
    try {
      const targetSnap = await getDoc(doc(db, 'projects', projectId, 'annotations', annotationId));
      const assetId = targetSnap.exists() ? targetSnap.data().assetId : null;

      if (targetSnap.exists()) {
        await deleteDoc(doc(db, 'projects', projectId, 'annotations', annotationId));
      } else {
        const projSnap = await getDoc(doc(db, 'projects', projectId));
        const guestToken = projSnap.exists() ? projSnap.data().guestToken : null;
        if (isValidSharedToken(guestToken)) {
          const sharedSnap = await getDoc(doc(db, 'sharedReviews', guestToken));
          if (sharedSnap.exists()) {
            const prevFeedback: any[] = Array.isArray(sharedSnap.data().guestFeedback)
              ? sharedSnap.data().guestFeedback
              : [];
            const nextFeedback = prevFeedback.filter(
              (item) => !(item?.id === annotationId || (item?.kind === 'comment' && item.annotationId === annotationId))
            );
            if (nextFeedback.length !== prevFeedback.length) {
              await updateDoc(doc(db, 'sharedReviews', guestToken), {
                guestFeedback: nextFeedback,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }
      }

      if (assetId) {
        const remainingSnap = await getDocs(
          query(collection(db, 'projects', projectId, 'annotations'), where('designerId', '==', uid), limit(200))
        );
        const sameAsset = remainingSnap.docs
          .filter((d) => d.data().assetId === assetId)
          .sort((a, b) => (Number(a.data().pinNumber) || 0) - (Number(b.data().pinNumber) || 0));
        const batch = writeBatch(db);
        sameAsset.forEach((d, idx) => {
          const desired = idx + 1;
          if (Number(d.data().pinNumber) !== desired) {
            batch.update(d.ref, { pinNumber: desired, updatedAt: serverTimestamp() });
          }
        });
        batch.update(doc(db, 'projects', projectId), {
          pinCount: remainingSnap.size,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      }

      const updated = await this.getProjectById(projectId);
      if (!updated) throw new Error('Project not found.');
      await this.syncSharedReviewIfPublished(updated).catch(() => {});
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async releaseEscrow(
    projectId: string,
    payload: { signature: string; notes?: string }
  ): Promise<{ project: Project; transaction: EscrowTransaction }> {
    const uid = requireUid();
    const path = `projects/${projectId}`;
    try {
      const projSnap = await getDoc(doc(db, 'projects', projectId));
      if (!projSnap.exists()) throw new Error('Project not found.');
      const pData = projSnap.data();
      const txId = makeSafeId('tx');
      const txHash = makeTxHash();
      const amount = safeNum(pData.escrowAmount, 0, 1000000000, 0);

      const batch = writeBatch(db);
      batch.set(doc(db, 'projects', projectId, 'transactions', txId), {
        id: txId,
        projectId,
        designerId: uid,
        amount,
        currency: 'NGN',
        status: 'released',
        txHash,
        signature: safeStr(payload.signature, 200),
        clientName: safeStr(pData.clientName, 120, 'Client'),
        notes: safeStr(payload.notes, 1000, `Approved & signed by ${payload.signature}`),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'projects', projectId), {
        approvalStage: 'approved',
        escrowStatus: 'released',
        escrowTxHash: txHash,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const updatedProject = await this.getProjectById(projectId);
      const tx = updatedProject?.escrow_transactions.find((t) => t.id === txId);
      if (!updatedProject || !tx) throw new Error('Failed to verify released escrow record.');
      await this.syncSharedReviewIfPublished(updatedProject).catch(() => {});
      return { project: updatedProject, transaction: tx };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async seedSampleProject(): Promise<Project[]> {
    const uid = requireUid();
    const sample = INITIAL_DATA.projects[0];
    if (!sample) return this.listUserProjects();

    await this.createProject({
      title: sample.title,
      category: sample.category,
      client_name: sample.client_name,
      client_email: sample.client_email,
      client_company: sample.client_company,
      escrow_amount: sample.escrow_amount,
      brief: sample.brief,
      initial_file_url: sample.assets?.[0]?.preview_url,
      initial_file_name: sample.assets?.[0]?.file_name,
      media_type: sample.assets?.[0]?.media_type || 'vector',
      tags: sample.assets?.[0]?.metadata?.tags || ['Sample'],
    });
    return this.listUserProjects();
  },

  async getUserMetrics(): Promise<{
    totalProjects: number;
    completedProjects: number;
    inReviewProjects: number;
    revenueSettled: number;
    escrowCustody: number;
    totalPins: number;
    resolvedPins: number;
    openPins: number;
    resolutionRate: number;
  }> {
    const projects = await this.listUserProjects();
    const allPins = projects.flatMap((p) => (p.assets || []).flatMap((a) => a.annotations || []));
    const totalPins = allPins.length;
    const resolvedPins = allPins.filter((a) => a.is_resolved).length;
    return {
      totalProjects: projects.length,
      completedProjects: projects.filter((p) => p.approval_stage === 'approved').length,
      inReviewProjects: projects.filter((p) => p.approval_stage === 'awaiting_client_review').length,
      revenueSettled: projects
        .filter((p) => p.approval_stage === 'approved')
        .reduce((sum, p) => sum + p.escrow_amount, 0),
      escrowCustody: projects
        .filter((p) => p.approval_stage === 'awaiting_client_review')
        .reduce((sum, p) => sum + p.escrow_amount, 0),
      totalPins,
      resolvedPins,
      openPins: totalPins - resolvedPins,
      resolutionRate: totalPins > 0 ? Math.round((resolvedPins / totalPins) * 100) : 100,
    };
  },

  // ---------------------------------------------------------------------------
  // SHARED REVIEWS (Capability-token Client Review Portal, zero-list)
  // ---------------------------------------------------------------------------
  async publishSharedReview(project: Project, designerName?: string): Promise<string> {
    const uid = requireUid();
    const token =
      project.guest_token && project.guest_token.length >= 16
        ? project.guest_token
        : makeGuestToken();
    const path = `sharedReviews/${token}`;

    try {
      const reviewRef = doc(db, 'sharedReviews', token);
      const existingSnap = await getDoc(reviewRef);
      const existingFeedback = existingSnap.exists() && Array.isArray(existingSnap.data().guestFeedback)
        ? existingSnap.data().guestFeedback
        : [];
      const assets = (project.assets || []).slice(0, 25);
      const assetIds = assets.map((a) => a.id);

      const batch = writeBatch(db);
      const baseData: Record<string, any> = {
        guestToken: token,
        projectId: project.id,
        designerId: uid,
        designerName: safeStr(designerName || auth.currentUser?.displayName, 120, 'Studio Designer'),
        title: safeStr(project.title, 200, 'Untitled Project'),
        category: safeStr(project.category, 100, 'Brand Identity'),
        clientName: safeStr(project.client_name, 120, 'Client Reviewer'),
        clientCompany: safeStr(project.client_company, 160, ''),
        approvalStage: project.approval_stage || 'awaiting_client_review',
        escrowAmount: safeNum(project.escrow_amount, 0, 1000000000, 0),
        escrowStatus: project.escrow_status || 'pending',
        assetIds,
        guestFeedback: existingFeedback.slice(0, 100),
        updatedAt: serverTimestamp(),
      };
      if (project.escrow_tx_hash) baseData.escrowTxHash = safeStr(project.escrow_tx_hash, 128);
      if (project.deadline) baseData.deadline = safeStr(project.deadline, 64);
      if (project.brief) baseData.brief = safeStr(project.brief, 3000);
      if (existingSnap.exists()) {
        baseData.createdAt = existingSnap.data().createdAt;
        if (existingSnap.data().clientSignature) baseData.clientSignature = existingSnap.data().clientSignature;
        if (existingSnap.data().clientNotes) baseData.clientNotes = existingSnap.data().clientNotes;
      } else {
        baseData.createdAt = serverTimestamp();
      }
      batch.set(reviewRef, baseData);

      for (const asset of assets) {
        const safePreview = await ensureFirestoreSafePreviewUrl(asset.preview_url);
        const guestPinIds = new Set(
          existingFeedback.filter((f: any) => f?.kind === 'pin').map((f: any) => String(f.id))
        );
        const compactedAnns = (asset.annotations || [])
          .filter((ann) => !guestPinIds.has(ann.id))
          .slice(0, 200)
          .map((ann) => ({
          id: ann.id,
          asset_id: asset.id,
          pin_number: ann.pin_number,
          markup_type: ann.markup_type,
          coord_x: ann.coord_x,
          coord_y: ann.coord_y,
          box_width: ann.box_width ?? null,
          box_height: ann.box_height ?? null,
          freehand_path: ann.freehand_path ? safeStr(ann.freehand_path, 4000) : null,
          category: ann.category,
          priority: ann.priority,
          resolution_status: ann.resolution_status,
          is_resolved: Boolean(ann.is_resolved),
          created_by: safeStr(ann.created_by, 120, 'Reviewer'),
          created_at: ann.created_at,
          comments: (ann.comments || []).slice(0, 30).map((c) => ({
            id: c.id,
            annotation_id: ann.id,
            author_name: safeStr(c.author_name, 120, 'Reviewer'),
            is_client: Boolean(c.is_client),
            message: safeStr(c.message, 1000),
            created_at: c.created_at,
          })),
        }));
        batch.set(doc(db, 'sharedReviews', token, 'assets', asset.id), {
          id: asset.id,
          guestToken: token,
          projectId: project.id,
          designerId: uid,
          fileName: safeStr(asset.file_name, 240, 'Deliverable.png'),
          mediaType: asset.media_type || 'raster',
          previewUrl: safePreview,
          versionNumber: Number(asset.version_number) || 1,
          versionLabel: safeStr(asset.version_label, 24, 'v1.0'),
          isActive: Boolean(asset.is_active),
          changelog: safeStr(asset.changelog, 1000, ''),
          metadata: compactMetadata(asset.metadata, asset.media_type || 'raster'),
          annotations: compactedAnns,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return token;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async getSharedReviewByToken(guestToken: string): Promise<Project | null> {
    if (!guestToken || guestToken.length < 16 || !ID_PATTERN.test(guestToken)) {
      return null;
    }
    const path = `sharedReviews/${guestToken}`;
    try {
      const snap = await getDoc(doc(db, 'sharedReviews', guestToken));
      if (!snap.exists()) return null;
      const d = snap.data();
      const assetIds: string[] = Array.isArray(d.assetIds) ? d.assetIds.slice(0, 25) : [];
      const feedback: any[] = Array.isArray(d.guestFeedback) ? d.guestFeedback : [];

      const assetSnaps = await Promise.all(
        assetIds.map((aid) => getDoc(doc(db, 'sharedReviews', guestToken, 'assets', aid)))
      );

      const assets: Asset[] = assetSnaps
        .filter((s) => s.exists())
        .map((s) => {
          const ad = s.data();
          const m = ad.metadata || {};
          const baseAnns: Annotation[] = Array.isArray(ad.annotations)
            ? ad.annotations.map((ann: any) => ({
                id: String(ann.id),
                asset_id: s.id,
                pin_number: Number(ann.pin_number) || 1,
                markup_type: (ann.markup_type as MarkupType) || 'pin',
                coord_x: Number(ann.coord_x) || 0,
                coord_y: Number(ann.coord_y) || 0,
                box_width: ann.box_width !== null && ann.box_width !== undefined ? Number(ann.box_width) : undefined,
                box_height: ann.box_height !== null && ann.box_height !== undefined ? Number(ann.box_height) : undefined,
                freehand_path: ann.freehand_path || undefined,
                category: (ann.category as PinCategory) || 'visual',
                priority: (ann.priority as PinPriority) || 'medium',
                resolution_status: (ann.resolution_status as ResolutionStatus) || 'unresolved',
                is_resolved: Boolean(ann.is_resolved),
                created_by: ann.created_by || 'Designer',
                created_at: ann.created_at || new Date().toISOString(),
                comments: Array.isArray(ann.comments) ? ann.comments : [],
              }))
            : [];

          // Merge guest-submitted pins
          const guestPins = feedback.filter((item) => item?.kind === 'pin' && item.assetId === s.id);
          for (const gp of guestPins) {
            if (baseAnns.some((x) => x.id === gp.id)) continue;
            baseAnns.push({
              id: String(gp.id),
              asset_id: s.id,
              pin_number: baseAnns.length + 1,
              markup_type: (gp.markupType as MarkupType) || 'pin',
              coord_x: Number(gp.coordX) || 0,
              coord_y: Number(gp.coordY) || 0,
              box_width: gp.boxWidth !== undefined ? Number(gp.boxWidth) : undefined,
              box_height: gp.boxHeight !== undefined ? Number(gp.boxHeight) : undefined,
              freehand_path: gp.freehandPath || undefined,
              category: (gp.category as PinCategory) || 'visual',
              priority: (gp.priority as PinPriority) || 'medium',
              resolution_status: 'unresolved',
              is_resolved: false,
              created_by: gp.authorName || d.clientName || 'Client Reviewer',
              created_at: gp.createdAt || new Date().toISOString(),
              comments: [
                {
                  id: `comm_${gp.id}`,
                  annotation_id: String(gp.id),
                  author_name: gp.authorName || d.clientName || 'Client Reviewer',
                  is_client: true,
                  message: String(gp.message || ''),
                  created_at: gp.createdAt || new Date().toISOString(),
                },
              ],
            });
          }

          // Merge guest-submitted replies
          const guestComments = feedback.filter((item) => item?.kind === 'comment');
          for (const gc of guestComments) {
            const targetPin = baseAnns.find((x) => x.id === gc.annotationId);
            if (!targetPin) continue;
            if (targetPin.comments.some((c) => c.id === gc.id)) continue;
            targetPin.comments.push({
              id: String(gc.id),
              annotation_id: String(gc.annotationId),
              author_name: gc.authorName || d.clientName || 'Client Reviewer',
              is_client: true,
              message: String(gc.message || ''),
              created_at: gc.createdAt || new Date().toISOString(),
            });
          }

          return {
            id: s.id,
            project_id: d.projectId,
            file_name: ad.fileName || 'Deliverable.png',
            media_type: (ad.mediaType as MediaType) || 'raster',
            preview_url: ad.previewUrl || '',
            master_vault_key: `vault://shared/${d.projectId}_${s.id}`,
            version_number: Number(ad.versionNumber) || 1,
            version_label: ad.versionLabel || 'v1.0',
            is_active: Boolean(ad.isActive),
            changelog: ad.changelog || undefined,
            uploaded_at: tsToIso(ad.updatedAt),
            metadata: {
              dimensions: { width: Number(m.width) || 1200, height: Number(m.height) || 800 },
              color_profile: m.colorProfile || 'sRGB',
              format: m.format || 'PNG',
              file_size_bytes: Number(m.fileSizeBytes) || 0,
              file_size_formatted: m.fileSizeFormatted || '500 KB',
              orientation: m.orientation || 'landscape',
              dpi: Number(m.dpi) || 300,
              tags: Array.isArray(m.tags) ? m.tags : ['Design'],
            },
            annotations: baseAnns,
          };
        })
        .sort((a, b) => a.version_number - b.version_number);

      return {
        id: d.projectId,
        designer_id: d.designerId,
        title: d.title,
        category: d.category,
        client_name: d.clientName,
        client_email: '',
        client_company: d.clientCompany || '',
        approval_stage: (d.approvalStage as ApprovalStage) || 'awaiting_client_review',
        escrow_amount: Number(d.escrowAmount) || 0,
        escrow_status: (d.escrowStatus as any) || 'pending',
        guest_token: d.guestToken,
        escrow_tx_hash: d.escrowTxHash || undefined,
        deadline: d.deadline || undefined,
        brief: d.brief || undefined,
        created_at: tsToIso(d.createdAt),
        updated_at: tsToIso(d.updatedAt),
        assets,
        escrow_transactions: d.escrowStatus === 'released'
          ? [{
              id: `tx_shared_${d.projectId}`,
              project_id: d.projectId,
              amount: Number(d.escrowAmount) || 0,
              currency: 'NGN',
              status: 'released',
              tx_hash: d.escrowTxHash || 'verified-client-signoff',
              signature: d.clientSignature || d.clientName,
              client_name: d.clientName,
              notes: d.clientNotes || 'Client sign-off submitted via guest review link.',
              timestamp: tsToIso(d.updatedAt),
            }]
          : [],
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async submitGuestReviewPin(
    guestToken: string,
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
  ): Promise<Project> {
    const path = `sharedReviews/${guestToken}`;
    try {
      const ref = doc(db, 'sharedReviews', guestToken);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Review link not found or expired.');
      const existing = snap.data();
      const prevFeedback: any[] = Array.isArray(existing.guestFeedback) ? existing.guestFeedback : [];
      if (prevFeedback.length >= 100) {
        throw new Error('This review link has reached the 100 feedback entry limit.');
      }
      const entry: Record<string, any> = {
        id: makeSafeId('gpin'),
        kind: 'pin',
        assetId,
        markupType: data.markup_type || 'pin',
        coordX: safeNum(data.coord_x, 0, 100, 50),
        coordY: safeNum(data.coord_y, 0, 100, 50),
        category: data.category || 'visual',
        priority: data.priority || 'medium',
        authorName: safeStr(data.created_by, 120, existing.clientName || 'Client Reviewer'),
        message: safeStr(data.initial_message, 1000, 'Client feedback attached.'),
        createdAt: new Date().toISOString(),
      };
      if (data.box_width !== undefined) entry.boxWidth = safeNum(data.box_width, 0, 100, 10);
      if (data.box_height !== undefined) entry.boxHeight = safeNum(data.box_height, 0, 100, 10);
      if (data.freehand_path) entry.freehandPath = safeStr(data.freehand_path, 3500);

      await updateDoc(ref, {
        guestFeedback: [...prevFeedback, entry],
        updatedAt: serverTimestamp(),
      });
      const updated = await this.getSharedReviewByToken(guestToken);
      if (!updated) throw new Error('Could not reload shared review.');
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async submitGuestComment(
    guestToken: string,
    annotationId: string,
    data: { author_name: string; message: string }
  ): Promise<Project> {
    const path = `sharedReviews/${guestToken}`;
    try {
      const ref = doc(db, 'sharedReviews', guestToken);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Review link not found or expired.');
      const existing = snap.data();
      const prevFeedback: any[] = Array.isArray(existing.guestFeedback) ? existing.guestFeedback : [];
      if (prevFeedback.length >= 100) {
        throw new Error('This review link has reached the 100 feedback entry limit.');
      }
      const entry = {
        id: makeSafeId('gcomm'),
        kind: 'comment',
        annotationId,
        authorName: safeStr(data.author_name, 120, existing.clientName || 'Client Reviewer'),
        message: safeStr(data.message, 1000),
        createdAt: new Date().toISOString(),
      };
      await updateDoc(ref, {
        guestFeedback: [...prevFeedback, entry],
        updatedAt: serverTimestamp(),
      });
      const updated = await this.getSharedReviewByToken(guestToken);
      if (!updated) throw new Error('Could not reload shared review.');
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async syncSharedReviewIfPublished(project: Project): Promise<void> {
    if (!auth.currentUser?.emailVerified) return;
    const token = project.guest_token;
    if (!isValidSharedToken(token)) return;
    try {
      const existingSnap = await getDoc(doc(db, 'sharedReviews', token));
      if (!existingSnap.exists()) return;
      await this.publishSharedReview(project);
    } catch {
      // Non-blocking mirror sync
    }
  },

  async submitGuestBatchCorrections(
    guestToken: string,
    payload: {
      summary_note?: string;
      reviewer_name?: string;
      pending_pin?: {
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
    }
  ): Promise<Project> {
    const path = `sharedReviews/${guestToken}`;
    try {
      const ref = doc(db, 'sharedReviews', guestToken);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Review link not found or expired.');
      const existing = snap.data();
      if (existing.approvalStage === 'approved' && existing.escrowStatus === 'released') {
        throw new Error('This deliverable is already finalized and approved.');
      }

      const prevFeedback: any[] = Array.isArray(existing.guestFeedback) ? existing.guestFeedback : [];
      const nextFeedback = [...prevFeedback];

      if (payload.pending_pin && payload.pending_pin.initial_message?.trim()) {
        if (nextFeedback.length >= 100) {
          throw new Error('This review link has reached the 100 feedback entry limit.');
        }
        const entry: Record<string, any> = {
          id: makeSafeId('gpin'),
          kind: 'pin',
          assetId: payload.pending_pin.assetId,
          markupType: payload.pending_pin.markup_type || 'pin',
          coordX: safeNum(payload.pending_pin.coord_x, 0, 100, 50),
          coordY: safeNum(payload.pending_pin.coord_y, 0, 100, 50),
          category: payload.pending_pin.category || 'visual',
          priority: payload.pending_pin.priority || 'medium',
          authorName: safeStr(
            payload.pending_pin.created_by || payload.reviewer_name,
            120,
            existing.clientName || 'Client Reviewer'
          ),
          message: safeStr(payload.pending_pin.initial_message, 1000, 'Client feedback attached.'),
          createdAt: new Date().toISOString(),
        };
        if (payload.pending_pin.box_width !== undefined) {
          entry.boxWidth = safeNum(payload.pending_pin.box_width, 0, 100, 10);
        }
        if (payload.pending_pin.box_height !== undefined) {
          entry.boxHeight = safeNum(payload.pending_pin.box_height, 0, 100, 10);
        }
        if (payload.pending_pin.freehand_path) {
          entry.freehandPath = safeStr(payload.pending_pin.freehand_path, 3500);
        }
        nextFeedback.push(entry);
      }

      const totalPinsCount = nextFeedback.filter((item) => item?.kind === 'pin').length;
      const defaultSummary = `Client saved ${totalPinsCount || 'review'} correction${totalPinsCount === 1 ? '' : 's'} at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`;

      const updatePayload: Record<string, any> = {
        approvalStage: 'changes_requested',
        guestFeedback: nextFeedback,
        clientNotes: safeStr(payload.summary_note, 1000, existing.clientNotes || defaultSummary),
        updatedAt: serverTimestamp(),
      };
      if (payload.reviewer_name?.trim()) {
        updatePayload.clientName = safeStr(payload.reviewer_name, 120, existing.clientName || 'Client Reviewer');
      }

      await updateDoc(ref, updatePayload);
      const updated = await this.getSharedReviewByToken(guestToken);
      if (!updated) throw new Error('Could not reload shared review.');
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async saveClientCorrectionsToProject(
    projectId: string,
    payload: { summary_note?: string; reviewer_name?: string }
  ): Promise<Project> {
    requireUid();
    const path = `projects/${projectId}`;
    try {
      await updateDoc(doc(db, 'projects', projectId), {
        approvalStage: 'changes_requested',
        updatedAt: serverTimestamp(),
      });

      const currentProj = await this.getProjectById(projectId);
      if (!currentProj) throw new Error('Project not found.');

      if (isValidSharedToken(currentProj.guest_token)) {
        const token = await this.publishSharedReview(currentProj);
        const noteText = safeStr(
          payload.summary_note,
          1000,
          currentProj.client_notes ||
            `Client saved corrections at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
        );
        await updateDoc(doc(db, 'sharedReviews', token), {
          approvalStage: 'changes_requested',
          clientNotes: noteText,
          updatedAt: serverTimestamp(),
        });
      }

      const fresh = await this.getProjectById(projectId);
      if (!fresh) throw new Error('Project not found.');
      return fresh;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async saveAndSubmitDesignerWork(
    projectId: string,
    designerName?: string
  ): Promise<Project> {
    requireUid();
    const path = `projects/${projectId}`;
    try {
      const currentProj = await this.getProjectById(projectId);
      if (!currentProj) throw new Error('Project not found.');

      const nextStage: ApprovalStage =
        currentProj.approval_stage === 'approved' ? 'approved' : 'awaiting_client_review';

      await updateDoc(doc(db, 'projects', projectId), {
        approvalStage: nextStage,
        updatedAt: serverTimestamp(),
      });

      const refreshed = await this.getProjectById(projectId);
      if (!refreshed) throw new Error('Project not found.');

      await this.publishSharedReview(refreshed, designerName);
      return refreshed;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async submitGuestRevisionRequest(guestToken: string, notes?: string): Promise<Project> {
    return this.submitGuestBatchCorrections(guestToken, { summary_note: notes });
  },

  async submitGuestApproval(
    guestToken: string,
    payload: { signature: string; notes?: string; client_company?: string; client_name?: string }
  ): Promise<Project> {
    const path = `sharedReviews/${guestToken}`;
    try {
      const ref = doc(db, 'sharedReviews', guestToken);
      const updatePayload: Record<string, any> = {
        approvalStage: 'approved',
        escrowStatus: 'released',
        clientSignature: safeStr(payload.signature, 200, 'Approved Client'),
        clientNotes: safeStr(payload.notes, 1000, 'Approved via client review link.'),
        updatedAt: serverTimestamp(),
      };
      if (payload.client_company) updatePayload.clientCompany = safeStr(payload.client_company, 160);
      if (payload.client_name) updatePayload.clientName = safeStr(payload.client_name, 120);
      await updateDoc(ref, updatePayload);
      const updated = await this.getSharedReviewByToken(guestToken);
      if (!updated) throw new Error('Could not reload shared review.');
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // ---------------------------------------------------------------------------
  // REAL-TIME FIRESTORE LISTENERS (Bounded, Cleanup-Safe, Zero Write Loops)
  // ---------------------------------------------------------------------------
  subscribeToSharedReview(
    guestToken: string,
    onUpdate: (project: Project) => void,
    onError?: (err: unknown) => void
  ): Unsubscribe {
    if (!isValidSharedToken(guestToken)) {
      return () => {};
    }
    const path = `sharedReviews/${guestToken}`;
    let seq = 0;
    let isDisposed = false;

    return onSnapshot(
      doc(db, 'sharedReviews', guestToken),
      async (snap) => {
        if (isDisposed || !snap.exists()) return;
        const currentSeq = ++seq;
        try {
          const fresh = await this.getSharedReviewByToken(guestToken);
          if (!isDisposed && currentSeq === seq && fresh) {
            onUpdate(fresh);
          }
        } catch (err) {
          onError?.(err);
        }
      },
      (err) => {
        reportSnapshotError(err, OperationType.GET, path, onError);
      }
    );
  },

  subscribeToUserProjects(
    uid: string,
    onUpdate: (projects: Project[]) => void,
    onError?: (err: unknown) => void
  ): Unsubscribe {
    if (!uid || !ID_PATTERN.test(uid)) {
      return () => {};
    }

    let isDisposed = false;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    let fetchSeq = 0;
    const baseProjects = new Map<string, Project>();
    const sharedByToken = new Map<string, Record<string, any>>();
    const sharedUnsubs = new Map<string, Unsubscribe>();
    const subUnsubs = new Map<string, Unsubscribe[]>();

    const emitMerged = () => {
      if (isDisposed) return;
      const mergedList = Array.from(baseProjects.values())
        .map((proj) => {
          const sharedData = isValidSharedToken(proj.guest_token)
            ? sharedByToken.get(proj.guest_token)
            : undefined;
          return mergeSharedReviewIntoProject(proj, sharedData);
        })
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      onUpdate(mergedList);
    };

    const reloadProjectFull = async (projectId: string) => {
      const seq = ++fetchSeq;
      try {
        const fresh = await this.getProjectById(projectId);
        if (isDisposed || !fresh) return;
        baseProjects.set(projectId, fresh);
        if (seq === fetchSeq || true) {
          emitMerged();
        }
      } catch (err) {
        onError?.(err);
      }
    };

    const scheduleFullRefresh = (projectIds: string[]) => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async () => {
        if (isDisposed) return;
        const seq = ++fetchSeq;
        try {
          const results = await Promise.all(
            projectIds.map((pid) => this.getProjectById(pid).catch(() => baseProjects.get(pid) || null))
          );
          if (isDisposed || seq !== fetchSeq) return;
          const nextIds = new Set(projectIds);
          for (const key of Array.from(baseProjects.keys())) {
            if (!nextIds.has(key)) baseProjects.delete(key);
          }
          for (const p of results) {
            if (p) baseProjects.set(p.id, p);
          }
          emitMerged();
        } catch (err) {
          onError?.(err);
        }
      }, 60);
    };

    const syncSharedListeners = (tokens: string[]) => {
      const cappedTokens = tokens.slice(0, 20);
      const wanted = new Set(cappedTokens);

      for (const [tok, unsub] of sharedUnsubs.entries()) {
        if (!wanted.has(tok)) {
          unsub();
          sharedUnsubs.delete(tok);
          sharedByToken.delete(tok);
        }
      }

      for (const tok of cappedTokens) {
        if (sharedUnsubs.has(tok)) continue;
        const unsub = onSnapshot(
          doc(db, 'sharedReviews', tok),
          (snap) => {
            if (isDisposed) return;
            if (snap.exists()) {
              sharedByToken.set(tok, snap.data());
            } else {
              sharedByToken.delete(tok);
            }
            emitMerged();
          },
          (err) => {
            reportSnapshotError(err, OperationType.GET, `sharedReviews/${tok}`, onError);
          }
        );
        sharedUnsubs.set(tok, unsub);
      }
    };

    const syncSubcollectionListeners = (projectIds: string[]) => {
      const cappedIds = projectIds.slice(0, 12);
      const wanted = new Set(cappedIds);

      for (const [pid, unsubs] of subUnsubs.entries()) {
        if (!wanted.has(pid)) {
          unsubs.forEach((u) => u());
          subUnsubs.delete(pid);
        }
      }

      for (const pid of cappedIds) {
        if (subUnsubs.has(pid)) continue;
        let firstAnn = true;
        let firstComm = true;
        let firstAsset = true;

        const annUnsub = onSnapshot(
          query(collection(db, 'projects', pid, 'annotations'), where('designerId', '==', uid), limit(200)),
          () => {
            if (firstAnn) {
              firstAnn = false;
              return;
            }
            void reloadProjectFull(pid);
          },
          (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/annotations`, onError)
        );

        const commUnsub = onSnapshot(
          query(collection(db, 'projects', pid, 'comments'), where('designerId', '==', uid), limit(500)),
          () => {
            if (firstComm) {
              firstComm = false;
              return;
            }
            void reloadProjectFull(pid);
          },
          (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/comments`, onError)
        );

        const assetUnsub = onSnapshot(
          query(collection(db, 'projects', pid, 'assets'), where('designerId', '==', uid), limit(50)),
          () => {
            if (firstAsset) {
              firstAsset = false;
              return;
            }
            void reloadProjectFull(pid);
          },
          (err) => reportSnapshotError(err, OperationType.LIST, `projects/${pid}/assets`, onError)
        );

        subUnsubs.set(pid, [annUnsub, commUnsub, assetUnsub]);
      }
    };

    const rootUnsub = onSnapshot(
      query(collection(db, 'projects'), where('designerId', '==', uid), limit(25)),
      (snap) => {
        if (isDisposed) return;
        const ids: string[] = [];
        const tokens: string[] = [];
        for (const d of snap.docs) {
          ids.push(d.id);
          const tok = d.data().guestToken;
          if (isValidSharedToken(tok)) {
            tokens.push(tok);
          }
        }
        syncSharedListeners(tokens);
        syncSubcollectionListeners(ids);
        scheduleFullRefresh(ids);
      },
      (err) => {
        reportSnapshotError(err, OperationType.LIST, 'projects', onError);
      }
    );

    return () => {
      isDisposed = true;
      if (reloadTimer) clearTimeout(reloadTimer);
      rootUnsub();
      for (const unsub of sharedUnsubs.values()) unsub();
      sharedUnsubs.clear();
      for (const list of subUnsubs.values()) list.forEach((u) => u());
      subUnsubs.clear();
    };
  },
};

