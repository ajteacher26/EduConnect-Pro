/**
 * EduConnect Pro Central Portal Logic
 * Integrated management for session, settings, and support modules.
 * Includes robust error handling for localStorage and file size validation.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Core initialization
    const session = AuthManager.getSession();
    const portalContainer = document.querySelector('.portal-container');
    const loginOverlay = document.getElementById('login-overlay');

    if (session) {
        if (loginOverlay) loginOverlay.style.display = 'none';
        if (portalContainer) portalContainer.style.opacity = '1';
        updateUIForUser(session);
    } else {
        if (portalContainer) {
            portalContainer.style.opacity = '0';
            portalContainer.style.pointerEvents = 'none';
        }
    }

    // 2. Initialize Modals and Buttons
    initPortalInteractions();

    // 3. Load Saved Settings (QR Codes, Logos, etc.)
    loadPortalSettings();

    // 4. Setup Authentication Navigation & Handlers
    setupAuthHandlers();
});

function initPortalInteractions() {
    const selectors = {
        contact: { btn: 'pc-contact-btn', modal: 'contact-modal' },
        donate: { btn: 'pc-donate-btn', modal: 'donate-modal' },
        settings: { btn: 'open-settings-btn', modal: 'settings-modal' }
    };

    // Generic Modal Opener
    Object.values(selectors).forEach(s => {
        const btn = document.getElementById(s.btn);
        const modal = document.getElementById(s.modal);
        if (btn && modal) {
            btn.onclick = (e) => {
                e.stopPropagation();
                modal.style.display = 'flex';
            };
        }
    });

    // Close Buttons
    ['close-contact-btn', 'close-donate-btn', 'close-settings-btn'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.onclick = () => {
                const modal = btn.closest('.modal-overlay');
                if (modal) modal.style.display = 'none';
            };
        }
    });

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.onclick = () => {
            if (confirm('Are you sure you want to logout?')) AuthManager.logout();
        };
    }

    // Window click to close modals
    window.onclick = (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.style.display = 'none';
        }
    };

    // Contact Form Logic
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.onsubmit = (e) => {
            e.preventDefault();
            const subject = document.getElementById('query-subject').value;
            const message = document.getElementById('query-message').value;
            const successMsg = document.getElementById('query-success');

            const session = AuthManager.getSession();
            const query = {
                id: Date.now(),
                from: session ? session.username : 'Guest',
                fullName: session ? session.fullName : 'Anonymous',
                subject, message,
                timestamp: new Date().toISOString()
            };

            const QUERIES_KEY = 'educonnect_queries_global';
            const existing = JSON.parse(localStorage.getItem(QUERIES_KEY) || '[]');
            existing.push(query);
            localStorage.setItem(QUERIES_KEY, JSON.stringify(existing));

            if (successMsg) successMsg.style.display = 'block';
            contactForm.reset();
            setTimeout(() => {
                if (successMsg) successMsg.style.display = 'none';
                const modal = contactForm.closest('.modal-overlay');
                if (modal) modal.style.display = 'none';
            }, 2000);
        };
    }
}

function loadPortalSettings() {
    const SETTINGS_KEY = `educonnect_settings_global`;
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (!saved) return;

    try {
        const data = JSON.parse(saved);

        // Form Fields
        const fields = {
            'school-name': data.schoolName,
            'school-address': data.schoolAddress,
            'school-contact': data.schoolContact
        };
        Object.entries(fields).forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (el) el.value = val || '';
        });

        // Monogram
        const preview = document.getElementById('monogram-preview');
        const placeholder = document.getElementById('monogram-placeholder');
        if (data.monogram && preview) {
            preview.src = data.monogram;
            preview.style.display = 'block';
            if (placeholder) placeholder.style.display = 'none';
        }

        // QR Codes (Donate Modal display)
        const jazzImg = document.getElementById('donate-qr-jazz');
        const bankImg = document.getElementById('donate-qr-bank');
        if (data.qrJazz && jazzImg) {
            jazzImg.src = data.qrJazz;
            jazzImg.style.display = 'block';
            const ph = document.getElementById('qr-jazz-placeholder');
            if (ph) ph.style.display = 'none';
        }
        if (data.qrBank && bankImg) {
            bankImg.src = data.qrBank;
            bankImg.style.display = 'block';
            const ph = document.getElementById('qr-bank-placeholder');
            if (ph) ph.style.display = 'none';
        }

        // Global Sync for sub-apps
        localStorage.setItem('school_info_global', JSON.stringify({
            name: data.schoolName,
            address: data.schoolAddress,
            contact: data.schoolContact,
            monogram: data.monogram
        }));
    } catch (e) {
        console.error("Settings load failed:", e);
    }
}

function setupAuthHandlers() {
    const views = {
        'show-signup-btn': { hide: 'signin-view', show: 'signup-view' },
        'show-signin-btn': { hide: ['signup-view', 'forgot-view'], show: 'signin-view' },
        'show-forgot-btn': { hide: ['signin-view'], show: 'forgot-view' },
        'back-to-signin-btn': { hide: ['forgot-view'], show: 'signin-view' }
    };

    Object.entries(views).forEach(([id, config]) => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.onclick = (e) => {
                e.preventDefault();
                const toHide = Array.isArray(config.hide) ? config.hide : [config.hide];
                toHide.forEach(hId => {
                    const el = document.getElementById(hId);
                    if (el) el.style.display = 'none';
                });
                const showEl = document.getElementById(config.show);
                if (showEl) showEl.style.display = 'block';
            };
        }
    });

    // Form handlers
    const loginForm = document.getElementById('portal-login-form');
    if (loginForm) {
        loginForm.onsubmit = (e) => {
            e.preventDefault();
            const u = document.getElementById('login-username').value;
            const p = document.getElementById('login-password').value;
            const res = AuthManager.login(u, p);
            if (res.success) window.location.reload();
            else alert(res.message);
        };
    }

    const signupForm = document.getElementById('portal-signup-form');
    if (signupForm) {
        signupForm.onsubmit = (e) => {
            e.preventDefault();
            const fn = document.getElementById('signup-fullname').value;
            const u = document.getElementById('signup-username').value;
            const p = document.getElementById('signup-password').value;
            const res = AuthManager.createUser(u, p, 'contributor', fn);
            if (res.success) {
                AuthManager.login(u, p);
                window.location.reload();
            } else alert(res.message);
        };
    }

    const recoverBtn = document.getElementById('recover-btn');
    if (recoverBtn) {
        recoverBtn.onclick = () => {
            const u = document.getElementById('forgot-username').value.trim();
            if (u) {
                const user = AuthManager.getUser(u);
                if (user) {
                    const box = document.getElementById('recovery-box');
                    const msg = document.getElementById('recovery-msg');
                    const link = document.getElementById('whatsapp-recovery-link');
                    if (box && msg && link) {
                        box.style.display = 'block';
                        msg.innerHTML = `Record found for <b>${u}</b>. Contact support to reset.`;
                        link.href = `https://wa.me/923139870226?text=Reset Request for ${u}`;
                    }
                } else alert('Username not found');
            }
        };
    }
}

function updateUIForUser(session) {
    const nameEl = document.querySelector('.user-name');
    const roleEl = document.querySelector('.user-role');
    const avatarEl = document.querySelector('.avatar');
    if (nameEl) nameEl.textContent = `Welcome, ${session.fullName || session.username}`;
    if (roleEl) roleEl.textContent = session.role === 'admin' ? 'Super Admin' : 'School User';
    if (avatarEl) avatarEl.textContent = (session.fullName || session.username).charAt(0).toUpperCase();

    if (session.role === 'admin') {
        const adminTools = document.getElementById('admin-only-settings');
        if (adminTools) adminTools.style.display = 'block';
    }
}

// File Input Listeners
document.addEventListener('change', (e) => {
    const id = e.target.id;
    const file = e.target.files[0];
    if (!file) return;

    if (id === 'monogram-input') {
        const reader = new FileReader();
        reader.onload = (re) => {
            const preview = document.getElementById('monogram-preview');
            const placeholder = document.getElementById('monogram-placeholder');
            if (preview) {
                preview.src = re.target.result;
                preview.style.display = 'block';
                if (placeholder) placeholder.style.display = 'none';
            }
        };
        reader.readAsDataURL(file);
    } else if (id === 'qr-jazz-input' || id === 'qr-bank-input') {
        const statusId = id === 'qr-jazz-input' ? 'qr-jazz-status' : 'qr-bank-status';
        const st = document.getElementById(statusId);
        if (st) st.style.display = 'block';
    }
});

// Settings Save Handler
document.addEventListener('submit', async (e) => {
    if (e.target.id === 'portal-settings-form') {
        e.preventDefault();
        try {
            const SETTINGS_KEY = `educonnect_settings_global`;
            const oldData = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
            const readAsDataURL = (file) => new Promise((res, rej) => {
                const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file);
            });

            const jf = document.getElementById('qr-jazz-input').files[0];
            const bf = document.getElementById('qr-bank-input').files[0];
            const mf = document.getElementById('monogram-input').files[0];

            // Size limit: total localStorage is ~5MB. Base64 is ~33% larger. 
            // We limit each image to 1MB to be safe.
            const MAX_SIZE = 1 * 1024 * 1024;
            if ((jf && jf.size > MAX_SIZE) || (bf && bf.size > MAX_SIZE) || (mf && mf.size > MAX_SIZE)) {
                alert("One of your images is too large. Please use files smaller than 1MB.");
                return;
            }

            const qrJazz = jf ? await readAsDataURL(jf) : oldData.qrJazz;
            const qrBank = bf ? await readAsDataURL(bf) : oldData.qrBank;
            const monogram = mf ? await readAsDataURL(mf) : oldData.monogram;

            const data = {
                schoolName: document.getElementById('school-name').value,
                schoolAddress: document.getElementById('school-address').value,
                schoolContact: document.getElementById('school-contact').value,
                monogram, qrJazz, qrBank,
                updatedAt: new Date().toISOString()
            };

            localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
            localStorage.setItem('school_info_global', JSON.stringify({
                name: data.schoolName, address: data.schoolAddress, contact: data.schoolContact, monogram: data.monogram
            }));

            alert('School Settings Saved Successfully!');
            window.location.reload();
        } catch (err) {
            console.error("Save failed:", err);
            alert("Storage full! Please remove one image or use smaller files.");
        }
    }
});

function launchApp(appId) {
    let targetPath = '';
    switch (appId) {
        case 'paper_creator': targetPath = 'paper_creator/index.html'; break;
        case 'sms': targetPath = 'sms/index.html'; break;
        case 'seating': targetPath = 'seating_plan/index.html'; break;
    }
    if (targetPath) {
        document.querySelectorAll('.product-card').forEach(card => {
            card.style.opacity = '0'; card.style.transform = 'scale(0.9)'; card.style.transition = 'all 0.5s ease';
        });
        setTimeout(() => window.location.href = targetPath, 500);
    }
}

// Parallax Effect
document.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 30;
    const y = (e.clientY / window.innerHeight - 0.5) * 30;
    document.querySelectorAll('.blob').forEach((blob, index) => {
        const factor = (index + 1) * 0.4;
        blob.style.transform = `translate(${x * factor}px, ${y * factor}px)`;
    });
});
