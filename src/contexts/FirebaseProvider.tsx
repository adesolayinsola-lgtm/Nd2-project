/**
 * @file src/contexts/FirebaseProvider.tsx
 * @description React auth readiness gate wrapping Firebase Auth state (`onAuthStateChanged`),
 * Google popup login (`signInWithPopup`), and Firestore profile synchronization.
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  User as FirebaseAuthUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { firestoreService } from '../services/firestoreService';
import { User, Role } from '../server/types';

interface FirebaseContextValue {
  firebaseUser: FirebaseAuthUser | null;
  appUser: User | null;
  authReady: boolean;
  signInWithGoogle: (role?: Role) => Promise<User>;
  signInWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (name: string, email: string, password: string, role?: Role) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOutFirebase: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseAuthUser | null>(null);
  const [appUser, setAppUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const pendingGoogleRoleRef = useRef<Role | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.email) {
        const isGoogle = fbUser.providerData.some((p) => p.providerId === 'google.com');
        if (fbUser.emailVerified) {
          try {
            const profile = await firestoreService.ensureUserProfile({
              uid: fbUser.uid,
              name: fbUser.displayName || fbUser.email.split('@')[0],
              email: fbUser.email,
              role: pendingGoogleRoleRef.current || undefined,
              avatarUrl: fbUser.photoURL || '',
              authProvider: isGoogle ? 'google' : 'email',
            });
            setAppUser(profile);
          } catch (err) {
            console.warn('Firestore profile sync notice:', err);
            setAppUser({
              id: fbUser.uid,
              name: fbUser.displayName || fbUser.email.split('@')[0],
              email: fbUser.email,
              role: 'designer',
              avatar_url: fbUser.photoURL || undefined,
              auth_provider: isGoogle ? 'google' : 'email',
            });
          }
        } else {
          // Email/password account awaiting email verification; avoid denied Firestore write
          setAppUser({
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email.split('@')[0],
            email: fbUser.email,
            role: 'designer',
            avatar_url: fbUser.photoURL || undefined,
            auth_provider: isGoogle ? 'google' : 'email',
          });
        }
      } else {
        setAppUser(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (role: Role = 'designer'): Promise<User> => {
    pendingGoogleRoleRef.current = role;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      if (!fbUser.email) {
        throw new Error('Google account did not provide an email address.');
      }
      // Ensure the auth token propagated to Firestore carries the verified email claim
      try {
        await fbUser.getIdToken(true);
      } catch {
        // Non-blocking
      }
      const profile = await firestoreService.ensureUserProfile({
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email.split('@')[0],
        email: fbUser.email,
        role,
        avatarUrl: fbUser.photoURL || '',
        authProvider: 'google',
      });
      setFirebaseUser(fbUser);
      setAppUser(profile);
      await firestoreService.logAuditEvent({
        actorName: profile.name,
        role: profile.role,
        eventType: 'auth.google_login',
        description: 'Signed in via Firebase Google Authentication.',
      });
      return profile;
    } finally {
      pendingGoogleRoleRef.current = null;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<User> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const fbUser = cred.user;
    if (!fbUser.emailVerified) {
      try {
        await sendEmailVerification(fbUser);
      } catch {
        // Non-blocking
      }
      const unverifiedUser: User = {
        id: fbUser.uid,
        name: fbUser.displayName || (fbUser.email || email).split('@')[0],
        email: fbUser.email || email,
        role: 'designer',
        auth_provider: 'email',
      };
      setFirebaseUser(fbUser);
      setAppUser(unverifiedUser);
      return unverifiedUser;
    }
    const profile = await firestoreService.ensureUserProfile({
      uid: fbUser.uid,
      name: fbUser.displayName || (fbUser.email || email).split('@')[0],
      email: fbUser.email || email,
      authProvider: 'email',
    });
    setFirebaseUser(fbUser);
    setAppUser(profile);
    return profile;
  }, []);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string, role: Role = 'designer'): Promise<User> => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const fbUser = cred.user;
      if (name.trim()) {
        try {
          await updateProfile(fbUser, { displayName: name.trim() });
        } catch {
          // Non-blocking
        }
      }
      if (!fbUser.emailVerified) {
        try {
          await sendEmailVerification(fbUser);
        } catch {
          // Non-blocking
        }
        const pendingProfile: User = {
          id: fbUser.uid,
          name: name.trim() || (fbUser.email || email).split('@')[0],
          email: fbUser.email || email,
          role,
          auth_provider: 'email',
        };
        setFirebaseUser(fbUser);
        setAppUser(pendingProfile);
        return pendingProfile;
      }
      const profile = await firestoreService.ensureUserProfile({
        uid: fbUser.uid,
        name: name.trim() || (fbUser.email || email).split('@')[0],
        email: fbUser.email || email,
        role,
        authProvider: 'email',
      });
      setFirebaseUser(fbUser);
      setAppUser(profile);
      return profile;
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOutFirebase = useCallback(async (): Promise<void> => {
    await signOut(auth);
    setFirebaseUser(null);
    setAppUser(null);
  }, []);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;
    const profile = await firestoreService.getUserProfile(uid);
    if (profile) setAppUser(profile);
    return profile;
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        appUser,
        authReady,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendPasswordReset,
        signOutFirebase,
        refreshProfile,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebaseAuth(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside <FirebaseProvider>');
  }
  return ctx;
}
