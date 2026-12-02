/**
 * @file api/[...slug].ts
 * @description Vercel Catch-All Serverless Route handler for CanvrLab.
 * Ensures any /api/* endpoint routes directly to the Express serverless engine.
 *
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with precision in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import { app } from '../src/server/app';

export default function handler(req: any, res: any) {
  if (req.url && !req.url.startsWith('/api')) {
    req.url = req.url === '/' ? '/api' : `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }
  return app(req, res);
}
