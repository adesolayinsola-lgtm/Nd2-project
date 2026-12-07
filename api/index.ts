/**
 * @file api/index.ts
 * @description Unified Vercel Serverless Function entry point for CanvrLab.
 * Restores rewritten /api/* URLs and bridges pre-parsed Vercel request bodies
 * cleanly into Express without triggering raw-body stream errors.
 */

import { app } from '../src/server/app';

function normalizeApiRequestUrl(req: any): void {
  const rawUrl = typeof req.url === 'string' && req.url.length > 0 ? req.url : '/api';
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    const pathOverride = parsed.searchParams.get('__path');

    if (pathOverride !== null) {
      parsed.searchParams.delete('__path');
      const cleanedPath = pathOverride.startsWith('/') ? pathOverride : `/${pathOverride}`;
      const normalized = cleanedPath === '/' ? '/api' : `/api${cleanedPath}`;
      const qs = parsed.searchParams.toString();
      req.url = qs ? `${normalized}?${qs}` : normalized;
      return;
    }

    if (parsed.pathname === '/api/index') {
      const qs = parsed.searchParams.toString();
      req.url = qs ? `/api?${qs}` : '/api';
      return;
    }

    if (!parsed.pathname.startsWith('/api')) {
      const normalized = parsed.pathname === '/' ? '/api' : `/api${parsed.pathname}`;
      const qs = parsed.searchParams.toString();
      req.url = qs ? `${normalized}?${qs}` : normalized;
    }
  } catch {
    if (!rawUrl.startsWith('/api')) {
      req.url = rawUrl === '/' ? '/api' : `/api${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
    }
  }
}

function hydratePreParsedVercelBody(req: any): void {
  if (req._body) return;

  // Vercel's @vercel/node runtime may pre-read the stream and attach req.body
  // before Express runs; only mark _body=true when req.body is genuinely present
  // or the request has zero content-length and no unread stream data.
  const hasBodyProp = req.body !== undefined;
  const contentLength = Number(req.headers?.['content-length'] || 0);
  const isEmptyDrainedStream =
    !hasBodyProp && Boolean(req.readableEnded) && Number(req.readableLength || 0) === 0 && contentLength === 0;

  if (!hasBodyProp && !isEmptyDrainedStream) return;

  if (Buffer.isBuffer(req.body)) {
    const raw = req.body.toString('utf8');
    if (raw) {
      try {
        req.body = JSON.parse(raw);
      } catch {
        req.body = {};
      }
    } else {
      req.body = {};
    }
  } else if (typeof req.body === 'string') {
    const trimmed = req.body.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        req.body = JSON.parse(trimmed);
      } catch {
        // Keep string payload if not valid JSON
      }
    }
  } else if (req.body === undefined) {
    req.body = {};
  }

  req._body = true;
}

export default function handler(req: any, res: any) {
  normalizeApiRequestUrl(req);
  hydratePreParsedVercelBody(req);
  return app(req, res);
}
