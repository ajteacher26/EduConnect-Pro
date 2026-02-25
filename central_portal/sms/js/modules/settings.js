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
                <div class="settings-buttons-row" style="margin-bottom: 0.5rem;">
                    <button class="settings-tab-btn active" data-tab="user-management">
                        <ion-icon name="people-outline"></ion-icon>
                        User Management
                    </button>
                </div>

                <!-- Content Area -->
                <div class="settings-content-area" id="settings-content" style="padding: 0.5rem;">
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
        loadSettingsContent('user-management');
    };

    // Load Settings Content Based on Tab
    const loadSettingsContent = (tab) => {
        const contentArea = document.getElementById('settings-content');

        switch (tab) {
            case 'user-management':
                renderUserManagement(contentArea);
                break;
        }
    };


    // ===== USER MANAGEMENT =====
    const renderUserManagement = (container) => {
        const settings = window.Store.getSettings();
        const users = settings.users || [];

        container.innerHTML = `
            <div class="settings-section">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3>User Management</h3>
                    <button id="add-user-modal-btn" class="btn btn-primary">
                        <ion-icon name="person-add-outline"></ion-icon> Add New User
                    </button>
                </div>

                <!-- Users List -->
                <div class="data-list">
                    <h4>Registered Users</h4>
                    <div class="card" style="padding: 0; overflow: hidden;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <thead>
                                <tr style="background: #f1f5f9; border-bottom: 2px solid #e2e8f0;">
                                    <th style="padding: 1rem; text-align: left; font-size: 0.85rem; color: #475569;">Name</th>
                                    <th style="padding: 1rem; text-align: left; font-size: 0.85rem; color: #475569;">Email / Contact</th>
                                    <th style="padding: 1rem; text-align: left; font-size: 0.85rem; color: #475569;">Username</th>
                                    <th style="padding: 1rem; text-align: left; font-size: 0.85rem; color: #475569;">Password</th>
                                    <th style="padding: 1rem; text-align: left; font-size: 0.85rem; color: #475569;">Role</th>
                                    <th style="padding: 1rem; text-align: center; font-size: 0.85rem; color: #475569; width: 100px;">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${users.length > 0 ? users.map((user, idx) => `
                                    <tr style="border-bottom: 1px solid #f1f5f9;">
                                        <td style="padding: 0.75rem 1rem; font-weight: 600; color: #1e293b;">${user.name}</td>
                                        <td style="padding: 0.75rem 1rem; color: #64748b;">${user.email}<br><small>${user.contact}</small></td>
                                        <td style="padding: 0.75rem 1rem; color: #64748b;"><code>${user.username}</code></td>
                                        <td style="padding: 0.75rem 1rem; color: #64748b;"><code>${user.password}</code></td>
                                        <td style="padding: 0.75rem 1rem;"><span class="role-badge ${user.role.toLowerCase()}">${user.role}</span></td>
                                        <td style="padding: 0.75rem 1rem;">
                                            <div class="action-cell">
                                                <button class="icon-btn edit user-edit-btn" data-user-index="${idx}" style="color: var(--primary-color);">
                                                    <ion-icon name="create-outline"></ion-icon>
                                                </button>
                                                <button class="icon-btn delete" onclick="window.App.Modules.deleteUser(${idx})" style="color: #ef4444;">
                                                    <ion-icon name="trash-outline"></ion-icon>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('') : `
                                    <tr><td colspan="6" style="padding: 2rem; text-align: center; color: #94a3b8;">No users registered yet.</td></tr>
                                `}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('add-user-modal-btn').addEventListener('click', () => openUserModal(container));

        container.querySelectorAll('.user-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.userIndex);
                openUserModal(container, index);
            });
        });
    };

    const openUserModal = (container, editIndex = null) => {
        const settings = window.Store.getSettings();
        const users = settings.users || [];
        const isEdit = editIndex !== null;
        const userData = isEdit ? users[editIndex] : { name: '', email: '', contact: '', role: 'Admin', username: '', password: '' };

        const form = document.createElement('div');
        form.innerHTML = `
            <div class="form-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group">
                    <label>Full Name</label>
                    <input type="text" id="modal-user-name" class="form-control" placeholder="John Doe" value="${userData.name}">
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="modal-user-email" class="form-control" placeholder="john@example.com" value="${userData.email}">
                </div>
                <div class="form-group">
                    <label>Contact</label>
                    <input type="text" id="modal-user-contact" class="form-control" placeholder="0300-1234567" value="${userData.contact}">
                </div>
                <div class="form-group">
                    <label>Role</label>
                    <select id="modal-user-role" class="form-control">
                        <option value="Admin" ${userData.role === 'Admin' ? 'selected' : ''}>Admin</option>
                        <option value="Client" ${userData.role === 'Client' ? 'selected' : ''}>Client</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Username</label>
                    <input type="text" id="modal-user-username" class="form-control" placeholder="john123" value="${userData.username}">
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="text" id="modal-user-password" class="form-control" placeholder="••••••" value="${userData.password}">
                </div>
            </div>
        `;

        const footer = document.createElement('div');
        footer.style.display = 'flex';
        footer.style.gap = '1rem';
        footer.style.width = '100%';
        footer.innerHTML = `
            <button class="btn btn-secondary" style="flex: 1;" onclick="window.App.closeModal()">Cancel</button>
            <button id="modal-save-user" class="btn btn-primary" style="flex: 1;">${isEdit ? 'Update' : 'Save'} User</button>
        `;

        window.App.openModal(isEdit ? 'Edit User' : 'Add New User', form, footer);

        const inputs = Array.from(form.querySelectorAll('input, select'));
        form.addEventListener('keydown', (e) => {
            const index = inputs.indexOf(e.target);
            if (index === -1) return;
            if (e.key === 'ArrowRight') { if (index < inputs.length - 1) inputs[index + 1].focus(); }
            else if (e.key === 'ArrowLeft') { if (index > 0) inputs[index - 1].focus(); }
            else if (e.key === 'Enter') { document.getElementById('modal-save-user').click(); }
        });

        document.getElementById('modal-save-user').addEventListener('click', () => {
            const data = {
                name: document.getElementById('modal-user-name').value.trim(),
                email: document.getElementById('modal-user-email').value.trim(),
                contact: document.getElementById('modal-user-contact').value.trim(),
                role: document.getElementById('modal-user-role').value,
                username: document.getElementById('modal-user-username').value.trim(),
                password: document.getElementById('modal-user-password').value.trim()
            };

            if (!data.name || !data.username || !data.password) { alert('Please fill required fields'); return; }

            // Check for duplicate username (exclude current user if editing)
            if (users.some((u, idx) => u.username === data.username && idx !== editIndex)) {
                alert('Username already exists'); return;
            }

            if (isEdit) {
                users[editIndex] = data;
                window.Store.saveSettings({ ...settings, users });
            } else {
                window.Store.saveSettings({ ...settings, users: [...users, data] });
            }

            window.App.closeModal();
            renderUserManagement(container);
        });
    };

    const deleteUser = (index) => {
        if (!confirm('Delete user?')) return;
        const settings = window.Store.getSettings();
        const users = settings.users || [];
        users.splice(index, 1);
        window.Store.saveSettings({ ...settings, users });
        renderUserManagement(document.getElementById('settings-content'));
    };




    // Expose module functions
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};
    window.App.Modules.initSettings = initSettings;
    window.App.Modules.deleteUser = deleteUser;

})();
