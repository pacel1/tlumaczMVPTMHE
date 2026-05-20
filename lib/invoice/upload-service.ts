import type { Invoice } from "@/types/invoice";
import { saveInvoice } from "@/lib/invoice/session-store";
import { sha256Hex } from "@/lib/invoice/source-hash";
import { buildSyntheticFa3Xml } from "@/lib/mf-fa3/invoice-to-fa3-xml";
import { buildKsefXmlVerificationLink } from "@/lib/xml/verification";
import { parseKsefXml } from "@/lib/xml/parser";

export interface UploadResult {
  invoice: Invoice;
  invoiceId: string;
  isNew: boolean;
  warnings: string[];
}

export interface UploadOptions {
  file: File;
}

export class UploadError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "UploadError";
  }
}

export async function uploadInvoice({ file }: UploadOptions): Promise<UploadResult> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const hash = await sha256Hex(bytes);
  const sourceType = detectSourceType(file);

  if (sourceType === "xml") {
    return uploadXml({ bytes, hash });
  }
  return uploadPdf({ bytes, hash });
}

async function uploadXml(opts: {
  bytes: Buffer;
  hash: string;
}): Promise<UploadResult> {
  const xml = new TextDecoder().decode(opts.bytes);
  const parsed = parseKsefXml(xml);
  if (!parsed.ok) {
    throw new UploadError(parsed.error, 422);
  }
  const sourceBytes = new Uint8Array(opts.bytes).buffer;
  const qrLink = await buildKsefXmlVerificationLink(
    sourceBytes,
    parsed.invoice.issueDate,
    parsed.invoice.seller.vatId
  );
  const invoice: Invoice = {
    ...parsed.invoice,
    sourceXml: xml,
    verification: qrLink
      ? {
          ...parsed.invoice.verification,
          qrLink
        }
      : parsed.invoice.verification
  };
  const warnings = qrLink
    ? parsed.warnings
    : [...parsed.warnings, "Unable to build KSeF XML verification link: missing seller NIP or issue date."];

  return saveInvoice({ invoice, sourceHash: opts.hash, warnings });
}

async function uploadPdf(opts: {
  bytes: Buffer;
  hash: string;
}): Promise<UploadResult> {
  const { parseKsefPdf } = await import("@/lib/pdf/parser");
  const parsed = await parseKsefPdf(opts.bytes);
  if (!parsed.ok) {
    throw new UploadError(parsed.error, 422);
  }

  const invoice = withSyntheticPdfSourceXml(parsed.invoice);
  const warnings = [
    ...parsed.warnings,
    "PDF rendered through reconstructed FA(3) XML; original XML was not provided."
  ];

  return saveInvoice({ invoice, sourceHash: opts.hash, warnings });
}

function withSyntheticPdfSourceXml(invoice: Invoice): Invoice {
  return {
    ...invoice,
    sourceXml: buildSyntheticFa3Xml(invoice)
  };
}

function detectSourceType(file: File): "xml" | "pdf" {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (
    file.type === "application/xml" ||
    file.type === "text/xml" ||
    name.endsWith(".xml")
  ) {
    return "xml";
  }
  throw new UploadError(`Unsupported file type: ${file.type || file.name}`, 415);
}
