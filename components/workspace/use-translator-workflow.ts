"use client";

import { useCallback, useEffect, useState } from "react";
import type { Invoice, LanguageCode } from "@/types/invoice";

export type WorkspaceLanguageCode = LanguageCode | "pl";

export type WorkflowStatus = "idle" | "uploading" | "translating" | "generating-pdf";

export const REVIEWERS = [
  "Tomasz Bujnowski",
  "Emilia Grudzińska",
  "Wielądek Agnieszka",
  "Hanc Julia",
  "Ewa Wilk"
] as const;

export type ReviewerName = (typeof REVIEWERS)[number];

export interface UseTranslatorWorkflowResult {
  invoice: Invoice | null;
  invoiceId: string | null;
  status: WorkflowStatus;
  messages: string[];
  currentLanguage: WorkspaceLanguageCode;
  reviewerName: ReviewerName;
  bilingual: boolean;
  cachedLanguages: Set<LanguageCode>;
  previewPdfUrl: string | null;
  isPreparingPreview: boolean;
  setCurrentLanguage(lang: WorkspaceLanguageCode): void;
  setReviewerName(name: ReviewerName): void;
  setBilingual(value: boolean): void;
  upload(file: File): Promise<void>;
  loadSample(): Promise<void>;
  translateCurrent(): Promise<void>;
  downloadPdf(): Promise<void>;
  reset(): void;
}

type JsonObject = Record<string, unknown>;

type UploadPayload = {
  invoice?: Invoice;
  invoiceId?: string;
  warnings?: string[];
  isNew?: boolean;
  error?: string;
};

type TranslatePayload = {
  invoice?: Invoice;
  error?: string;
};

/**
 * Default language is "pl" — the user sees the official MF-compatible Polish
 * layout immediately on upload (no translation cost). They click a language pill
 * to translate.
 */
const DEFAULT_LANGUAGE: WorkspaceLanguageCode = "pl";
const DEFAULT_BILINGUAL = false;
const DEFAULT_REVIEWER: ReviewerName = REVIEWERS[0];

export function useTranslatorWorkflow(): UseTranslatorWorkflowResult {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [sourceInvoice, setSourceInvoice] = useState<Invoice | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [status, setStatus] = useState<WorkflowStatus>("idle");
  const [messages, setMessages] = useState<string[]>([]);
  const [currentLanguage, setCurrentLanguageState] = useState<WorkspaceLanguageCode>(DEFAULT_LANGUAGE);
  const [reviewerName, setReviewerName] = useState<ReviewerName>(DEFAULT_REVIEWER);
  const [bilingual, setBilingualState] = useState(DEFAULT_BILINGUAL);
  const [cachedLanguages, setCachedLanguages] = useState<Set<LanguageCode>>(new Set());
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [isPreparingPreview, setIsPreparingPreview] = useState(false);

  // PDF preview pipeline regenerates whenever the selected language or bilingual
  // mode changes. Non-PL previews wait until the translation is available.
  useEffect(() => {
    if (!invoiceId || !invoice) {
      setPreviewPdfUrl((currentUrl) => {
        if (currentUrl) URL.revokeObjectURL(currentUrl);
        return null;
      });
      setIsPreparingPreview(false);
      return;
    }
    if (currentLanguage !== "pl" && !cachedLanguages.has(currentLanguage)) {
      // Translation not yet available — preview useEffect will re-fire once it
      // lands in cachedLanguages.
      return;
    }

    const controller = new AbortController();
    let nextUrl: string | null = null;
    setIsPreparingPreview(true);

    fetch("/api/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoice,
        sourceXml: invoice.sourceXml,
        language: currentLanguage,
        bilingual: currentLanguage !== "pl" && bilingual,
        translated: currentLanguage !== "pl",
        preview: true,
        reviewedBy: reviewerName
      }),
      signal: controller.signal
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("PDF preview generation failed");
        const blob = await res.blob();
        nextUrl = URL.createObjectURL(blob);
        setPreviewPdfUrl((currentUrl) => {
          if (currentUrl) URL.revokeObjectURL(currentUrl);
          return nextUrl;
        });
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.warn("[workspace] preview PDF failed:", error);
        setPreviewPdfUrl((currentUrl) => {
          if (currentUrl) URL.revokeObjectURL(currentUrl);
          return null;
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsPreparingPreview(false);
      });

    return () => {
      controller.abort();
      if (nextUrl) URL.revokeObjectURL(nextUrl);
    };
  }, [invoiceId, invoice, currentLanguage, bilingual, cachedLanguages, reviewerName]);

  const setCurrentLanguage = useCallback((lang: WorkspaceLanguageCode) => {
    setCurrentLanguageState(lang);
    // Instant switch back to the source invoice when the user picks PL.
    if (lang === "pl") {
      setInvoice((prev) => sourceInvoice ?? prev);
    }
  }, [sourceInvoice]);

  const setBilingual = useCallback((value: boolean) => {
    setBilingualState(value);
  }, []);

  async function upload(file: File) {
    setMessages([]);
    setStatus("uploading");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });

      const payload = await readJsonResponse(res);
      if (!res.ok) {
        throw new Error(errorMessage(payload, "Upload failed"));
      }
      const uploadPayload = payload as UploadPayload;
      if (!uploadPayload.invoice || !uploadPayload.invoiceId) {
        throw new Error("Upload response was incomplete");
      }

      setInvoice(uploadPayload.invoice);
      setSourceInvoice(uploadPayload.invoice);
      setInvoiceId(uploadPayload.invoiceId);
      setMessages(uploadPayload.warnings ?? []);
      setCachedLanguages(new Set());
    } catch (error) {
      setInvoice(null);
      setSourceInvoice(null);
      setInvoiceId(null);
      setMessages([error instanceof Error ? error.message : "Upload failed"]);
    } finally {
      setStatus("idle");
    }
  }

  async function loadSample() {
    try {
      const res = await fetch("/sample-data/sample-fa3-invoice.xml");
      if (!res.ok) {
        setMessages(["Nie udało się załadować przykładowej faktury."]);
        return;
      }
      const blob = await res.blob();
      const file = new File([blob], "sample-fa3-invoice.xml", { type: "application/xml" });
      await upload(file);
    } catch (err) {
      console.warn("[loadSample] failed:", err);
      setMessages(["Nie udało się załadować przykładowej faktury."]);
    }
  }

  async function translateCurrent() {
    if (!invoiceId) return;
    if (currentLanguage === "pl") {
      // PL is the source — instant restore, no API call.
      if (sourceInvoice) setInvoice(sourceInvoice);
      return;
    }
    if (cachedLanguages.has(currentLanguage)) return; // no-op when cached

    setStatus("translating");
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice: sourceInvoice ?? invoice, language: currentLanguage, bilingual })
      });
      const payload = await readJsonResponse(res);
      if (!res.ok) {
        throw new Error(errorMessage(payload, "Translation failed"));
      }
      const translatePayload = payload as TranslatePayload;
      if (!translatePayload.invoice) {
        throw new Error("Translation response was incomplete");
      }
      setInvoice(translatePayload.invoice);
      setCachedLanguages((prev) => {
        const next = new Set(prev);
        next.add(currentLanguage as LanguageCode);
        return next;
      });
    } catch (error) {
      setMessages([error instanceof Error ? error.message : "Translation failed"]);
    } finally {
      setStatus("idle");
    }
  }

  async function downloadPdf() {
    if (!invoiceId || !invoice) return;
    setStatus("generating-pdf");
    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice,
          sourceXml: invoice.sourceXml,
          language: currentLanguage,
          bilingual: currentLanguage !== "pl" && bilingual,
          translated: currentLanguage !== "pl",
          reviewedBy: reviewerName
        })
      });
      if (!res.ok) {
        const payload = await readJsonResponse(res);
        throw new Error(errorMessage(payload, "PDF generation failed"));
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ksef-invoice-${invoice.invoiceNumber}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessages([error instanceof Error ? error.message : "PDF generation failed"]);
    } finally {
      setStatus("idle");
    }
  }

  function reset() {
    setInvoice(null);
    setSourceInvoice(null);
    setInvoiceId(null);
    setMessages([]);
    setStatus("idle");
    setCurrentLanguageState(DEFAULT_LANGUAGE);
    setReviewerName(DEFAULT_REVIEWER);
    setBilingualState(DEFAULT_BILINGUAL);
    setCachedLanguages(new Set());
  }

  return {
    invoice,
    invoiceId,
    status,
    messages,
    currentLanguage,
    reviewerName,
    bilingual,
    cachedLanguages,
    previewPdfUrl,
    isPreparingPreview,
    setCurrentLanguage,
    setReviewerName,
    setBilingual,
    upload,
    loadSample,
    translateCurrent,
    downloadPdf,
    reset
  };
}

async function readJsonResponse(res: Response): Promise<JsonObject> {
  if (typeof res.text !== "function" && typeof res.json === "function") {
    return res.json() as Promise<JsonObject>;
  }

  const text = await res.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text) as JsonObject;
  } catch {
    return { error: `Unexpected non-JSON response (${res.status})` };
  }
}

function errorMessage(payload: JsonObject, fallback: string) {
  return typeof payload.error === "string" && payload.error.trim() ? payload.error : fallback;
}
