# 📝 Product Requirement Document (PRD)

**Nama Project:** Personal Home Gym Tracker (FitTrack-Personal)

**Stack:** React.js (Frontend) + Tailwind CSS & GSAP (UI/UX) + PHP Native (REST API Backend) + MySQL (Database)

**User:** Single User (Barod Manggala)

---

## 1. Objective & Product Vision

Membuat aplikasi *web-based responsive* pribadi untuk mengotomatisasi, mencatat, dan mengelola jadwal latihan kebugaran mandiri. Aplikasi ini dirancang adaptif untuk menyiasati waktu kerja yang padat dengan menyediakan logika kondisional (*conditional toggles*) pada hari-hari rawan lembur, memastikan target *overload* bulanan tetap tercatat dengan presisi tinggi.

---

## 2. Core Features & Dynamic Schedule Logic

Aplikasi akan memuat data jadwal tetap dan logika penanganan fleksibel sebagai berikut:

### A. Dynamic Dashboard Logic (Sistem Berdasarkan Hari)

Aplikasi secara otomatis mendeteksi hari berjalan dan menerapkan logika berikut pada halaman utama:

#### 1. SENIN (Kondisional - Rawan Lembur)

* **Default View:** Menampilkan pertanyaan *"Apakah Hari Ini Lembur?"* dengan dua tombol aksi:
* **[YA, LEMBUR]** $\rightarrow$ Menyimpan status `Overtime_Skipped` ke database. Dashboard menampilkan *state* motivasi: *"Fokus istirahat, besok lanjut lagi!"*
* **[TIDAK]** $\rightarrow$ Memunculkan **Plan Cadangan Senin Malam (Push Focus - 25 Menit)**:
* Band Push-Up: 3 Set x 10–12 Reps (Istirahat: 60s)
* Band Resistance Shoulder Press: 3 Set x 12 Reps (Istirahat: 60s)
* Band Tricep Overhead Extension: 3 Set x 15 Reps (Istirahat: 45s)





#### 2. SELASA (Pilar Utama - Jam Pulang Stabil 19.00)

* **Jadwal Utama: Quick Upper Body (25–30 Menit)**
* Wide / Neutral Pull-Up: 3 Set x Max Reps (Istirahat: 60-90s)
* Band Chest Press: 3 Set x 12–15 Reps (Istirahat: 60s)
* Band Face Pulls: 3 Set x 15 Reps (Istirahat: 45s)
* Band Bicep Curls: 2 Set x 15 Reps (Istirahat: 45s)



#### 3. RABU (Fleksibel Tengah Minggu)

* **Default View:** Ditandai sebagai *Rest Day*. Namun, memiliki *toggle* opsional: *"Aktifkan Core & Stretching?"*
* Jika diaktifkan, memunculkan **Core & Recovery Routine (20 Menit)**:
* Hanging Knee Raises: 3 Set x 10 Reps (Istirahat: 60s)
* Plank: 3 Set x Tahan 45s (Istirahat: 45s)
* Full Body Band Stretching: 10 Menit (Panduan teks/timer *stretching* pundak & kaki).





#### 4. KAMIS (Pilar Utama - Pulang Lebih Awal 17.30)

* **Jadwal Utama: Cardio Boxing & Core (~30 Menit)**
* Punching Bag Workout: 4 Ronde x 3 Menit (Istirahat 1 menit antar ronde). *Kombinasi: Jab-Cross-Hook tempo cepat.*
* Hanging Knee Raises (di Pull-Up Bar): 3 Set x 10 Reps (Istirahat: 60s)
* Plank: 3 Set x Tahan 45s (Istirahat: 45s)



#### 5. JUMAT (Kondisional - Rawan Lembur)

* **Default View:** Menampilkan pertanyaan *"Apakah Hari Ini Lembur?"*:
* **[YA, LEMBUR]** $\rightarrow$ Menyimpan status `Overtime_Skipped`. Dashboard dikunci ke mode istirahat.
* **[TIDAK]** $\rightarrow$ Memunculkan **Plan Cadangan Jumat Sore (Light Cardio Boxing & Legs Activation - 30 Menit)**:
* Punching Bag Workout: 3 Ronde x 3 Menit (Speed focus, Istirahat: 60s)
* Band Monster Walk: 3 Set x 20 langkah menyamping (Istirahat: 60s)
* Bodyweight Squat: 3 Set x 15 Reps (Tempo lambat untuk *joint activation*, Istirahat: 60s)





#### 6. SABTU (Pilar Utama - Weekend Libur Kerja)

* **Jadwal Utama: Lower Body Focus & Heavy Tyre (Energi Maksimal)**
* Tyre Goblet Squat: 4 Set x 15 Reps (Istirahat: 90s)
* Band Resistance Deadlift: 4 Set x 15 Reps (Istirahat: 60s)
* Tyre Lunges: 3 Set x 10 Reps/kaki (Istirahat: 60s)
* Tyre Overhead Thruster: 3 Set x 12 Reps (Istirahat: 60s)
* Calf Raises: 4 Set x 20 Reps (Istirahat: 45s)



#### 7. MINGGU (Pilar Utama - Weekend Libur Kerja)

* **Jadwal Utama: Lari (Cardio Out) + Finishing Routine**
* Sesi Lari (Input Khusus): Durasi (30–45 Menit), Status (*Easy Jogging* / *Interval Sprint*).
* Band Push-Up: 3 Set x 10–12 Reps (Istirahat: 60s)
* Close Grip Chin-Up: 3 Set x 8 Reps (Istirahat: 90s)



---

### B. Fitur Tambahan (Interaksi UI)

* **Interactive Rest Timer:** Ketika komponen latihan di-check (*completed*), sebuah *floating countdown timer* berbasis Web Audio API akan aktif secara otomatis sesuai properti `rest_time` dari gerakan tersebut.
* **Manual Overload Adjustment:** Input angka repetisi dan set bawaan bersifat dapat diubah (*editable*). Jika Anda sanggup melakukan 12 reps dari target awal 10 reps, Anda bisa langsung melakukan *tap* pada angka dan menaikkannya.

---

## 3. Database Schema (MySQL)

Skema database dimodifikasi agar secara eksplisit menyimpan tipe rencana (`Main`, `Backup`, `Optional`) dan mengakomodasi log harian secara efisien.

```sql
-- 1. Master Tabel Gerakan (Telah diisi sesuai jadwal di atas)
CREATE TABLE exercises (
    id INT AUTO_INCREMENT PRIMARY KEY,
    day_name ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'),
    plan_type ENUM('Main', 'Backup', 'Optional') DEFAULT 'Main',
    exercise_name VARCHAR(100) NOT NULL,
    equipment VARCHAR(50),
    target_sets INT NOT NULL,
    target_reps VARCHAR(20) NOT NULL,
    rest_time INT NOT NULL -- dalam detik
);

-- 2. Log Latihan Harian
CREATE TABLE workout_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date DATE NOT NULL,
    exercise_id INT NULL, -- NULL jika hari tersebut diset lembur/libur total tanpa memilih gerakan
    actual_sets INT DEFAULT 0,
    actual_reps VARCHAR(50) DEFAULT NULL,
    status ENUM('Completed', 'Skipped', 'Overtime_Skipped', 'Rest_Day') NOT NULL,
    notes TEXT NULL,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);

-- 3. Log Lari Khusus Hari Minggu
CREATE TABLE run_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date DATE NOT NULL,
    duration_minutes INT NOT NULL,
    run_type ENUM('Easy Jogging', 'Interval Sprint') NOT NULL,
    distance_km FLOAT NULL,
    notes TEXT NULL
);

```

---

## 4. Backend Endpoints (PHP Native API)

Backend dibuat minimalis dengan bertindak sebagai penyuplai data JSON (`Content-Type: application/json`):

* `GET /api/get_today_workout.php?day=[Hari]&date=[YYYY-MM-DD]`
* Mengambil data dari tabel `exercises` digabung dengan status jika sudah ada entri di `workout_logs`.


* `POST /api/save_workout_log.php`
* Menyimpan atau memperbarui baris aktivitas latihan (Termasuk menyimpan payload status `Overtime_Skipped` jika tombol lembur ditekan).


* `POST /api/save_run_log.php`
* Mengirimkan data durasi lari hari Minggu ke tabel `run_logs`.


* `GET /api/get_analytics.php`
* Menghitung total akumulasi set sukses dan grafik mingguan untuk keperluan evaluasi *progressive overload*.



---

## 5. UI/UX & Frontend Requirements (React.js + Tailwind CSS)

* **Design Concept:** Mengadopsi estetika *Glassmorphism* dengan latar belakang gelap gelap (*Deep Dark/Slate Mode*) yang dikombinasikan dengan aksen warna oranye (*sporty orange* mirip busa pegangan alat Bodymaster Anda).
* **GSAP Animations Rule:**
* **Toggle Overtime:** Saat tombol "YA, LEMBUR" diklik, modul latihan hari itu akan beranimasi memudar (*fade-out*) dengan efek *collapse* halus menggunakan GSAP, digantikan banner istirahat.
* **Checkbox Strike-through:** Ketika gerakan ditandai selesai, teks nama gerakan akan dicoret secara halus dibarengi dengan munculnya *pop-up* Rest Timer dari sudut bawah layar.


* **Mobile-First Responsive:** Dioptimalkan secara mutlak untuk tampilan vertikal smartphone (*viewport aspect ratio* 9:16), mempermudah pengoperasian saat diletakkan di dekat area workout.