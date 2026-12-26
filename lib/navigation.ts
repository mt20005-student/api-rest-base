import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  BookHeart,
  Boxes,
  Building2,
  ClipboardList,
  LayoutGrid,
  LibraryBig,
  Package,
  ReceiptText,
  ScrollText,
  ShoppingCart,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const navigation: NavSection[] = [
  {
    label: "Operación",
    items: [
      { href: "/", label: "Panel general", icon: LayoutGrid },
      { href: "/servicios", label: "Servicios funerarios", icon: BookHeart },
      { href: "/ventas", label: "Ventas", icon: ReceiptText },
      { href: "/compras", label: "Compras", icon: ShoppingCart },
    ],
  },
  {
    label: "Inventario",
    items: [
      { href: "/articulos", label: "Artículos", icon: Package },
      { href: "/movimientos", label: "Kardex", icon: ArrowLeftRight },
      { href: "/conteos", label: "Conteos físicos", icon: ClipboardList },
      { href: "/paquetes", label: "Paquetes", icon: Boxes },
    ],
  },
  {
    label: "Directorio",
    items: [{ href: "/proveedores", label: "Proveedores", icon: Building2 }],
  },
  {
    label: "Configuración",
    items: [
      { href: "/catalogos", label: "Catálogos", icon: LibraryBig },
      { href: "/auditoria", label: "Auditoría", icon: ScrollText },
    ],
  },
];

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
