# GearGuard Workflow Implementation

## ✅ Implemented Workflows

### Flow 1: The Breakdown (Corrective Maintenance)

**Step-by-Step Implementation:**

1. **Request Creation** ✅
   - Any USER can create a request
   - TECHNICIANS CANNOT create requests (they receive them)
   - Equipment selection triggers auto-fill

2. **Auto-Fill Logic** ✅
   - When user selects Equipment (e.g., "Printer 01"):
     - Equipment Category is auto-filled from equipment record
     - Maintenance Team is auto-filled from equipment record
     - Both fields are populated automatically

3. **Request State** ✅
   - Request starts in "new" stage (enforced)
   - assignedTo is NULL initially (no auto-assignment)
   - Request goes into team pool

4. **Assignment** ✅
   - Manager can assign request to technician in their team
   - Technician can accept/claim unassigned requests from their team pool
   - When assigned/accepted, stage automatically moves to "in_progress"

5. **Execution** ✅
   - Stage is "in_progress" when technician accepts/assigned
   - Technician can track work time (start/end work)
   - Technician can update notes

6. **Completion** ✅
   - Technician records Hours Spent (durationHours)
   - Technician moves stage to "repaired"
   - completedDate is automatically set

### Flow 2: The Routine Checkup (Preventive Maintenance)

**Step-by-Step Implementation:**

1. **Scheduling** ✅
   - MANAGER creates request with type "Preventive"
   - Scheduled Date is REQUIRED for preventive requests
   - Auto-fill still works (equipment category and team)

2. **Date Setting** ✅
   - User sets Scheduled Date (e.g., Next Monday)
   - Field is required and validated
   - Date is stored in scheduledDate field

3. **Visibility** ✅
   - Preventive requests with scheduledDate appear on Calendar View
   - Calendar shows only scheduled preventive requests
   - Color-coded by priority
   - Technicians can see their scheduled jobs

## 🔒 Enterprise-Grade Role-Based Security

### User Role Permissions

#### **USER Role**
- ✅ Can create requests (corrective and preventive)
- ✅ Can view ONLY their own requests
- ✅ Cannot see other users' requests (privacy enforced)
- ✅ Cannot see technician details (only team name)
- ✅ Cannot see equipment location
- ✅ Cannot assign requests
- ✅ Cannot change request stage
- ✅ Cannot edit equipment
- ✅ Cannot see teams

#### **TECHNICIAN Role**
- ❌ CANNOT create requests (workflow rule)
- ✅ Can view requests assigned to them
- ✅ Can view unassigned requests in their team pool
- ✅ Can accept/claim requests from team pool
- ✅ Can decline requests (returns to pool)
- ✅ Can see equipment location (needed for work)
- ✅ Can update stage: new → in_progress → repaired
- ✅ Can track work time (start/end)
- ✅ Can record hours spent (durationHours)
- ✅ Can add notes to requests
- ✅ Can view their team members
- ❌ Cannot see requests from other teams
- ❌ Cannot see user details who created request (privacy)

#### **MANAGER Role**
- ✅ Can create requests (corrective and preventive)
- ✅ Can view requests for THEIR TEAM only
- ✅ Can assign requests to technicians in their team
- ✅ Can change request priority
- ✅ Can update request stages for their team
- ✅ Can see equipment in their department/team
- ✅ Can see which user requested what (in their team)
- ✅ Can create preventive requests with scheduled dates
- ❌ Cannot see requests from other teams
- ❌ Cannot assign to technicians outside their team
- ❌ Cannot delete equipment (admin only)
- ❌ Cannot change maintenance team assignments (admin only)

#### **ADMIN Role**
- ✅ Full system access (God mode)
- ✅ Can see ALL requests system-wide
- ✅ Can see which user requested what equipment
- ✅ Can send tickets
- ✅ Can assign/reassign any request
- ✅ Can override any workflow rules
- ✅ Can manage all teams
- ✅ Can manage all users
- ✅ Can delete equipment
- ✅ Can access all locations and work times

## 🔐 Security Features

1. **Backend RBAC Enforcement**
   - All controllers check user roles
   - Query filtering based on role
   - Access control on every endpoint
   - Privacy protection (users can't see other users)

2. **Frontend UI Restrictions**
   - Buttons hidden based on role
   - Menu items filtered by role
   - Forms restrict fields based on role
   - Navigation guards

3. **Data Privacy**
   - Users cannot see other users' details
   - Users cannot see technician personal info
   - Location hidden from users
   - Team information hidden from users

4. **Workflow Enforcement**
   - Technicians cannot create requests
   - Requests start unassigned (no auto-assignment)
   - Stage transitions are role-controlled
   - Assignment rules enforced

## 📋 Key Workflow Rules Enforced

1. ✅ Equipment auto-fills category and maintenance team
2. ✅ Requests start in "new" stage
3. ✅ Requests start unassigned (manager/technician assigns)
4. ✅ Assignment moves stage to "in_progress"
5. ✅ Technician records hours and moves to "repaired"
6. ✅ Preventive requests require scheduled date
7. ✅ Calendar shows only scheduled preventive requests
8. ✅ Technicians cannot create requests
9. ✅ Users cannot see other users' data
10. ✅ Managers see only their team's requests

## 🎯 Testing Checklist

- [ ] User creates request → auto-fill works
- [ ] Request starts as "new" and unassigned
- [ ] Manager assigns to technician → moves to "in_progress"
- [ ] Technician accepts request → moves to "in_progress"
- [ ] Technician records hours → moves to "repaired"
- [ ] Manager creates preventive with date
- [ ] Calendar shows preventive requests
- [ ] User cannot see other users' requests
- [ ] Technician cannot create requests
- [ ] Manager sees only team requests
- [ ] Privacy: Users can't see technician details

