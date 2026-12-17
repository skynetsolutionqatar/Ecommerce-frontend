"use client";

import { useState } from "react";
import { useFormik } from "formik";
import { Send, Trash2 } from "lucide-react";
import BackPanel from "@/components/admin/utils/BackPanel";
import PageHeader from "@/components/admin/utils/PageHeader";
import DeleteDialog from "@/components/admin/utils/DeleteDialog";
import FormSection from "@/components/admin/form/FormSection";
import { colors } from "@/components/admin/utils/Colors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrderAlertMutations, useOrderAlerts } from "@/hooks/useOrderAlerts";
import {
  MAX_ORDER_ALERT_RECIPIENTS,
  orderAlertRecipientSchema,
  toRecipientInputs,
} from "@/lib/admin/order-alerts-form";
import { adminType } from "@/lib/admin/typography";
import { showError, showSuccess } from "@/lib/toast";
import { cn, formatDateTime } from "@/lib/utils";
import { formatWhatsAppPhone } from "@/lib/whatsapp-otp";
import type { OrderAlertRecipient, UpdateOrderAlertsPayload } from "@/types/order-alerts.types";

export default function OrderAlertsPage() {
  const { data, isLoading } = useOrderAlerts();
  const { update, sendTest } = useOrderAlertMutations();
  const [removing, setRemoving] = useState<OrderAlertRecipient | null>(null);
  const recipients = data?.recipients ?? [];
  const full = recipients.length >= MAX_ORDER_ALERT_RECIPIENTS;

  // Every change saves immediately, so the test button always matches what is stored.
  const save = async (payload: UpdateOrderAlertsPayload, message: string) => {
    try {
      await update.mutateAsync(payload);
      showSuccess(message);
      return true;
    } catch (err) {
      showError(err, "Could not save order alerts");
      return false;
    }
  };

  const formik = useFormik({
    initialValues: { name: "", phone: "" },
    validationSchema: orderAlertRecipientSchema(recipients),
    onSubmit: async (values, { resetForm }) => {
      const saved = await save(
        { recipients: [...toRecipientInputs(recipients), values], version: data?.version },
        "Number added"
      );
      if (saved) resetForm();
    },
  });

  const test = async (recipient: OrderAlertRecipient) => {
    try {
      await sendTest.mutateAsync(recipient.id);
      showSuccess(`Test message sent to ${recipient.name}`);
    } catch (err) {
      showError(err, "Test message failed");
    }
  };

  if (isLoading || !data) {
    return (
      <BackPanel>
        <p className={adminType.loading}>
          {isLoading ? "Loading order alerts..." : "Order alerts could not be loaded."}
        </p>
      </BackPanel>
    );
  }

  return (
    <BackPanel>
      <PageHeader
        title="Order alerts"
        description="Send a WhatsApp message to these numbers when a new order is placed."
      />

      <div className="space-y-6">
        {!data.configured ? (
          <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
            WhatsApp order alerts are not set up on the server, so no messages will be sent.
          </p>
        ) : null}

        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-foreground">
          <input
            type="checkbox"
            className={cn("h-4 w-4", colors.accent)}
            checked={data.enabled}
            disabled={update.isPending}
            onChange={(e) =>
              void save(
                { enabled: e.target.checked },
                e.target.checked ? "Order alerts on" : "Order alerts off"
              )
            }
          />
          Send WhatsApp alerts for new orders
        </label>

        <FormSection id="order-alert-numbers" title={`Numbers (${recipients.length}/${MAX_ORDER_ALERT_RECIPIENTS})`} tabScrollAnchor={false}>
          {recipients.length === 0 ? (
            <p className="text-sm text-muted-foreground">No numbers added yet.</p>
          ) : (
            <ul className="m-0 list-none divide-y divide-border p-0">
              {recipients.map((r) => (
                <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-foreground">{r.name}</p>
                    <p className="text-sm text-muted-foreground">{formatWhatsAppPhone(r.phone)}</p>
                    {r.lastSend ? (
                      <p className={cn("mt-1 break-words text-xs", r.lastSend.status === "failed" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                        {r.lastSend.status === "failed" ? "Failed" : "Sent"} · {r.lastSend.orderNumber} ·{" "}
                        {formatDateTime(r.lastSend.at)}
                        {r.lastSend.error ? ` · ${r.lastSend.error}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={!data.configured || sendTest.isPending} onClick={() => void test(r)}>
                      <Send className="mr-2 h-4 w-4" />
                      Send test message
                    </Button>
                    <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${r.name}`} disabled={update.isPending} onClick={() => setRemoving(r)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {full ? (
            <p className="mt-4 text-sm text-muted-foreground">
              You have added the maximum of {MAX_ORDER_ALERT_RECIPIENTS} numbers.
            </p>
          ) : (
            <form onSubmit={formik.handleSubmit} noValidate className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
              {(["name", "phone"] as const).map((field) => (
                <div key={field}>
                  <label htmlFor={`order-alert-${field}`} className={adminType.label}>
                    {field === "name" ? "Name" : "WhatsApp number (Qatar)"}
                  </label>
                  <Input
                    id={`order-alert-${field}`}
                    type={field === "phone" ? "tel" : "text"}
                    inputMode={field === "phone" ? "tel" : undefined}
                    placeholder={field === "phone" ? "5512 3456" : "e.g. Dispatch"}
                    aria-invalid={Boolean(formik.touched[field] && formik.errors[field])}
                    {...formik.getFieldProps(field)}
                  />
                  {formik.touched[field] && formik.errors[field] ? (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">{formik.errors[field]}</p>
                  ) : null}
                </div>
              ))}
              <Button type="submit" disabled={update.isPending} className={cn("text-white sm:mt-5", colors.mainColor)}>
                Add number
              </Button>
            </form>
          )}
        </FormSection>
      </div>

      <DeleteDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        itemName={removing?.name ?? ""}
        loading={update.isPending}
        onConfirm={async () => {
          const rest = recipients.filter((r) => r.id !== removing?.id);
          const saved = await save(
            { recipients: toRecipientInputs(rest), version: data.version },
            "Number removed"
          );
          if (!saved) throw new Error("not saved");
        }}
      />
    </BackPanel>
  );
}
