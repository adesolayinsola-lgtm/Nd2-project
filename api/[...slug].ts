/**
 * @file api/[...slug].ts
 * @description Vercel Catch-All Serverless Route handler for CanvrLab.
 * Delegates all /api/* requests to the unified Express handler in api/index.ts.
 */

import handler from './index';

export default handler;
