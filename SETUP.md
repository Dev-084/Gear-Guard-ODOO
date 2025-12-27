# GearGuard Setup Guide

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)
- MongoDB Atlas account (connection string provided)

### Step 1: Install Dependencies

Run this command from the root directory to install all dependencies:
```bash
npm run install-all
```

This will install:
- Root dependencies (concurrently)
- Backend dependencies
- Frontend dependencies

### Step 2: Environment Variables

The `.env` file is already configured in the `backend` directory with:
- MongoDB connection string
- Port (5000)
- JWT secret

**No additional configuration needed!**

### Step 3: Run the Application

From the root directory, run:
```bash
npm run dev
```

This starts both servers:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

### Step 4: Access the Application

1. Open your browser
2. Navigate to `http://localhost:3000`
3. Register a new account or login
4. Start managing equipment and teams!

## Manual Installation (Alternative)

If you prefer to install dependencies manually:

```bash
# 1. Install root dependencies
npm install

# 2. Install backend dependencies
cd backend
npm install
cd ..

# 3. Install frontend dependencies
cd frontend
npm install
cd ..
```

## Running Servers Separately

If you want to run servers in separate terminals:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```

## Available Scripts

### Root Level
- `npm run dev` - Run both backend and frontend together
- `npm run install-all` - Install all dependencies
- `npm run server` - Run only backend
- `npm run client` - Run only frontend

### Backend
- `npm start` - Run production server
- `npm run dev` - Run development server with nodemon

### Frontend
- `npm start` - Run development server
- `npm run build` - Build for production
- `npm test` - Run tests

## Troubleshooting

### Port Already in Use
If port 5000 or 3000 is already in use:
- Backend: Change `PORT` in `backend/.env`
- Frontend: React will automatically use the next available port

### MongoDB Connection Issues
- Verify your MongoDB Atlas connection string in `backend/.env`
- Ensure your IP is whitelisted in MongoDB Atlas
- Check your internet connection

### Module Not Found Errors
- Run `npm run install-all` again
- Delete `node_modules` folders and reinstall:
  ```bash
  rm -rf node_modules backend/node_modules frontend/node_modules
  npm run install-all
  ```

## First Time Setup Checklist

- [ ] Node.js installed (v14+)
- [ ] Dependencies installed (`npm run install-all`)
- [ ] Backend `.env` file exists with credentials
- [ ] Both servers running (`npm run dev`)
- [ ] Browser opens to `http://localhost:3000`
- [ ] Can register/login successfully

## Next Steps

After setup:
1. Register your first user account
2. Create a maintenance team
3. Add equipment
4. Start tracking maintenance requests!

For more information, see the main [README.md](./README.md)

