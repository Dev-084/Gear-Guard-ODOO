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
} from '@mui/material';
import { equipmentService } from '../../services/equipmentService';
import { teamService } from '../../services/teamService';
import { userService } from '../../services/userService';

const EquipmentForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [formData, setFormData] = useState({
    equipmentName: '',
    serialNumber: '',
    category: '',
    department: '',
    assignedTo: '',
    location: '',
    purchaseDate: '',
    warrantyExpiry: '',
    maintenanceTeam: '',
    defaultTechnician: '',
    status: 'active',
    notes: '',
  });

  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loadingData, setLoadingData] = useState(isEdit);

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

  const loadEquipment = useCallback(async () => {
    try {
      setLoadingData(true);
      const response = await equipmentService.getById(id);
      const data = response.data;
      setFormData({
        equipmentName: data.equipmentName || '',
        serialNumber: data.serialNumber || '',
        category: data.category || '',
        department: data.department || '',
        assignedTo: data.assignedTo?._id || '',
        location: data.location || '',
        purchaseDate: data.purchaseDate
          ? new Date(data.purchaseDate).toISOString().split('T')[0]
          : '',
        warrantyExpiry: data.warrantyExpiry
          ? new Date(data.warrantyExpiry).toISOString().split('T')[0]
          : '',
        maintenanceTeam: data.maintenanceTeam?._id || '',
        defaultTechnician: data.defaultTechnician?._id || '',
        status: data.status || 'active',
        notes: data.notes || '',
      });
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load equipment');
    } finally {
      setLoadingData(false);
    }
  }, [id]);

  useEffect(() => {
    loadTeams();
    loadUsers();
    if (isEdit) {
      loadEquipment();
    }
  }, [isEdit, id, loadTeams, loadUsers, loadEquipment]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        assignedTo: formData.assignedTo || null,
        defaultTechnician: formData.defaultTechnician || null,
        purchaseDate: formData.purchaseDate || null,
        warrantyExpiry: formData.warrantyExpiry || null,
      };

      if (isEdit) {
        await equipmentService.update(id, submitData);
      } else {
        await equipmentService.create(submitData);
      }
      navigate('/equipment');
    } catch (error) {
      setError(
        error.response?.data?.message || 'Failed to save equipment'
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
          {isEdit ? 'Edit Equipment' : 'Add New Equipment'}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mt: 2, mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                label="Equipment Name"
                name="equipmentName"
                value={formData.equipmentName}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                label="Serial Number"
                name="serialNumber"
                value={formData.serialNumber}
                onChange={handleChange}
                disabled={isEdit}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                label="Category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                placeholder="e.g., CNC Machine, Laptop, Printer"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                required
                fullWidth
                label="Department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                placeholder="e.g., Production, IT, Admin"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Location"
                name="location"
                value={formData.location}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                required
                label="Maintenance Team"
                name="maintenanceTeam"
                value={formData.maintenanceTeam}
                onChange={handleChange}
              >
                <MenuItem value="">Select Team</MenuItem>
                {teams.map((team) => (
                  <MenuItem key={team._id} value={team._id}>
                    {team.teamName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Assigned To"
                name="assignedTo"
                value={formData.assignedTo}
                onChange={handleChange}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {users.map((user) => (
                  <MenuItem key={user._id} value={user._id}>
                    {user.fullName} ({user.email})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Default Technician"
                name="defaultTechnician"
                value={formData.defaultTechnician}
                onChange={handleChange}
              >
                <MenuItem value="">None</MenuItem>
                {users
                  .filter((user) => user.role === 'technician' || user.role === 'admin')
                  .map((user) => (
                    <MenuItem key={user._id} value={user._id}>
                      {user.fullName} ({user.email})
                    </MenuItem>
                  ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Purchase Date"
                name="purchaseDate"
                type="date"
                value={formData.purchaseDate}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Warranty Expiry"
                name="warrantyExpiry"
                type="date"
                value={formData.warrantyExpiry}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="under_maintenance">Under Maintenance</MenuItem>
                <MenuItem value="scrapped">Scrapped</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Additional notes about this equipment..."
              />
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              sx={{ minWidth: 120 }}
            >
              {loading ? <CircularProgress size={24} /> : isEdit ? 'Update' : 'Create'}
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/equipment')}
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

export default EquipmentForm;

