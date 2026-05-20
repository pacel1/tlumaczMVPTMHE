export type UiLanguage = "pl" | "en";

export const copy = {
  pl: {
    uploadTitle: "Wgraj KSeF FA(3) XML lub PDF",
    uploadHelp: "Przeciągnij plik tutaj albo wybierz z dysku.",
    bilingual: "Dwujęzycznie: wybrany język + polski",
    download: "Pobierz PDF",
    parsing: "Analizuję fakturę...",
    newInvoice: "Nowa faktura",
    tryWithSample: "Spróbuj z przykładową fakturą",
    onboardingTitle: "Proces",
    onboardingItem1: "Wgraj fakturę XML lub PDF.",
    onboardingItem2: "Sprawdź podgląd dokumentu.",
    onboardingItem3: "Wybierz język tłumaczenia.",
    onboardingItem4: "Pobierz przetłumaczony PDF.",
    cached: "gotowe",
    moreLanguages: "Więcej języków",
    originalPolish: "Polski"
  },
  en: {
    uploadTitle: "Upload KSeF FA(3) XML or PDF",
    uploadHelp: "Drag and drop a file here, or choose one from disk.",
    bilingual: "Bilingual: selected language + Polish",
    download: "Download PDF",
    parsing: "Parsing invoice...",
    newInvoice: "New invoice",
    tryWithSample: "Try with sample invoice",
    onboardingTitle: "Workflow",
    onboardingItem1: "Upload an XML or PDF invoice.",
    onboardingItem2: "Review the document preview.",
    onboardingItem3: "Select the translation language.",
    onboardingItem4: "Download the translated PDF.",
    cached: "ready",
    moreLanguages: "More languages",
    originalPolish: "Polish"
  }
} satisfies Record<UiLanguage, Record<string, unknown>>;
