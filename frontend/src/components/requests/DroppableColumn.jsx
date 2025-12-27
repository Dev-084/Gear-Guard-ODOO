import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Box, Paper, Typography, Chip } from '@mui/material';
import { SortableRequestCard } from './SortableRequestCard';

export const DroppableColumn = ({ column, requests, onCardClick }) => {
  const { setNodeRef } = useDroppable({
    id: column.id,
  });

  return (
    <Paper
      ref={setNodeRef}
      sx={{
        minHeight: '600px',
        backgroundColor: '#f5f5f5',
        p: 2,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 2,
          pb: 1,
          borderBottom: `3px solid ${column.color}`,
        }}
      >
        <Typography variant="h6" fontWeight="bold">
          {column.title}
        </Typography>
        <Chip
          label={requests.length}
          size="small"
          sx={{
            backgroundColor: column.color,
            color: 'white',
          }}
        />
      </Box>

      <SortableContext
        items={requests.map((r) => r._id)}
        strategy={verticalListSortingStrategy}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {requests.map((request) => (
            <SortableRequestCard
              key={request._id}
              request={request}
              onClick={() => onCardClick(request._id)}
            />
          ))}
          {requests.length === 0 && (
            <Box
              sx={{
                textAlign: 'center',
                py: 4,
                color: 'text.secondary',
              }}
            >
              <Typography variant="body2">No requests</Typography>
            </Box>
          )}
        </Box>
      </SortableContext>
    </Paper>
  );
};

