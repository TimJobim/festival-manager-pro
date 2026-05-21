import { createContext, useContext, useEffect, useState, useRef, ReactNode, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

type Profile = {
  id: string;
  nome: string;
  email: string;
  approved: boolean;
};

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const initialLoadDone = useRef(false);
  const loadingRef = useRef(0); // counter to track concurrent loadProfile calls
  const currentUserIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (uid: string) => {
    const ticket = ++loadingRef.current;
    const isSameUser = currentUserIdRef.current === uid;
    
    // Só bloqueia a UI com loading se for um usuário novo/diferente
    if (!isSameUser) {
      setLoading(true);
    }
    
    currentUserIdRef.current = uid;

    try {
      const [{ data: prof }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
      ]);

      // Only apply the result if this is still the latest call
      if (ticket !== loadingRef.current) return;

      if (prof) {
        setProfile({
          id: prof.id,
          nome: prof.nome,
          email: prof.email,
          approved: prof.approved ?? false,
        });
      } else {
        setProfile(null);
      }

      setIsAdmin((roles ?? []).some((r) => r.role === "admin"));
    } catch (e) {
      console.error("Erro ao carregar perfil:", e);
      if (ticket !== loadingRef.current) return;
      setProfile(null);
      setIsAdmin(false);
    } finally {
      if (ticket === loadingRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    // 1. Listener PRIMEIRO (regra Supabase)
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      // Skip the first listener event — let getSession handle the initial load
      if (!initialLoadDone.current) return;

      if (event === "SIGNED_OUT") {
        currentUserIdRef.current = null;
        setProfile(null);
        setIsAdmin(false);
        setSession(null);
        setUser(null);
        setLoading(false);
        return;
      }

      // Se for o mesmo usuário, não fazemos nada na UI.
      // Isso evita re-renders e chamadas de rede (loadProfile) 
      // ao trocar de aba do navegador, que estavam travando o app.
      if (newSession?.user?.id === currentUserIdRef.current) {
        return;
      }

      // Se for um login novo ou troca de usuário
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        await loadProfile(newSession.user.id);
      }
    });

    // 2. Depois resgata sessão atual (single initial load)
    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      initialLoadDone.current = true;
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        await loadProfile(s.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  async function signOut() {
    // Limpa o estado imediatamente — sem setar loading para evitar flash
    currentUserIdRef.current = null;
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setLoading(false);

    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Erro ao sair:", error);
    }
  }

  return (
    <AuthContext.Provider value={{ user, session, profile, isAdmin, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
