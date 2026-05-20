"use client";

export default function ErrorPage({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted px-5">
      <section className="w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-h2 text-text-strong">Nie udało się załadować narzędzia</h1>
        <p className="mt-2 text-body text-text">
          Odśwież widok i spróbuj ponownie wgrać fakturę.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex h-10 items-center rounded-md bg-accent px-4 text-small font-semibold text-white hover:bg-accent-hover"
        >
          Spróbuj ponownie
        </button>
      </section>
    </main>
  );
}
