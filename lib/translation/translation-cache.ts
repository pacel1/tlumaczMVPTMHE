import type { Invoice, LanguageCode } from "@/types/invoice";
import { getTranslation, saveTranslation } from "@/lib/invoice/session-store";
import { getTranslationEngineVersion, translateInvoiceFreeText } from "@/lib/translation/engine";

export interface CachedTranslation {
  invoice: Invoice;
  cached: boolean;
  usedAi: boolean;
  engineVersion: string;
  timings: TranslationCacheTimings;
}

export interface CacheLookupOptions {
  invoice: Invoice;
  invoiceId: string;
  language: LanguageCode;
  bilingual: boolean;
  engineVersion?: string;
}

export interface TranslationCacheTimings {
  cacheLookupMs?: number;
  aiTranslationMs?: number;
  cacheInsertMs?: number;
  cacheRaceLookupMs?: number;
}

export async function getOrCreateTranslation(opts: CacheLookupOptions): Promise<CachedTranslation> {
  const { invoice, invoiceId, language, bilingual } = opts;
  const usedAi = Boolean(process.env.OPENAI_API_KEY);
  const engineVersion = opts.engineVersion ?? (usedAi ? getTranslationEngineVersion() : "passthrough-v1");
  const timings: TranslationCacheTimings = {};

  const lookupStarted = performance.now();
  const hit = getTranslation({ invoiceId, language, bilingual });
  timings.cacheLookupMs = elapsedMs(lookupStarted);

  if (hit) {
    return {
      invoice: hit.invoice,
      cached: true,
      usedAi: hit.usedAi,
      engineVersion,
      timings
    };
  }

  const translationStarted = performance.now();
  const translated = await translateInvoiceFreeText(invoice, language);
  timings.aiTranslationMs = elapsedMs(translationStarted);

  const insertStarted = performance.now();
  saveTranslation({ invoiceId, language, bilingual, invoice: translated, usedAi });
  timings.cacheInsertMs = elapsedMs(insertStarted);

  return { invoice: translated, cached: false, usedAi, engineVersion, timings };
}

function elapsedMs(started: number) {
  return Math.round(performance.now() - started);
}
