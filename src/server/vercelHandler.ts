/**
 * @file src/server/vercelHandler.ts
 * @description Unified Vercel Serverless Function handler for CanvrLab.
 * Compiled into a single self-contained ESM bundle (`api/index.mjs`) with external
 * npm packages so Vercel Node 22 never hits extensionless ESM import errors
 * (`ERR_MODULE_NOT_FOUND`) or read-only `req.body` getter crashes.
 */

import { app } from './app';

function normalizeApiRequestUrl(req: any): void {
  const rawUrl = typeof req?.url === 'string' && req.url.length > 0 ? req.url : '/api';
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

function safeDefineBody(req: any, value: any): void {
  try {
    const desc = Object.getOwnPropertyDescriptor(req, 'body');
    if (!desc || desc.writable) {
      req.body = value;
      return;
    }
    if (desc.configurable) {
      Object.defineProperty(req, 'body', {
        value,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }
  } catch {
    // Read-only non-configurable getter on VercelRequest; keep existing getter value
  }
}

function hydratePreParsedVercelBody(req: any): void {
  if (!req || req._body) return;

  const desc = Object.getOwnPropertyDescriptor(req, 'body');
  const hasGetter = Boolean(desc && typeof desc.get === 'function' && !desc.writable);

  let rawBody: any;
  try {
    rawBody = req.body;
  } catch {
    rawBody = undefined;
  }

  const hasBodyProp = rawBody !== undefined;
  const contentLength = Number(req.headers?.['content-length'] || 0);
  const isEmptyDrainedStream =
    !hasBodyProp &&
    (hasGetter || Boolean(req.readableEnded)) &&
    Number(req.readableLength || 0) === 0 &&
    contentLength === 0;

  if (!hasBodyProp && !isEmptyDrainedStream && !hasGetter) return;

  if (Buffer.isBuffer(rawBody)) {
    const raw = rawBody.toString('utf8');
    if (raw) {
      try {
        safeDefineBody(req, JSON.parse(raw));
      } catch {
        safeDefineBody(req, {});
      }
    } else {
      safeDefineBody(req, {});
    }
  } else if (typeof rawBody === 'string') {
    const trimmed = rawBody.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        safeDefineBody(req, JSON.parse(trimmed));
      } catch {
        // Keep string payload if not valid JSON
      }
    }
  } else if (rawBody === undefined) {
    safeDefineBody(req, {});
  }

  if (hasBodyProp || isEmptyDrainedStream || hasGetter) {
    req._body = true;
  }
}

export default function handler(req: any, res: any): Promise<void> {
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    try {
      res.once?.('finish', finish);
      res.once?.('close', finish);

      normalizeApiRequestUrl(req);
      hydratePreParsedVercelBody(req);

      app(req, res, (err: any) => {
        if (err) {
          console.error('[Vercel Handler Dispatch Error]:', err);
        }
        if (!res.headersSent) {
          res.statusCode = err ? 500 : 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              error: err?.message || 'API endpoint not found.',
              code: err?.code || (err ? 'FUNCTION_DISPATCH_ERROR' : 'NOT_FOUND'),
            })
          );
        }
        finish();
      });
    } catch (err: any) {
      console.error('[Vercel Handler Fatal Guard]:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            success: false,
            error: err?.message || 'Serverless invocation error.',
            code: err?.code || 'FUNCTION_HANDLER_ERROR',
          })
        );
      }
      finish();
    }
  });
}
