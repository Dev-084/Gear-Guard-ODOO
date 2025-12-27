const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: './.env' });
const User = require('./models/User');
const MaintenanceTeam = require('./models/MaintenanceTeam');
const MaintenanceRequest = require('./models/MaintenanceRequest');
const Notification = require('./models/Notification');

const targetUsernames = ['devpatel', 'admin', 'jainish', 'aayush', 'hardik'];
const requestStatuses = ['pending', 'in-progress', 'completed', 'rejected'];
const requestPriorities = ['low', 'medium', 'high', 'critical'];
const equipmentTypes = ['HVAC', 'Elevator', 'Plumbing', 'Electrical', 'Structural'];
const notificationTypes = ['request-assigned', 'request-updated', 'team-update', 'system-alert'];

async function seedTestData() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Clear existing data
    await MaintenanceRequest.deleteMany({});
    await Notification.deleteMany({});
    
    // Get target users
    const users = await User.find({ username: { $in: targetUsernames } });
    if (users.length === 0) {
      throw new Error('Target users not found. Please seed users first.');
    }
    
    // Create some teams with target users as members
    const teams = await MaintenanceTeam.create([
      {
        teamName: 'Elite Maintenance',
        description: 'Handles critical maintenance tasks',
        members: [users.find(u => u.username === 'devpatel')._id],
        teamLead: users.find(u => u.username === 'admin')._id
      },
      {
        teamName: 'General Repairs',
        description: 'Handles routine maintenance tasks',
        members: [
          users.find(u => u.username === 'jainish')._id,
          users.find(u => u.username === 'aayush')._id
        ],
        teamLead: users.find(u => u.username === 'hardik')._id
      }
    ]);
    
    // Generate maintenance requests
    const requests = [];
    for (let i = 0; i < 15; i++) {
      const requester = users[Math.floor(Math.random() * users.length)];
      const assignedTo = users[Math.floor(Math.random() * users.length)];
      
      requests.push({
        title: `Maintenance Request ${i + 1}`,
        description: `This is a detailed description for request ${i + 1}`,
        status: requestStatuses[Math.floor(Math.random() * requestStatuses.length)],
        priority: requestPriorities[Math.floor(Math.random() * requestPriorities.length)],
        equipmentType: equipmentTypes[Math.floor(Math.random() * equipmentTypes.length)],
        location: `Building ${Math.floor(Math.random() * 5) + 1}, Floor ${Math.floor(Math.random() * 10) + 1}`,
        requester: requester._id,
        assignedTo: assignedTo._id,
        team: teams[Math.floor(Math.random() * teams.length)]._id,
        dueDate: new Date(Date.now() + Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000)
      });
    }
    
    // Insert requests
    const createdRequests = await MaintenanceRequest.insertMany(requests);
    
    // Generate notifications
    const notifications = [];
    for (const request of createdRequests) {
      notifications.push({
        type: 'request-assigned',
        message: `You have been assigned to ${request.title}`,
        recipient: request.assignedTo,
        relatedRequest: request._id,
        read: false
      });
      
      notifications.push({
        type: 'request-updated',
        message: `Your request "${request.title}" status changed to ${request.status}`,
        recipient: request.requester,
        relatedRequest: request._id,
        read: false
      });
    }
    
    // Insert notifications
    await Notification.insertMany(notifications);
    
    console.log('Successfully seeded test data:');
    console.log(`- ${teams.length} maintenance teams`);
    console.log(`- ${createdRequests.length} maintenance requests`);
    console.log(`- ${notifications.length} notifications`);
    
    process.exit(0);
  } catch (err) {
    console.error('Error seeding test data:', err);
    process.exit(1);
  }
}

seedTestData();