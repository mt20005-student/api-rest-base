"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOutIcon, MenuIcon, RefreshCwIcon } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import type { AuthUser } from "@/lib/api/types";
import { API_BASE_URL } from "@/lib/api/client";
import { healthApi, queryKeys } from "@/lib/api/resources";
import { useApiQuery } from "@/lib/hooks/use-api";
import { isActivePath, navigation } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/" onClick={onNavigate} className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-brass/40 bg-sidebar-accent font-serif text-lg leading-none text-brass">
        NE
      </span>
      <span className="flex flex-col">
        <span className="font-serif text-[19px] leading-tight tracking-tight text-sidebar-foreground">
          Nueva España
        </span>
        <span className="mt-0.5 text-[10.5px] font-medium uppercase tracking-[0.2em] text-sidebar-muted">
          Gestión funeraria
        </span>
      </span>
    </Link>
  );
}

function ApiStatusPanel() {
  const { data, error, isLoading, mutate } = useApiQuery(queryKeys.health, healthApi.check);

  const mode = error ? "offline" : data?.backend === "demo" ? "demo" : data ? "rust" : "loading";

  const config = {
    rust: { label: "API Rust conectada", dot: "bg-brass", text: "text-brass" },
    demo: { label: "Datos de demostración", dot: "bg-warning", text: "text-warning" },
    offline: { label: "API sin conexión", dot: "bg-destructive", text: "text-destructive" },
    loading: { label: "Verificando conexión…", dot: "bg-sidebar-muted", text: "text-sidebar-muted" },
  }[mode];

  return (
    <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-[12px] font-medium text-sidebar-foreground">
          <span className={cn("size-2 shrink-0 rounded-full", config.dot)} aria-hidden />
          <span className="truncate">{config.label}</span>
        </span>
        <button
          type="button"
          onClick={() => void mutate()}
          aria-label="Verificar conexión con el API"
          className="rounded p-1 text-sidebar-muted transition-colors hover:bg-sidebar-border/60 hover:text-sidebar-foreground"
        >
          <RefreshCwIcon className={cn("size-3.5", isLoading && "animate-spin")} />
        </button>
      </div>
      <p className="mt-1.5 truncate font-mono text-[10.5px] text-sidebar-muted">{API_BASE_URL}</p>
    </div>
  );
}

function SidebarContent({
  pathname,
  user,
  onLogout,
  onNavigate,
}: {
  pathname: string;
  user: AuthUser;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="px-5 pb-5 pt-6">
        <Brand onNavigate={onNavigate} />
      </div>
      <div className="mx-5 h-px bg-sidebar-border" aria-hidden />
      <nav
        aria-label="Navegación principal"
        className="scrollbar-thin flex-1 overflow-y-auto px-3 py-5"
      >
        <div className="flex flex-col gap-6">
          {navigation.map((section) => (
            <div key={section.label} className="flex flex-col gap-1">
              <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-sidebar-muted/80">
                {section.label}
              </p>
              {section.items.map((item) => {
                const active = isActivePath(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] transition-colors",
                      active
                        ? "bg-sidebar-accent font-medium text-sidebar-foreground"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                    )}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-brass"
                        aria-hidden
                      />
                    )}
                    <Icon
                      className={cn(
                        "size-[18px] shrink-0",
                        active
                          ? "text-brass"
                          : "text-sidebar-muted group-hover:text-sidebar-foreground",
                      )}
                      strokeWidth={1.75}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </nav>
      <div className="space-y-3 px-4 pb-5 pt-2">
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-sidebar-border px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-sidebar-foreground">{user.nombre}</p>
            <p className="truncate text-[10px] text-sidebar-muted">{user.email}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            onClick={() => {
              onLogout();
              onNavigate?.();
            }}
            className="shrink-0 text-sidebar-muted hover:text-sidebar-foreground"
          >
            <LogOutIcon className="size-4" />
          </Button>
        </div>
        <ApiStatusPanel />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isReady, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (isReady && !user) router.replace("/login");
  }, [isReady, user, router]);

  if (!isReady || !user) {
    return <div className="min-h-dvh bg-background" aria-label="Verificando sesión" />;
  }

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-[268px] shrink-0 border-r border-sidebar-border lg:block">
        <SidebarContent pathname={pathname} user={user} onLogout={handleLogout} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Abrir navegación">
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[286px] border-sidebar-border bg-sidebar p-0 text-sidebar-foreground [&>button]:text-sidebar-muted"
            >
              <SheetTitle className="sr-only">Navegación principal</SheetTitle>
              <SheetDescription className="sr-only">
                Módulos del sistema de gestión funeraria
              </SheetDescription>
              <SidebarContent
                pathname={pathname}
                user={user}
                onLogout={handleLogout}
                onNavigate={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>
          <Link href="/" className="font-serif text-lg tracking-tight text-foreground">
            Nueva España
          </Link>
          <span className="size-9" aria-hidden />
        </header>

        <main className="flex-1">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
