import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import {
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import {
  Container,
  Typography,
  Box,
  Paper,
  Card,
  CardContent,
  Avatar,
  Chip,
  CircularProgress,
  Alert,
  Button,
  Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  ViewList as ViewListIcon,
  CalendarToday as CalendarIcon,
} from '@mui/icons-material';
import { requestService } from '../../services/requestService';
import { RequestCard } from './RequestCard';
import { DroppableColumn } from './DroppableColumn';

const columns = [
  { id: 'new', title: 'New', color: '#2196F3' },
  { id: 'in_progress', title: 'In Progress', color: '#FF9800' },
  { id: 'repaired', title: 'Repaired', color: '#4CAF50' },
  { id: 'scrap', title: 'Scrap', color: '#F44336' },
];

const KanbanBoard = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState(null);
  const navigate = useNavigate();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      const response = await requestService.getAll({ limit: 1000 });
      setRequests(response.data.requests || []);
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const getRequestsByStage = (stage) => {
    return requests.filter((request) => request.stage === stage);
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    // Find the request being dragged
    const request = requests.find((r) => r._id === activeId);
    if (!request) return;

    // Determine the new stage based on the drop target
    let newStage = null;

    // Check if dropped directly on a column
    const column = columns.find((col) => col.id === overId);
    if (column) {
      newStage = column.id;
    } else {
      // Dropped on another card, find which column it's in
      const targetRequest = requests.find((r) => r._id === overId);
      if (targetRequest) {
        newStage = targetRequest.stage;
      }
    }

    // If stage hasn't changed, don't update
    if (!newStage || newStage === request.stage) {
      return;
    }

    try {
      // Update the request stage
      await requestService.updateStage(activeId, newStage);

      // Update local state
      setRequests((prevRequests) =>
        prevRequests.map((r) =>
          r._id === activeId ? { ...r, stage: newStage } : r
        )
      );
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to update request stage');
      // Reload requests on error
      loadRequests();
    }
  };

  const activeRequest = activeId
    ? requests.find((r) => r._id === activeId)
    : null;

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
          Maintenance Requests - Kanban Board
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ViewListIcon />}
            onClick={() => navigate('/requests')}
          >
            List
          </Button>
          <Button
            variant="outlined"
            startIcon={<CalendarIcon />}
            onClick={() => navigate('/requests/calendar')}
          >
            Calendar
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/requests/new')}
          >
            Create Request
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <Grid container spacing={2}>
          {columns.map((column) => {
            const columnRequests = getRequestsByStage(column.id);
            return (
              <Grid item xs={12} sm={6} md={3} key={column.id}>
                <DroppableColumn
                  column={column}
                  requests={columnRequests}
                  onCardClick={(requestId) => navigate(`/requests/${requestId}`)}
                />
              </Grid>
            );
          })}
        </Grid>

        <DragOverlay>
          {activeRequest ? (
            <Box sx={{ opacity: 0.8 }}>
              <RequestCard request={activeRequest} />
            </Box>
          ) : null}
        </DragOverlay>
      </DndContext>
    </Container>
  );
};

export default KanbanBoard;

