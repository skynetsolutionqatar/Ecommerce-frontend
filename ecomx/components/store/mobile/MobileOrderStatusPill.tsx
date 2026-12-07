import { ORDER_STATUS, ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/Constant";

const TONE: Record<OrderStatus, string> = {
  [ORDER_STATUS.PENDING]: "bg-amber-50 text-amber-800",
  [ORDER_STATUS.CONFIRMED]: "bg-blue-50 text-[#0a255d]",
  [ORDER_STATUS.PROCESSING]: "bg-blue-50 text-[#0a255d]",
  [ORDER_STATUS.SHIPPED]: "bg-sky-50 text-sky-800",
  [ORDER_STATUS.DELIVERED]: "bg-emerald-50 text-emerald-800",
  [ORDER_STATUS.CANCELLED]: "bg-red-50 text-red-700",
  [ORDER_STATUS.REFUNDED]: "bg-gray-100 text-gray-600",
};

export default function MobileOrderStatusPill({ status }: { status: string }) {
  const key = status as OrderStatus;
  const tone = TONE[key] ?? TONE[ORDER_STATUS.PENDING];
  const label = ORDER_STATUS_LABEL[key] ?? status;

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-extrabold ${tone}`}>{label}</span>
  );
}