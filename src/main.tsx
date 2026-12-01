/**
 * @file src/main.tsx
 * @description Main client-side React 19 bootstrap entry point for CanvrLab.
 * @author Otuyelu Adeyiyinsola Israel (Sholar) <@sholar>
 * Engineered with precision in Lagos, NG.
 * All rights reserved © CanvrLab.
 */

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Subtle engineering startup mark in development mode
if (import.meta.env.DEV || (typeof process !== 'undefined' && process.env?.NODE_ENV === 'development')) {
  console.info('⚡ Built by Sholar | Lagos, NG');
}

createRoot(document.getElementById('root')!).render(<App />);
