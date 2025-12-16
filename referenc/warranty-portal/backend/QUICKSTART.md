# 🚀 Quick Start Guide

## Prerequisites Checklist
- [ ] Node.js installed (v18+)
- [ ] PostgreSQL installed and running
- [ ] Database created: `warranty_portal`

## 5-Minute Setup

### 1️⃣ Install PostgreSQL (if not installed)

**Download:** https://www.postgresql.org/download/windows/

During installation:
- Set password for `postgres` user
- Remember this password!
- Default port: 5432

### 2️⃣ Create Database

Open **pgAdmin 4** or **Command Prompt**:

```sql
-- Using psql command line
psql -U postgres
CREATE DATABASE warranty_portal;
\q
```

### 3️⃣ Configure Environment

Create a `.env` file in the backend folder:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/warranty_portal?schema=public"
PORT=5000
NODE_ENV=development
JWT_SECRET=my_super_secret_jwt_key_12345
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

**⚠️ Important:** Replace `YOUR_PASSWORD` with your actual PostgreSQL password!

### 4️⃣ Install & Setup

Run these commands in order:

```bash
# 1. Install dependencies (already done ✅)
npm install

# 2. Generate Prisma Client
npm run prisma:generate

# 3. Create database tables
npm run prisma:migrate

# When prompted for migration name, type: init

# 4. Seed database with sample data
npm run prisma:seed
```

### 5️⃣ Start Server

```bash
npm run dev
```

You should see:
```
✅ Database connected successfully
🚀 Server is running on port 5000
```

### 6️⃣ Test API

Open browser: http://localhost:5000/health

Or use curl:
```bash
curl http://localhost:5000/health
```

## ✅ Success!

Your backend is now running! 🎉

## 🧪 Test Login

Use Postman or Thunder Client:

**POST** `http://localhost:5000/api/auth/login`

Body (JSON):
```json
{
  "email": "admin@centuryply.com",
  "password": "admin123"
}
```

You should get a JWT token in response!

## 📝 Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@centuryply.com | admin123 |
| Dealer | rajesh@mumbaiwood.com | dealer123 |
| Customer | rajesh.kumar@email.com | customer123 |

## 🔧 Troubleshooting

### "Can't reach database server"
- Check if PostgreSQL is running
- Verify DATABASE_URL in .env
- Check password is correct

### "Database does not exist"
- Create database: `CREATE DATABASE warranty_portal;`

### Port 5000 already in use
- Change PORT in .env to 5001

## 📚 Next Steps

1. ✅ Backend running
2. 🔄 Test API endpoints
3. 🎨 Connect frontend
4. 🚀 Build features!

## 🆘 Need Help?

Check the full documentation:
- `README.md` - Complete API documentation
- `SETUP_GUIDE.md` - Detailed setup instructions
- `prisma/schema.prisma` - Database schema

## 🎯 What's Next?

Now that your backend is running, you can:

1. **Test API Endpoints** - Use Postman/Thunder Client
2. **View Database** - Run `npm run prisma:studio`
3. **Implement Controllers** - Add business logic
4. **Connect Frontend** - Integrate with React app

Happy coding! 🚀
