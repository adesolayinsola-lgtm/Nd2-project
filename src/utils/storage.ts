import { ProofProject, UserProfile } from '../types/proofing';
import { INITIAL_PROJECTS, DEFAULT_USERS } from '../data/mockProjects';

const STORAGE_KEY_PROJECTS = 'proofmark_projects_v1';
const STORAGE_KEY_USER_FREELANCER = 'proofmark_user_freelancer';
const STORAGE_KEY_USER_CLIENT = 'proofmark_user_client';
const STORAGE_KEY_ACTIVE_ROLE = 'proofmark_active_role';

export function getStoredProjects(): ProofProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROJECTS);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load projects from localStorage', e);
  }
  saveProjects(INITIAL_PROJECTS);
  return INITIAL_PROJECTS;
}

export function saveProjects(projects: ProofProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
  } catch (e) {
    console.error('Failed to save projects', e);
  }
}

export function getStoredUser(role: 'freelancer' | 'client'): UserProfile {
  try {
    const key = role === 'freelancer' ? STORAGE_KEY_USER_FREELANCER : STORAGE_KEY_USER_CLIENT;
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load user', e);
  }
  return DEFAULT_USERS[role];
}

export function saveStoredUser(user: UserProfile): void {
  try {
    const key = user.role === 'freelancer' ? STORAGE_KEY_USER_FREELANCER : STORAGE_KEY_USER_CLIENT;
    localStorage.setItem(key, JSON.stringify(user));
  } catch (e) {
    console.error('Failed to save user', e);
  }
}

export function getStoredActiveRole(): 'freelancer' | 'client' {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVE_ROLE);
    if (raw === 'client' || raw === 'freelancer') return raw;
  } catch (e) {
    // fallback
  }
  return 'freelancer';
}

export function saveStoredActiveRole(role: 'freelancer' | 'client'): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_ROLE, role);
  } catch (e) {
    // fallback
  }
}

export function resetToDemoData(): ProofProject[] {
  saveProjects(INITIAL_PROJECTS);
  return INITIAL_PROJECTS;
}
