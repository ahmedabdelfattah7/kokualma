/**
 * Payment methods. There is no online payment: cash on delivery, or a manual transfer
 * (Vodafone Cash / InstaPay) that the owner checks before confirming the order.
 */
export const PAYMENT_METHODS = ["cod", "vodafone_cash", "instapay"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type TransferMethod = Exclude<PaymentMethod, "cod">;

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  vodafone_cash: "Vodafone Cash",
  instapay: "InstaPay",
};

/** Settings keys holding the owner's receiving number/address. Unset = method not offered. */
export const PAYMENT_SETTING_KEYS: Record<TransferMethod, string> = {
  vodafone_cash: "payment_vodafone_cash_number",
  instapay: "payment_instapay_address",
};
