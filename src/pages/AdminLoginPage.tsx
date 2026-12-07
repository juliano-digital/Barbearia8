import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Scissors } from "lucide-react";
import { isSupabaseConfigured, requireSupabase } from "../lib/supabase";
import { PwaInstallPrompt } from "../components/PwaInstallPrompt";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isSupabaseConfigured) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          <h1>Configure o Supabase</h1>
          <p>Adicione as variáveis públicas em <code>.env.local</code> e execute as migrations para habilitar o painel.</p>
          <Link className="button" to="/">Voltar ao site</Link>
        </div>
      </main>
    );
  }

  const client = requireSupabase();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const { error: authError } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError("E-mail ou senha inválidos.");
        return;
      }

      const { data: isAdmin, error: roleError } = await client.rpc("is_site_admin");
      if (roleError || !isAdmin) {
        const { error: signOutError } = await client.auth.signOut();
        const detail = roleError?.message ?? signOutError?.message;
        if (detail) console.error("Acesso administrativo negado:", detail);
        setError(roleError
          ? "Não foi possível verificar sua permissão. Confirme se as migrations do Supabase foram aplicadas."
          : signOutError
            ? "A conta ainda não tem acesso administrativo e não foi possível encerrar a sessão."
            : "Conta autenticada, mas sem acesso ao painel. Crie o usuário no Supabase Auth e execute supabase/bootstrap_admin.sql.");
        return;
      }

      navigate("/admin", { replace: true });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Falha na autenticação.";
      console.error("Falha na autenticação administrativa:", message);
      setError("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <Link to="/" className="admin-login-brand"><Scissors size={19} /> FIO BRUTO</Link>
        <h1>Entrar no painel</h1>
        <label htmlFor="admin-email">E-mail</label>
        <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <label htmlFor="admin-password">Senha</label>
        <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="button form-submit" type="submit" disabled={submitting}>
          {submitting ? "Verificando..." : "Entrar"}
        </button>
        <PwaInstallPrompt app="admin" />
        <p className="admin-login-note">A criação de contas é restrita ao administrador do Supabase.</p>
      </form>
    </main>
  );
}
