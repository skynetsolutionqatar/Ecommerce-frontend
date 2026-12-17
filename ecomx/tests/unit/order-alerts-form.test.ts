import { describe, expect, it } from "vitest";
import { orderAlertRecipientSchema, toRecipientInputs } from "@/lib/admin/order-alerts-form";

const existing = [{ id: "r1", name: "Owner", phone: "97455000001", lastSend: null }];
const error = (values: { name: string; phone: string }) =>
  orderAlertRecipientSchema(existing)
    .validate(values)
    .then(() => null)
    .catch((e: Error) => e.message);

describe("order alert recipients", () => {
  it("accepts a new Qatar mobile", async () => {
    expect(await error({ name: "Dispatch", phone: "5500 0002" })).toBeNull();
  });

  it("rejects blank names, non-Qatar numbers and duplicates", async () => {
    expect(await error({ name: " ", phone: "55000002" })).toMatch(/name/i);
    expect(await error({ name: "A", phone: "919876543210" })).toMatch(/Qatar/);
    expect(await error({ name: "A", phone: "+974 5500 0001" })).toMatch(/already/);
  });

  it("builds the save payload without server-only fields", () => {
    expect(toRecipientInputs(existing)).toEqual([
      { id: "r1", name: "Owner", phone: "97455000001" },
    ]);
  });
});
