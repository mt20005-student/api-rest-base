import type { Metadata } from "next";
import { PanelDashboard } from "@/components/panel/panel-dashboard";

export const metadata: Metadata = {
  title: "Panel general",
};

export default function PanelPage() {
  return <PanelDashboard />;
}
