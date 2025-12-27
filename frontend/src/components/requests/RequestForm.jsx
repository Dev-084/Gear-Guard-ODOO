import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Grid,
  MenuItem,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import { equipmentService } from '../../services/equipmentService';
import { requestService } from '../../services/requestService';
import { teamService } from '../../services/teamService';
import { userService } from '../../services/userService';
import { useAuth } from '../../hooks/useAuth';

const RequestForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  const { user } = useAuth();

  // WORKFLOW RULE: Only Users and Managers can create requests (Technicians receive them)
  useEffect(() => {
    if (!isEdit && user?.role === 'technician') {
      navigate('/requests');
    }
  }, [isEdit, user, navigate]);

  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    equipment: '',
    equipmentCategory: '',
    maintenanceTeam: '',
    requestType: 'corrective',
    priority: 'medium',
    scheduledDate: '',
    assignedTo: '',
    notes: '',
  });

  const [equipmentList, setEquipmentList] = useState([]);
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEdit);
  const [error, setError] = useState('');
  const [autoFilled, setAutoFilled] = useState(false);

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

  const loadUsers = useCallback(async () => {
    try {
      const response = await userService.getAll();
      setUsers(response.data);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  }, []);

  const loadRequest = useCallback(async () => {
    try {
      setLoadingData(true);
      const response = await requestService.getById(id);
      const data = response.data;
      setFormData({
        subject: data.subject || '',
        description: data.description || '',
        equipment: data.equipment?._id || '',
        equipmentCategory: data.equipmentCategory || '',
        maintenanceTeam: data.maintenanceTeam?._id || '',
        requestType: data.requestType || 'corrective',
        priority: data.priority || 'medium',
        scheduledDate: data.scheduledDate
          ? new Date(data.scheduledDate).toISOString().slice(0, 16)
          : '',
        assignedTo: data.assignedTo?._id || '',
        notes: data.notes || '',
      });
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load request');
    } finally {
      setLoadingData(false);
    }
  }, [id]);

  useEffect(() => {
    loadEquipment();
    loadTeams();
    loadUsers();
    if (isEdit) {
      loadRequest();
    }
  }, [isEdit, loadEquipment, loadTeams, loadUsers, loadRequest]);

  const handleEquipmentChange = async (equipmentId) => {
    if (!equipmentId) {
      setFormData((prev) => ({
        ...prev,
        equipment: '',
        equipmentCategory: '',
        maintenanceTeam: '',
        assignedTo: '',
      }));
      setAutoFilled(false);
      return;
    }

    try {
      // Fetch equipment details for auto-fill
      const equipmentResponse = await equipmentService.getById(equipmentId);
      const equipment = equipmentResponse.data;

      // Check if equipment is scrapped
      if (equipment.status === 'scrapped') {
        setError('Cannot create request for scrapped equipment');
        setFormData((prev) => ({
          ...prev,
          equipment: '',
        }));
        return;
      }

      const response = await requestService.getEquipmentDetails(equipmentId);
      const details = response.data;

      setFormData((prev) => ({
        ...prev,
        equipment: equipmentId,
        equipmentCategory: details.equipmentCategory || '',
        maintenanceTeam: details.maintenanceTeam || '',
        assignedTo: details.defaultTechnician || prev.assignedTo,
      }));

      setAutoFilled(true);
      setError('');
    } catch (error) {
      console.error('Error loading equipment details:', error);
      if (error.response?.status === 400) {
        setError(error.response.data.message || 'Cannot use this equipment');
      } else {
        setError('Failed to load equipment details');
      }
      setFormData((prev) => ({
        ...prev,
        equipment: equipmentId,
      }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'equipment') {
      handleEquipmentChange(value);
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // WORKFLOW RULE: Validate scheduled date for preventive requests
      if (formData.requestType === 'preventive' && !formData.scheduledDate) {
        setError('Scheduled date is required for preventive maintenance requests');
        setLoading(false);
        return;
      }

      // WORKFLOW RULE: For new requests, do NOT set assignedTo (let manager/technician assign themselves)
      const submitData = {
        ...formData,
        scheduledDate: formData.requestType === 'preventive' ? formData.scheduledDate : null,
        assignedTo: isEdit ? (formData.assignedTo || null) : null, // Only set on edit, not on create
        maintenanceTeam: formData.maintenanceTeam || null,
      };

      if (isEdit) {
        await requestService.update(id, submitData);
      } else {
        await requestService.create(submitData);
      }
      navigate('/requests');
    } catch (error) {
      setError(
        error.response?.data?.message || 'Failed to save maintenance request'
      );
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ padding: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {isEdit ? 'Edit Maintenance Request' : 'Create Maintenance Request'}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
            {error}
          </Alert>
        )}

        {autoFilled && !isEdit && (
          <Alert severity="info" sx={{ mt: 2, mb: 2 }}>
            Equipment details have been auto-filled based on the selected equipment.
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Equipment</InputLabel>
                <Select
                  name="equipment"
                  value={formData.equipment}
                  onChange={handleChange}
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
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Equipment Category"
                name="equipmentCategory"
                value={formData.equipmentCategory}
                onChange={handleChange}
                disabled
                helperText="Auto-filled from equipment"
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Maintenance Team</InputLabel>
                <Select
                  name="maintenanceTeam"
                  value={formData.maintenanceTeam}
                  onChange={handleChange}
                  label="Maintenance Team"
                >
                  <MenuItem value="">Select Team</MenuItem>
                  {teams.map((team) => (
                    <MenuItem key={team._id} value={team._id}>
                      {team.teamName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Request Type</InputLabel>
                <Select
                  name="requestType"
                  value={formData.requestType}
                  onChange={handleChange}
                  label="Request Type"
                >
                  <MenuItem value="corrective">Corrective</MenuItem>
                  <MenuItem value="preventive">Preventive</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Priority</InputLabel>
                <Select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  label="Priority"
                >
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                  <MenuItem value="urgent">Urgent</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="Subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="e.g., Leaking Oil, Broken Part"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the issue or maintenance needed..."
              />
            </Grid>

            {/* WORKFLOW RULE: Scheduled Date is required for preventive maintenance */}
            {formData.requestType === 'preventive' && (
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  required
                  label="Scheduled Date"
                  name="scheduledDate"
                  type="datetime-local"
                  value={formData.scheduledDate}
                  onChange={handleChange}
                  InputLabelProps={{ shrink: true }}
                  helperText="Required for preventive maintenance - appears on calendar"
                  error={formData.requestType === 'preventive' && !formData.scheduledDate}
                />
              </Grid>
            )}

            {/* WORKFLOW RULE: Only Managers and Admins can assign requests. Users cannot assign. */}
            {(user?.role === 'admin' || user?.role === 'manager') && (
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Assign To</InputLabel>
                  <Select
                    name="assignedTo"
                    value={formData.assignedTo}
                    onChange={handleChange}
                    label="Assign To"
                  >
                    <MenuItem value="">Unassigned (Technician will accept)</MenuItem>
                    {users
                      .filter(
                        (u) =>
                          u.role === 'technician' ||
                          u.role === 'admin' ||
                          u.role === 'manager'
                      )
                      .map((u) => (
                        <MenuItem key={u._id} value={u._id}>
                          {u.fullName} ({u.email})
                        </MenuItem>
                      ))}
                  </Select>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                    {isEdit ? 'Change assignment' : 'Leave unassigned for technician to accept'}
                  </Typography>
                </FormControl>
              </Grid>
            )}

            {isEdit && (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Additional notes or updates..."
                />
              </Grid>
            )}
          </Grid>

          <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ minWidth: 120 }}
            >
              {loading ? (
                <CircularProgress size={24} />
              ) : isEdit ? (
                'Update'
              ) : (
                'Create'
              )}
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/requests')}
              disabled={loading}
            >
              Cancel
            </Button>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default RequestForm;

