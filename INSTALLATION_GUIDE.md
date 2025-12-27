# Installation Guide - Step by Step

## Where to Install What

### Step 1: Install Root Dependencies (From Root Directory)

**Location:** `C:\Users\Kishan Khaturiya\Desktop\GearGuard\`

**Command:**
```bash
npm install
```

**What this installs:**
- `concurrently` - Library to run both frontend and backend together

**Why:** This allows you to run `npm run dev` from the root to start both servers.

---

### Step 2: Install Backend Dependencies

**Location:** `C:\Users\Kishan Khaturiya\Desktop\GearGuard\backend\`

**Commands:**
```bash
cd backend
npm install
```

**What this installs:**
- express - Web framework
- mongoose - MongoDB ODM
- bcryptjs - Password hashing
- jsonwebtoken - JWT authentication
- cors - Cross-origin resource sharing
- dotenv - Environment variables
- helmet - Security middleware
- nodemon (dev) - Auto-restart server

**Why:** These are needed for the Node.js/Express backend server.

---

### Step 3: Install Frontend Dependencies

**Location:** `C:\Users\Kishan Khaturiya\Desktop\GearGuard\frontend\`

**Commands:**
```bash
cd frontend
npm install
```

**What this installs:**
- react - UI library
- react-dom - React DOM renderer
- react-router-dom - Routing
- @mui/material - Material-UI components
- @mui/icons-material - Material-UI icons
- axios - HTTP client
- @emotion/react & @emotion/styled - CSS-in-JS for Material-UI
- react-scripts - Create React App scripts

**Why:** These are needed for the React frontend application.

---

## Quick Installation (All at Once)

**Location:** `C:\Users\Kishan Khaturiya\Desktop\GearGuard\` (Root directory)

**Command:**
```bash
npm run install-all
```

**What this does:**
- Installs root dependencies
- Installs backend dependencies
- Installs frontend dependencies

**Note:** This script is defined in the root `package.json`. If it doesn't work, install manually using the steps above.

---

## Complete Installation Sequence

### Option A: Automated (Recommended)

```bash
# 1. Navigate to root directory
cd C:\Users\Kishan Khaturiya\Desktop\GearGuard

# 2. Install everything at once
npm run install-all
```

### Option B: Manual Step-by-Step

```bash
# 1. Navigate to root directory
cd C:\Users\Kishan Khaturiya\Desktop\GearGuard

# 2. Install root dependencies
npm install

# 3. Install backend dependencies
cd backend
npm install
cd ..

# 4. Install frontend dependencies
cd frontend
npm install
cd ..
```

---

## Verification

After installation, verify everything is installed:

**Check root:**
```bash
cd C:\Users\Kishan Khaturiya\Desktop\GearGuard
dir node_modules
# Should see node_modules folder with concurrently
```

**Check backend:**
```bash
cd C:\Users\Kishan Khaturiya\Desktop\GearGuard\backend
dir node_modules
# Should see node_modules folder with express, mongoose, etc.
```

**Check frontend:**
```bash
cd C:\Users\Kishan Khaturiya\Desktop\GearGuard\frontend
dir node_modules
# Should see node_modules folder with react, @mui, etc.
```

---

## Directory Structure After Installation

```
GearGuard/
├── node_modules/          ← Root dependencies (concurrently)
├── package.json           ← Root package.json
├── backend/
│   ├── node_modules/      ← Backend dependencies
│   ├── package.json       ← Backend package.json
│   └── .env               ← Already configured!
├── frontend/
│   ├── node_modules/      ← Frontend dependencies
│   └── package.json       ← Frontend package.json
└── README.md
```

---

## Troubleshooting

### If `npm run install-all` doesn't work:

The script might not exist yet. Install manually:

```bash
# Root
npm install

# Backend
cd backend
npm install
cd ..

# Frontend
cd frontend
npm install
cd ..
```

### If you get permission errors:

Run PowerShell as Administrator, then try again.

### If installation is slow:

This is normal. npm needs to download many packages. Be patient!

---

## After Installation

Once everything is installed, you can run:

```bash
# From root directory
npm run dev
```

This will start both backend (port 5000) and frontend (port 3000) servers.

