import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Button,
  Chip,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Divider,
  Badge,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Edit as EditIcon,
  ArrowBack as ArrowBackIcon,
  Build as BuildIcon,
} from '@mui/icons-material';
import { equipmentService } from '../../services/equipmentService';
import { requestService } from '../../services/requestService';
import EquipmentRequestsList from './EquipmentRequestsList';

const EquipmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requestCount, setRequestCount] = useState(0);
  const [loadingCount, setLoadingCount] = useState(true);
  const [showRequestsDialog, setShowRequestsDialog] = useState(false);

  const loadEquipment = useCallback(async () => {
    try {
      setLoading(true);
      const response = await equipmentService.getById(id);
      setEquipment(response.data);
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load equipment');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadRequestCount = useCallback(async () => {
    try {
      setLoadingCount(true);
      const response = await requestService.getCountByEquipment(id);
      setRequestCount(response.data.count || 0);
    } catch (error) {
      console.error('Error loading request count:', error);
      setRequestCount(0);
    } finally {
      setLoadingCount(false);
    }
  }, [id]);

  useEffect(() => {
    loadEquipment();
    loadRequestCount();
  }, [loadEquipment, loadRequestCount]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'under_maintenance':
        return 'warning';
      case 'scrapped':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error || !equipment) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">{error || 'Equipment not found'}</Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/equipment')}
          sx={{ mt: 2 }}
        >
          Back to Equipment List
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/equipment')}
        >
          Back
        </Button>
        <Button
          variant="contained"
          startIcon={<EditIcon />}
          onClick={() => navigate(`/equipment/${id}/edit`)}
        >
          Edit
        </Button>
      </Box>

      <Paper elevation={3} sx={{ padding: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h4" component="h1">
            {equipment.equipmentName}
          </Typography>
          <Chip
            label={equipment.status.replace('_', ' ').toUpperCase()}
            color={getStatusColor(equipment.status)}
          />
        </Box>

        <Divider sx={{ mb: 3 }} />

        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
          <Badge badgeContent={requestCount} color="error" max={99}>
            <Button
              variant="contained"
              color="primary"
              size="large"
              startIcon={<BuildIcon />}
              onClick={() => setShowRequestsDialog(true)}
              disabled={loadingCount}
            >
              Maintenance Requests
            </Button>
          </Badge>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Basic Information
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Serial Number:</strong> {equipment.serialNumber}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Category:</strong> {equipment.category}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Department:</strong> {equipment.department}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Location:</strong> {equipment.location || 'N/A'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Assignment
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Maintenance Team:</strong>{' '}
                  {equipment.maintenanceTeam?.teamName || 'N/A'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Assigned To:</strong>{' '}
                  {equipment.assignedTo?.fullName || 'Unassigned'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Default Technician:</strong>{' '}
                  {equipment.defaultTechnician?.fullName || 'None'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Dates
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Purchase Date:</strong> {formatDate(equipment.purchaseDate)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Warranty Expiry:</strong>{' '}
                  {formatDate(equipment.warrantyExpiry)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Created:</strong> {formatDate(equipment.createdAt)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Last Updated:</strong> {formatDate(equipment.updatedAt)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {equipment.notes && (
            <Grid item xs={12}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Notes
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: 'pre-wrap' }}
                  >
                    {equipment.notes}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      </Paper>

      <Dialog
        open={showRequestsDialog}
        onClose={() => setShowRequestsDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Maintenance Requests - {equipment?.equipmentName}
        </DialogTitle>
        <DialogContent>
          <EquipmentRequestsList equipmentId={id} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowRequestsDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default EquipmentDetail;

