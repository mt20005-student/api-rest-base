"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, KeyRoundIcon, MailIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth/auth-provider";
import { getErrorMessage } from "@/lib/api/client";

export default function LoginPage() {
  const router = useRouter();
  const { user, isReady, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isReady && user) router.replace("/");
  }, [isReady, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (loginError) {
      setError(getErrorMessage(loginError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-sidebar px-4 py-10 text-sidebar-foreground">
      <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full border border-brass/10" />
      <div className="pointer-events-none absolute -bottom-48 -right-36 size-[34rem] rounded-full border border-brass/10" />
      <div className="pointer-events-none absolute -bottom-24 -right-12 size-[26rem] rounded-full border border-brass/10" />

      <section className="relative z-10 w-full max-w-[440px]">
        <header className="mb-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-xl border border-brass/45 bg-sidebar-accent font-serif text-2xl text-brass">
            NE
          </span>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-brass">
            Funeraria Nueva España
          </p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">Bienvenido de nuevo</h1>
          <p className="mt-2 text-sm text-sidebar-muted">Ingresa para continuar al sistema de gestión.</p>
        </header>

        <div className="rounded-xl border border-sidebar-border bg-background p-6 text-foreground shadow-2xl shadow-black/15 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-semibold">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-muted-foreground">Usa las credenciales de tu cuenta.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">Correo electrónico</label>
              <div className="relative">
                <MailIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nombre@empresa.com"
                  className="h-11 pl-10"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  maxLength={254}
                  disabled={!isReady || isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">Contraseña</label>
              <div className="relative">
                <KeyRoundIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  className="h-11 pl-10"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  maxLength={128}
                  disabled={!isReady || isSubmitting}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" className="h-11 w-full" disabled={!isReady || isSubmitting}>
              {isSubmitting ? "Verificando…" : "Ingresar"}
              {!isSubmitting && <ArrowRightIcon className="size-4" aria-hidden />}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-sidebar-muted">
          Acceso restringido a usuarios autorizados. Si no tienes una cuenta, contacta con el administrador.
        </p>
      </section>
    </main>
  );
}
