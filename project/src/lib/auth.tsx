import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { fetchProfile } from './profiles';
import { supabase } from './supabase';
import type { Profile } from './types';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const ADMIN_EMAIL = 'hamedhamed129@gmail.com';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string | undefined, userEmail?: string) => {
    if (!userId) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }
    try {
      const nextProfile = await fetchProfile(userId);
      const admin = userEmail === ADMIN_EMAIL;
      setProfile(nextProfile);
      setIsAdmin(admin);
    } catch (cause) {
      console.error('profile load failed', cause);
      setProfile(null);
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      (async () => {
        if (!active) return;
        setSession(nextSession);
        await loadProfile(nextSession?.user.id, nextSession?.user.email);
        if (active) setLoading(false);
      })();
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const userId = session?.user.id;
  const refreshProfile = useCallback(
    () => loadProfile(userId, session?.user.email),
    [loadProfile, userId, session],
  );

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('sign out failed', error);
  }, []);

  const value = useMemo(
    () => ({ session, profile, isAdmin, loading, refreshProfile, signOut }),
    [session, profile, isAdmin, loading, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}