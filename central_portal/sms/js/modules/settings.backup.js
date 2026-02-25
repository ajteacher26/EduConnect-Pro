/**
 * Settings Module - School Configuration & Management (Inline Version)
 */

(function () {
    'use strict';

    // Initialize the Settings View
    const initSettings = (container) => {
        container.innerHTML = `
            <div class="settings-container">
                <!-- Horizontal Button Row -->
                <div class="settings-buttons-row">
                    <button class="settings-tab-btn active" data-tab="school-info">
                        <ion-icon name="school-outline"></ion-icon>
                        School Info
                    </button>
                    <button class="settings-tab-btn" data-tab="user-management">
                        <ion-icon name="people-outline"></ion-icon>
                        User Management
                    </button>
                    <button class="settings-tab-btn" data-tab="subjects">
                        <ion-icon name="book-outline"></ion-icon>
                        Subjects
                    </button>
                    <button class="settings-tab-btn" data-tab="teachers">
                        <ion-icon name="id-card-outline"></ion-icon>
                        Teachers
                    </button>
                </div>

                <!-- Content Area -->
                <div class="settings-content-area" id="settings-content">
                    <!-- Content will be loaded here -->
                </div>
            </div>
        `;

        // Setup button click handlers
        const buttons = container.querySelectorAll('.settings-tab-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active class from all buttons
                buttons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                // Load content
                loadSettingsContent(btn.dataset.tab);
            });
        });

        // Load default content
        loadSettingsContent('school-info');
    };

    // Load Settings Content Based on Tab
    const loadSettingsContent = (tab) => {
        const contentArea = document.getElementById('settings-content');

        switch (tab) {
            case 'school-info':
                renderSchoolInfo(contentArea);
                break;
            case 'user-management':
                renderUserManagement(contentArea);
                break;

            case 'subjects':
                renderSubjectsManagement(contentArea);
                break;
            case 'teachers':
                renderTeachersManagement(contentArea);
                break;
        }
    };

    // ===== SCHOOL INFO =====
    const renderSchoolInfo = (container) => {
        const settings = window.Store.getSettings();

        container.innerHTML = `
            <div class="settings-section">
                <h3>School Information</h3>
                <form id="school-info-form" class="settings-form">
                    <div class="form-group">
                        <label for="school-name">School Name</label>
                        <input type="text" id="school-name" class="form-control" 
                               value="${settings.schoolName || ''}" placeholder="Enter school name">
                    </div>
                    
                    <!-- School Logo Upload -->
                    <div class="form-group">
                        <label>School Logo / Picture</label>
                        <div class="logo-upload-container">
                            <div class="logo-preview" id="logo-preview">
                                ${settings.schoolLogo ?
                `<img src="${settings.schoolLogo}" alt="School Logo">` :
                '<ion-icon name="image-outline"></ion-icon><p>No logo uploaded</p>'
            }
                            </div>
                            <div class="logo-upload-actions">
                                <input type="file" id="school-logo-input" accept="image/*" style="display: none;">
                                <button type="button" class="btn btn-secondary" onclick="document.getElementById('school-logo-input').click()">
                                    <ion-icon name="cloud-upload-outline"></ion-icon>
                                    Choose Image
                                </button>
                                ${settings.schoolLogo ?
                `<button type="button" class="btn btn-danger" id="remove-logo-btn">
                                        <ion-icon name="trash-outline"></ion-icon>
                                        Remove Logo
                                    </button>` : ''
            }
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="school-address">School Address</label>
                        <textarea id="school-address" class="form-control" rows="3" 
                                  placeholder="Enter complete school address">${settings.schoolAddress || ''}</textarea>
                    </div>
                    <div class="form-group">
                        <label for="school-contact">School Contact</label>
                        <input type="tel" id="school-contact" class="form-control" 
                               value="${settings.schoolContact || ''}" placeholder="Enter contact number">
                    </div>
                    <button type="submit" class="btn btn-primary">
                        <ion-icon name="save-outline"></ion-icon>
                        Save School Information
                    </button>
                </form>
            </div>
        `;

        // Handle logo upload
        const logoInput = document.getElementById('school-logo-input');
        const logoPreview = document.getElementById('logo-preview');
        let uploadedLogo = settings.schoolLogo || null;

        logoInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    uploadedLogo = event.target.result;
                    logoPreview.innerHTML = `<img src="${uploadedLogo}" alt="School Logo">`;
                };
                reader.readAsDataURL(file);
            }
        });

        // Handle logo removal
        const removeLogoBtn = document.getElementById('remove-logo-btn');
        if (removeLogoBtn) {
            removeLogoBtn.addEventListener('click', () => {
                uploadedLogo = null;
                logoPreview.innerHTML = '<ion-icon name="image-outline"></ion-icon><p>No logo uploaded</p>';
                logoInput.value = '';
                // Update settings immediately
                const updatedSettings = {
                    ...settings,
                    schoolLogo: null
                };
                window.Store.saveSettings(updatedSettings);
                renderSchoolInfo(container);
            });
        }

        // Handle form submission
        document.getElementById('school-info-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const updatedSettings = {
                ...settings,
                schoolName: document.getElementById('school-name').value,
                schoolAddress: document.getElementById('school-address').value,
                schoolContact: document.getElementById('school-contact').value,
                schoolLogo: uploadedLogo
            };
            window.Store.saveSettings(updatedSettings);
            alert('School information saved successfully!');
        });
    };

    // ===== USER MANAGEMENT =====
    const renderUserManagement = (container) => {
        const settings = window.Store.getSettings();
        const users = settings.users || [];

        container.innerHTML = `
            <div class="settings-section">
                <h3>User Management</h3>
                
                <!-- Users List -->
                <div class="data-list">
                    <h4>Registered Users</h4>
                    <div class="list-items">
                        ${users.length > 0 ? users.map((user, idx) => `
                            <div class="list-item">
                                <div class="item-info">
                                    <strong>${user.name}</strong>
                                    <div class="item-details">
                                        📧 ${user.email} | 📱 ${user.contact} | 
                                        <span class="role-badge ${user.role.toLowerCase()}">${user.role}</span> | 
                                        Username: <code>${user.username}</code>
                                    </div>
                                </div>
                                <button class="btn-danger icon-btn delete" onclick="window.App.Modules.deleteUser(${idx})">
                                    <ion-icon name="trash-outline"></ion-icon>
                                </button>
                            </div>
                        `).join('') : '<p class="no-data">No users registered yet.</p>'}
                    </div>
                </div>

                <!-- Add User Form -->
                <form id="add-user-form" class="settings-form">
                    <h4>Add New User</h4>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="user-name">Full Name</label>
                            <input type="text" id="user-name" class="form-control" placeholder="Enter full name" required>
                        </div>
                        <div class="form-group">
                            <label for="user-email">Email</label>
                            <input type="email" id="user-email" class="form-control" placeholder="Enter email" required>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="user-contact">Contact</label>
                            <input type="tel" id="user-contact" class="form-control" placeholder="Enter contact" required>
                        </div>
                        <div class="form-group">
                            <label for="user-role">Role</label>
                            <select id="user-role" class="form-control" required>
                                <option value="">Select Role</option>
                                <option value="Admin">Admin</option>
                                <option value="Client">Client</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="user-username">Username</label>
                            <input type="text" id="user-username" class="form-control" placeholder="Enter username" required>
                        </div>
                        <div class="form-group">
                            <label for="user-password">Password</label>
                            <input type="password" id="user-password" class="form-control" placeholder="Enter password" required>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary">
                        <ion-icon name="person-add-outline"></ion-icon>
                        Add User
                    </button>
                </form>
            </div>
        `;

        document.getElementById('add-user-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('user-name').value.trim();
            const email = document.getElementById('user-email').value.trim();
            const contact = document.getElementById('user-contact').value.trim();
            const role = document.getElementById('user-role').value;
            const username = document.getElementById('user-username').value.trim();
            const password = document.getElementById('user-password').value.trim();

            if (users.some(u => u.username === username)) {
                alert('Username already exists!');
                return;
            }

            const newUser = { name, email, contact, role, username, password };
            const updatedUsers = [...users, newUser];
            const updatedSettings = { ...settings, users: updatedUsers };
            window.Store.saveSettings(updatedSettings);

            alert('User added successfully!');
            renderUserManagement(container);
        });
    };

    const deleteUser = (index) => {
        if (!confirm('Are you sure you want to delete this user?')) return;
        const settings = window.Store.getSettings();
        const users = settings.users || [];
        users.splice(index, 1);
        window.Store.saveSettings({ ...settings, users });
        renderUserManagement(document.getElementById('settings-content'));
    };

    // ===== CLASSES MANAGEMENT =====
    const renderClassesManagement = (container) => {
        const settings = window.Store.getSettings();
        const classes = settings.classes || [];

        container.innerHTML = `
            <div class="settings-section">
                <h3>Classes Management</h3>
                
                <!-- Classes List -->
                <div class="data-list">
                    <h4>Configured Classes</h4>
                    <div class="list-items">
                        ${classes.length > 0 ? classes.map((cls, idx) => `
                            <div class="list-item">
                                <div class="item-info">
                                    <strong>${cls.name}</strong>
                                    <div class="item-details">Sections: ${cls.sections || 'None'}</div>
                                </div>
                                <button class="btn-danger icon-btn delete" onclick="window.App.Modules.deleteClass(${idx})">
                                    <ion-icon name="trash-outline"></ion-icon>
                                </button>
                            </div>
                        `).join('') : '<p class="no-data">No classes configured yet.</p>'}
                    </div>
                </div>

                <!-- Add Class Form -->
                <form id="add-class-form" class="settings-form">
                    <h4>Add New Class</h4>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="class-name">Class Name</label>
                            <input type="text" id="class-name" class="form-control" placeholder="e.g., Class 9th" required>
                        </div>
                        <div class="form-group">
                            <label for="class-sections">Sections (comma-separated)</label>
                            <input type="text" id="class-sections" class="form-control" placeholder="e.g., A, B, C">
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary">
                        <ion-icon name="add-outline"></ion-icon>
                        Add Class
                    </button>
                </form>
            </div>
        `;

        document.getElementById('add-class-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const className = document.getElementById('class-name').value.trim();
            const sections = document.getElementById('class-sections').value.trim();

            const updatedClasses = [...classes, { name: className, sections }];
            window.Store.saveSettings({ ...settings, classes: updatedClasses });

            alert('Class added successfully!');
            renderClassesManagement(container);
        });
    };

    const deleteClass = (index) => {
        if (!confirm('Are you sure you want to delete this class?')) return;
        const settings = window.Store.getSettings();
        const classes = settings.classes || [];
        classes.splice(index, 1);
        window.Store.saveSettings({ ...settings, classes });
        renderClassesManagement(document.getElementById('settings-content'));
    };

    // ===== SUBJECTS MANAGEMENT =====
    const renderSubjectsManagement = (container) => {
        const settings = window.Store.getSettings();
        const classes = settings.classes || [];
        const subjectsByClass = settings.subjectsByClass || {};

        container.innerHTML = `
            <div class="settings-section">
                <h3>Subjects Management</h3>
                
                <!-- Subjects List -->
                <div class="data-list">
                    <h4>Subjects by Class</h4>
                    <div class="list-items">
                        ${Object.keys(subjectsByClass).length > 0 ?
                Object.entries(subjectsByClass).map(([classKey, subjects]) => {
                    const [className, section] = classKey.split('|');
                    return `
                                    <div class="list-item subject-item">
                                        <div class="item-info">
                                            <strong>${className} - Section ${section}</strong>
                                            <div class="subject-tags">
                                                ${subjects.map(s => `<span class="subject-tag">${s}</span>`).join('')}
                                            </div>
                                        </div>
                                        <button class="btn-danger icon-btn delete" onclick="window.App.Modules.deleteClassSubjects('${classKey}')">
                                            <ion-icon name="trash-outline"></ion-icon>
                                        </button>
                                    </div>
                                `;
                }).join('')
                : '<p class="no-data">No subjects configured yet.</p>'
            }
                    </div>
                </div>

                <!-- Add Subjects Form -->
                <form id="add-subjects-form" class="settings-form">
                    <h4>Add Subjects for Class</h4>
                    ${classes.length === 0 ?
                '<p class="warning-message">⚠️ Please add classes first.</p>' :
                `
                        <div class="form-row">
                            <div class="form-group">
                                <label for="subject-class">Select Class</label>
                                <select id="subject-class" class="form-control" required>
                                    <option value="">Choose a class</option>
                                    ${classes.map(cls => {
                    const sections = cls.sections ? cls.sections.split(',').map(s => s.trim()) : [''];
                    return sections.map(section =>
                        `<option value="${cls.name}|${section}">${cls.name}${section ? ' - Section ' + section : ''}</option>`
                    ).join('');
                }).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="subjects-input">Subjects (comma-separated)</label>
                                <input type="text" id="subjects-input" class="form-control" placeholder="e.g., Math, English, Science" required>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary">
                            <ion-icon name="add-outline"></ion-icon>
                            Add Subjects
                        </button>
                        `
            }
                </form>
            </div>
        `;

        if (classes.length > 0) {
            document.getElementById('add-subjects-form').addEventListener('submit', (e) => {
                e.preventDefault();
                const classKey = document.getElementById('subject-class').value;
                const subjectsInput = document.getElementById('subjects-input').value.trim();
                const subjects = subjectsInput.split(',').map(s => s.trim()).filter(s => s);

                const updatedSubjectsByClass = { ...subjectsByClass, [classKey]: subjects };
                window.Store.saveSettings({ ...settings, subjectsByClass: updatedSubjectsByClass });

                alert('Subjects added successfully!');
                renderSubjectsManagement(container);
            });
        }
    };

    const deleteClassSubjects = (classKey) => {
        if (!confirm('Are you sure you want to delete subjects for this class?')) return;
        const settings = window.Store.getSettings();
        const subjectsByClass = settings.subjectsByClass || {};
        delete subjectsByClass[classKey];
        window.Store.saveSettings({ ...settings, subjectsByClass });
        renderSubjectsManagement(document.getElementById('settings-content'));
    };

    // ===== TEACHERS MANAGEMENT =====
    const renderTeachersManagement = (container) => {
        const teachers = window.Store.getTeachers();

        container.innerHTML = `
            <div class="settings-section">
                <h3>Teachers Management</h3>
                
                <!-- Teachers List -->
                <div class="data-list">
                    <h4>Registered Teachers</h4>
                    <div class="list-items">
                        ${teachers.length > 0 ? teachers.map(teacher => `
                            <div class="list-item">
                                <div class="item-info">
                                    <strong>${teacher.name}</strong>
                                    <div class="item-details">
                                        ${teacher.qualifications ? '🎓 ' + teacher.qualifications : ''}
                                        ${teacher.qualifications && teacher.teachingClasses ? ' | ' : ''}
                                        ${teacher.teachingClasses ? '📚 ' + teacher.teachingClasses : ''}
                                    </div>
                                </div>
                                <button class="btn-danger icon-btn delete" onclick="window.App.Modules.deleteTeacherFromSettings(${teacher.id})">
                                    <ion-icon name="trash-outline"></ion-icon>
                                </button>
                            </div>
                        `).join('') : '<p class="no-data">No teachers registered yet.</p>'}
                    </div>
                </div>

                <!-- Add Teacher Form -->
                <form id="add-teacher-form" class="settings-form">
                    <h4>Add New Teacher</h4>
                    <div class="form-group">
                        <label for="teacher-name">Teacher Name</label>
                        <input type="text" id="teacher-name" class="form-control" placeholder="Enter teacher name" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="teacher-qualifications">Qualifications</label>
                            <input type="text" id="teacher-qualifications" class="form-control" placeholder="e.g., M.Sc Mathematics, B.Ed">
                        </div>
                        <div class="form-group">
                            <label for="teacher-classes">Teaching Classes</label>
                            <input type="text" id="teacher-classes" class="form-control" placeholder="e.g., FSc, High, Elementary, Primary">
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary">
                        <ion-icon name="person-add-outline"></ion-icon>
                        Add Teacher
                    </button>
                </form>
            </div>
        `;

        document.getElementById('add-teacher-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('teacher-name').value.trim();
            const qualifications = document.getElementById('teacher-qualifications').value.trim();
            const teachingClasses = document.getElementById('teacher-classes').value.trim();

            if (!name) {
                alert('Please enter teacher name');
                return;
            }

            const newTeacher = { id: Date.now(), name, qualifications, teachingClasses };
            const updatedTeachers = [...teachers, newTeacher];
            window.Store.saveTeachers(updatedTeachers);

            alert('Teacher added successfully!');
            renderTeachersManagement(container);
        });
    };

    const deleteTeacherFromSettings = (id) => {
        if (!confirm('Are you sure you want to delete this teacher?')) return;
        const teachers = window.Store.getTeachers();
        const updatedTeachers = teachers.filter(t => t.id !== id);
        window.Store.saveTeachers(updatedTeachers);
        renderTeachersManagement(document.getElementById('settings-content'));
    };

    // Expose module functions
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};
    window.App.Modules.initSettings = initSettings;
    window.App.Modules.deleteUser = deleteUser;
    window.App.Modules.deleteClass = deleteClass;
    window.App.Modules.deleteClassSubjects = deleteClassSubjects;
    window.App.Modules.deleteTeacherFromSettings = deleteTeacherFromSettings;

})();
