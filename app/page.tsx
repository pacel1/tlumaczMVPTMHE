import { TranslatorWorkspace } from "@/components/workspace/translator-workspace";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-surface-muted">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-6 md:px-8">
        <header className="border-b border-border pb-5">
          <p className="text-micro font-semibold uppercase text-accent">KSeF Invoice Translator MVP</p>
          <h1 className="mt-2 text-h1 text-text-strong">Tłumacz faktur KSeF XML/PDF</h1>
          <p className="mt-2 max-w-3xl text-body text-text">
            Wgraj fakturę, wybierz język tłumaczenia i pobierz gotowy PDF. Bez logowania,
            kont użytkowników, płatności i panelu SaaS.
          </p>
        </header>
        <TranslatorWorkspace uiLanguage="pl" />
      </div>
    </main>
  );
}
