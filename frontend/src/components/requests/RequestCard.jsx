import React from 'react';
import { Card, CardContent, Box, Typography, Avatar, Chip, Tooltip } from '@mui/material';
import { Warning as WarningIcon } from '@mui/icons-material';

export const RequestCard = ({ request, onClick = () => {} }) => {
  const isOverdue =
    request.isOverdue ||
    (request.scheduledDate &&
      new Date(request.scheduledDate) < new Date() &&
      request.stage !== 'repaired' &&
      request.stage !== 'scrap');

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

  return (
    <Card
      sx={{
        cursor: 'pointer',
        '&:hover': {
          boxShadow: 4,
        },
        borderLeft: isOverdue ? '4px solid #F44336' : '4px solid transparent',
      }}
      onClick={onClick}
    >
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        {isOverdue && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              mb: 1,
              color: 'error.main',
            }}
          >
            <WarningIcon sx={{ fontSize: 16, mr: 0.5 }} />
            <Typography variant="caption" fontWeight="bold" color="error">
              OVERDUE
            </Typography>
          </Box>
        )}

        <Typography
          variant="subtitle2"
          fontWeight="bold"
          sx={{ mb: 1 }}
          noWrap
        >
          {request.subject}
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {request.equipment?.equipmentName || 'N/A'}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          {request.assignedTo ? (
            <Tooltip title={request.assignedTo.fullName || 'Assigned'}>
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.75rem',
                  bgcolor: 'primary.main',
                }}
              >
                {request.assignedTo.fullName?.charAt(0)?.toUpperCase() || '?'}
              </Avatar>
            </Tooltip>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Unassigned
            </Typography>
          )}

          <Chip
            label={request.priority}
            size="small"
            color={getPriorityColor(request.priority)}
            sx={{ height: 20, fontSize: '0.65rem' }}
          />
        </Box>

        {request.scheduledDate && (
          <Typography variant="caption" color="text.secondary">
            Scheduled: {new Date(request.scheduledDate).toLocaleDateString()}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
};

