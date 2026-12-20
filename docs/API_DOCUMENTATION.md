# LifePattern API Documentation



Dokumentasi REST API untuk aplikasi LifePattern.



## 1. Informasi Umum



**Base URL**



```text

http://localhost:3000/api/v1

```



**Format data:** JSON



**Content-Type:**

```http

Content-Type: application/json

```



Seluruh timestamp yang dikirim dalam request harus menggunakan format ISO 8601 dengan zona waktu. Timestamp disimpan dalam UTC dan ditampilkan berdasarkan timezone pengguna.



Timezone default pengguna adalah `Asia/Jakarta`.



## 2. Format Respons



### Respons berhasil



```json

{

&#x20; "success": true,

&#x20; "message": "Data berhasil diambil.",

&#x20; "data": {}

}

```



### Respons gagal



```json

{

&#x20; "success": false,

&#x20; "message": "Terjadi kesalahan."

}

```



### Respons validasi gagal



```json

{

&#x20; "success": false,

&#x20; "message": "Validasi gagal.",

&#x20; "errors": \[

&#x20;   {

&#x20;     "type": "field",

&#x20;     "msg": "Email tidak valid.",

&#x20;     "path": "email",

&#x20;     "location": "body"

&#x20;   }

&#x20; ]

}

```



## 3. HTTP Status Code



| Status | Keterangan |

|---|---|

| 200 | Request berhasil |

| 201 | Data berhasil dibuat |

| 400 | Request tidak valid atau parameter wajib tidak dikirim |

| 401 | Autentikasi gagal atau token tidak valid |

| 404 | Data tidak ditemukan |

| 409 | Konflik data atau operasi tidak dapat dilakukan |

| 422 | Validasi gagal atau aturan bisnis tidak terpenuhi |

| 500 | Kesalahan internal server |



## 4. Autentikasi



LifePattern menggunakan JWT dengan dua jenis token:



| Token | Masa berlaku default | Kegunaan |

|---|---|---|

| Access Token | 15 menit | Mengakses endpoint terlindungi |

| Refresh Token | 7 hari | Memperbarui token |



Masa berlaku dapat dikonfigurasi melalui:

\- `JWT\_ACCESS\_EXPIRES\_IN`

\- `JWT\_REFRESH\_EXPIRES\_IN`



Endpoint yang membutuhkan autentikasi harus mengirim header:



```http

Authorization: Bearer ACCESS\_TOKEN

```



Refresh token disimpan dalam database dalam bentuk hash SHA-256. Ketika diperbarui, token lama dicabut dan diganti token baru.



## 5. Endpoint API



### 5.1 Authentication



#### POST `/auth/register`



Mendaftarkan pengguna baru.



Request body:



```json

{

&#x20; "name": "Pengguna LifePattern",

&#x20; "email": "user@example.com",

&#x20; "password": "password123"

}

```



Validasi:

\- `name`: wajib, maksimal 100 karakter.

\- `email`: wajib, harus berupa email valid, maksimal 150 karakter.

\- `password`: wajib, minimal 8 karakter.



Response: `201 Created`



Mengembalikan data pengguna, access token, dan refresh token.



#### POST `/auth/login`



Login pengguna.



Request body:



```json

{

&#x20; "email": "user@example.com",

&#x20; "password": "password123"

}

```



Response: `200 OK`



Mengembalikan data pengguna dan kedua token.



Jika email atau password salah, response `401 Unauthorized`.



#### POST `/auth/refresh`



Memperbarui access token.



Request body:



```json

{

&#x20; "refreshToken": "REFRESH\_TOKEN"

}

```



Response: `200 OK`



Mengembalikan access token dan refresh token baru.



Refresh token lama tidak dapat digunakan kembali.



#### POST `/auth/logout`



Logout pengguna dengan mencabut refresh token.



Request body:



```json

{

&#x20; "refreshToken": "REFRESH\_TOKEN"

}

```



Response: `200 OK`



#### GET `/auth/me`



Mengambil identitas pengguna yang sedang login.



Header:



```http

Authorization: Bearer ACCESS\_TOKEN

```



Response: `200 OK`



```json

{

&#x20; "success": true,

&#x20; "message": "Data pengguna berhasil diambil.",

&#x20; "data": {

&#x20;   "user": {

&#x20;     "id": 1,

&#x20;     "email": "user@example.com"

&#x20;   }

&#x20; }

}

```



### 5.2 Categories



Semua endpoint kategori membutuhkan access token.



#### GET `/categories`



Mengambil seluruh kategori pengguna.



Response: `200 OK`



Data berada pada properti `data.categories`.



#### POST `/categories`



Membuat kategori baru.



Request body:



```json

{

&#x20; "name": "Belajar",

&#x20; "color": "#3498DB"

}

```



Validasi:

\- `name`: wajib, maksimal 100 karakter.

\- `color`: opsional, format hexadecimal `#RRGGBB`.



Response: `201 Created`.



#### GET `/categories/:id`



Mengambil detail kategori berdasarkan ID.



Response: `200 OK`.



#### PUT `/categories/:id`



Memperbarui kategori.



Request body:



```json

{

&#x20; "name": "Belajar Pemrograman",

&#x20; "color": "#3498DB"

}

```



Validasi:

\- ID harus berupa bilangan bulat positif.

\- `name` wajib dan maksimal 100 karakter.

\- `color` opsional dengan format hexadecimal.



Response: `200 OK`.



#### DELETE `/categories/:id`



Menghapus kategori.



Kategori menggunakan mekanisme soft delete agar riwayat aktivitas tetap dapat dipertahankan.



Response: `200 OK`.



### 5.3 Activities



Semua endpoint aktivitas membutuhkan access token.



#### POST `/activities`



Mencatat aktivitas secara manual.



Request body:



```json

{

&#x20; "category\_id": 1,

&#x20; "activity\_name": "Belajar Flutter",

&#x20; "start\_time": "2026-12-20T08:00:00+07:00",

&#x20; "end\_time": "2026-12-20T10:00:00+07:00",

&#x20; "notes": "Mempelajari integrasi API"

}

```



Validasi:

\- `category\_id`: wajib, bilangan bulat positif.

\- `activity\_name`: wajib, maksimal 150 karakter.

\- `start\_time` dan `end\_time`: wajib, ISO 8601 dengan zona waktu.

\- `notes`: opsional.



Aturan bisnis:

\- Waktu selesai harus lebih besar dari waktu mulai.

\- Aktivitas tidak boleh memiliki waktu di masa depan.

\- Kategori harus aktif dan dimiliki pengguna.

\- Aktivitas tidak boleh bertumpang tindih dengan aktivitas lain yang belum dibatalkan.



Response: `201 Created`.



#### GET `/activities`



Mengambil riwayat aktivitas.



Query parameters:



| Parameter | Wajib | Keterangan |

|---|---|---|

| page | Tidak | Nomor halaman, default 1 |

| limit | Tidak | Jumlah data, default 10, maksimal 100 |

| category\_id | Tidak | Filter kategori |

| search | Tidak | Pencarian nama aktivitas, maksimal 150 karakter |

| start\_date | Tidak | Tanggal awal `YYYY-MM-DD` |

| end\_date | Tidak | Tanggal akhir `YYYY-MM-DD` |



Contoh:



```http

GET /activities?page=1\&limit=10\&category\_id=1

```



Response: `200 OK`.



Data berisi `activities` dan `pagination` dengan informasi:

\- `current\_page`

\- `per\_page`

\- `total`

\- `total\_pages`



Riwayat dapat mencakup aktivitas dengan status `running`, `completed`, dan `cancelled`.



#### POST `/activities/timer/start`



Memulai timer aktivitas.



Request body:



```json

{

&#x20; "category\_id": 1,

&#x20; "activity\_name": "Mengerjakan Proyek",

&#x20; "notes": "Mengerjakan backend LifePattern"

}

```



Validasi:

\- `category\_id`: wajib, bilangan bulat positif.

\- `activity\_name`: wajib, maksimal 150 karakter.

\- `notes`: opsional, maksimal 5000 karakter.



Aturan bisnis:

\- Satu pengguna hanya boleh memiliki satu timer aktif.

\- Timer menggunakan waktu server.

\- Aktivitas tidak boleh bertumpang tindih dengan aktivitas lain yang belum dibatalkan.



Response: `201 Created`.



#### POST `/activities/timer/stop`



Menghentikan timer aktif.



Tidak membutuhkan request body.



Response: `200 OK`.



Timer berubah menjadi `completed`.



Jika tidak ada timer aktif, API mengembalikan `404 Not Found`.



#### POST `/activities/timer/cancel`



Membatalkan timer aktif.



Tidak membutuhkan request body.



Response: `200 OK`.



Aktivitas tetap disimpan dengan status `cancelled`, tetapi tidak dihitung dalam analytics.



#### GET `/activities/timer/active`



Mengambil timer yang sedang berjalan.



Response: `200 OK`.



Properti `data.timer` berisi objek timer atau `null` jika tidak ada timer aktif.



### 5.4 Analytics



Semua endpoint analytics membutuhkan access token.



Analytics hanya menghitung aktivitas dengan status `completed`.



Aktivitas yang melewati tengah malam akan dibagi berdasarkan durasi yang masuk ke masing-masing tanggal.



Persentase kategori dihitung berdasarkan total waktu aktivitas yang tercatat, bukan berdasarkan 24 jam sehari.



#### GET `/analytics/daily`



Mengambil ringkasan aktivitas harian.



Query parameter:



| Parameter | Wajib | Keterangan |

|---|---|---|

| date | Tidak | Tanggal `YYYY-MM-DD`, default hari ini |



Contoh:



```http

GET /analytics/daily?date=2026-12-20

```



Response: `200 OK`.



Data analytics berisi:

\- `date`

\- `timezone`

\- `summary`

\- `categories`

\- `activities`



Summary berisi total detik, total menit, jumlah aktivitas, dan jumlah kategori.



#### GET `/analytics/weekly`



Mengambil ringkasan aktivitas mingguan.



Query parameter:

\- `date`: opsional, format `YYYY-MM-DD`, default hari ini.



Contoh:



```http

GET /analytics/weekly?date=2026-12-20

```



Periode mingguan menggunakan Senin sampai Minggu.



Response: `200 OK`.



Data analytics berisi:

\- `period`

\- `summary`

\- `daily`

\- `categories`

\- `activities`



#### GET `/analytics/monthly`



Mengambil ringkasan aktivitas bulanan.



Query parameter:

\- `date`: opsional, format `YYYY-MM-DD`, default hari ini.



Contoh:



```http

GET /analytics/monthly?date=2026-12-20

```



Periode menggunakan bulan kalender dari tanggal pertama sampai tanggal terakhir.



Response: `200 OK`.



Data analytics berisi:

\- `period`

\- `summary`

\- `daily`

\- `categories`

\- `activities`



#### GET `/analytics/category`



Mengambil ringkasan aktivitas berdasarkan kategori dalam rentang tanggal.



Query parameters:



| Parameter | Wajib | Keterangan |

|---|---|---|

| start\_date | Tidak* | Tanggal awal |

| end\_date | Tidak* | Tanggal akhir |



Kedua parameter harus diisi bersama. Jika keduanya tidak dikirim, API menggunakan bulan berjalan.



Contoh:



```http

GET /analytics/category?start\_date=2026-12-01\&end\_date=2026-12-20

```



Response: `200 OK`.



Data berisi:

\- `period`

\- `summary`

\- `categories`



Kategori diurutkan berdasarkan total durasi aktivitas.



### 5.5 Goals



Semua endpoint target membutuhkan access token.



#### GET `/goals`



Mengambil seluruh target pengguna.



Response: `200 OK`.



#### POST `/goals`



Membuat target aktivitas.



Request body:



```json

{

&#x20; "category\_id": 1,

&#x20; "target\_minutes": 120,

&#x20; "target\_type": "minimum",

&#x20; "period": "daily",

&#x20; "start\_date": "2026-12-20",

&#x20; "end\_date": null

}

```



Validasi:

\- `category\_id`: wajib, bilangan bulat positif.

\- `target\_minutes`: wajib, bilangan bulat minimal 1.

\- `target\_type`: `minimum` atau `maximum`.

\- `period`: `daily`, `weekly`, atau `monthly`.

\- `start\_date`: wajib, tanggal valid.

\- `end\_date`: opsional, tanggal valid atau `null`.

\- `end\_date` tidak boleh lebih awal dari `start\_date`.



Aturan bisnis:

\- Pengguna tidak boleh memiliki lebih dari satu target aktif untuk kombinasi kategori dan periode yang sama.



Response: `201 Created`.



#### GET `/goals/:id`



Mengambil detail target.



Response: `200 OK`.



#### GET `/goals/:id/progress`



Mengambil progres target.



Response: `200 OK`.



Data progres berada pada properti `data.progress`.



#### PUT `/goals/:id`



Memperbarui target.



Request body dapat berisi satu atau beberapa properti yang diizinkan:



```json

{

&#x20; "target\_minutes": 180,

&#x20; "target\_type": "minimum"

}

```



Properti yang dapat diperbarui:

\- `category\_id`

\- `target\_minutes`

\- `target\_type`

\- `period`

\- `start\_date`

\- `end\_date`



Minimal satu properti harus dikirim. Properti yang tidak dikenal akan ditolak.



Response: `200 OK`.



#### DELETE `/goals/:id`



Menonaktifkan target.



Response: `200 OK`.



Penghapusan target menggunakan mekanisme penonaktifan, bukan penghapusan permanen.



### 5.6 Reminders



Semua endpoint pengingat membutuhkan access token.



Pengingat pada versi ini menggunakan jadwal harian.



#### GET `/reminders`



Mengambil seluruh pengingat pengguna.



Response: `200 OK`.



#### POST `/reminders`



Membuat pengingat baru.



Request body:



```json

{

&#x20; "title": "Belajar Pemrograman",

&#x20; "reminder\_time": "20:30"

}

```



Validasi:

\- `title`: wajib, maksimal 150 karakter.

\- `reminder\_time`: wajib, format `HH:mm` atau `HH:mm:ss`.



Response: `201 Created`.



#### GET `/reminders/:id`



Mengambil detail pengingat.



Response: `200 OK`.



#### PUT `/reminders/:id`



Memperbarui pengingat.



Request body:



```json

{

&#x20; "title": "Belajar Flutter",

&#x20; "reminder\_time": "21:00"

}

```



Minimal satu properti harus dikirim.



Response: `200 OK`.



#### PATCH `/reminders/:id/status`



Mengubah status aktif pengingat.



Request body:



```json

{

&#x20; "is\_active": false

}

```



`is\_active` harus berupa boolean.



Response: `200 OK`.



#### DELETE `/reminders/:id`



Menghapus pengingat.



Response: `200 OK`.



## 6. Health Check



### GET `/health`



Memeriksa kondisi API dan koneksi database.



Endpoint ini tidak membutuhkan autentikasi.



Response berhasil:



```json

{

&#x20; "success": true,

&#x20; "message": "LifePattern API dan database berjalan dengan baik.",

&#x20; "database": "connected"

}

```



Jika database tidak dapat dihubungkan, API mengembalikan status `500` dan `database: "disconnected"`.



## 7. Aturan Bisnis Utama



1\. Setiap pengguna hanya dapat mengakses data miliknya sendiri.

2\. Aktivitas tidak boleh saling bertumpang tindih.

3\. Pengguna hanya dapat menjalankan satu timer aktif.

4\. Timer tidak memiliki fitur pause; pengguna dapat stop atau cancel.

5\. Timer menggunakan waktu server sebagai sumber waktu.

6\. Aktivitas manual tidak boleh menggunakan waktu masa depan.

7\. Aktivitas yang dibatalkan tetap disimpan dengan status `cancelled`.

8\. Hanya aktivitas `completed` yang dihitung dalam analytics.

9\. Durasi aktivitas dihitung dari selisih waktu mulai dan selesai.

10\. Timestamp disimpan dalam UTC dan disesuaikan dengan timezone pengguna ketika ditampilkan atau dikelompokkan.

11\. Periode mingguan dimulai Senin dan berakhir Minggu.

12\. Kategori menggunakan soft delete untuk mempertahankan riwayat.

13\. Target dapat memiliki tipe `minimum` atau `maximum`.

14\. Satu kombinasi kategori dan periode hanya boleh memiliki satu target aktif.

15\. Pengingat menggunakan jadwal harian.



## 8. Catatan untuk Integrasi Flutter



\- Simpan access token dan refresh token secara aman menggunakan secure storage.

\- Sertakan access token pada setiap request yang membutuhkan autentikasi.

\- Jika access token kedaluwarsa, gunakan endpoint `/auth/refresh`.

\- Setelah refresh berhasil, gunakan token baru dan perbarui penyimpanan token.

\- Jika refresh gagal, arahkan pengguna untuk login kembali.

\- Pulihkan timer aktif melalui `GET /activities/timer/active` saat aplikasi dibuka.

\- Gunakan timestamp ISO 8601 dengan zona waktu pada pencatatan aktivitas manual.

\- Tangani status HTTP `401`, `404`, `409`, dan `422` secara terpisah agar pesan error lebih mudah dipahami pengguna.



\---



**Dokumen:** LifePattern API Documentation  

**Versi API:** v1  

**Base Path:** `/api/v1`


