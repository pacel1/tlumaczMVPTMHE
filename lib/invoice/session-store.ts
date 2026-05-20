import type { Invoice, LanguageCode } from "@/types/invoice";

interface StoredInvoice {
  invoice: Invoice;
  warnings: string[];
  sourceHash: string;
}

interface StoredTranslation {
  invoice: Invoice;
  usedAi: boolean;
}

const invoices = new Map<string, StoredInvoice>();
const invoiceIdsByHash = new Map<string, string>();
const translations = new Map<string, StoredTranslation>();

export function createInvoiceId() {
  return crypto.randomUUID();
}

export function saveInvoice(params: {
  invoice: Invoice;
  sourceHash: string;
  warnings: string[];
}) {
  const existingId = invoiceIdsByHash.get(params.sourceHash);
  if (existingId) {
    const existing = invoices.get(existingId);
    if (existing) {
      return {
        invoiceId: existingId,
        invoice: existing.invoice,
        warnings: existing.warnings,
        isNew: false
      };
    }
  }

  const invoiceId = createInvoiceId();
  invoices.set(invoiceId, {
    invoice: params.invoice,
    warnings: params.warnings,
    sourceHash: params.sourceHash
  });
  invoiceIdsByHash.set(params.sourceHash, invoiceId);

  return {
    invoiceId,
    invoice: params.invoice,
    warnings: params.warnings,
    isNew: true
  };
}

export function getInvoice(invoiceId: string) {
  return invoices.get(invoiceId);
}

export function getTranslation(params: {
  invoiceId: string;
  language: LanguageCode;
  bilingual: boolean;
}) {
  return translations.get(translationKey(params));
}

export function saveTranslation(params: {
  invoiceId: string;
  language: LanguageCode;
  bilingual: boolean;
  invoice: Invoice;
  usedAi: boolean;
}) {
  translations.set(translationKey(params), {
    invoice: params.invoice,
    usedAi: params.usedAi
  });
}

function translationKey(params: {
  invoiceId: string;
  language: LanguageCode;
  bilingual: boolean;
}) {
  return `${params.invoiceId}:${params.language}:${params.bilingual ? "bilingual" : "translated"}`;
}
