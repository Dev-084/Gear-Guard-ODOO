# GearGuard Maintenance Tracker

A comprehensive maintenance management system built with the MERN stack (MongoDB, Express.js, React.js, Node.js) for tracking company assets and managing maintenance requests.

## Features

- **User Authentication**: Secure JWT-based authentication system
- **Equipment Management**: Track and manage company assets
- **Maintenance Requests**: Create and track maintenance requests
- **Team Management**: Organize maintenance teams
- **Role-Based Access**: Support for admin, manager, technician, and user roles

## Tech Stack

### Frontend
- React.js with React Router
- Material-UI for UI components
- Axios for API calls
- React Context API for state management

### Backend
- Node.js with Express.js
- MongoDB Atlas for database
- JWT for authentication
- bcryptjs for password hashing
- Mongoose for ODM

## Project Structure

```
gearguard/
├── backend/
│   ├── config/          # Database configuration
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Custom middleware
│   └── server.js        # Express server entry point
│
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── context/     # React Context providers
│   │   ├── services/    # API services
│   │   └── hooks/       # Custom React hooks
│   └── public/
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- MongoDB Atlas account (or local MongoDB)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd GearGuard
```

2. Install all dependencies (root, backend, and frontend):
```bash
npm run install-all
```

Or install manually:
```bash
# Install root dependencies (concurrently)
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Configuration

1. Create a `.env` file in the `backend` directory:
```env
MONGODB_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_jwt_secret_key
```

**Note:** The `.env` file is already created with your provided credentials. Make sure it exists in the `backend` folder.

2. Create a `.env` file in the `frontend` directory (optional):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### Running the Application

#### Option 1: Run Both Servers Together (Recommended)

From the root directory, run:
```bash
npm run dev
```

This will start both the backend and frontend servers simultaneously using `concurrently`.

#### Option 2: Run Servers Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
The backend server will run on `http://localhost:5000`

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```
The frontend will run on `http://localhost:3000`

### Accessing the Application

- **Frontend:** Open your browser and navigate to `http://localhost:3000`
- **Backend API:** Available at `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (Protected)

### Equipment
- `GET /api/equipment` - Get all equipment (with filters and pagination)
- `GET /api/equipment/:id` - Get single equipment
- `POST /api/equipment` - Create new equipment
- `PUT /api/equipment/:id` - Update equipment
- `DELETE /api/equipment/:id` - Delete equipment

### Teams
- `GET /api/teams` - Get all teams
- `GET /api/teams/:id` - Get single team
- `POST /api/teams` - Create new team
- `PUT /api/teams/:id` - Update team
- `DELETE /api/teams/:id` - Delete team
- `GET /api/teams/:id/technicians` - Get all technicians by team
- `POST /api/teams/:id/members` - Add member to team
- `DELETE /api/teams/:id/members/:userId` - Remove member from team

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get single user

### Statistics
- `GET /api/statistics/dashboard` - Get dashboard statistics
- `GET /api/statistics/reports` - Get reports statistics

### Notifications
- `GET /api/notifications` - Get all notifications for current user
- `GET /api/notifications/unread/count` - Get unread notification count
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `PATCH /api/notifications/read-all` - Mark all notifications as read
- `DELETE /api/notifications/:id` - Delete notification

### Maintenance Requests
- `GET /api/requests` - Get all requests (with filters and pagination)
- `GET /api/requests/:id` - Get single request
- `POST /api/requests` - Create new request (with auto-fill)
- `PUT /api/requests/:id` - Update request
- `DELETE /api/requests/:id` - Delete request
- `PATCH /api/requests/:id/stage` - Update request stage
- `PATCH /api/requests/:id/completion` - Update duration and completion
- `GET /api/requests/equipment/:equipmentId/details` - Get equipment details for auto-fill
- `GET /api/requests/equipment/:equipmentId/count` - Get request count by equipment
- `GET /api/requests/equipment/:equipmentId` - Get requests by equipment

## Development Status

### Phase 1: Authentication & Setup ✅
- [x] Backend Express server setup
- [x] MongoDB connection
- [x] User model with password hashing
- [x] JWT authentication (login, register)
- [x] Auth middleware
- [x] React app with routing
- [x] AuthContext for global state
- [x] Login and Register pages
- [x] Private routes
- [x] JWT token storage and API integration

### Phase 2: Equipment Management ✅
- [x] Equipment CRUD operations (GET, POST, PUT, DELETE)
- [x] Equipment list with search and filtering (department, category, employee, team, status)
- [x] Equipment list with pagination
- [x] Equipment detail view with Smart Button showing open maintenance requests count
- [x] Equipment form (create/edit)
- [x] Equipment assignment to users
- [x] Equipment assignment to maintenance teams
- [x] Equipment cards view (table/card toggle)
- [x] Endpoint to get maintenance requests count for equipment
- [x] Filtered maintenance requests list for equipment

### Phase 3: Team Management ✅
- [x] Team CRUD operations (GET, POST, PUT, DELETE)
- [x] Team list view with search functionality
- [x] Team form (create/edit)
- [x] Team detail page with member management
- [x] Team member management (add/remove members)
- [x] Team lead assignment
- [x] Get all technicians by team endpoint
- [x] Enhanced team statistics display
- [x] Real-time member management UI

### Phase 4: Maintenance Requests ✅
- [x] Request CRUD operations (GET, POST, PUT, DELETE)
- [x] Auto-fill logic when equipment is selected:
  - [x] Equipment category auto-filled
  - [x] Maintenance team auto-filled
  - [x] Default technician auto-assigned
- [x] Stage transition endpoints (new → in_progress → repaired → scrap)
- [x] Duration and completion update endpoint
- [x] isOverdue calculation (virtual field in model)
- [x] Request Form with:
  - [x] Equipment dropdown with auto-fill
  - [x] Request type selector (Corrective/Preventive)
  - [x] Subject and description fields
  - [x] Scheduled date picker (for preventive)
  - [x] Priority selector
- [x] Request List with filtering and pagination
- [x] Search and filter by stage, priority, type, team
- [x] Overdue indicator in list view

### Phase 5: Kanban Board ✅
- [x] Kanban board view with 4 columns (New, In Progress, Repaired, Scrap)
- [x] Drag-and-drop functionality using @dnd-kit
- [x] Request cards showing:
  - [x] Subject
  - [x] Equipment name
  - [x] Assigned technician avatar
  - [x] Red indicator if overdue
- [x] Stage update on drag-and-drop
- [x] Real-time stage transitions
- [x] Column-based organization
- [x] Visual feedback during drag operations

### Phase 6: Calendar View ✅
- [x] Calendar view using react-big-calendar
- [x] Display only Preventive maintenance requests
- [x] Show requests on their scheduled dates
- [x] Click on date/time slot to create new preventive request
- [x] Color-coding by priority:
  - [x] Urgent (Red)
  - [x] High (Orange)
  - [x] Medium (Blue)
  - [x] Low (Green)
- [x] Multiple view modes (Month, Week, Day, Agenda)
- [x] Event tooltips with request details
- [x] Click on event to view request details
- [x] Auto-fill equipment details when creating from calendar
- [x] Color legend display

### Phase 7: Dashboard & Reports ✅
- [x] Enhanced Dashboard with real-time statistics:
  - [x] Total equipment count
  - [x] Active requests count
  - [x] Overdue requests count
  - [x] Completed requests count
- [x] Active requests by stage (pie chart using Recharts)
- [x] Overdue requests alert with list
- [x] Recent activity feed (last 10 requests)
- [x] Reports page with analytics:
  - [x] Requests per team (bar chart)
  - [x] Requests per equipment category (pie chart)
  - [x] Average resolution time calculation
  - [x] Performance metrics
- [x] Real-time data synchronization (auto-refresh every 30 seconds)
- [x] Backend statistics endpoints
- [x] All data from actual database (no mock data)

### Phase 8: Advanced Features ✅
- [x] Scrap Logic:
  - [x] When request moved to "Scrap" stage, automatically update equipment status to "scrapped"
  - [x] Add note to equipment record with scrap details
  - [x] Prevent new requests for scrapped equipment (backend and frontend validation)
- [x] Smart Buttons:
  - [x] Equipment detail page shows "Maintenance" button with count badge
  - [x] Clicking filters and displays related requests in dialog
- [x] In-App Notifications System:
  - [x] Notification model and endpoints
  - [x] Notification bell in navbar with unread count
  - [x] Notifications for:
    - [x] New request assignment
    - [x] Overdue requests (scheduled checker)
    - [x] Request completion
  - [x] Mark as read functionality
  - [x] Click notification to view request
  - [x] Auto-refresh notifications
- [x] Equipment notes field for tracking scrap history

### Phase 9: Future Enhancements (Coming Soon)
- Email notifications
- Export functionality
- Advanced reporting filters

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.

