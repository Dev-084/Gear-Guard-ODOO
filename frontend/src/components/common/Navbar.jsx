import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
} from '@mui/material';
import { useAuth } from '../../hooks/useAuth';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography
          variant="h6"
          component="div"
          sx={{ flexGrow: 1, cursor: 'pointer' }}
          onClick={() => navigate('/dashboard')}
        >
          GearGuard
        </Typography>
        {user && (
          <>
            <Box sx={{ display: 'flex', gap: 1, mr: 2 }}>
              <Button
                color="inherit"
                onClick={() => navigate('/dashboard')}
                variant={isActive('/dashboard') ? 'outlined' : 'text'}
              >
                Dashboard
              </Button>
              {/* Equipment: All roles can view (with restrictions) */}
              <Button
                color="inherit"
                onClick={() => navigate('/equipment')}
                variant={isActive('/equipment') ? 'outlined' : 'text'}
              >
                Equipment
              </Button>
              {/* Teams: Only Admin, Manager, Technician can see (Users cannot) */}
              {(user?.role === 'admin' || user?.role === 'manager' || user?.role === 'technician') && (
                <Button
                  color="inherit"
                  onClick={() => navigate('/teams')}
                  variant={isActive('/teams') ? 'outlined' : 'text'}
                >
                  Teams
                </Button>
              )}
              {/* Requests: All roles can view (with restrictions) */}
              <Button
                color="inherit"
                onClick={() => navigate('/requests')}
                variant={isActive('/requests') ? 'outlined' : 'text'}
              >
                Requests
              </Button>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <NotificationBell />
              <Avatar sx={{ bgcolor: 'secondary.main' }}>
                {user.avatar || user.fullName?.charAt(0)?.toUpperCase()}
              </Avatar>
              <Typography variant="body2">{user.fullName}</Typography>
              <Button color="inherit" onClick={handleLogout}>
                Logout
              </Button>
            </Box>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;

