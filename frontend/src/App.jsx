import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/common/PrivateRoute';
import Navbar from './components/common/Navbar';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import EquipmentList from './components/equipment/EquipmentList';
import EquipmentForm from './components/equipment/EquipmentForm';
import EquipmentDetail from './components/equipment/EquipmentDetail';
import TeamList from './components/teams/TeamList';
import TeamForm from './components/teams/TeamForm';
import TeamDetail from './components/teams/TeamDetail';
import RequestList from './components/requests/RequestList';
import RequestForm from './components/requests/RequestForm';
import KanbanBoard from './components/requests/KanbanBoard';
import CalendarView from './components/requests/CalendarView';
import Reports from './components/reports/Reports';
import './App.css';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <Navbar />
                  <Routes>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/equipment" element={<EquipmentList />} />
                    <Route path="/equipment/new" element={<EquipmentForm />} />
                    <Route path="/equipment/:id" element={<EquipmentDetail />} />
                    <Route path="/equipment/:id/edit" element={<EquipmentForm />} />
                    <Route path="/teams" element={<TeamList />} />
                    <Route path="/teams/new" element={<TeamForm />} />
                    <Route path="/teams/:id/edit" element={<TeamForm />} />
                    <Route path="/teams/:id" element={<TeamDetail />} />
                    <Route path="/requests" element={<RequestList />} />
                    <Route path="/requests/kanban" element={<KanbanBoard />} />
                    <Route path="/requests/calendar" element={<CalendarView />} />
                    <Route path="/requests/new" element={<RequestForm />} />
                    <Route path="/requests/:id/edit" element={<RequestForm />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  </Routes>
                </PrivateRoute>
              }
            />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

