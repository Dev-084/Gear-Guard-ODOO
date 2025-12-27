import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  MenuItem,
  TextField,
} from '@mui/material';
import { requestService } from '../../services/requestService';

const EquipmentRequestsList = ({ equipmentId }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const response = await requestService.getByEquipment(
        equipmentId,
        filter || undefined
      );
      setRequests(response.data);
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [equipmentId, filter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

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

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <TextField
          select
          label="Filter by Stage"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          size="small"
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">All Requests</MenuItem>
          <MenuItem value="new">New</MenuItem>
          <MenuItem value="in_progress">In Progress</MenuItem>
          <MenuItem value="repaired">Repaired</MenuItem>
          <MenuItem value="scrap">Scrap</MenuItem>
        </TextField>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {requests.length === 0 ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No maintenance requests found for this equipment.
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Subject</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Stage</TableCell>
                <TableCell>Requested By</TableCell>
                <TableCell>Assigned To</TableCell>
                <TableCell>Scheduled Date</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.map((request) => (
                <TableRow key={request._id} hover>
                  <TableCell>{request.subject}</TableCell>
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
                    {request.requestedBy?.fullName || 'N/A'}
                  </TableCell>
                  <TableCell>
                    {request.assignedTo?.fullName || 'Unassigned'}
                  </TableCell>
                  <TableCell>
                    {request.scheduledDate
                      ? new Date(request.scheduledDate).toLocaleDateString()
                      : 'Not scheduled'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default EquipmentRequestsList;

