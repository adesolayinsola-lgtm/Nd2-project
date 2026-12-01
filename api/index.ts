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

export default app;
