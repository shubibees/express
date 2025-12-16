# Century Promise Warranty Portal - Backend API

Backend API for the Century Promise Warranty Portal built with Node.js, Express, PostgreSQL, and Prisma.

## 🚀 Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **PostgreSQL** - Database
- **Prisma** - ORM
- **JWT** - Authentication
- **Bcrypt** - Password hashing

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- npm or yarn

## 🛠️ Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE warranty_portal;
```

### 3. Environment Configuration

Copy the `.env.example` file to `.env`:

```bash
copy .env.example .env
```

Update the `.env` file with your configuration:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/warranty_portal?schema=public"
PORT=5000
NODE_ENV=development
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:5173
```

### 4. Prisma Setup

Generate Prisma Client:

```bash
npm run prisma:generate
```

Run database migrations:

```bash
npm run prisma:migrate
```

(Optional) Seed the database with initial data:

```bash
npm run prisma:seed
```

### 5. Start the Server

Development mode (with auto-reload):

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The server will start on `http://localhost:5000`

## 📁 Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.js            # Database seeding script
├── src/
│   ├── config/
│   │   └── database.js    # Database configuration
│   ├── controllers/       # Request handlers
│   │   └── auth.controller.js
│   ├── middleware/        # Express middleware
│   │   └── auth.middleware.js
│   ├── routes/           # API routes
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── dealer.routes.js
│   │   ├── product.routes.js
│   │   ├── policy.routes.js
│   │   ├── warranty.routes.js
│   │   ├── feedback.routes.js
│   │   └── activityLog.routes.js
│   ├── utils/            # Utility functions
│   │   ├── jwt.utils.js
│   │   └── password.utils.js
│   └── server.js         # Express app entry point
├── uploads/              # File uploads directory
├── .env                  # Environment variables
├── .env.example          # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/change-password` - Change password (protected)

### Users (Admin only)
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Dealers
- `GET /api/dealers` - Get all dealers
- `POST /api/dealers` - Create dealer (Admin)
- `GET /api/dealers/:id` - Get dealer by ID
- `PUT /api/dealers/:id` - Update dealer (Admin)
- `DELETE /api/dealers/:id` - Delete dealer (Admin)

### Products
- `GET /api/products` - Get all products (Public)
- `POST /api/products` - Create product (Admin)
- `GET /api/products/:id` - Get product by ID
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Warranty Policies
- `GET /api/policies` - Get all policies (Admin)
- `POST /api/policies` - Create policy (Admin)
- `GET /api/policies/:id` - Get policy by ID (Admin)
- `PUT /api/policies/:id` - Update policy (Admin)
- `DELETE /api/policies/:id` - Delete policy (Admin)

### Warranties
- `GET /api/warranties` - Get all warranties
- `POST /api/warranties` - Create warranty
- `GET /api/warranties/:id` - Get warranty by ID
- `PUT /api/warranties/:id` - Update warranty
- `DELETE /api/warranties/:id` - Delete warranty
- `POST /api/warranties/:id/approve` - Approve warranty (Admin)
- `POST /api/warranties/:id/reject` - Reject warranty (Admin)

### Feedback
- `GET /api/feedbacks` - Get all feedbacks
- `POST /api/feedbacks` - Create feedback
- `GET /api/feedbacks/:id` - Get feedback by ID
- `PUT /api/feedbacks/:id` - Update feedback (Admin)
- `DELETE /api/feedbacks/:id` - Delete feedback (Admin)

### Activity Logs
- `GET /api/activity-logs` - Get all activity logs (Admin)
- `GET /api/activity-logs/:id` - Get activity log by ID (Admin)

## 🗄️ Database Models

### User
- Admin, Dealer, and Customer accounts
- Authentication and authorization
- Profile information

### Dealer
- Dealer information and credentials
- Linked to User model
- Dealer-specific data

### Product
- Product catalog
- Categories: Plywood, Laminates, Veneers, Doors, Composites
- Warranty period information

### Warranty Policy
- Product-specific warranty policies
- Validity periods
- Policy versions

### Warranty
- Customer warranty registrations
- Invoice information
- Approval/rejection workflow
- Certificate generation

### Feedback
- Customer feedback and ratings
- Category-based feedback
- Review status

### Activity Log
- System activity tracking
- Audit trail
- Predictive insights

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_token>
```

## 🧪 Testing

Test the API health:

```bash
curl http://localhost:5000/health
```

## 📝 Prisma Commands

```bash
# Generate Prisma Client
npm run prisma:generate

# Create and apply migrations
npm run prisma:migrate

# Open Prisma Studio (Database GUI)
npm run prisma:studio

# Seed the database
npm run prisma:seed
```

## 🚧 Development Status

✅ **Completed:**
- Project setup and configuration
- Database schema design
- Authentication system (register, login, JWT)
- Middleware (auth, role-based access)
- Basic route structure

⏳ **In Progress:**
- API controllers implementation
- File upload handling
- Database seeding

📋 **To Do:**
- Complete all CRUD operations
- Implement warranty approval workflow
- Add email notifications
- API documentation (Swagger)
- Unit and integration tests
- Frontend integration

## 🤝 Contributing

1. Create a new branch for your feature
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

ISC

## 👥 Support

For support, email support@centuryply.com
