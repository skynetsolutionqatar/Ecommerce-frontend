export interface OrderAlertLastSend {
  status: "accepted" | "failed";
  at: string;
  orderNumber: string;
  error: string | null;
}

export interface OrderAlertRecipient {
  id: string;
  name: string;
  /** Digits only, `974XXXXXXXX` */
  phone: string;
  lastSend: OrderAlertLastSend | null;
}

export interface OrderAlertSettings {
  enabled: boolean;
  recipients: OrderAlertRecipient[];
  /** Version of the list; sent back with every list save. */
  version: number;
  /** False when the backend has no WhatsApp order template set. */
  configured: boolean;
}

export interface UpdateOrderAlertsPayload {
  enabled?: boolean;
  recipients?: { id?: string; name: string; phone: string }[];
  version?: number;
}
