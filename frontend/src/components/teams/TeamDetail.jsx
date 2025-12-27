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
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
} from '@mui/material';
import {
  Edit as EditIcon,
  ArrowBack as ArrowBackIcon,
  PersonAdd as PersonAddIcon,
  PersonRemove as PersonRemoveIcon,
  Build as BuildIcon,
} from '@mui/icons-material';
import { teamService } from '../../services/teamService';
import { userService } from '../../services/userService';

const TeamDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState(null);
  const [technicians, setTechnicians] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingTechnicians, setLoadingTechnicians] = useState(false);
  const [error, setError] = useState('');
  const [showAddMemberDialog, setShowAddMemberDialog] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');

  const loadTeam = useCallback(async () => {
    try {
      setLoading(true);
      const response = await teamService.getById(id);
      setTeam(response.data);
      setError('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to load team');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadTechnicians = useCallback(async () => {
    try {
      setLoadingTechnicians(true);
      const response = await teamService.getTechnicians(id);
      setTechnicians(response.data.technicians || []);
    } catch (error) {
      console.error('Error loading technicians:', error);
      setTechnicians([]);
    } finally {
      setLoadingTechnicians(false);
    }
  }, [id]);

  const loadAllUsers = useCallback(async () => {
    try {
      const response = await userService.getAll();
      setAllUsers(response.data);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  }, []);

  useEffect(() => {
    loadTeam();
    loadTechnicians();
    loadAllUsers();
  }, [loadTeam, loadTechnicians, loadAllUsers]);

  const handleAddMember = async () => {
    if (!selectedUserId) return;

    try {
      await teamService.addMember(id, selectedUserId);
      setShowAddMemberDialog(false);
      setSelectedUserId('');
      loadTeam();
      loadTechnicians();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (window.confirm('Are you sure you want to remove this member from the team?')) {
      try {
        await teamService.removeMember(id, userId);
        loadTeam();
        loadTechnicians();
      } catch (error) {
        setError(error.response?.data?.message || 'Failed to remove member');
      }
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return 'error';
      case 'manager':
        return 'warning';
      case 'technician':
        return 'info';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error && !team) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/teams')}
          sx={{ mt: 2 }}
        >
          Back to Teams
        </Button>
      </Container>
    );
  }

  if (!team) return null;

  const availableUsers = allUsers.filter(
    (user) => !team.members?.some((member) => member._id === user._id)
  );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/teams')}
        >
          Back
        </Button>
        <Button
          variant="contained"
          startIcon={<EditIcon />}
          onClick={() => navigate(`/teams/${id}/edit`)}
        >
          Edit Team
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper elevation={3} sx={{ padding: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h4" component="h1">
            {team.teamName}
          </Typography>
        </Box>

        {team.description && (
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            {team.description}
          </Typography>
        )}

        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Team Information
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Team Lead:</strong>{' '}
                  {team.teamLead?.fullName || 'Not assigned'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Total Members:</strong> {team.members?.length || 0}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  <strong>Technicians:</strong> {technicians.length}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card variant="outlined">
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <BuildIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                  <Typography variant="h6">Technicians</Typography>
                </Box>
                {loadingTechnicians ? (
                  <CircularProgress size={24} />
                ) : technicians.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No technicians in this team
                  </Typography>
                ) : (
                  <List>
                    {technicians.map((tech) => (
                      <ListItem key={tech._id}>
                        <ListItemAvatar>
                          <Avatar>
                            {tech.fullName?.charAt(0)?.toUpperCase()}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={tech.fullName}
                          secondary={tech.email}
                        />
                        <Chip
                          label={tech.role}
                          color={getRoleColor(tech.role)}
                          size="small"
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Card variant="outlined">
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 2,
                  }}
                >
                  <Typography variant="h6">Team Members</Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<PersonAddIcon />}
                    onClick={() => setShowAddMemberDialog(true)}
                    disabled={availableUsers.length === 0}
                  >
                    Add Member
                  </Button>
                </Box>
                {team.members?.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No members in this team
                  </Typography>
                ) : (
                  <List>
                    {team.members.map((member) => (
                      <ListItem
                        key={member._id}
                        secondaryAction={
                          <IconButton
                            edge="end"
                            color="error"
                            onClick={() => handleRemoveMember(member._id)}
                          >
                            <PersonRemoveIcon />
                          </IconButton>
                        }
                      >
                        <ListItemAvatar>
                          <Avatar>
                            {member.fullName?.charAt(0)?.toUpperCase()}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={member.fullName}
                          secondary={`${member.email} • ${member.username}`}
                        />
                        {member._id === team.teamLead?._id && (
                          <Chip label="Team Lead" color="primary" size="small" />
                        )}
                      </ListItem>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      <Dialog
        open={showAddMemberDialog}
        onClose={() => {
          setShowAddMemberDialog(false);
          setSelectedUserId('');
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Member to Team</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            select
            label="Select User"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            sx={{ mt: 2 }}
          >
            <MenuItem value="">Select a user</MenuItem>
            {availableUsers.map((user) => (
              <MenuItem key={user._id} value={user._id}>
                {user.fullName} ({user.email}) - {user.role}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setShowAddMemberDialog(false);
              setSelectedUserId('');
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAddMember}
            variant="contained"
            disabled={!selectedUserId}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default TeamDetail;

