import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { isSupabaseConfigured, requireSupabase, supabase } from "../lib/supabase";

type GuardState = "loading" | "allowed" | "denied" | "unconfigured";

export function AdminGuard({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GuardState>(
    isSupabaseConfigured ? "loading" : "unconfigured",
  );

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const adminClient = requireSupabase();
    let active = true;

    async function checkAccess() {
      try {
        const { data: sessionData, error: sessionError } =
          await adminClient.auth.getSession();
        if (sessionError) throw sessionError;

        if (!sessionData.session) {
          if (active) setState("denied");
          return;
        }

        const { data: isAdmin, error: roleError } =
          await adminClient.rpc("is_site_admin");
        if (roleError) throw roleError;
        if (active) setState(isAdmin ? "allowed" : "denied");
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : "Falha ao verificar acesso.";
        console.error("Falha ao verificar o acesso administrativo:", message);
        if (active) setState("denied");
      }
    }

    void checkAccess();
    return () => {
      active = false;
    };
  }, []);

  if (state === "loading") {
    return <main className="admin-message"><p>Verificando acesso...</p></main>;
  }
  if (state === "unconfigured") {
    return (
      <main className="admin-message">
        <h1>Supabase ainda não configurado</h1>
        <p>Defina as variáveis públicas no <code>.env.local</code> e execute as migrations.</p>
        <Link className="button" to="/">Voltar ao site</Link>
      </main>
    );
  }
  if (state === "denied") return <Navigate to="/admin/login" replace />;
  return children;
}
