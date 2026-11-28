-- GCash (Send Money + screenshot) becomes a payment method; checkout now offers GCash,
-- bank-to-bank transfer and cash on delivery (client decision, Nov 2026).
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'GCASH' BEFORE 'BANK_TRANSFER';
