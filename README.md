# Hamyon

> Asosiy repo: [gitlab.com/AbdulmajidSharipov/hamyon](https://gitlab.com/AbdulmajidSharipov/hamyon). GitHub'dagi nusxa — mirror.

Shaxsiy moliya ilovasi: daromad, xarajat, hamyonlar, oylik budjet va hisobotlar.
O'zbek va rus tilida, yorug' va qorong'i mavzu, telefon/planshet/kompyuterga moslashgan.

> *Personal finance app — Vue 3 + TypeScript frontend, NestJS + PostgreSQL backend, full monorepo with CI.*

![Bosh sahifa](docs/screenshots/dashboard-light.png)

| Hisobot (qorong'i) | Mobil: budjet | Mobil: tranzaksiyalar |
| --- | --- | --- |
| ![Hisobot](docs/screenshots/analytics-dark.png) | ![Budjet](docs/screenshots/mobile-budgets-dark.png) | ![Tranzaksiyalar](docs/screenshots/mobile-transactions-dark.png) |

## Imkoniyatlar

- **Tezkor kiritish** — oddiy matndan tranzaksiya: `kecha 27000ga taksi, 31000ga non; +5 mln oylik`.
  Summa (`50k`, `1,5 mln`, `300 ming`, `10$`), sana (`kecha`, `12.12`, `3 kun oldin`), kategoriya
  (kalit so'zdan) va bir xabarda bir nechta yozuv tushuniladi. Lotin va kirill.
- **Hamyonlar** — naqd, karta, bank, jamg'arma; har xil valyuta; qoldiq tranzaksiyalardan hisoblanadi;
  hamyonlar orasida o'tkazma; arxivlash.
- **Tranzaksiyalar** — filtr (tur, hamyon, kategoriya, sana, matn), cursor pagination, CSV eksport.
- **Budjet** — kategoriya bo'yicha oylik limit, sarf foizi (80% — sariq, 100% — qizil).
- **Hisobot** — daromad/xarajat/sof natija, kunlik (uzun davrda oylik) grafik, kategoriyalar bo'yicha diagramma.
- **Sozlamalar** — profil, asosiy valyuta, til, mavzu, parol almashtirish, akkauntni o'chirish.

## Stack

| Qism | Texnologiya |
| --- | --- |
| Frontend | Vue 3.5 (`<script setup>`), TypeScript 6 (strict), Vite 8, Pinia 4, Vue Router 5, TanStack Vue Query 5, Tailwind CSS v4, Chart.js 4, vue-i18n 11 |
| Backend | NestJS 12, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL, Zod 4, argon2id, JWT |
| Umumiy | `@hamyon/shared` — Zod sxemalar, DTO turlari, tezkor kiritish parseri (veb va API bir xil tekshiruv) |
| Sifat | Vitest 5 (unit + e2e real PostgreSQL bilan), ESLint 10 (type-aware), vue-tsc |
| Infratuzilma | npm workspaces + Turborepo, Docker (multi-stage), docker compose, GitLab CI + Pages |

## Arxitektura qarorlari

1. **Monorepo va umumiy `shared` paket.** Zod sxemalar bitta joyda: API so'rovni shu sxema bilan
   tekshiradi, veb formani ham. Javob turlari (DTO) ham umumiy — frontend va backend bir-biridan
   ajralib ketmaydi.
2. **Xavfsiz autentifikatsiya.** Parol argon2id (OWASP parametrlari), foydalanuvchi yo'q bo'lsa ham
   javob vaqti bir xil. Access token qisqa (15 daqiqa) va faqat xotirada; refresh token har
   ishlatilganda almashadi (rotation), eski token qayta ishlatilsa — butun sessiya oilasi bekor qilinadi
   (o'g'irlik belgisi). Parol almashsa `tokenVersion` oshadi va eski access tokenlar darhol yaroqsiz.
   Login uchun alohida rate limit.
3. **Pul — `DECIMAL(16,2)`, sana — `DATE`.** Float xatolari bazaga tushmaydi; tranzaksiya sanasi
   vaqt mintaqasiz kalendar kuni ("kecha" mijozning bugungi sanasiga nisbatan hisoblanadi).
4. **Qoldiq saqlanmaydi, hisoblanadi** (`initialBalance` + `GROUP BY` yig'indilar). Tahrir/o'chirishda
   qoldiq "sinib" qolmaydi; indekslar `(userId, date, id)` bo'yicha.
5. **Har so'rov foydalanuvchiga bog'langan.** Har bir servis `userId` bo'yicha filtrlaydi; boshqa
   foydalanuvchining hamyoni/kategoriyasiga murojaat — 404. Kategoriya turi tranzaksiya turiga mos
   bo'lishi tekshiriladi. CSV eksportda formula-injection'dan himoya.

## Ishga tushirish

### Docker (eng oson)

```bash
cp .env.example .env   # ikkita JWT kalitini yozing: openssl rand -base64 48
docker compose up --build
# http://localhost:8080
```

### Lokal (Node 22.12+, PostgreSQL)

```bash
npm install
cp apps/api/.env.example apps/api/.env      # DATABASE_URL va JWT kalitlari
npm run prisma:migrate -w @hamyon/api
npm run dev                                 # API :3000, veb :5173
```

### Tekshiruvlar

```bash
npm run lint && npm run typecheck && npm test
npm run test:e2e        # PostgreSQL kerak (DATABASE_URL, default: hamyon_test)
```

## API

Barcha yo'llar `/api` ostida, xato javobi bir xil shaklda: `{ code, message, fieldErrors? }`.

| Metod | Yo'l | Vazifa |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | Kirish, sessiya |
| POST | `/auth/change-password` | Parolni almashtirish (boshqa sessiyalar yopiladi) |
| GET / PATCH / DELETE | `/me` | Profil |
| GET / POST / PATCH / DELETE | `/accounts`, `/categories` | Hamyonlar, kategoriyalar |
| GET / POST / PATCH / DELETE | `/transactions` | Tranzaksiyalar (filtr, cursor) |
| POST | `/transactions/quick` | Tezkor kiritish (matndan) |
| GET | `/transactions/export.csv` | CSV eksport |
| GET / PUT / DELETE | `/budgets` | Oylik limitlar |
| GET | `/analytics/summary?from&to` | Hisobot |
| GET | `/health` | Holat |

## Holat

Ishlaydi va testlangan: API (17 test: 3 unit + 14 e2e real PostgreSQL'da), shared parser (45 test),
veb (8 test) va brauzerda qo'lda tekshirilgan asosiy oqim (ro'yxatdan o'tish → tezkor kiritish →
budjet → hisobot; desktop va mobil, yorug' va qorong'i).

Hali yo'q / cheklovlar:
- GitLab Pages faqat frontendni joylaydi; API alohida server talab qiladi (Docker image CI'da yig'iladi).
- Har xil valyutadagi hamyonlar orasida konvertatsiya yo'q; hisobot va budjet asosiy valyutadagi
  hamyonlar bo'yicha.
- Refresh token `localStorage`da (httpOnly cookie'ga o'tkazish — keyingi qadam).

## Litsenziya

© 2026 Abdulmajid Sharipov. All rights reserved — kod faqat ko'rish va baholash uchun;
nusxalash, o'zgartirish va tijoratda ishlatish yozma ruxsatsiz taqiqlanadi. Batafsil: [LICENSE](LICENSE).
