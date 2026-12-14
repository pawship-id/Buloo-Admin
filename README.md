# Buloo Admin

Dashboard internal tim Buloo: kelola **tenant**, **cabang** tiap tenant, **paket langganan**, dan **monitor server** (disk, memori, CPU, ukuran database).

Frontend terpisah dari aplikasi tenant (`PawCRM-Frontend`), tapi **backend dan database-nya sama** — semua data lewat `PawCRM-Backend` di rute `/api/platform/*`.

## Menjalankan lokal

1. Backend (`PawCRM-Backend`):
   - Tambahkan origin dashboard ke `.env`: `CORS_ORIGIN=http://localhost:3000,http://localhost:3001`
   - Buat akun admin pertama:
     ```
     npm run seed:platform-admin -- --email kamu@buloo.id --name "Nama" --password 'kata-sandi-panjang'
     ```
   - `npm run dev`
2. Dashboard ini:
   ```
   cp .env.example .env.local   # isi NEXT_PUBLIC_API_BASE_URL
   npm install
   npm run dev                  # http://localhost:3001
   ```

## Halaman

| Halaman | Isi |
|---|---|
| Ringkasan | Jumlah tenant/cabang/pengguna, tenant terbaru, status server, paket |
| Tenant | Daftar + cari/filter; **Tenant baru** (identitas, paket, akun Owner, cabang pertama) |
| Detail tenant | Langganan (paket, status, masa coba) · Cabang (tambah/ubah/hapus/pulihkan) · Modul (saklar per modul) · Identitas & pemilik |
| Paket langganan | Harga, masa coba, batas cabang & pengguna, modul yang termasuk |
| Server | Disk/memori/CPU (refresh 30 detik), tren 24 jam/7 hari/30 hari, folder yang membesar, ukuran database per koleksi |
| Akun saya | Ganti kata sandi |

## Produksi

- Domain disarankan `admin.buloo.id` (satu domain induk dengan `api.buloo.id`, jadi cookie `SameSite=lax` tetap jalan).
- Backend: `CORS_ORIGIN=https://app.buloo.id,https://admin.buloo.id`.
- Build: `NEXT_PUBLIC_API_BASE_URL=https://api.buloo.id/api npm run build && npm start` (port 3001).
# Buloo-Admin
