# MachineIQ — Local Setup Guide with XAMPP & phpMyAdmin (MySQL / MariaDB)

MachineIQ is a **Next.js (React + TypeScript)** application connected directly to **XAMPP's MySQL / MariaDB database**, so you can view, edit, and manage all 25 tables inside **phpMyAdmin**.

---

## Step 1: Start XAMPP Services

1. Open **XAMPP Control Panel**.
2. Click **Start** next to **Apache** (for phpMyAdmin).
3. Click **Start** next to **MySQL** (default port `3306`, user `root`, blank password).

---

## Step 2: Import the Database in phpMyAdmin

### Option A — phpMyAdmin (Easiest / Visual)
1. Open your browser and go to: **`http://localhost/phpmyadmin`**
2. Click **Import** in the top navigation bar.
3. Click **Choose File** and select:
   ```
   database/mysql/001_machineiq_xampp.sql
   ```
4. Scroll down and click **Import** (or **Go**).
5. Refresh the left sidebar — you will see the **`machineiq`** database with **all 25 tables** and pre-loaded demo data for **Acme Manufacturing Pvt. Ltd.** and **Bharat Precision Works Ltd.**

### Option B — One-Command CLI Setup
If you prefer terminal setup instead of phpMyAdmin import:
```bash
npm run db:mysql:setup
```
*(This automatically creates the `machineiq` database, creates all 25 tables, and inserts all demo seed rows.)*

---

## Step 3: Configure `.env.local`

Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Make sure these lines are set for XAMPP default settings:
```env
MACHINEIQ_DB_DRIVER=mysql
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=machineiq
MACHINEIQ_SESSION_SECRET=change-this-to-any-random-32-character-string
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Note:** If you set a password for `root` in XAMPP MySQL, enter it in `MYSQL_PASSWORD=`. If your MySQL runs on a different port (e.g., `3307`), update `MYSQL_PORT=3307`.

---

## Step 4: Install & Run MachineIQ Locally

```bash
npm install
npm run dev
```

Open:
- **App:** `http://localhost:3000`
- **Database Health Check:** `http://localhost:3000/api/health/db`
- **phpMyAdmin:** `http://localhost/phpmyadmin`

When connected properly, `/api/health/db` returns JSON showing:
```json
{
  "driver": "mysql",
  "connected": true,
  "host": "127.0.0.1:3306",
  "database": "machineiq",
  "tables": 25,
  "phpMyAdminUrl": "http://localhost/phpmyadmin"
}
```

---

## Step 5: Sign In (Demo Accounts)

All seeded accounts share the password **`MachineIQ@2026`**:

| Role | Email | Organisation |
| --- | --- | --- |
| Organisation Owner | `owner@acmemfg.demo` | Acme Manufacturing Pvt. Ltd. |
| Platform Super Admin | `superadmin@machineiq.demo` | Platform + Acme |
| Maintenance Manager | `maintenance@acmemfg.demo` | Acme Manufacturing Pvt. Ltd. |
| Production Manager | `production@acmemfg.demo` | Acme Manufacturing Pvt. Ltd. |
| Operator | `operator@acmemfg.demo` | Acme Manufacturing Pvt. Ltd. |
| Tenant B Owner | `owner@bharatprecision.demo` | Bharat Precision Works Ltd. |

---

## Real-Time Sync with phpMyAdmin

- Add a machine / production order / work order / quality inspection in the MachineIQ UI → refresh phpMyAdmin (`machines`, `production_orders`, etc.) to see the real MySQL row inserted immediately.
- Edit a machine name or status directly inside phpMyAdmin → refresh the MachineIQ dashboard to see your edit immediately.
- Run the Simulation Engine → every generated reading is persisted into `machine_readings` and `energy_readings` in MySQL.

---

## Troubleshooting

- **`ECONNREFUSED 127.0.0.1:3306`**: Start **MySQL** inside XAMPP Control Panel (or check if it uses port `3307`).
- **`Access denied for user 'root'@'localhost'`**: Check `MYSQL_PASSWORD` in `.env.local`.
- **Want to regenerate the SQL seed file?** Run `npm run db:mysql:sql`.
- **Want to run without XAMPP temporarily?** Change `MACHINEIQ_DB_DRIVER=json` in `.env.local`.
