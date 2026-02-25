/**
 * Central Authentication System
 * Handles multi-user login and role-based permissions
 */

const AuthManager = {
    // Current user session key
    SESSION_KEY: 'educonnect_session',
    USERS_KEY: 'educonnect_users',

    // Initialize with a default admin if no users exist
    init() {
        const users = this.getUsers();
        if (Object.keys(users).length === 0) {
            // Default setup account (You)
            this.createUser('admin', 'admin123', 'admin', 'Super Admin');
        }
    },

    getUsers() {
        const data = localStorage.getItem(this.USERS_KEY);
        return data ? JSON.parse(data) : {};
    },

    createUser(username, password, role = 'contributor', fullName = '', permissions = {}) {
        const users = this.getUsers();
        if (users[username]) return { success: false, message: 'User already exists' };

        // Default permissions if none provided
        const defaultPermissions = role === 'admin'
            ? { qBank: true, pSettings: true }
            : { qBank: permissions.qBank || false, pSettings: permissions.pSettings || false };

        users[username] = {
            password: password,
            role: role,
            fullName: fullName,
            permissions: defaultPermissions,
            createdAt: new Date().toISOString()
        };
        localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
        return { success: true };
    },

    login(username, password) {
        const users = this.getUsers();
        const user = users[username];

        if (!user || user.password !== password) {
            return { success: false, message: 'Invalid username or password' };
        }

        const session = {
            username: username,
            role: user.role,
            fullName: user.fullName,
            permissions: user.permissions || { qBank: false, pSettings: false },
            loginTime: new Date().toISOString()
        };

        localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
        return { success: true, user: session };
    },

    logout() {
        localStorage.removeItem(this.SESSION_KEY);
        window.location.reload();
    },

    getSession() {
        const data = localStorage.getItem(this.SESSION_KEY);
        return data ? JSON.parse(data) : null;
    },

    isAdmin() {
        const session = this.getSession();
        return session && session.role === 'admin';
    },

    getUser(username) {
        const users = this.getUsers();
        return users[username] || null;
    }
};

// Initialize on load
AuthManager.init();
