import { authStorageKey, supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthStateChange(
  callback: (session: Session | null) => void,
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => subscription.unsubscribe();
}

export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/`,
    },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (navigator.onLine) {
    const { error } = await supabase.auth.signOut();
    if (!error) return;
  }
  // With an expired token and no server, supabase-js keeps the session; drop it first.
  localStorage.removeItem(authStorageKey);
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}
