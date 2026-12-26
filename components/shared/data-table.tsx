"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableFilterConfig {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  ariaLabel: string;
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string | number;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  search?: { placeholder?: string; getText: (row: T) => string };
  filter?: DataTableFilterConfig;
  toolbar?: ReactNode;
  pageSize?: number;
}

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  isLoading = false,
  emptyTitle = "Sin registros",
  emptyDescription,
  emptyIcon: EmptyIcon,
  search,
  filter,
  toolbar,
  pageSize = 10,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filteredRows = useMemo(() => {
    if (!search || !query.trim()) return rows;
    const needle = normalizeText(query.trim());
    return rows.filter((row) => normalizeText(search.getText(row)).includes(needle));
  }, [rows, query, search]);

  useEffect(() => {
    setPage(1);
  }, [query, rows.length, filter?.value]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleRows = filteredRows.slice(startIndex, startIndex + pageSize);
  const rangeStart = filteredRows.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + pageSize, filteredRows.length);
  const hasActiveSearch = Boolean(search && query.trim());

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      {search || filter || toolbar ? (
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            {search ? (
              <div className="relative w-full sm:max-w-xs">
                <SearchIcon
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={search.placeholder ?? "Buscar…"}
                  aria-label={search.placeholder ?? "Buscar"}
                  className="pl-9"
                />
              </div>
            ) : null}
            {filter ? (
              <Select value={filter.value} onValueChange={filter.onChange}>
                <SelectTrigger className="w-full sm:w-[210px]" aria-label={filter.ariaLabel}>
                  <SelectValue placeholder="Filtrar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {filter.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            ) : null}
          </div>
          {toolbar ? <div className="flex items-center gap-2">{toolbar}</div> : null}
        </div>
      ) : null}

      {!isLoading && rows.length === 0 ? (
        <div className="p-4 sm:p-6">
          <Empty className="border border-dashed border-border bg-muted/25 py-10">
            <EmptyHeader>
              {EmptyIcon ? (
                <EmptyMedia variant="icon">
                  <EmptyIcon />
                </EmptyMedia>
              ) : null}
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              {emptyDescription ? <EmptyDescription>{emptyDescription}</EmptyDescription> : null}
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {columns.map((column) => (
                  <TableHead
                    key={column.id}
                    className={cn(
                      "h-10 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground",
                      column.className,
                    )}
                  >
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, rowIndex) => (
                  <TableRow key={`skeleton-${rowIndex}`}>
                    {columns.map((column) => (
                      <TableCell key={column.id}>
                        <Skeleton className="h-4 w-full min-w-12 max-w-40" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : visibleRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="py-10 text-center">
                    <p className="text-sm text-muted-foreground">
                      No hay resultados para tu búsqueda.
                    </p>
                    {hasActiveSearch ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => setQuery("")}
                      >
                        Limpiar búsqueda
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ) : (
                visibleRows.map((row) => (
                  <TableRow key={getRowId(row)} className="align-middle">
                    {columns.map((column) => (
                      <TableCell key={column.id} className={cn(column.className)}>
                        {column.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {!isLoading && filteredRows.length > 0 ? (
        <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular">
            Mostrando <span className="font-medium text-foreground">{rangeStart}</span>–
            <span className="font-medium text-foreground">{rangeEnd}</span> de{" "}
            <span className="font-medium text-foreground">{filteredRows.length}</span>{" "}
            {filteredRows.length === 1 ? "registro" : "registros"}
          </p>
          <div className="flex items-center gap-2">
            <span className="tabular text-xs">
              Página {safePage} de {totalPages}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Página anterior"
              disabled={safePage <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Página siguiente"
              disabled={safePage >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
