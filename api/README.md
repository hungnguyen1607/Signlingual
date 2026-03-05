# signLingo API

Next.js API backend for SignLingo, using MySQL as the database.

## setup

### 1. Install Dependencies

```bash
cd api
npm install
```

### 2. Configure Environment

Copy the example environment file and update with your settings:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your MySQL credentials:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=signlingo

JWT_ACCESS_SECRET=your-32-char-access-secret-here
JWT_REFRESH_SECRET=your-32-char-refresh-secret-here
```

### 3. Create Database

Run the schema and seed files in MySQL:

```bash
mysql -u root -p < schema.sql
mysql -u root -p < seed.sql
```

Or using MySQL Workbench / phpMyAdmin, execute the contents of:
- `schema.sql` - Creates tables
- `seed.sql` - Populates initial lesson data

### 4. Start the Server

```bash
npm run dev
```

The API will be available at `http://localhost:3001`

## aPI Endpoints

### authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh access token
- `PUT /api/auth/password` - Change password
- `DELETE /api/auth/account` - Delete account
- `GET /api/auth/me` - Get current user

### users
- `GET /api/users/:uid/profile` - Get user profile
- `PUT /api/users/:uid/profile` - Update profile
- `GET /api/users/:uid/stats` - Get user stats
- `PUT /api/users/:uid/settings` - Update settings

### lessons
- `GET /api/lessons` - List all lessons
- `GET /api/lessons/:id` - Get lesson with signs

### progress
- `GET /api/progress` - Get all progress
- `POST /api/progress/attempt` - Record attempt
- `POST /api/progress/complete` - Complete lesson
- `GET /api/progress/weekly` - Get weekly progress
- `GET /api/progress/achievements` - Get achievements
- `GET /api/progress/today` - Get today's lesson count
- `POST /api/progress/reset` - Reset all progress

## running Both Servers

**Terminal 1 - Frontend (Vite):**
```bash
cd myfirstproject
npm run dev  # runs on localhost:5173
```

**Terminal 2 - Backend (Next.js API):**
```bash
cd api
npm run dev  # runs on localhost:3001
```
