<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Mandatory Frontend & Next.js Directives

> [!IMPORTANT]
> **ATURAN WAJIB "use client"**:
> - Direktif `"use client";` **WAJIB selalu berada di baris pertama (Line 1)** sebelum statement `import` apa pun.
> - Menaruh `import` di atas `"use client";` akan membuat Next.js/Turbopack menganggap file sebagai Server Component dan menggagalkan production build (`npm run build`).

> [!IMPORTANT]
> **STANDAR UI LIB (`webjoz-ui`)**:
> - Seluruh komponen UI antarmuka dashboard/console (seperti `Button`, `Dialog`, `Badge`, `StatusBadge`, `Input`, `Textarea`, `CustomSelect`, `Select`, `DatePicker`, `Spinner`, `PageLoading`, `Skeleton`, `Card`, `Switch`, `Separator`, `EmptyState`, serta token `UI_TONES` dan `MOTION`) **WAJIB diimpor langsung dari package `"webjoz-ui"`**.
> - Jangan pernah membuat komponen UI duplikat di `web/components/ui/` atau `web/components/icons/`.
> - Selalu jalankan `npx tsc --noEmit` dan `npm run build` sebelum push.

> [!IMPORTANT]
> **DYNAMIC CODE-SPLITTING VARIANT & MODULAR FORMS**:
> - **Varian Section (`components/sections/<section>/index.tsx`)**: WAJIB menggunakan `next/dynamic` dengan `ssr: true`. DILARANG mengimpor varian secara statis agar bundle size awal tetap kecil.
> - **Form Editor (`app/dashboard/sites/[id]/forms/`)**: Form section sidebar didekomposisi per-tab di dalam subfolder `forms/` dengan `BaseSectionFormProps` dari `forms/types.ts`. Komponen input bersama diimpor dari `forms/shared.tsx`. Jangan menumpuk kode form inline ribuan baris di `SectionForms.tsx`.


> [!IMPORTANT]
> **Tiga tahap situs (Preview Wizard → Editor → Publish)**: komponen section dirender di ketiganya.
> Placeholder dan konten contoh yang hanya boleh terlihat di preview/editor harus berada di balik
> `isEditorMode` atau bertanda contoh agar dibuang saat publish. Penjelasan lengkap ada di
> `docs/SITE_STAGES.md` pada repo `webjoz-api`.

# Feature Work Checklist (WAJIB dicek di SETIAP fitur section/komponen baru)

> [!IMPORTANT]
> **PANDUAN ARSITEKTUR AI & MOOD**:
> Untuk perubahan wizard, taksonomi tipe bisnis, preset mood, atau integrasi generator AI, baca panduan arsitektur di [`api/docs/AI_GENERATION_PIPELINE.md`](file:///Users/meilanasapta/Code/giwangan-web-gen/api/docs/AI_GENERATION_PIPELINE.md).
> - **Kategori vs Mood**: **Kategori/Sub-Kategori** menentukan fungsi & struktur; **Mood** menentukan estetika visual & copywriting.
> - **AI-First (DILARANG Menambah Clue Hardcode)**: Gunakan AI-First. Serahkan ekstraksi konteks, inferensi jenis bisnis, dan pemformatan semantik kepada model AI. Dilarang menambah daftar clue kata kunci atau regex hardcode untuk meng-cover kasus input tertentu. Clue/heuristik **HANYA** untuk offline fallback.

Setiap kerja fitur yang menyentuh section/komponen website, wajib periksa semua poin berikut —
jangan pernah selesai hanya karena render utama sudah jalan:

1. **Localization (ID & EN)** — setiap teks/string baru wajib ada di ketiga tempat: `types.ts` (defaults),
   locale ID, dan locale EN. Jangan hardcode string bahasa. Komponen baca bahasa via prop `isEN`/`language`
   dan pilih teks sesuai. Jangan sampai mock/AI default menyuntik teks Indonesia ke output EN (dan sebaliknya).
   **GATE**: varian baru WAJIB lolos `npm run check:localization` (atribut teks UI tidak boleh hardcoded
   satu bahasa) dan, untuk string statis, gunakan pola typed dictionary ID/EN (lihat
   `components/sections/hero/hero-strings.ts`) agar compiler menolak jika salah satu bahasa hilang.
   Template varian: `templates/section-variant.template.tsx`.
2. **inlineEdit — WAJIB untuk SETIAP varian/elemen baru (tanpa kecuali)** — setiap teks/gambar yang tampil
   di section wajib punya pendamping inline edit (`InlineText`/`InlineImage`) dengan `fieldKey` yang benar
   dan nilai konten yang sama yang dirender. Jangan ada text statis yang tidak bisa diedit oleh pengguna.
   Varian baru TIDAK BOLEH selesai/release kalau masih ada teks/gambar plain yang tidak bisa diedit.
3. **Editor (sidebar)** — setiap field baru section wajib didaftarkan di modul form yang bersangkutan
   di `app/dashboard/sites/[id]/forms/[Section]SectionForm.tsx` (bukan inline di `SectionForms.tsx`)
   untuk DESKTOP dan variant MOBILE editor. Juga update
   `editor-utils.ts` (`BODY_SECTION_KEYS`/`EDITOR_SECTION_KEYS`/`SECTION_META`/`AI_SUGGESTIONS` ID+EN)
   beserta quality scoring bila ada.
4. **Mobile view** — tiap layout harus responsif: gunakan `flex flex-col <breakpoint>:grid` (grid hanya di
   layar besar). Jangan pernah inline-style `display: grid` yang memaksa grid di mobile. Cek tiap variant
   (statistik, strip karya, galeri) di mobile.
5. **Sinkronisasi variants/registry** — daftar variant baru (mis. `hero_style`) harus serentak di update di:
   `types.ts` union, registry dropdown (`variant-registry.ts` → `HERO_STYLE_OPTIONS`), komponen section,
   dan dummy data kalau ada.
6. **Showcase section** — variant/section baru WAJIB dirender di showcase internal, kalau tidak varian itu
   tidak pernah terlihat atau dites visual sebelum publikasi. Dua tempat:
   - `app/dashboard/admin/section-showcase/mock-data.ts` → `MOCK_SHOWCASE_DATA`. Tab varian otomatis muncul
     dari `SECTION_VARIANT_OPTIONS`, tapi isi mock-nya diambil dari `switch (sectionKey)` di `page.tsx` — jadi
     tanpa entri mock, varian baru tampil kosong atau memakai data section lain. Untuk section yang benar-benar
     baru, tambahkan juga `case` + entri `SECTION_CONFIG_LIST` (`page.tsx:68`), kalau tidak tidak dirender sama sekali.
   - Kalau section/variant punya opsi gaya atau preset visual baru, daftarkan juga ke
     `lib/design-assets-config.ts` (`hidden_variants`, `hidden_sections`, atau `required_sections`) supaya
     registry design assets dan `app/dashboard/admin/design-assets/page.tsx` ikut sinkron.
7. **Semua template** — kalau section/variant baru, pastikan SEMUA template mewariskan props/language yang
   sama (bukan cuma 1-2 template). Cek `dynamic.tsx` karena pakai pendekatan CSS-variable yang beda.
8. **Zero-state** — kalau field konten kosong (mis. `badge_text` tanpa format `|`), UI harus tetap rapi
   (sembunyikan elemen), jangan tampilkan string mentah.
9. **Verifikasi** — `npx tsc --noEmit` bersih; cek `npm run lint` (hanya error pre-existing yang boleh ada);
   kalau mengubah generator/dummy, run build preview.

> [!IMPORTANT]
> **CHECKLIST INLINE-EDIT UNTUK VARIANT BARU** — saat menambah varian section (hero/benefits/gallery/footer/dll.),
> sebelum dianggap selesai pastikan SEMUA poin ini:
> 1. Setiap teks yang dirender dibungkus `InlineText` (dari `components/templates/shared.tsx`) — headline,
>    subheadline, badge, label, capsule/badge, nilai stat, caption, chip kategori, dst. Props yang harus
>    dikirim: `section`, `fieldKey` (dotted path + index array, mis. `items.0.title`), `value`, `onUpdateField`,
>    `isEditorMode`, `isSelected`, `collapseSheetForInlineEdit`, dan `onEditingStateChange` (bila komponen
>    menerimanya). Render di editor mode via ternari `value || isEditorMode ? <InlineText .../> : value`
>    (jangan pakai pola `&&` mentah agar elemen tetap tampil saat kosong di editor).
> 2. Setiap gambar dirender lewat `InlineImage` (section/fieldKey/src/onUpdateField/isEditorMode/isSelected/
>    collapseSheetForInlineEdit), atau blocker editor (mis. `pointerEvents`) agar klik memilih field gambar
>    di editor. Jangan pakai `<img>` private untuk konten yang wajib diedit.
> 3. `image_credit` (kredit foto) dibungkus `<PhotoCredit>` dengan props inline opsional: `section`, `fieldKey`
>    (`...image_credit.name`), `onUpdateField`, `isEditorMode`, `isSelected`, `collapseSheetForInlineEdit`.
> 4. Data yang dirender harus bisa di-update via `onUpdateField`/adapter per-item (mis. `handleUpdateItem`,
>    `onUpdateCaption`, `onUpdateCredit`) — nilai yang dirender harus IDENTIK dengan nilai yang ditulis.
> 5. Bidang konten baru juga didaftarkan di editor sidebar (`app/dashboard/sites/[id]/page.tsx`) DESKTOP +
>    MOBILE dan `editor-utils.ts` bila perlu.
> 6. Varian baru didaftarkan serentak di `types.ts` union (`section_variants`), `variant-registry.ts`
>    (`SECTION_VARIANT_OPTIONS`), komponen section, dan — bila teks label/lokal — lokalisasi ID/EN.
> 7. Tabel audit inline-edit: jika ragu apakah ada "text/elemen yang tidak bisa diedit", jalankan pencarian
>    di file varian untuk teks hardcoded/jsx child yang tidak lewat `InlineText`/`InlineImage`.
> 8. **Aturan Stacking Vertikal Eyebrow & Title**: Komponen `InlineText` dibungkus `<span className="inline-block ...">`
>    secara default jika tidak diset `multiline`. DILARANG menaruh badge eyebrow (`inline-flex`) dan `InlineText as="h2"`
>    bersisian langsung tanpa pemisah block/flex-col, karena akan berjejer ke samping di layar lebar. Selalu gunakan
>    `flex flex-col` pada header container, bungkus Eyebrow dalam baris tersendiri (`<div className="mb-3">`), dan bungkus
>    Title dalam `<div className="w-full">` dengan properti `multiline` serta `display: "block"`.

<!-- END:feature-checklist -->

# Session Summary — 18 June 2026

## Goal
Split monolithic `web/components/templates.tsx` (~3812 lines) into per-component files in `web/components/templates/`, rebrand "Giwangan Studio" → "Webjoz", and redesign Contact sections across all templates.

## Completed (this session)

### Refactoring
- **Split `templates.tsx`** into 13 files: `types.ts`, `shared.tsx`, `editor.tsx`, `helpers.ts`, `kuliner.tsx`, `jasa.tsx`, `produk.tsx`, `dynamic.tsx`, `elegant.tsx`, `natural.tsx`, `colorful.tsx`, `minimalist.tsx`, `index.ts`.
- Deleted old monolithic `web/components/templates.tsx`.
- Fixed pre-existing bug in `dynamic.tsx`: `hStyle` → `heroStyle`, added missing `CartProvider` import.
- Fixed Turbopack IIFE parse error in `site-wizard.tsx` by extracting logic into variables before JSX return.

### Rebranding (Giwangan → Webjoz)
Rebranded across **15 files**: brand text, domain (`app.webjoz.com`, `sites.webjoz.com`), localStorage keys (`webjoz_*`), package name (`webjoz-console`), meta tags, WhatsApp link, feature section heading.

### Contact Section Redesign
- Built **reusable `ContactSection` component** in `web/components/templates/shared.tsx` — two-column layout (info left, form right), configurable via props (`wrapperClass`, `titleClass`, `accentColor`, `textClass`, `phoneBtnClass`, `leadCardClass`, `mapsLinkClass`, etc.).
- Replaced contact blocks in **8 templates**: `bold.tsx`, `produk.tsx`, `jasa.tsx`, `kuliner.tsx`, `elegant.tsx`, `natural.tsx`, `colorful.tsx`, `minimalist.tsx`.
- Skipped `dynamic.tsx` (uses CSS-variable-based styling with `DynamicLeadForm` — incompatible with the shared component).

### Verification
- `tsc --noEmit` passes with zero errors.
- `npm run build` succeeds (static + dynamic routes rendered).
- Git commit `cbb7a15` pushed to `origin/master`.

## Key Decisions
- Each template file owns one component — isolates concerns.
- Shared components (`NavMenu`, `WAFloatingButton`, `LeadForm`, `TestimonialsSection`, `MenuCatalogCard`, `ContactSection`) live in `shared.tsx`; editor wrappers in `editor.tsx`.
- `ContactSection` uses a minimal, flexible prop-based API — templates pass tailwind classes + inline styles for customization.
- `dynamic.tsx` left untouched for the contact section due to its CSS-variable-based approach.

## Critical Context
- **storage key migration**: `tenant-store.ts` still reads old `giwangan_active_tenant_id` to migrate existing data — intentional, keep for backward compat.
- **IIFE in Turbopack**: Next.js 16 Turbopack parser chokes on deeply nested `{() => { ... }()}` patterns; extract logic into variables before JSX return.

## Relevant Files
- `web/components/templates/` — all template components
- `web/components/templates/shared.tsx` — shared components including `ContactSection`
- `web/components/templates/{kuliner,jasa,produk,elegant,natural,colorful,minimalist,bold,dynamic}.tsx` — each template
- `web/components/site-wizard.tsx` — IIFE bug fix

# Project Overview

**Webjoz** — AI-powered website builder for Indonesian UMKM. Users interact with a conversational wizard that generates complete business websites via AI.

| Layer | Tech | Version |
|---|---|---|
| **API** | Go + Gin | 1.25 |
| **Frontend** | Next.js (App Router) | 16.2.4 |
| **Database** | PostgreSQL | via GORM |
| **ORM** | GORM | 1.30 |
| **UI** | Tailwind CSS | v4 |
| **Auth** | JWT (HS256) + Refresh Token | |

## Monorepo Structure

```
giwangan-web-gen/
├── api/          → git@github.com:kanjengadipati/webjoz-api.git
├── web/          → git@github.com:kanjengadipati/webjoz-web.git
├── scratch/      → temp files, not versioned
└── *.md          → engineering specs & reviews
```

**Note:** Parent directory is NOT a git repo. `api/` and `web/` have independent git repos.

## API Module Structure (26 modules)

Each module follows: `handler.go` → `service.go` → `repository.go` → `model.go` → `dto.go` → `routes.go` → `module.go`

```
api/internal/modules/
├── aisite/       → AI site generation
├── analytics/    → Usage analytics
├── auth/         → Login, register, OTP
├── blog/         → Blog posts
├── domain/       → Custom domain management
├── lead/         → Lead capture
├── payment/      → Midtrans + PayPal
├── plan/         → Subscription plans
├── site/         → Website CRUD, publish
├── tenant/       → Multi-tenant workspaces
├── testimoni/    → Testimonials
└── ... (26 total)
```

## Build Commands

### API (`api/`)
```bash
make test              # Run Go test suite
make fmt               # Format Go code
make check             # Format + test
make migrate-up        # Apply migrations
make seed              # Seed database
go run ./cmd/api       # Start API server
```

### Frontend (`web/`)
```bash
npm run dev            # Start dev server (Turbopack)
npm run build          # Production build
npm run lint           # ESLint
npm run test:e2e       # Playwright E2E tests
```

## Key Patterns

### Auth Flow
1. Login → JWT access token (15min) + refresh token (HttpOnly cookie)
2. Frontend auto-refreshes on 401 via `lib/api/client.ts`
3. Refresh token rotates on each use (family-based detection)

### RBAC
- Roles: `superadmin`, `admin`, `user`
- Tenant roles: `owner`, `admin`, `editor`, `viewer`
- Permissions checked via `middleware.CheckTenantPermission()`

### AI Generation Flow
1. Wizard collects business info
2. API calls primary provider (Groq)
3. On failure → fallback Gemini → fallback OpenRouter → mock content
4. Response includes prompt versioning for debugging

### Error Response Format
```json
{
  "status": "error",
  "message": "Human readable message",
  "code": "ERR_ERROR_CODE",
  "errors": [...]
}
```

## Coding Conventions

### Go (API)
- Imports: `pleco-api/internal/...`
- Env vars: `SNAKE_CASE` via `config.GetEnv()`
- JSON: `camelCase`
- Tests: `go test -race -count=1 ./...`

### TypeScript (Web)
- Path alias: `@/*` → `./*`
- Components: Functional + hooks, `"use client"` for client
- Styling: Tailwind utility classes, dark theme default
- Files: `kebab-case.tsx`, `PascalCase` for components
- State: React hooks + localStorage

## Testing

### API
- Unit: `testify` + `go-sqlmock`
- Integration: Newman (Postman collections)
- Run: `make test` or `make postman-all`

### Frontend
- E2E: Playwright (4 projects: chromium, mobile, unauthed, admin)
- Locale: `id-ID`, timezone: `Asia/Jakarta`
- Run: `npm run test:e2e`

## Important Files Reference

| File | Purpose |
|---|---|
| `api/internal/config/app.go` | All env vars, AI config, fallback chain |
| `api/internal/ai/service.go` | AI provider orchestration |
| `api/internal/ai/gemini_provider.go` | Gemini API implementation |
| `api/internal/middleware/auth_middleware.go` | JWT validation |
| `api/internal/httpx/response.go` | Response helpers |
| `web/lib/api/client.ts` | Frontend API client with auto-refresh |
| `web/lib/config.ts` | Frontend configuration |
| `web/components/templates/` | All website templates |
| `web/components/site-wizard/` | AI wizard UI |

# Deployment Architecture

| Component | Platform | Tier | Cost |
|---|---|---|---|
| **Frontend (web/)** | Vercel | Hobby | $0 |
| **API (api/)** | Oracle Cloud (OCI) | Always Free | $0 |
| **Database** | PostgreSQL on OCI | Always Free | $0 |
| **AI (Primary)** | Groq | Free | $0 |
| **AI (Fallback 1)** | Gemini 3.5 Flash | Free Tier | $0 |
| **AI (Fallback 2)** | OpenRouter | Free | $0 |
| **Email** | Brevo (SMTP) | Free | $0 |
| **Domain** | ResellerClub | Paid | ~$10/yr |

## Environment Variables

### Production API (OCI)
```
AI_PROVIDER=openai
AI_MODEL=openai/gpt-oss-120b
AI_BASE_URL=https://api.groq.com/openai/v1
AI_API_KEY=gsk_xxx

AI_FALLBACK_PROVIDER=gemini
AI_FALLBACK_MODEL=gemini-3.5-flash
AI_FALLBACK_API_KEY=xxx

AI_FALLBACK_2_PROVIDER=openai
AI_FALLBACK_2_BASE_URL=https://openrouter.ai/api/v1
AI_FALLBACK_2_MODEL=openai/gpt-oss-20b:free
AI_FALLBACK_2_API_KEY=sk-or-xxx
```

### Frontend (Vercel)
```
NEXT_PUBLIC_API_URL=https://api.webjoz.com
```

## Notes
- OCI Always Free tier: 4 OCPUs, 24GB RAM, 200GB storage
- Vercel Hobby: 100GB bandwidth, serverless functions
- All AI providers use free tiers — no billing required
- If AI usage exceeds free limits, implement mock content fallback (already in code)

<!-- BEGIN:git-safety-rules -->
# Git Safety Rules

These rules MUST be followed on every git operation, without exception:

1. **Never `git init` on a folder that already has a remote repository.** Always run `git fetch origin` first to check for existing history before any operation.
2. **Never `git push --force` or `git push -f` without explicit confirmation from the user** in that specific conversation turn. Force push can destroy remote git history.
3. **If a folder has no `.git` directory but has a remote URL**, do `git init`, then `git fetch origin`, then `git reset --soft origin/<branch>` to inherit the existing history — never create a standalone initial commit that squashes all files.
4. **Before any commit or push**, always run `git status` and `git diff --stat` to confirm only the intended files are included.
5. **If in doubt about git operations with destructive potential**, stop and ask the user first.
<!-- END:git-safety-rules -->

# Session Summary — 4 July 2026

## Goal
Implement remaining high-ROI improvements from `webjoz-engine-improvements.md` — prompt versioning, section caching, per-section quality badges.

## Completed

### 1.3 Prompt versioning in API
- Added `content_prompt_version` (`v2.3.0`) and `design_token_prompt_version` (`v1.5.0`) to:
  - `GeneratePreview` JSON response (`handler.go:417-418`)
  - `GeneratePreviewStream` SSE `done` event (`handler.go:647-649`)
  - `streamEvent` struct (`handler.go:436-437`)

### 2.3 Gemini responseSchema (confirmed already done)
- Gemini provider already passes `responseSchema` in `generationConfig` — no change needed.

### 3.4 Section-level cache wiring
- `GenerateSiteContent` in `service.go` now:
  1. Checks cache for cacheable sections (benefits, faq, testimonials) after AI generation — if a cached version exists, it overwrites the AI-generated one
  2. Re-caches the version in use after each generation
- Cache key uses `generic_section:<section>:<fnv32hash>` with 24h TTL
- Cache store is already plumbed through `module.go`/`router.go`

### 7.1/7.2 Per-section quality badges
- Added `getSectionQualityIssues(content, section)` and `getSectionScore(content, section)` to `editor-utils.ts`
- Modified editor sidebar (`page.tsx:22214`) to show a colored dot next to each section number:
  - Green (`>=85%`), Amber (`>=65%`), Red (`<65%`)
  - Hidden for header/footer/seo (non-content sections)
  - Hidden when score is 100% (no issues)
- `collectQualityIssues` field list exported for reuse

## Not implemented (blocked)
- **7.3 Mood preview tiles** — No mood picker exists in the wizard; mood is AI-inferred. Skipped per user decision.

## Verification
- `go build ./...` passes (api/)
- `npx tsc --noEmit` passes (web/)
<!-- END:git-safety-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
