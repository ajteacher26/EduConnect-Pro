// Authentication System for Paper Creator v2.0

// User Management
const AuthManager = {
    // Get all users from localStorage
    getUsers() {
        const data = localStorage.getItem('paper_creator_users');
        return data ? JSON.parse(data) : {};
    },

    // Save users to localStorage
    saveUsers(users) {
        localStorage.setItem('paper_creator_users', JSON.stringify(users));
    },

    // Create a new user
    createUser(username, password, role = 'client', fullName = '') {
        const users = this.getUsers();

        if (users[username]) {
            return { success: false, message: 'Username already exists' };
        }

        users[username] = {
            password: password,
            role: role,
            fullName: fullName,
            createdAt: new Date().toISOString(),
            lastLogin: null
        };

        this.saveUsers(users);
        return { success: true, message: 'User created successfully' };
    },

    // Authenticate user
    login(username, password) {
        const users = this.getUsers();
        const user = users[username];

        if (!user) {
            return { success: false, message: 'User not found' };
        }

        if (user.password !== password) {
            return { success: false, message: 'Invalid password' };
        }

        // Update last login
        user.lastLogin = new Date().toISOString();
        this.saveUsers(users);

        // Store current session
        const session = {
            username: username,
            role: user.role,
            fullName: user.fullName,
            loginTime: new Date().toISOString()
        };

        localStorage.setItem('paper_creator_session', JSON.stringify(session));
        return { success: true, user: session };
    },

    // Get current session
    getSession() {
        const data = localStorage.getItem('paper_creator_session');
        return data ? JSON.parse(data) : null;
    },

    // Check if user is logged in
    isLoggedIn() {
        return this.getSession() !== null;
    },

    // Logout
    logout() {
        localStorage.removeItem('paper_creator_session');
    },

    // Delete user (admin only)
    deleteUser(username) {
        const session = this.getSession();
        if (!session || session.role !== 'admin') {
            return { success: false, message: 'Unauthorized' };
        }

        const users = this.getUsers();
        if (!users[username]) {
            return { success: false, message: 'User not found' };
        }

        delete users[username];
        this.saveUsers(users);
        return { success: true, message: 'User deleted successfully' };
    },

    // Update contributor user
    updateUser(originalUsername, newUsername, newPassword, fullName, permissions) {
        const users = this.getUsers();
        if (!users[originalUsername]) {
            return { success: false, message: 'User not found' };
        }

        // If username is changing, check if new username already exists
        if (originalUsername !== newUsername && users[newUsername]) {
            return { success: false, message: 'New username already exists' };
        }

        const userData = users[originalUsername];
        const updatedData = {
            ...userData,
            fullName: fullName,
            permissions: permissions
        };

        // Update password only if provided
        if (newPassword && newPassword.trim() !== '') {
            updatedData.password = newPassword;
        }

        if (originalUsername !== newUsername) {
            delete users[originalUsername];
        }
        users[newUsername] = updatedData;

        this.saveUsers(users);
        return { success: true, message: 'User updated successfully' };
    },

    // Update admin specifically
    updateAdmin(newUsername, newPassword) {
        const users = this.getUsers();
        const session = this.getSession();

        // Find current admin
        const adminUsername = Object.keys(users).find(u => users[u].role === 'admin');
        if (!adminUsername) return { success: false, message: 'Admin not found' };

        const adminData = users[adminUsername];

        if (newUsername !== adminUsername && users[newUsername]) {
            return { success: false, message: 'Username already taken' };
        }

        const updatedAdmin = { ...adminData, password: newPassword };

        delete users[adminUsername];
        users[newUsername] = updatedAdmin;

        this.saveUsers(users);
        this.logout(); // Logout to force login with new credentials
        return { success: true, message: 'Admin updated successfully. Redirecting...' };
    },

    // Update user password
    updatePassword(username, newPassword) {
        const session = this.getSession();

        if (session.username !== username && session.role !== 'admin') {
            return { success: false, message: 'Unauthorized' };
        }

        const users = this.getUsers();
        if (!users[username]) {
            return { success: false, message: 'User not found' };
        }

        users[username].password = newPassword;
        this.saveUsers(users);
        return { success: true, message: 'Password updated successfully' };
    }
};

// Login form handler
function initLoginSystem() {
    const loginOverlay = document.getElementById('login-overlay');
    const setupFormContainer = document.getElementById('setup-form-container');
    const loginFormContainer = document.getElementById('login-form-container');
    const setupForm = document.getElementById('setup-form');
    const loginForm = document.getElementById('login-form');
    const appContainer = document.querySelector('.app-container');

    // Check if already logged in
    if (AuthManager.isLoggedIn()) {
        loginOverlay.style.display = 'none';
        appContainer.style.display = 'flex';
        updateUIForUser();
        return;
    }

    // Hide app until logged in
    appContainer.style.display = 'none';

    // Check if any users exist
    const users = AuthManager.getUsers();
    const hasUsers = Object.keys(users).length > 0;

    if (hasUsers) {
        // Show login form
        setupFormContainer.style.display = 'none';
        loginFormContainer.style.display = 'block';
    } else {
        // Show first-time setup form
        setupFormContainer.style.display = 'block';
        loginFormContainer.style.display = 'none';
    }

    // Handle first-time setup
    if (setupForm) {
        setupForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const fullName = document.getElementById('setup-fullname').value.trim();
            const username = document.getElementById('setup-username').value.trim();
            const password = document.getElementById('setup-password').value;
            const confirm = document.getElementById('setup-confirm').value;
            const setupError = document.getElementById('setup-error');

            if (password !== confirm) {
                setupError.textContent = 'Passwords do not match!';
                setupError.style.display = 'block';
                return;
            }

            if (password.length < 4) {
                setupError.textContent = 'Password must be at least 4 characters!';
                setupError.style.display = 'block';
                return;
            }

            // Create the admin account
            const result = AuthManager.createUser(username, password, 'admin', fullName);

            if (result.success) {
                // Auto-login the new admin
                AuthManager.login(username, password);
                setupError.style.display = 'none';
                loginOverlay.style.display = 'none';
                appContainer.style.display = 'flex';
                updateUIForUser();

                // Initialize the main app
                if (typeof initApp === 'function') {
                    initApp();
                }
            } else {
                setupError.textContent = result.message;
                setupError.style.display = 'block';
            }
        });
    }

    // Handle login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const username = document.getElementById('login-username').value.trim();
            const password = document.getElementById('login-password').value;
            const loginError = document.getElementById('login-error');

            const result = AuthManager.login(username, password);

            if (result.success) {
                loginError.style.display = 'none';
                loginOverlay.style.display = 'none';
                appContainer.style.display = 'flex';
                updateUIForUser();

                // Initialize the main app
                if (typeof initApp === 'function') {
                    initApp();
                }
            } else {
                loginError.textContent = result.message;
                loginError.style.display = 'block';
            }
        });
    }
}

// Update UI based on user role
function updateUIForUser() {
    const session = AuthManager.getSession();
    if (!session) return;

    // Add user info to sidebar
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        const userInfo = document.createElement('div');
        userInfo.style.cssText = 'margin-top: auto; padding: 15px 10px; border-top: 1px solid #e4e4e7;';
        userInfo.innerHTML = `
            <div style="font-size: 0.85rem; color: #64748b; margin-bottom: 5px;">Logged in as:</div>
            <div style="font-weight: 600; margin-bottom: 10px;">${session.fullName || session.username}</div>
            <button id="logout-btn" class="btn-secondary" style="width: 100%; padding: 8px; font-size: 0.85rem;">Logout</button>
        `;
        sidebar.appendChild(userInfo);

        // Logout handler
        document.getElementById('logout-btn').addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                AuthManager.logout();
                window.location.reload();
            }
        });
    }

    // If admin, add user management option to settings
    if (session.role === 'admin') {
        addUserManagementToSettings();
    }
}

// Add user management section to settings (for admin only)
function addUserManagementToSettings() {
    setTimeout(() => {
        const settingsNav = document.querySelector('.settings-nav');
        if (!settingsNav) return;

        const userMgmtBtn = document.createElement('button');
        userMgmtBtn.setAttribute('data-target', 'user-management-section');
        userMgmtBtn.innerHTML = '<span>👥</span> User Management';
        settingsNav.appendChild(userMgmtBtn);

        const settingsContent = document.querySelector('.settings-content');
        if (!settingsContent) return;

        const userMgmtSection = document.createElement('div');
        userMgmtSection.id = 'user-management-section';
        userMgmtSection.className = 'settings-section';
        userMgmtSection.style.display = 'none';
        userMgmtSection.innerHTML = `
            <h2>User Management</h2>
            <p class="text-muted">Manage user accounts and permissions</p>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h3 style="margin-top: 0;">Add New User</h3>
                <form id="add-user-form" style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Username</label>
                        <input type="text" id="new-username" required style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 4px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Full Name</label>
                        <input type="text" id="new-fullname" required style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 4px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Password</label>
                        <input type="password" id="new-password" required style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 4px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Role</label>
                        <select id="new-role" style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 4px;">
                            <option value="client">Client</option>
                            <option value="sub-admin">Sub Admin</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <div style="grid-column: 1 / -1;">
                        <button type="submit" class="btn-primary">Add User</button>
                    </div>
                </form>
            </div>

            <div style="background: white; padding: 20px; border-radius: 8px;">
                <h3 style="margin-top: 0;">Existing Users</h3>
                <div id="users-list"></div>
            </div>
        `;
        settingsContent.appendChild(userMgmtSection);

        document.getElementById('add-user-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('new-username').value.trim();
            const fullName = document.getElementById('new-fullname').value.trim();
            const password = document.getElementById('new-password').value;
            const role = document.getElementById('new-role').value;

            const result = AuthManager.createUser(username, password, role, fullName);
            alert(result.message);

            if (result.success) {
                e.target.reset();
                renderUsersList();
            }
        });

        renderUsersList();

        userMgmtBtn.addEventListener('click', () => {
            document.querySelectorAll('.settings-section').forEach(s => s.style.display = 'none');
            document.querySelectorAll('.settings-nav button').forEach(b => b.classList.remove('active'));
            userMgmtSection.style.display = 'block';
            userMgmtBtn.classList.add('active');
            renderUsersList();
        });
    }, 1000);
}

// Render the list of users
function renderUsersList() {
    const usersList = document.getElementById('users-list');
    if (!usersList) return;

    const users = AuthManager.getUsers();
    const session = AuthManager.getSession();

    let html = '<table style="width: 100%; border-collapse: collapse;">';
    html += '<thead><tr style="border-bottom: 2px solid #e2e8f0;"><th style="text-align: left; padding: 10px;">Username</th><th style="text-align: left; padding: 10px;">Full Name</th><th style="text-align: left; padding: 10px;">Role</th><th style="text-align: left; padding: 10px;">Last Login</th><th style="text-align: left; padding: 10px;">Actions</th></tr></thead>';
    html += '<tbody>';

    Object.keys(users).forEach(username => {
        const user = users[username];
        const lastLogin = user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never';

        html += `<tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 10px;">${username}</td>
            <td style="padding: 10px;">${user.fullName || '-'}</td>
            <td style="padding: 10px;"><span style="background: ${user.role === 'admin' ? '#000' : user.role === 'sub-admin' ? '#3b82f6' : '#64748b'}; color: white; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem;">${user.role}</span></td>
            <td style="padding: 10px; font-size: 0.85rem;">${lastLogin}</td>
            <td style="padding: 10px;">
                ${username !== session.username ? `<button onclick="deleteUserAccount('${username}')" class="btn-secondary" style="background: #ef4444; color: white; padding: 4px 12px; font-size: 0.85rem;">Delete</button>` : '-'}
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    usersList.innerHTML = html;
}

// Delete user account
function deleteUserAccount(username) {
    if (confirm(`Are you sure you want to delete user "${username}"?`)) {
        const result = AuthManager.deleteUser(username);
        alert(result.message);
        if (result.success) {
            renderUsersList();
        }
    }
}

// Initialize login system when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLoginSystem);
} else {
    initLoginSystem();
}
