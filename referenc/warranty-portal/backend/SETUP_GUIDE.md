# Backend Setup Guide

## Step 1: Install PostgreSQL

### Option A: Download PostgreSQL Installer (Recommended)
1. Download PostgreSQL from: https://www.postgresql.org/download/windows/
2. Run the installer
3. During installation:
   - Set a password for the postgres user (remember this!)
   - Default port: 5432
   - Install pgAdmin 4 (GUI tool)

### Option B: Use Docker (Alternative)
```bash
docker run --name warranty-postgres -e POSTGRES_PASSWORD=yourpassword -p 5432:5432 -d postgres:14
```

## Step 2: Create Database

### Using pgAdmin:
1. Open pgAdmin 4
2. Connect to PostgreSQL server
3. Right-click on "Databases" → Create → Database
4. Name: `warranty_portal`
5. Click Save

### Using Command Line:
```bash
psql -U postgres
CREATE DATABASE warranty_portal;
\q
```

## Step 3: Configure Environment Variables

1. Copy `.env.example` to `.env`:
```bash
copy .env.example .env
```

2. Update the `.env` file with your PostgreSQL credentials:
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/warranty_portal?schema=public"
PORT=5000
NODE_ENV=development
JWT_SECRET=change_this_to_a_random_secure_string_in_production
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

**Important:** Replace `yourpassword` with your actual PostgreSQL password!

## Step 4: Install Dependencies

```bash
npm install
```

## Step 5: Initialize Prisma

Generate Prisma Client:
```bash
npm run prisma:generate
```

Create database tables:
```bash
npm run prisma:migrate
```

When prompted for migration name, enter: `init`

## Step 6: Verify Database Setup

Open Prisma Studio to view your database:
```bash
npm run prisma:studio
```

This will open a browser at `http://localhost:5555` showing your database tables.

## Step 7: Start the Server

Development mode (with auto-reload):
```bash
npm run dev
```

You should see:
```
✅ Database connected successfully
🚀 Server is running on port 5000
📍 Environment: development
🔗 API URL: http://localhost:5000
```

## Step 8: Test the API

Open your browser or use curl:
```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "OK",
  "message": "Century Promise Warranty Portal API is running",
  "timestamp": "2025-11-28T16:46:00.000Z"
}
```

## Troubleshooting

### Error: "Can't reach database server"
- Check if PostgreSQL is running
- Verify DATABASE_URL in .env file
- Check PostgreSQL port (default: 5432)

### Error: "Database does not exist"
- Create the database using pgAdmin or psql
- Database name must match the one in DATABASE_URL

### Error: "Password authentication failed"
- Check PostgreSQL password in DATABASE_URL
- Ensure user has access to the database

### Port 5000 already in use
- Change PORT in .env file to another port (e.g., 5001)
- Or stop the process using port 5000

## Next Steps

After successful setup:

1. ✅ Backend is running
2. 🔄 Create seed data (optional)
3. 🔌 Test API endpoints with Postman or Thunder Client
4. 🎨 Integrate with frontend

## Useful Commands

```bash
# Start development server
npm run dev

# Generate Prisma Client
npm run prisma:generate

# Create migration
npm run prisma:migrate

# Open Prisma Studio
npm run prisma:studio

# Seed database
npm run prisma:seed
```

## Database Schema Overview

The database includes these tables:
- **users** - All user accounts (Admin, Dealer, Customer)
- **dealers** - Dealer-specific information
- **products** - Product catalog
- **warranty_policies** - Warranty policy definitions
- **warranties** - Warranty registrations
- **feedbacks** - Customer feedback
- **activity_logs** - System activity tracking

## API Testing

Use these credentials to test (after seeding):

**Admin:**
- Email: admin@centuryply.com
- Password: admin123

**Dealer:**
- Email: dealer@example.com
- Password: dealer123

**Customer:**
- Email: customer@example.com
- Password: customer123

## Need Help?

If you encounter any issues:
1. Check the error message carefully
2. Verify all environment variables
3. Ensure PostgreSQL is running
4. Check the README.md for more details
