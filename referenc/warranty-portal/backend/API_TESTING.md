# 🧪 API Testing Guide - Product & Policy Management

## Setup

1. **Start the server:**
```bash
npm run dev
```

2. **Get Admin Token:**
First, login as admin to get the JWT token:

**POST** `http://localhost:5000/api/auth/login`
```json
{
  "email": "admin@centuryply.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Copy the token** and use it in all subsequent requests as:
```
Authorization: Bearer YOUR_TOKEN_HERE
```

---

## 📦 Product Management APIs

### 1. Get All Products
**GET** `http://localhost:5000/api/products`

**Query Parameters (optional):**
- `category` - Filter by category (PLYWOOD, LAMINATES, VENEERS, DOORS, COMPOSITES)
- `status` - Filter by status (ACTIVE, INACTIVE)
- `search` - Search by name, code, or description

**Examples:**
```
GET /api/products
GET /api/products?category=PLYWOOD
GET /api/products?status=ACTIVE
GET /api/products?search=sainik
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "productCode": "PLY003",
      "category": "PLYWOOD",
      "name": "Sainik 710",
      "warrantyYears": 15,
      "policyNumber": "CP-PLY-15Y-003",
      "description": "BWP grade plywood",
      "status": "ACTIVE",
      "policies": [...],
      "_count": {
        "warranties": 0,
        "policies": 2
      }
    }
  ],
  "count": 7
}
```

### 2. Get Product by ID
**GET** `http://localhost:5000/api/products/:id`

**Example:**
```
GET /api/products/550e8400-e29b-41d4-a716-446655440000
```

### 3. Get Product Categories
**GET** `http://localhost:5000/api/products/categories`

**Response:**
```json
{
  "success": true,
  "data": [
    "PLYWOOD",
    "LAMINATES",
    "VENEERS",
    "DOORS",
    "COMPOSITES"
  ]
}
```

### 4. Create Product (Admin Only)
**POST** `http://localhost:5000/api/products`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Body:**
```json
{
  "productCode": "PLY006",
  "category": "PLYWOOD",
  "name": "Premium BWP",
  "warrantyYears": 20,
  "policyNumber": "CP-PLY-20Y-006",
  "description": "Premium BWP grade plywood",
  "status": "ACTIVE"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": "uuid",
    "productCode": "PLY006",
    "category": "PLYWOOD",
    "name": "Premium BWP",
    "warrantyYears": 20,
    "status": "ACTIVE",
    "createdAt": "2025-11-28T17:00:00.000Z"
  }
}
```

### 5. Update Product (Admin Only)
**PUT** `http://localhost:5000/api/products/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Body (all fields optional):**
```json
{
  "name": "Premium BWP Updated",
  "warrantyYears": 25,
  "description": "Updated description",
  "status": "ACTIVE"
}
```

### 6. Delete Product (Admin Only)
**DELETE** `http://localhost:5000/api/products/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Note:** Cannot delete if product has warranties

### 7. Toggle Product Status (Admin Only)
**PATCH** `http://localhost:5000/api/products/:id/toggle-status`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "success": true,
  "message": "Product deactivated successfully",
  "data": { ... }
}
```

### 8. Duplicate Product (Admin Only)
**POST** `http://localhost:5000/api/products/:id/duplicate`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "success": true,
  "message": "Product duplicated successfully",
  "data": {
    "productCode": "PLY006-COPY-123456",
    "name": "Premium BWP (Copy)",
    "status": "INACTIVE"
  }
}
```

---

## 📋 Policy Management APIs

### 1. Get All Policies
**GET** `http://localhost:5000/api/policies`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Query Parameters (optional):**
- `productId` - Filter by product
- `status` - Filter by status (ACTIVE, EXPIRED, UPCOMING)
- `search` - Search by policy number or description

**Examples:**
```
GET /api/policies
GET /api/policies?status=ACTIVE
GET /api/policies?productId=uuid
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "policyNumber": "POL-2025-001",
      "productId": "uuid",
      "warrantyYears": 25,
      "validFrom": "2025-01-01T00:00:00.000Z",
      "validTo": "2030-12-31T00:00:00.000Z",
      "status": "ACTIVE",
      "description": "25-year warranty",
      "product": {
        "id": "uuid",
        "name": "Club Prime",
        "category": "PLYWOOD"
      },
      "_count": {
        "warranties": 0
      }
    }
  ],
  "count": 2
}
```

### 2. Get Policies by Product
**GET** `http://localhost:5000/api/policies/product/:productId`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Example:**
```
GET /api/policies/product/550e8400-e29b-41d4-a716-446655440000
```

### 3. Get Active Policies by Product
**GET** `http://localhost:5000/api/policies/product/:productId/active`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

### 4. Get Policy by ID
**GET** `http://localhost:5000/api/policies/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

### 5. Create Policy (Admin Only)
**POST** `http://localhost:5000/api/policies`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Body:**
```json
{
  "policyNumber": "POL-2025-003",
  "productId": "550e8400-e29b-41d4-a716-446655440000",
  "warrantyYears": 10,
  "validFrom": "2025-01-01",
  "validTo": "2030-12-31",
  "description": "10-year warranty period (2025-2030)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Warranty policy created successfully",
  "data": {
    "id": "uuid",
    "policyNumber": "POL-2025-003",
    "warrantyYears": 10,
    "status": "ACTIVE",
    "product": { ... }
  }
}
```

### 6. Update Policy (Admin Only)
**PUT** `http://localhost:5000/api/policies/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Body (all fields optional):**
```json
{
  "warrantyYears": 15,
  "validTo": "2035-12-31",
  "description": "Updated description"
}
```

### 7. Delete Policy (Admin Only)
**DELETE** `http://localhost:5000/api/policies/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Note:** Cannot delete if policy has warranties

### 8. Get Policy Statistics
**GET** `http://localhost:5000/api/policies/statistics`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 10,
    "active": 7,
    "expired": 2,
    "upcoming": 1,
    "byCategory": [
      { "category": "PLYWOOD", "_count": { "id": 5 } },
      { "category": "LAMINATES", "_count": { "id": 3 } }
    ]
  }
}
```

---

## 🧪 Testing Workflow

### Step 1: Create a Product
```bash
POST /api/products
{
  "productCode": "TEST001",
  "category": "PLYWOOD",
  "name": "Test Product",
  "warrantyYears": 10
}
```

### Step 2: Get Product ID
```bash
GET /api/products
# Copy the product ID from response
```

### Step 3: Create Multiple Policies for the Product
```bash
# Policy 1: 10 years (2020-2030)
POST /api/policies
{
  "policyNumber": "POL-TEST-001",
  "productId": "PRODUCT_ID_HERE",
  "warrantyYears": 10,
  "validFrom": "2020-01-01",
  "validTo": "2030-12-31",
  "description": "10-year warranty (2020-2030)"
}

# Policy 2: 15 years (2025-2040)
POST /api/policies
{
  "policyNumber": "POL-TEST-002",
  "productId": "PRODUCT_ID_HERE",
  "warrantyYears": 15,
  "validFrom": "2025-01-01",
  "validTo": "2040-12-31",
  "description": "15-year warranty (2025-2040)"
}
```

### Step 4: Get Policies for Product
```bash
GET /api/policies/product/PRODUCT_ID_HERE
```

### Step 5: Verify in Frontend
The frontend should now display:
- **Sainik 710** product
- **2 policies** under it
  - Policy 1: 10 years (Active/Expired based on dates)
  - Policy 2: 15 years (Active)

---

## 🔍 Error Handling

### Common Errors:

**401 Unauthorized:**
```json
{
  "success": false,
  "message": "Access denied. No token provided."
}
```
**Solution:** Add Authorization header with valid token

**400 Bad Request:**
```json
{
  "success": false,
  "message": "Product code already exists"
}
```
**Solution:** Use unique product code

**404 Not Found:**
```json
{
  "success": false,
  "message": "Product not found"
}
```
**Solution:** Verify the ID is correct

---

## 📝 Testing Checklist

### Products:
- [ ] Get all products
- [ ] Get product by ID
- [ ] Create product
- [ ] Update product
- [ ] Delete product
- [ ] Toggle product status
- [ ] Duplicate product
- [ ] Filter by category
- [ ] Search products

### Policies:
- [ ] Get all policies
- [ ] Get policies by product
- [ ] Get active policies
- [ ] Create policy
- [ ] Update policy
- [ ] Delete policy
- [ ] Policy status auto-update
- [ ] Multiple policies per product

---

## 🎯 Next Steps

After testing these APIs:
1. ✅ Products and Policies working
2. 🔄 Integrate with frontend
3. 🚀 Implement Warranty Management
4. 📊 Add Dashboard Analytics

---

**Happy Testing! 🚀**
