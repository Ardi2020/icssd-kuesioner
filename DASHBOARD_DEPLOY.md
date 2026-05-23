# Dashboard Deploy Guide

Dashboard analitik di `https://icssd-kuesioner.vercel.app/dashboard` (login page di `/dashboard/login`).

## File yang ditambahkan (semua BARU, tidak ada file existing yang diubah)

```
app/dashboard/
├── page.tsx                  # Server component — gate via cookie, redirect kalau belum login
├── login/page.tsx            # Login form (password input)
└── _dashboard-client.tsx     # Client component — UI dashboard utama

app/api/dashboard/
├── auth/route.ts             # POST — verifikasi password, set httpOnly cookie (8 jam)
├── logout/route.ts           # POST — clear cookie
└── data/route.ts             # GET — full responses dump (cookie auth)
```

## Cara Deploy

### 1. Pastikan env var ADMIN_TOKEN sudah ada di Vercel

Buka Vercel Dashboard → Project `icssd-kuesioner` → Settings → Environment Variables.

Cek apakah `ADMIN_TOKEN` sudah ada. Kalau belum:

```bash
# Generate token random (di terminal lokal):
openssl rand -hex 24
```

Tambahkan di Vercel: `ADMIN_TOKEN = <hasil openssl>`. Production scope.

**Password untuk login dashboard = nilai ADMIN_TOKEN ini.**

### 2. Push ke GitHub

```bash
cd "C:\Users\asmul\Documents\Projects\ICSSD Kuesioner"
git add app/dashboard app/api/dashboard DASHBOARD_DEPLOY.md
git commit -m "feat: add /dashboard analytics page with password gate"
git push
```

Vercel akan auto-deploy. Tunggu ~1-2 menit.

### 3. Buka dashboard

URL: `https://icssd-kuesioner.vercel.app/dashboard`

Pertama kali akan di-redirect ke `/dashboard/login`. Masukkan `ADMIN_TOKEN` Anda sebagai password.

## Fitur Dashboard

- **Reload from DB** — fetch ulang data terbaru dari Neon
- **Save CSV** — download CSV SmartPLS-ready (kolom urut standar)
- **Snapshot** — simpan ke localStorage browser (untuk bandingkan versi)
- **Load Snapshot** — restore data dari snapshot lama
- **Upload CSV** — load CSV file (mis. data lama untuk perbaikan)
- **Logout** — clear cookie

### Tab

1. **Overview** — Quota per grup, status breakdown, timeline harian + kumulatif
2. **Data Quality** — Attention check, duration histogram, deteksi straightlining/duplicate IP, readiness checklist
3. **Demographics** — 5 distribusi + cross-tab Group × AI Frequency
4. **Construct Stats** — Mean/SD per konstruk, per grup, Likert heatmap
5. **Raw Data** — Preview 50 row pertama

## Keamanan

- Password disimpan sebagai httpOnly cookie (8 jam expiry). JS browser tidak bisa baca → aman dari XSS.
- `secure` flag aktif di production (HTTPS only).
- `sameSite: lax` → mencegah CSRF.
- Brute force throttling 600ms per attempt.

## Rollback (kalau perlu)

Tinggal hapus folder yang ditambahkan:

```bash
git rm -rf app/dashboard app/api/dashboard
git commit -m "revert dashboard"
git push
```

Aplikasi kuesioner utama tidak terpengaruh karena tidak ada file existing yang diubah.
