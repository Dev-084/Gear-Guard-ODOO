const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
dotenv.config({ path: './.env' });
const User = require('./models/User');
const MaintenanceTeam = require('./models/MaintenanceTeam');

const roles = ['admin', 'manager', 'technician', 'user'];
const specificUsers = [
  { username: 'devpatel', fullName: 'Dev Patel', email: 'dev.patel@example.com' },
  { username: 'admin', fullName: 'Admin User', email: 'admin@example.com' },
  { username: 'jainish', fullName: 'Jainish Shah', email: 'jainish.shah@example.com' },
  { username: 'aayush', fullName: 'Aayush Verma', email: 'aayush.verma@example.com' },
  { username: 'hardik', fullName: 'Hardik Patel', email: 'hardik.patel@example.com' }
];

const firstNames = ['John', 'Jane', 'Robert', 'Emily', 'Michael', 'Sarah', 'David', 'Lisa'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson'];
const domains = ['example.com', 'test.org', 'demo.net'];

async function seedUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Clear existing users
    await User.deleteMany({});
    
    // Create some teams first
    const teams = await MaintenanceTeam.create([
      { name: 'Alpha Team', description: 'Primary maintenance team' },
      { name: 'Beta Team', description: 'Secondary maintenance team' },
      { name: 'Gamma Team', description: 'Special projects team' }
    ]);
    
    // Generate 20 random users
    const users = [];
    for (let i = 0; i < 20; i++) {
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const domain = domains[Math.floor(Math.random() * domains.length)];
      
      let user;
      if (i < specificUsers.length) {
        user = {
          username: specificUsers[i].username,
          password: await bcrypt.hash('password123', 10),
          fullName: specificUsers[i].fullName,
          email: specificUsers[i].email,
          role: i === 0 ? 'admin' : roles[Math.floor(Math.random() * (roles.length - 1)) + 1], // First user is admin
          team: i % 2 === 0 ? teams[Math.floor(Math.random() * teams.length)]._id : null
        };
      } else {
        user = {
          username: `${firstName.toLowerCase()}${i}`,
          password: await bcrypt.hash('password123', 10),
          fullName: `${firstName} ${lastName}`,
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`,
          role: roles[Math.floor(Math.random() * roles.length)],
          team: i % 2 === 0 ? teams[Math.floor(Math.random() * teams.length)]._id : null
        };
      }
      
      users.push(user);
    }
    
    // Insert users
    await User.insertMany(users);
    
    console.log('Successfully seeded 20 users with random data');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding users:', err);
    process.exit(1);
  }
}

seedUsers();