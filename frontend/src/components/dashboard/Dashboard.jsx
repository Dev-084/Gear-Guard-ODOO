import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Paper,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Divider,
  Button,
} from '@mui/material';
import {
  Build as BuildIcon,
  Assignment as AssignmentIcon,
  Groups as GroupsIcon,
  Warning as WarningIcon,
  Timeline as TimelineIcon,
  Assessment as AssessmentIcon,
} from '@mui/icons-material';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import moment from 'moment';
import { useAuth } from '../../hooks/useAuth';
import { statisticsService } from '../../services/statisticsService';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const response = await statisticsService.getDashboardStats();
      setStats(response.data);
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    // Refresh stats every 30 seconds
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, [loadStats]);

  const getStageColor = (stage) => {
    switch (stage) {
      case 'new':
        return '#2196F3';
      case 'in_progress':
        return '#FF9800';
      case 'repaired':
        return '#4CAF50';
      case 'scrap':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  const getStageLabel = (stage) => {
    return stage.replace('_', ' ').toUpperCase();
  };

  const pieData = stats
    ? [
        {
          name: 'New',
          value: stats.requestsByStage.new,
          color: '#2196F3',
        },
        {
          name: 'In Progress',
          value: stats.requestsByStage.in_progress,
          color: '#FF9800',
        },
        {
          name: 'Repaired',
          value: stats.requestsByStage.repaired,
          color: '#4CAF50',
        },
        {
          name: 'Scrap',
          value: stats.requestsByStage.scrap,
          color: '#F44336',
        },
      ].filter((item) => item.value > 0)
    : [];

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error && !stats) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            Welcome, {user?.fullName}!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Role: {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<AssessmentIcon />}
          onClick={() => navigate('/reports')}
        >
          View Reports
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <BuildIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {stats?.totalEquipment || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Equipment
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <AssignmentIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {(stats?.requestsByStage?.new || 0) +
                      (stats?.requestsByStage?.in_progress || 0)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Requests
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <WarningIcon sx={{ fontSize: 40, color: 'error.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" fontWeight="bold" color="error">
                    {stats?.overdueCount || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Overdue Requests
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <GroupsIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4" fontWeight="bold">
                    {stats?.requestsByStage?.repaired || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Completed Requests
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Overdue Requests Alert */}
      {stats?.overdueCount > 0 && (
        <Alert
          severity="error"
          icon={<WarningIcon />}
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => navigate('/requests?stage=new')}
            >
              View All
            </Button>
          }
        >
          <Typography variant="h6" gutterBottom>
            {stats.overdueCount} Overdue Request{stats.overdueCount > 1 ? 's' : ''}
          </Typography>
          <Box component="ul" sx={{ mt: 1, mb: 0, pl: 2 }}>
            {stats.overdueRequests.slice(0, 3).map((request) => (
              <li key={request._id}>
                <Typography variant="body2">
                  <strong>{request.subject}</strong> - {request.equipment} (Scheduled:{' '}
                  {moment(request.scheduledDate).format('MMM DD, YYYY')})
                </Typography>
              </li>
            ))}
            {stats.overdueRequests.length > 3 && (
              <Typography variant="body2" color="text.secondary">
                ...and {stats.overdueRequests.length - 3} more
              </Typography>
            )}
          </Box>
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Requests by Stage Pie Chart */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Requests by Stage
              </Typography>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box
                  sx={{
                    height: 300,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No requests data available
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Activity Feed */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Typography variant="h6">Recent Activity</Typography>
                <Button
                  size="small"
                  onClick={() => navigate('/requests')}
                >
                  View All
                </Button>
              </Box>
              {stats?.recentActivity && stats.recentActivity.length > 0 ? (
                <List sx={{ maxHeight: 300, overflow: 'auto' }}>
                  {stats.recentActivity.map((activity, index) => (
                    <React.Fragment key={activity._id}>
                      <ListItem alignItems="flex-start">
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: getStageColor(activity.stage) }}>
                            <AssignmentIcon />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                              }}
                            >
                              <Typography
                                variant="subtitle2"
                                component="span"
                                onClick={() => navigate(`/requests/${activity._id}`)}
                                sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                              >
                                {activity.subject}
                              </Typography>
                              <Chip
                                label={getStageLabel(activity.stage)}
                                size="small"
                                sx={{
                                  backgroundColor: getStageColor(activity.stage),
                                  color: 'white',
                                  height: 20,
                                  fontSize: '0.65rem',
                                }}
                              />
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="body2" color="text.secondary">
                                Equipment: {activity.equipment}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {activity.assignedTo !== 'Unassigned'
                                  ? `Assigned to: ${activity.assignedTo} • `
                                  : ''}
                                {moment(activity.updatedAt).fromNow()}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < stats.recentActivity.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body2" color="text.secondary">
                    No recent activity
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<BuildIcon />}
                  onClick={() => navigate('/equipment')}
                >
                  Manage Equipment
                </Button>
                <Button
                  variant="contained"
                  startIcon={<GroupsIcon />}
                  onClick={() => navigate('/teams')}
                >
                  Manage Teams
                </Button>
                <Button
                  variant="contained"
                  startIcon={<AssignmentIcon />}
                  onClick={() => navigate('/requests/new')}
                >
                  Create Request
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<TimelineIcon />}
                  onClick={() => navigate('/requests/kanban')}
                >
                  View Kanban
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<AssessmentIcon />}
                  onClick={() => navigate('/reports')}
                >
                  View Reports
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard;
