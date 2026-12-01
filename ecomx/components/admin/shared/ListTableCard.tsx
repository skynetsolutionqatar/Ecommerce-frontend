"use client";

import { adminPanelCard } from "@/lib/admin/card-styles";
import { cn } from "@/lib/utils";

interface ListTableCardProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export default function ListTableCard({ children, footer }: ListTableCardProps) {
  return (
    <div className={cn(adminPanelCard, "relative overflow-x-auto")}>
      {children}
      {footer}
    </div>
  );
}
