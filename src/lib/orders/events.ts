import "server-only";

/**
 * Order lifecycle hooks. Notifications (Stage 6) and CRM sync (Stage 7) attach here so the
 * checkout and payment code stay unaware of them. Hooks must never throw into the caller.
 */
export async function onOrderCreated(orderId: string): Promise<void> {
  void orderId;
}

export async function onOrderPaid(orderId: string): Promise<void> {
  void orderId;
}

export async function onPaymentProofUploaded(orderId: string): Promise<void> {
  void orderId;
}
