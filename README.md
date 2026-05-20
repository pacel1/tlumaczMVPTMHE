# KSeF Invoice Translator MVP

Samodzielne narzędzie do tłumaczenia faktur KSeF XML/PDF. Aplikacja nie ma logowania, kont użytkowników, płatności, bloga ani stron marketingowych.

## Działanie

1. Użytkownik wchodzi na `/`.
2. Wgrywa fakturę XML FA(3) albo PDF.
3. Wybiera język tłumaczenia.
4. Aplikacja pokazuje podgląd i pozwala pobrać PDF.

Faktury i tłumaczenia są przechowywane tylko w pamięci procesu aplikacji. To wystarcza dla MVP i usuwa zależność od Supabase.

## Zmienne środowiskowe

Skopiuj `.env.example` do `.env.local` i ustaw opcjonalnie:

```bash
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
```

Bez `OPENAI_API_KEY` aplikacja nadal działa, ale wolny tekst jest obsługiwany w trybie słownikowym/passthrough.

## Uruchomienie lokalne

```bash
npm install
npm run dev
```

Narzędzie będzie dostępne pod `http://localhost:3000`.

## Komendy developerskie

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
```

## Główne endpointy

- `POST /api/upload` - parsuje fakturę XML/PDF.
- `POST /api/translate` - tłumaczy wskazaną fakturę.
- `POST /api/pdf` - generuje podgląd lub plik PDF.
