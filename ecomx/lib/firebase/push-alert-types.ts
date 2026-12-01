/** Customer-facing order alerts sent via FCM (independent toggles not stored server-side yet). */
export const ORDER_PUSH_ALERTS = [
  { id: "placed", title: "Order received", description: "When you place an order" },
  { id: "confirmed", title: "Order confirmed", description: "Payment or COD confirmed" },
  { id: "processing", title: "Being prepared", description: "Warehouse is packing your order" },
  { id: "shipped", title: "Shipped", description: "On the way with tracking when available" },
  { id: "delivered", title: "Delivered", description: "Order completed" },
  { id: "status", title: "Cancellations", description: "If an order is cancelled" },
] as const;