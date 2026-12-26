"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type EntityFieldType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "select"
  | "switch"
  | "email"
  | "tel";

export interface EntityFieldOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface EntityField {
  name: string;
  label: string;
  type: EntityFieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: EntityFieldOption[];
  step?: string;
  min?: number;
  max?: number;
  maxDate?: string;
  fullWidth?: boolean;
  disabledOnEdit?: boolean;
  hideOnEdit?: boolean;
  /** Cómo se envía el valor al API. Los decimales van como string; los IDs como number. */
  valueType?: "string" | "number";
  defaultValue?: string | boolean;
}

type FormValue = string | boolean;

function buildInitialState(
  fields: EntityField[],
  initialValues: Record<string, unknown> | undefined,
): Record<string, FormValue> {
  const state: Record<string, FormValue> = {};
  for (const field of fields) {
    const raw = initialValues?.[field.name];
    if (field.type === "switch") {
      state[field.name] = raw === undefined || raw === null ? Boolean(field.defaultValue) : Boolean(raw);
      continue;
    }
    if (raw === undefined || raw === null) {
      state[field.name] = field.defaultValue === undefined ? "" : String(field.defaultValue);
      continue;
    }
    if (field.type === "date" && typeof raw === "string") {
      state[field.name] = raw.slice(0, 10);
      continue;
    }
    state[field.name] = String(raw);
  }
  return state;
}

function validateFields(
  fields: EntityField[],
  values: Record<string, FormValue>,
  isEdit: boolean,
) {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.type === "switch") continue;
    if (isEdit && field.hideOnEdit) continue;

    const text = String(values[field.name] ?? "").trim();
    if (field.required && (!text || text === "__none__")) {
      errors[field.name] =
        field.type === "select" ? "Selecciona una opción" : "Este campo es obligatorio";
      continue;
    }
    if (!text || text === "__none__") continue;

    if (field.type === "number" || field.valueType === "number") {
      const numeric = Number(text);
      if (!Number.isFinite(numeric)) {
        errors[field.name] = "Ingresa un valor numérico válido";
        continue;
      }
      if (field.min !== undefined && numeric < field.min) {
        errors[field.name] = `El valor mínimo es ${field.min}`;
        continue;
      }
      if (field.max !== undefined && numeric > field.max) {
        errors[field.name] = `El valor máximo es ${field.max}`;
        continue;
      }
    }
    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      errors[field.name] = "Ingresa un correo electrónico válido";
    }
  }
  return errors;
}

function serializeFields(
  fields: EntityField[],
  values: Record<string, FormValue>,
  isEdit: boolean,
) {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    if (isEdit && field.hideOnEdit) continue;
    const raw = values[field.name];

    if (field.type === "switch") {
      payload[field.name] = Boolean(raw);
      continue;
    }

    const text = String(raw ?? "").trim();
    if (!text || text === "__none__") {
      if (field.required) continue;
      payload[field.name] = null;
      continue;
    }

    if (field.valueType === "number" || field.type === "number") {
      payload[field.name] = field.valueType === "number" ? Number(text) : text;
    } else {
      payload[field.name] = text;
    }
  }
  return payload;
}

interface EntityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fields: EntityField[];
  initialValues?: Record<string, unknown>;
  isEdit?: boolean;
  submitLabel?: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}

export function EntityFormDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initialValues,
  isEdit = false,
  submitLabel,
  onSubmit,
}: EntityFormDialogProps) {
  const formId = useId();
  const [values, setValues] = useState<Record<string, FormValue>>(() =>
    buildInitialState(fields, initialValues),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateValue = (name: string, value: FormValue) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateFields(fields, values, isEdit);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await onSubmit(serializeFields(fields, values, isEdit));
    } catch {
      // El toast de error lo muestra la mutación; el diálogo permanece abierto.
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderControl = (field: EntityField) => {
    const id = `${formId}-${field.name}`;
    const error = errors[field.name];
    const invalid = Boolean(error);
    const value = values[field.name];
    const disabled = Boolean(isEdit && field.disabledOnEdit);

    if (field.type === "switch") {
      return (
        <Field
          key={field.name}
          orientation="horizontal"
          className="items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5 sm:col-span-2"
        >
          <FieldContent>
            <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
            {field.help ? <FieldDescription>{field.help}</FieldDescription> : null}
          </FieldContent>
          <Switch
            id={id}
            checked={Boolean(value)}
            onCheckedChange={(checked) => updateValue(field.name, checked)}
            disabled={disabled}
          />
        </Field>
      );
    }

    let control: ReactNode;
    if (field.type === "textarea") {
      control = (
        <Textarea
          id={id}
          value={String(value ?? "")}
          onChange={(event) => updateValue(field.name, event.target.value)}
          placeholder={field.placeholder}
          aria-invalid={invalid || undefined}
          aria-required={field.required || undefined}
          disabled={disabled}
          rows={3}
          className="min-h-[84px]"
        />
      );
    } else if (field.type === "select") {
      const current = String(value ?? "");
      const options = field.options ?? [];
      control = (
        <Select
          value={current}
          onValueChange={(next) => updateValue(field.name, next)}
          disabled={disabled}
        >
          <SelectTrigger
            id={id}
            className="w-full"
            aria-invalid={invalid || undefined}
            aria-required={field.required || undefined}
          >
            <SelectValue placeholder={field.placeholder ?? "Seleccionar…"} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {!field.required ? (
                <SelectItem value="__none__">{field.placeholder ?? "Sin seleccionar"}</SelectItem>
              ) : null}
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      );
    } else {
      const inputType =
        field.type === "number"
          ? "number"
          : field.type === "date"
            ? "date"
            : field.type === "email"
              ? "email"
              : field.type === "tel"
                ? "tel"
                : "text";
      control = (
        <Input
          id={id}
          type={inputType}
          value={String(value ?? "")}
          onChange={(event) => updateValue(field.name, event.target.value)}
          placeholder={field.placeholder}
          aria-invalid={invalid || undefined}
          aria-required={field.required || undefined}
          disabled={disabled}
          step={field.type === "number" ? (field.step ?? "any") : undefined}
          min={field.type === "number" ? field.min : undefined}
          max={field.type === "number" ? field.max : field.type === "date" ? field.maxDate : undefined}
          inputMode={field.type === "number" ? "decimal" : undefined}
        />
      );
    }

    return (
      <Field
        key={field.name}
        data-invalid={invalid || undefined}
        className={cn(field.fullWidth && "sm:col-span-2")}
      >
        <FieldLabel htmlFor={id}>
          {field.label}
          {field.required ? (
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          ) : null}
        </FieldLabel>
        {control}
        {error ? (
          <FieldError>{error}</FieldError>
        ) : field.help ? (
          <FieldDescription>{field.help}</FieldDescription>
        ) : null}
      </Field>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-medium tracking-tight">
            {title}
          </DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {fields
              .filter((field) => !(isEdit && field.hideOnEdit))
              .map((field) => renderControl(field))}
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              {submitLabel ?? (isEdit ? "Guardar cambios" : "Crear registro")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
