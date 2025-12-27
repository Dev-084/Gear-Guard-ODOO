import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  TextField,
  MenuItem,
  Grid,
  CircularProgress,
  Alert,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Visibility as ViewIcon,
  Delete as DeleteIcon,
  ViewKanban as ViewKanbanIcon,
  CalendarToday as CalendarIcon,
  CheckCircle as AcceptIcon,
  Cancel as DeclineIcon,
  Send as SendTicketIcon,
  PlayArrow as StartWorkIcon,
  Stop as EndWorkIcon,
} from '@mui/icons-material';
import { requestService } from '../../services/requestService';
import { teamService } from '../../services/teamService';
import { useAuth } from '../../hooks/useAuth';

const RequestList = () => {
  const [requests, setRequests] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    stage: '',
    priority: '',
    requestType: '',
    maintenanceTeam: '',
    search: '',
  });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const navigate = useNavigate();
  const { user } = useAuth();

  const loadTeams = useCallback(async () => {
    try {
      const response = await teamService.getAll();
      setTeams(response.data);
    } catch (error) {
      console.error('Error loading teams:', error);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        ...filters,
        page: pagination.page,
        limit: 10,
      };
      const response = await requestService.getAll(params);
      setRequests(response.data.requests || []);
      setPagination({
        page: response.data.currentPage,
        totalPages: response.data.totalPages,
        total: response.data.total,
      });
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this request?')) {
      try {
        await requestService.delete(id);
        loadRequests();
      } catch (error) {
        setError(error.response?.data?.message || 'Failed to delete request');
      }
    }
  };

  const handleAccept = async (id) => {
    try {
      await requestService.accept(id);
      loadRequests();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to accept request');
    }
  };

  const handleDecline = async (id) => {
    if (window.confirm('Are you sure you want to decline this request? It will be returned to the team pool.')) {
      try {
        await requestService.decline(id);
        loadRequests();
      } catch (error) {
        setError(error.response?.data?.message || 'Failed to decline request');
      }
    }
  };

  const handleSendTicket = async (id) => {
    try {
      await requestService.sendTicket(id);
      loadRequests();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to send ticket');
    }
  };

  const handleStartWork = async (id) => {
    try {
      await requestService.startWork(id);
      loadRequests();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to start work');
    }
  };

  const handleEndWork = async (id) => {
    try {
      await requestService.endWork(id);
      loadRequests();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to end work');
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters({ ...filters, [field]: value });
    setPagination({ ...pagination, page: 1 });
  };

  const getStageColor = (stage) => {
    switch (stage) {
      case 'new':
        return 'info';
      case 'in_progress':
        return 'warning';
      case 'repaired':
        return 'success';
      case 'scrap':
        return 'error';
      default:
        return 'default';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent':
        return 'error';
      case 'high':
        return 'warning';
      case 'medium':
        return 'info';
      case 'low':
        return 'default';
      default:
        return 'default';
    }
  };

  if (loading && requests.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Maintenance Requests
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ViewKanbanIcon />}
            onClick={() => navigate('/requests/kanban')}
          >
            Kanban
          </Button>
          <Button
            variant="outlined"
            startIcon={<CalendarIcon />}
            onClick={() => navigate('/requests/calendar')}
          >
            Calendar
          </Button>
          {(user?.role === 'user' || user?.role === 'admin' || user?.role === 'manager') && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/requests/new')}
            >
              Create Request
            </Button>
          )}
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Search"
              variant="outlined"
              size="small"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder="Subject or description"
            />
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              select
              label="Stage"
              variant="outlined"
              size="small"
              value={filters.stage}
              onChange={(e) => handleFilterChange('stage', e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="new">New</MenuItem>
              <MenuItem value="in_progress">In Progress</MenuItem>
              <MenuItem value="repaired">Repaired</MenuItem>
              <MenuItem value="scrap">Scrap</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              select
              label="Priority"
              variant="outlined"
              size="small"
              value={filters.priority}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
              <MenuItem value="urgent">Urgent</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} md={2}>
            <TextField
              fullWidth
              select
              label="Type"
              variant="outlined"
              size="small"
              value={filters.requestType}
              onChange={(e) => handleFilterChange('requestType', e.target.value)}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="corrective">Corrective</MenuItem>
              <MenuItem value="preventive">Preventive</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              select
              label="Team"
              variant="outlined"
              size="small"
              value={filters.maintenanceTeam}
              onChange={(e) => handleFilterChange('maintenanceTeam', e.target.value)}
            >
              <MenuItem value="">All Teams</MenuItem>
              {teams.map((team) => (
                <MenuItem key={team._id} value={team._id}>
                  {team.teamName}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Subject</TableCell>
              <TableCell>Equipment</TableCell>
              <TableCell>Location</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Stage</TableCell>
              <TableCell>Team</TableCell>
              <TableCell>Assigned To</TableCell>
              {(user?.role === 'admin' || user?.role === 'manager') && (
                <TableCell>Requested By</TableCell>
              )}
              <TableCell>Scheduled</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={user?.role === 'admin' || user?.role === 'manager' ? 11 : 10} align="center">
                  No requests found
                </TableCell>
              </TableRow>
            ) : (
              requests.map((request) => (
                <TableRow key={request._id} hover>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="medium">
                        {request.subject}
                      </Typography>
                      {request.isOverdue && (
                        <Chip
                          label="Overdue"
                          color="error"
                          size="small"
                          sx={{ mt: 0.5 }}
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    {request.equipment?.equipmentName || 'N/A'}
                  </TableCell>
                  <TableCell>
                    {request.equipment?.location || 'N/A'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={request.requestType}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={request.priority}
                      size="small"
                      color={getPriorityColor(request.priority)}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={request.stage.replace('_', ' ').toUpperCase()}
                      size="small"
                      color={getStageColor(request.stage)}
                    />
                  </TableCell>
                  <TableCell>
                    {request.maintenanceTeam?.teamName || 'N/A'}
                  </TableCell>
                  <TableCell>
                    {request.assignedTo?.fullName || 'Unassigned'}
                  </TableCell>
                  {(user?.role === 'admin' || user?.role === 'manager') && (
                    <TableCell>
                      {request.requestedBy?.fullName || 'N/A'}
                    </TableCell>
                  )}
                  <TableCell>
                    {request.scheduledDate
                      ? new Date(request.scheduledDate).toLocaleDateString()
                      : 'Not scheduled'}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="View">
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/requests/${request._id}`)}
                      >
                        <ViewIcon />
                      </IconButton>
                    </Tooltip>
                    {user?.role === 'technician' && !request.acceptedBy && (
                      <>
                        <Tooltip title="Accept Request">
                          <IconButton
                            size="small"
                            color="success"
                            onClick={() => handleAccept(request._id)}
                          >
                            <AcceptIcon />
                          </IconButton>
                        </Tooltip>
                        {(request.assignedTo === null || request.assignedTo?._id === user?._id) && (
                          <Tooltip title="Decline Request">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDecline(request._id)}
                            >
                              <DeclineIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </>
                    )}
                    {user?.role === 'admin' && !request.ticketSent && (
                      <Tooltip title="Send Ticket">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleSendTicket(request._id)}
                        >
                          <SendTicketIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {user?.role === 'technician' && request.acceptedBy && !request.workStartTime && (
                      <Tooltip title="Start Work">
                        <IconButton
                          size="small"
                          color="success"
                          onClick={() => handleStartWork(request._id)}
                        >
                          <StartWorkIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {user?.role === 'technician' && request.workStartTime && !request.workEndTime && (
                      <Tooltip title="End Work">
                        <IconButton
                          size="small"
                          color="warning"
                          onClick={() => handleEndWork(request._id)}
                        >
                          <EndWorkIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {(user?.role === 'admin' || user?.role === 'manager' || 
                      (user?.role === 'technician' && request.acceptedBy)) && (
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/requests/${request._id}/edit`)}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {(user?.role === 'admin' || user?.role === 'manager') && (
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(request._id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, gap: 1 }}>
          <Button
            disabled={pagination.page === 1}
            onClick={() =>
              setPagination({ ...pagination, page: pagination.page - 1 })
            }
          >
            Previous
          </Button>
          <Typography sx={{ alignSelf: 'center', mx: 2 }}>
            Page {pagination.page} of {pagination.totalPages}
          </Typography>
          <Button
            disabled={pagination.page === pagination.totalPages}
            onClick={() =>
              setPagination({ ...pagination, page: pagination.page + 1 })
            }
          >
            Next
          </Button>
        </Box>
      )}
    </Container>
  );
};

export default RequestList;

