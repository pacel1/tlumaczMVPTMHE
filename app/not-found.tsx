import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted px-5">
      <section className="w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-h2 text-text-strong">Nie znaleziono strony</h1>
        <p className="mt-2 text-body text-text">W MVP dostępny jest tylko ekran tłumacza faktur.</p>
        <Link
          href="/"
          className="mt-5 inline-flex h-10 items-center rounded-md bg-accent px-4 text-small font-semibold text-white hover:bg-accent-hover"
        >
          Wróć do tłumacza
        </Link>
      </section>
    </main>
  );
}
