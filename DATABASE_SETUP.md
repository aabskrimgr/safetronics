# MySQL Database Setup for SafeTonics

## 📋 Steps to Setup Database:

### 1. Start XAMPP
- Open XAMPP Control Panel
- Start **Apache** (if you need phpMyAdmin)
- Start **MySQL** (required)

### 2. Open phpMyAdmin
- Go to: http://localhost/phpmyadmin/
- Or click "Admin" button next to MySQL in XAMPP

### 3. Create Database
**Option A: Using the SQL file (Recommended)**
1. Click on "SQL" tab in phpMyAdmin
2. Open the file: `database/schema.sql`
3. Copy all the SQL code
4. Paste it in the SQL tab
5. Click "Go" button

**Option B: Manual steps**
1. Click "New" in left sidebar
2. Database name: `safetonics`
3. Collation: `utf8mb4_general_ci`
4. Click "Create"
5. Then run the SQL from `schema.sql`

### 4. Verify Database Created
You should see these tables:
- ✓ workers
- ✓ vitals
- ✓ alerts
- ✓ zones

And demo data:
- ✓ 3 workers (W001, W002, W003)
- ✓ 5 zones
- ✓ Initial vitals data

### 5. Update Database Credentials (if needed)
If your MySQL has a password, edit `database/db.js`:

```javascript
const dbConfig = {
    host: 'localhost',
    user: 'root',              // Change if different
    password: '',              // Add password if you set one
    database: 'safetonics',
    // ...
};
```

### 6. Test Connection
Run the server and check for this message:
```
✓ MySQL Database connected successfully
```

If you see an error:
```
✗ MySQL Connection Error
```
Make sure MySQL is running in XAMPP!

## 🎯 What Changed?

### Before (In-Memory):
- Data was stored in JavaScript variables
- Lost when server restarts
- No persistence

### After (MySQL):
- All data stored in database
- Survives server restarts
- Proper data persistence
- Can view/edit data in phpMyAdmin

## 📊 Database Structure

### `workers` table
Stores worker basic info and current status

### `vitals` table
Stores all vital sign readings with timestamps (history)

### `alerts` table
Stores all alerts with acknowledgment status

### `zones` table
Stores factory zone information

## 🔧 Useful SQL Queries

### View all workers:
```sql
SELECT * FROM workers;
```

### View recent vitals:
```sql
SELECT * FROM vitals ORDER BY timestamp DESC LIMIT 10;
```

### View unacknowledged alerts:
```sql
SELECT * FROM alerts WHERE acknowledged = FALSE;
```

### Clear all alerts:
```sql
DELETE FROM alerts;
```

### Reset worker vitals:
```sql
DELETE FROM vitals;
```

## ✅ Testing

After setup, your dashboard will:
1. Load workers from MySQL database
2. Store all new vitals in database
3. Save alerts to database
4. All data persists after restart

The real-time simulation will continue to work and save data to MySQL every 3 seconds!
