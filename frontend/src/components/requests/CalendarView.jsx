import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import {
  Container,
  Typography,
  Button,
  Box,
  Paper,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  ViewList as ViewListIcon,
  ViewKanban as ViewKanbanIcon,
} from '@mui/icons-material';
import { requestService } from '../../services/requestService';
import { equipmentService } from '../../services/equipmentService';
import { teamService } from '../../services/teamService';
import { useAuth } from '../../hooks/useAuth';
import { Navigate } from 'react-router-dom';

const localizer = momentLocalizer(moment);

const CalendarView = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newRequestData, setNewRequestData] = useState({
    equipment: '',
    subject: '',
    priority: 'medium',
    maintenanceTeam: '',
  });

  const navigate = useNavigate();

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      // WORKFLOW RULE: Load only preventive requests with scheduled dates
      // Backend RBAC will automatically filter based on user role
      const response = await requestService.getAll({
        requestType: 'preventive',
        limit: 1000,
      });
      // Filter to only show requests with scheduled dates (for calendar display)
      const scheduledRequests = (response.data.requests || []).filter(
        req => req.scheduledDate
      );
      setRequests(scheduledRequests);
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadEquipment = useCallback(async () => {
    try {
      const response = await equipmentService.getAll({ limit: 1000 });
      setEquipmentList(response.data.equipment || []);
    } catch (error) {
      console.error('Error loading equipment:', error);
    }
  }, []);

  const loadTeams = useCallback(async () => {
    try {
      const response = await teamService.getAll();
      setTeams(response.data);
    } catch (error) {
      console.error('Error loading teams:', error);
    }
  }, []);

  useEffect(() => {
    loadRequests();
    loadEquipment();
    loadTeams();
  }, [loadRequests, loadEquipment, loadTeams]);

  // Convert requests to calendar events
  const events = useMemo(() => {
    return requests
      .filter((request) => request.scheduledDate)
      .map((request) => {
        // Color-code by priority
        let color = '#3174ad'; // default blue
        switch (request.priority) {
          case 'urgent':
            color = '#d32f2f'; // red
            break;
          case 'high':
            color = '#f57c00'; // orange
            break;
          case 'medium':
            color = '#1976d2'; // blue
            break;
          case 'low':
            color = '#388e3c'; // green
            break;
        }

        return {
          id: request._id,
          title: `${request.subject} - ${request.equipment?.equipmentName || 'N/A'}`,
          start: new Date(request.scheduledDate),
          end: new Date(
            new Date(request.scheduledDate).getTime() + 60 * 60 * 1000
          ), // 1 hour duration
          resource: {
            request,
            color,
            team: request.maintenanceTeam?.teamName || 'N/A',
            priority: request.priority,
          },
        };
      });
  }, [requests]);

  const eventStyleGetter = (event) => {
    return {
      style: {
        backgroundColor: event.resource.color,
        borderColor: event.resource.color,
        color: 'white',
        borderRadius: '4px',
        border: 'none',
        padding: '2px 5px',
        fontSize: '0.875rem',
      },
    };
  };

  const handleSelectSlot = ({ start }) => {
    setSelectedSlot(start);
    setCreateDialogOpen(true);
    setNewRequestData({
      equipment: '',
      subject: '',
      priority: 'medium',
      maintenanceTeam: '',
    });
  };

  const handleSelectEvent = (event) => {
    navigate(`/requests/${event.resource.request._id}`);
  };

  const handleCreateRequest = async () => {
    if (!newRequestData.equipment || !newRequestData.subject) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      // Get equipment details for auto-fill
      let equipmentDetails = {};
      if (newRequestData.equipment) {
        const detailsResponse = await requestService.getEquipmentDetails(
          newRequestData.equipment
        );
        equipmentDetails = detailsResponse.data;
      }

      const requestData = {
        subject: newRequestData.subject,
        equipment: newRequestData.equipment,
        requestType: 'preventive',
        priority: newRequestData.priority,
        scheduledDate: selectedSlot.toISOString(),
        maintenanceTeam:
          newRequestData.maintenanceTeam || equipmentDetails.maintenanceTeam,
        equipmentCategory: equipmentDetails.equipmentCategory,
      };

      await requestService.create(requestData);
      setCreateDialogOpen(false);
      setSelectedSlot(null);
      loadRequests();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to create request');
    }
  };

  const handleEquipmentChange = async (equipmentId) => {
    if (!equipmentId) {
      setNewRequestData((prev) => ({
        ...prev,
        equipment: '',
        maintenanceTeam: '',
      }));
      return;
    }

    try {
      const response = await requestService.getEquipmentDetails(equipmentId);
      const details = response.data;

      setNewRequestData((prev) => ({
        ...prev,
        equipment: equipmentId,
        maintenanceTeam: details.maintenanceTeam || prev.maintenanceTeam,
      }));
    } catch (error) {
      console.error('Error loading equipment details:', error);
      setNewRequestData((prev) => ({
        ...prev,
        equipment: equipmentId,
      }));
    }
  };

  // WORKFLOW RULE: Calendar view is for preventive maintenance - only Managers and Technicians need it
  // Users don't need calendar (they just create requests)
  // Check after all hooks are called (React rules of hooks)
  if (user?.role === 'user') {
    return <Navigate to="/requests" replace />;
  }

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Preventive Maintenance Calendar
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ViewListIcon />}
            onClick={() => navigate('/requests')}
          >
            List View
          </Button>
          <Button
            variant="outlined"
            startIcon={<ViewKanbanIcon />}
            onClick={() => navigate('/requests/kanban')}
          >
            Kanban View
          </Button>
          {/* WORKFLOW RULE: Only Managers can create preventive requests from calendar */}
          {user?.role === 'manager' && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/requests/new')}
            >
              Create Preventive Request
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
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" fontWeight="bold">
            Color Legend (by Priority):
          </Typography>
          <Chip
            label="Urgent"
            size="small"
            sx={{ backgroundColor: '#d32f2f', color: 'white' }}
          />
          <Chip
            label="High"
            size="small"
            sx={{ backgroundColor: '#f57c00', color: 'white' }}
          />
          <Chip
            label="Medium"
            size="small"
            sx={{ backgroundColor: '#1976d2', color: 'white' }}
          />
          <Chip
            label="Low"
            size="small"
            sx={{ backgroundColor: '#388e3c', color: 'white' }}
          />
        </Box>
      </Paper>

      <Paper sx={{ p: 2, height: '700px' }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '100%' }}
          onSelectSlot={handleSelectSlot}
          onSelectEvent={handleSelectEvent}
          selectable
          eventPropGetter={eventStyleGetter}
          defaultView="month"
          views={['month', 'week', 'day', 'agenda']}
          popup
          tooltipAccessor={(event) =>
            `${event.resource.request.subject}\nEquipment: ${event.resource.request.equipment?.equipmentName || 'N/A'}\nTeam: ${event.resource.team}\nPriority: ${event.resource.priority}`
          }
        />
      </Paper>

      <Dialog
        open={createDialogOpen}
        onClose={() => {
          setCreateDialogOpen(false);
          setSelectedSlot(null);
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Create Preventive Maintenance Request
          {selectedSlot && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Scheduled for: {moment(selectedSlot).format('MMMM DD, YYYY [at] HH:mm')}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
            <FormControl fullWidth required>
              <InputLabel>Equipment</InputLabel>
              <Select
                value={newRequestData.equipment}
                onChange={(e) => handleEquipmentChange(e.target.value)}
                label="Equipment"
              >
                <MenuItem value="">Select Equipment</MenuItem>
                {equipmentList.map((equipment) => (
                  <MenuItem key={equipment._id} value={equipment._id}>
                    {equipment.equipmentName} ({equipment.serialNumber})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              required
              label="Subject"
              value={newRequestData.subject}
              onChange={(e) =>
                setNewRequestData({ ...newRequestData, subject: e.target.value })
              }
              placeholder="e.g., Monthly Inspection, Scheduled Maintenance"
            />

            <FormControl fullWidth>
              <InputLabel>Priority</InputLabel>
              <Select
                value={newRequestData.priority}
                onChange={(e) =>
                  setNewRequestData({ ...newRequestData, priority: e.target.value })
                }
                label="Priority"
              >
                <MenuItem value="low">Low</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="high">High</MenuItem>
                <MenuItem value="urgent">Urgent</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Maintenance Team</InputLabel>
              <Select
                value={newRequestData.maintenanceTeam}
                onChange={(e) =>
                  setNewRequestData({
                    ...newRequestData,
                    maintenanceTeam: e.target.value,
                  })
                }
                label="Maintenance Team"
              >
                <MenuItem value="">Auto-fill from equipment</MenuItem>
                {teams.map((team) => (
                  <MenuItem key={team._id} value={team._id}>
                    {team.teamName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setCreateDialogOpen(false);
              setSelectedSlot(null);
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateRequest}
            variant="contained"
            disabled={!newRequestData.equipment || !newRequestData.subject}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default CalendarView;

