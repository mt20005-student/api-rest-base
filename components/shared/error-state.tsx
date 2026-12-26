"use client";

import type { ReactNode } from "react";
import { CircleAlertIcon, RotateCwIcon } from "lucide-react";
import { getErrorMessage } from "@/lib/api/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  error?: unknown;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({
  title = "No se pudo cargar la información",
  error,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const message = error
    ? getErrorMessage(error)
    : "Ocurrió un problema al comunicarse con el API.";

  return (
    <Alert variant="destructive" className={className}>
      <CircleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        {onRetry || action ? (
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RotateCwIcon data-icon="inline-start" />
                Reintentar
              </Button>
            ) : null}
            {action}
          </div>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
