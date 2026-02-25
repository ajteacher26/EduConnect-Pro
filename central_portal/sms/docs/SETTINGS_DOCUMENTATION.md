# School Management System - Settings Module Documentation

## Overview
The Settings module provides comprehensive configuration and management capabilities for the school management system.

## Features

### 1. School Info ✅
**Fields:**
- School Name
- School Address (multi-line)
- School Contact (phone number)
- School Monogram (abbreviation like SHS, ABC)

**Purpose:** Store basic school information used throughout the system.

---

### 2. User Management ✅
**Fields:**
- Full Name
- Email Address
- Contact Number
- Role (Admin / Client)
- Username (for login)
- Password (for authentication)

**Features:**
- Add new users with credentials
- View all registered users
- Delete users
- Duplicate username prevention
- Role-based access (Admin/Client)

**Display:** Shows user cards with name, email, contact, role, and username

---

### 3. Classes Management ✅
**Fields:**
- Class Name (e.g., Class 9th, Class 10th)
- Sections (comma-separated: A, B, C)

**Features:**
- Add classes with multiple sections
- View all configured classes
- Delete classes
- Each class can have one or more sections

**Example:**
- Class 9th - Sections: A, B, C
- Class 10th - Sections: A, B

---

### 4. Subjects Management ✅
**Advanced Features:**
- **Class-Specific Subjects:** Different subjects for different classes and sections
- **Flexible Assignment:** Assign unique subject combinations to each class-section

**Fields:**
- Select Class & Section (dropdown)
- Subjects (comma-separated input)

**Features:**
- Add multiple subjects at once
- View subjects organized by class and section
- Delete subject assignments per class
- Requires classes to be configured first

**Example:**
- Class 9th - Section A: Mathematics, English, Science, Urdu
- Class 9th - Section B: Mathematics, English, Biology, Chemistry
- Class 10th - Section A: Advanced Math, Physics, Computer Science

---

### 5. Teachers Management ✅
**Fields:**
- Teacher Name
- Subject (teaching subject)
- Qualifications (e.g., M.Sc Mathematics, B.Ed)

**Features:**
- Add teachers with qualifications
- View all registered teachers
- Delete teachers
- Display subject and qualifications for each teacher

**Display:** Shows teacher cards with name, subject, and qualifications

---

## Data Structure

### LocalStorage Keys:
```javascript
{
  // School Info
  schoolName: "ABC High School",
  schoolAddress: "123 Main Street, City",
  schoolContact: "+92-300-1234567",
  schoolMonogram: "ABC",
  
  // Users
  users: [
    {
      name: "John Doe",
      email: "john@school.com",
      contact: "0300-1234567",
      role: "Admin",
      username: "admin",
      password: "password123"
    }
  ],
  
  // Classes
  classes: [
    {
      name: "Class 9th",
      sections: "A, B, C"
    }
  ],
  
  // Subjects by Class
  subjectsByClass: {
    "Class 9th|A": ["Mathematics", "English", "Science"],
    "Class 9th|B": ["Mathematics", "English", "Biology"]
  },
  
  // Teachers (stored separately via Store.getTeachers())
  teachers: [
    {
      id: 1234567890,
      name: "Ali Ahmed",
      subject: "Mathematics",
      qualifications: "M.Sc Mathematics, B.Ed"
    }
  ]
}
```

---

## UI Design

### Card Layout:
- 5 premium cards in a responsive grid
- Each card has a unique gradient color:
  - 🔵 School Info: Blue
  - 🟣 User Management: Purple
  - 🟢 Classes: Green
  - 🔷 Subjects: Teal
  - 🟠 Teachers: Orange

### Animations:
- Hover lift effect
- Top border animation
- Icon rotation and scale
- Smooth transitions

### Modal Features:
- View existing data
- Add new entries
- Delete with confirmation
- Form validation
- Success alerts

---

## Usage Flow

1. **Setup School Info** → Configure basic school details
2. **Add Classes** → Create classes with sections
3. **Add Subjects** → Assign subjects to each class-section
4. **Add Teachers** → Register teachers with qualifications
5. **Add Users** → Create admin/client accounts

---

## File Structure
```
school_management_system/
├── js/
│   └── modules/
│       └── settings.js (28KB - Complete settings module)
├── css/
│   └── style.css (Premium styling with gradients)
└── index.html (Settings tab in sidebar)
```

---

## Security Notes
⚠️ **Important:** Passwords are currently stored in plain text in LocalStorage. For production use, implement:
- Password hashing (bcrypt, SHA-256)
- Secure authentication
- Session management
- Server-side validation

---

## Future Enhancements
- [ ] Edit existing entries (currently add/delete only)
- [ ] Import/Export data
- [ ] Backup and restore
- [ ] Advanced permissions system
- [ ] Teacher-subject assignment automation
- [ ] Class timetable integration
