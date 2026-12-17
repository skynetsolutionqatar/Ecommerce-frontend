import * as Yup from "yup";
import { parseQatarWhatsAppPhone, WHATSAPP_PHONE_ERROR } from "@/lib/whatsapp-otp";
import type { OrderAlertRecipient } from "@/types/order-alerts.types";

/** UX copy of the backend limits; the backend enforces them. */
export const MAX_ORDER_ALERT_RECIPIENTS = 5;
export const MAX_ORDER_ALERT_NAME = 40;

export function orderAlertRecipientSchema(existing: OrderAlertRecipient[]) {
  return Yup.object({
    name: Yup.string()
      .trim()
      .required("Enter a name")
      .max(MAX_ORDER_ALERT_NAME, `Name must be ${MAX_ORDER_ALERT_NAME} characters or fewer`),
    phone: Yup.string()
      .required(WHATSAPP_PHONE_ERROR)
      .test("qatar", WHATSAPP_PHONE_ERROR, (v) => Boolean(parseQatarWhatsAppPhone(v ?? "")))
      .test("unique", "That number is already in the list", (v) => {
        const phone = parseQatarWhatsAppPhone(v ?? "");
        return !existing.some((r) => r.phone === phone);
      }),
  });
}

export const toRecipientInputs = (recipients: OrderAlertRecipient[]) =>
  recipients.map(({ id, name, phone }) => ({ id, name, phone }));
