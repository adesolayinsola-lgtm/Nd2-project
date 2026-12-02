/**
 * @file api/index.ts
 * @description Vercel Serverless Function entry point for CanvrLab.
 * Routes all /api endpoints directly to the Express engine in serverless runtime.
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
