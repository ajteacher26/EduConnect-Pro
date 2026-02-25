// Consolidated app.js to work without ES6 modules (file:// protocol friendly)

// function initApp() will be called at the bottom of the file


function initApp() {
    console.log('--- Initializing Paper Creator App ---');

    const session = typeof AuthManager !== 'undefined' ? AuthManager.getSession() : null;
    const currentUsername = session ? session.username : 'admin';

    if (!session) {
        // If no session found and we're in the portal, redirect to portal root
        if (window.location.pathname.includes('central_portal')) {
            window.location.href = '../index.html';
            return;
        }
    }

    const isAdmin = session && session.role === 'admin';
    const permissions = session && session.permissions ? session.permissions : { qBank: false, pSettings: false };

    const qBankTab = document.querySelector('.nav-item[data-tab="question-bank-tab"]');
    const pSettingTab = document.querySelector('.nav-item[data-tab="paper-setting-tab"]');
    const settingsTab = document.querySelector('.nav-item[data-tab="settings-tab"]');

    // 1. Hide Admin/Contributor Restricted Tabs based on Permissions
    if (!isAdmin) {
        // Handle Question Bank Access
        if (qBankTab && !permissions.qBank) {
            console.log('[Auth] Restricting Question Bank access.');
            qBankTab.style.display = 'none';
        }

        // Handle Paper Setting Access (Restricted to allowed contributors)
        if (pSettingTab && !permissions.pSettings) {
            console.log('[Auth] Restricting Paper Setting access.');
            pSettingTab.style.display = 'none';
        } else if (pSettingTab) {
            pSettingTab.style.display = 'flex';
        }

        // If current tab is restricted for this user, switch to paper tab
        const currentActive = document.querySelector('.nav-item.active');
        if (currentActive && currentActive.style.display === 'none') {
            const paperTab = document.querySelector('.nav-item[data-tab="paper-tab"]');
            if (paperTab) paperTab.click();
        }
    } else {
        // Admin always sees everything
        if (qBankTab) qBankTab.style.display = 'flex';
        if (pSettingTab) pSettingTab.style.display = 'flex';
    }

    // 2. Remove Redundant Settings Tab entirely (Managed by Portal)
    if (settingsTab) settingsTab.remove();

    // 2.5 Hide User Management & Query Tabs (Admin Only)
    const userTab = document.querySelector('.nav-item[data-tab="user-management-tab"]');
    const queryTab = document.querySelector('.nav-item[data-tab="query-tab"]');
    if (isAdmin) {
        if (userTab) userTab.style.display = 'flex';
        if (queryTab) queryTab.style.display = 'flex';
    } else {
        if (userTab) userTab.style.display = 'none';
        if (queryTab) queryTab.style.display = 'none';
    }

    // 3. Auto-Sync School Profile from Portal (Shared)
    const globalSchoolInfo = localStorage.getItem(`school_info_global`);
    if (globalSchoolInfo) {
        localStorage.setItem(STORAGE_KEYS.SCHOOL_INFO, globalSchoolInfo);
    }

    const modules = [
        { name: 'Tab Navigation', init: setupTabNavigation },
        { name: 'Settings', init: initSettings },
        { name: 'Question Bank', init: initQuestionBank },
        { name: 'Paper Generator', init: initPaperGenerator },
        { name: 'Math Toolbar', init: initMathToolbar },
        { name: 'Rich Text Features', init: initRichTextFeatures },
        { name: 'Global Toolbar', init: initGlobalToolbar },
        { name: 'User Management', init: initUserManagement },
        { name: 'Queries', init: initQueryManagement }
    ];

    modules.forEach(m => {
        try {
            console.log(`Starting module: ${m.name}...`);
            m.init();
        } catch (e) {
            console.error(`Module [${m.name}] failed to initialize:`, e);
        }
    });

    // Check for URL parameters to auto-navigate
    try {
        const params = new URLSearchParams(window.location.search);
        const cls = params.get('class');
        const sub = params.get('subject');
        const mode = params.get('mode');

        if (cls && sub && mode) {
            const paperTabBtn = document.querySelector('.nav-item[data-tab="paper-tab"]');
            if (paperTabBtn) paperTabBtn.click();

            if (mode === 'manual') renderPaperConfigForm(cls, sub);
            else if (mode === 'scratch') renderScratchAddQuestionFlow(cls, sub);
            else if (typeof renderAutoGeneratorModal === 'function') renderAutoGeneratorModal(cls, sub);
        }
    } catch (e) {
        console.error('URL Parameter check failed:', e);
    }

    console.log('--- App Initialization Attempt Complete ---');
}

// Toast Notification System
function showToast(message, actionText = 'View', actionCallback = null) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.style.cssText = `
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(102, 126, 234, 0.4), 0 0 0 1px rgba(255,255,255,0.1);
        display: flex;
        align-items: center;
        gap: 20px;
        min-width: 400px;
        max-width: 600px;
        pointer-events: auto;
        animation: slideDown 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255,255,255,0.2);
    `;

    // Success icon with animation
    const icon = document.createElement('div');
    icon.innerHTML = '✓';
    icon.style.cssText = `
        width: 32px;
        height: 32px;
        background: rgba(255,255,255,0.2);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        font-weight: bold;
        flex-shrink: 0;
        animation: scaleIn 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) 0.2s both;
    `;

    // Message
    const messageEl = document.createElement('div');
    messageEl.textContent = message;
    messageEl.style.cssText = `
        flex: 1;
        font-weight: 500;
        font-size: 15px;
        line-height: 1.4;
    `;

    // Action button
    const actionBtn = document.createElement('button');
    actionBtn.textContent = actionText;
    actionBtn.style.cssText = `
        background: rgba(255,255,255,0.25);
        border: 1px solid rgba(255,255,255,0.3);
        color: white;
        padding: 8px 16px;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
        font-size: 14px;
        transition: all 0.2s ease;
        flex-shrink: 0;
    `;
    actionBtn.onmouseover = () => {
        actionBtn.style.background = 'rgba(255,255,255,0.35)';
        actionBtn.style.transform = 'scale(1.05)';
    };
    actionBtn.onmouseout = () => {
        actionBtn.style.background = 'rgba(255,255,255,0.25)';
        actionBtn.style.transform = 'scale(1)';
    };
    actionBtn.onclick = () => {
        if (actionCallback) actionCallback();
        removeToast(toast);
    };

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
        background: transparent;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0.7;
        transition: opacity 0.2s ease;
        flex-shrink: 0;
    `;
    closeBtn.onmouseover = () => closeBtn.style.opacity = '1';
    closeBtn.onmouseout = () => closeBtn.style.opacity = '0.7';
    closeBtn.onclick = () => removeToast(toast);

    toast.appendChild(icon);
    toast.appendChild(messageEl);
    toast.appendChild(actionBtn);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => removeToast(toast), 5000);
}

function removeToast(toast) {
    if (!toast || !toast.parentElement) return;
    toast.style.animation = 'slideUp 0.3s ease-out forwards';
    setTimeout(() => {
        if (toast.parentElement) toast.parentElement.removeChild(toast);
    }, 300);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateY(-100px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translateY(0);
        }
        to {
            opacity: 0;
            transform: translateY(-50px);
        }
    }
    @keyframes scaleIn {
        from {
            transform: scale(0);
        }
        to {
            transform: scale(1);
        }
    }
`;
document.head.appendChild(style);


// 4.5 Rich Text / Live Preview
// 4.5 Rich Text / Live Preview
// 4.5 Rich Text / Live Preview
// 4.5 Rich Text / WYSIWYG Mode
function initRichTextFeatures() {
    const inputs = ['modal-q-text-combined'];
    inputs.forEach(id => {
        const textarea = document.getElementById(id);
        if (textarea) initWysiwyg(textarea);
    });
    initPreviewRichToolbar();
}

function initPreviewRichToolbar() {
    // Create the toolbar element if it doesn't exist
    if (document.getElementById('preview-rich-toolbar')) return;

    const toolbar = document.createElement('div');
    toolbar.id = 'preview-rich-toolbar';
    toolbar.innerHTML = `
        <button class="toolbar-btn" data-cmd="bold" title="Bold">B</button>
        <button class="toolbar-btn" data-cmd="italic" title="Italic">I</button>
        <button class="toolbar-btn" data-cmd="underline" title="Underline">U</button>
        <button class="toolbar-btn" data-cmd="overline" title="Above Line" style="text-decoration: overline;">A</button>
        <div style="width: 1px; height: 20px; background: #e5e7eb; margin: 0 4px;"></div>
        <button class="toolbar-btn" data-cmd="math" title="Insert Math">∑</button>
        <div style="width: 1px; height: 20px; background: #e5e7eb; margin: 0 4px;"></div>
        <button class="toolbar-btn" data-cmd="font-dec" title="Decrease Size">A-</button>
        <button class="toolbar-btn" data-cmd="font-inc" title="Increase Size">A+</button>
    `;
    document.body.appendChild(toolbar);

    let activeElement = null;

    const positionToolbar = (el) => {
        const rect = el.getBoundingClientRect();
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        toolbar.style.display = 'flex';
        // Position above the element
        const toolbarHeight = toolbar.offsetHeight || 44;
        toolbar.style.left = (rect.left + scrollLeft) + 'px';
        toolbar.style.top = (rect.top + scrollTop - toolbarHeight - 8) + 'px';
    };

    const hideToolbar = () => {
        toolbar.style.display = 'none';
        activeElement = null;
    };

    // Use event delegation for focus and clicks
    document.addEventListener('focusin', (e) => {
        if (e.target.classList.contains('editable-field')) {
            activeElement = e.target;
            positionToolbar(activeElement);
        } else if (!toolbar.contains(e.target)) {
            hideToolbar();
        }
    });

    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('editable-field')) {
            activeElement = e.target;
            positionToolbar(activeElement);
        } else if (!toolbar.contains(e.target)) {
            hideToolbar();
        }
    });

    // Maintain position on scroll/resize
    window.addEventListener('resize', () => {
        if (activeElement && toolbar.style.display === 'flex') {
            positionToolbar(activeElement);
        }
    });

    // Toolbar actions
    toolbar.querySelectorAll('.toolbar-btn').forEach(btn => {
        btn.onmousedown = (e) => {
            e.preventDefault(); // Prevent focus loss
            if (!activeElement) return;

            const cmd = btn.dataset.cmd;
            if (cmd === 'bold' || cmd === 'italic' || cmd === 'underline') {
                document.execCommand(cmd, false, null);
            } else if (cmd === 'overline') {
                const sel = window.getSelection();
                if (sel.rangeCount > 0 && !sel.getRangeAt(0).collapsed) {
                    const range = sel.getRangeAt(0);
                    const span = document.createElement('span');
                    span.style.textDecoration = 'overline';
                    span.appendChild(range.extractContents());
                    range.insertNode(span);

                    // Trigger input event to sync
                    activeElement.dispatchEvent(new Event('input'));
                }
            } else if (cmd === 'math') {
                if (!activeElement.id) {
                    activeElement.id = 'editable-field-' + Date.now() + Math.random().toString(36).substr(2, 5);
                }
                activeElement._wysiwyg = activeElement;

                const fakeBtn = document.createElement('button');
                fakeBtn.className = 'math-toggle-btn';
                fakeBtn.setAttribute('data-target', activeElement.id);
                fakeBtn.style.display = 'none';
                document.body.appendChild(fakeBtn);
                fakeBtn.click();
                fakeBtn.remove();
            } else if (cmd === 'font-inc' || cmd === 'font-dec') {
                const currentSize = parseFloat(window.getComputedStyle(activeElement).fontSize);
                const newSize = cmd === 'font-inc' ? currentSize + 1 : currentSize - 1;
                activeElement.style.fontSize = newSize + 'px';
            }
        };
    });
}


function initWysiwyg(textarea) {
    if (!textarea || textarea._wysiwyg) return;

    // Hide original textarea
    textarea.style.display = 'none';

    // Check if there's an old preview div and remove it
    const parent = textarea.parentNode;
    const oldPreview = parent.querySelector('.rich-input-preview');
    if (oldPreview) oldPreview.remove();

    // Create WYSIWYG Editor Div
    const editor = document.createElement('div');
    editor.className = 'wysiwyg-editor';
    editor.contentEditable = true;
    editor.setAttribute('dir', 'auto');
    editor.style.minHeight = '50px';
    editor.style.border = '1px solid #9ca3af';
    editor.style.borderRadius = '6px';
    editor.style.padding = '10px';
    editor.style.background = '#fff';
    editor.style.fontSize = '1.2rem';
    editor.style.fontFamily = "'Inter', 'Jameel Noori Nastaleeq', sans-serif";
    editor.style.overflowY = 'auto';
    editor.style.whiteSpace = 'pre-wrap';
    editor.style.outline = 'none';

    // Focus style
    editor.addEventListener('focus', () => {
        editor.style.borderColor = '#2563eb';
        window.lastFocusedEditor = editor;
    });
    editor.addEventListener('blur', () => editor.style.borderColor = '#e4e4e7');

    // Insert Editor
    parent.insertBefore(editor, textarea); // Insert before to maintain label order
    textarea._wysiwyg = editor;
    editor.dataset.originalId = textarea.id;

    // Initial Content Parsing
    renderContentToEditor(editor, textarea.value);

    // Sync Logic (Editor -> Textarea)
    const syncToTextarea = () => {
        const traverse = (node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                return node.textContent;
            }
            // Handle Match Fields
            if (node.tagName === 'MATH-FIELD') {
                return '\\(' + node.value + '\\)';
            }
            // Handle explicit line breaks
            if (node.tagName === 'BR') {
                return '\n';
            }

            // Process children
            let childrenText = '';
            node.childNodes.forEach(child => {
                childrenText += traverse(child);
            });

            // If block element, prepend newline to separate from previous content
            if (node.tagName === 'DIV' || node.tagName === 'P') {
                return '\n' + childrenText;
            }

            // Preserve basic formatting
            if (node.tagName === 'B' || node.tagName === 'STRONG') return '<b>' + childrenText + '</b>';
            if (node.tagName === 'I' || node.tagName === 'EM') return '<i>' + childrenText + '</i>';
            if (node.tagName === 'U') return '<u>' + childrenText + '</u>';
            if (node.tagName === 'SPAN' && node.style.textDecoration.includes('overline')) {
                return '<span style="text-decoration:overline">' + childrenText + '</span>';
            }
            if (node.tagName === 'IMG') {
                return node.outerHTML;
            }

            return childrenText;
        };

        // For now, let's keep the simplified text traverse but notice that execCommand creates tags like <b>, <i> etc.
        // If we want persistence, we should probably save editor.innerHTML or a more robust text version.
        // But the user usually wants the text to be correctly exported to the paper generator.
        textarea.value = traverse(editor).trim();
    };

    editor.addEventListener('input', syncToTextarea);
    editor.addEventListener('blur', syncToTextarea);
}

function initGlobalToolbar() {
    const mathBtn = document.getElementById('toolbar-math-btn');
    const overlineBtn = document.getElementById('toolbar-overline-btn');
    const fontSelect = document.getElementById('toolbar-font-family');
    const sizeSelect = document.getElementById('toolbar-font-size');
    const formatBtns = document.querySelectorAll('.toolbar-format-btn');

    const exec = (cmd, val = null) => {
        if (!window.lastFocusedEditor) return;
        window.lastFocusedEditor.focus();
        document.execCommand(cmd, false, val);
        // Trigger sync
        const event = new Event('input');
        window.lastFocusedEditor.dispatchEvent(event);
    };

    if (mathBtn) {
        mathBtn.onclick = () => {
            if (!window.lastFocusedEditor) return;
            const targetId = window.lastFocusedEditor.dataset.originalId;
            // Fake a toggle btn click
            const fakeBtn = document.createElement('button');
            fakeBtn.className = 'math-toggle-btn';
            fakeBtn.setAttribute('data-target', targetId);
            document.body.appendChild(fakeBtn); // Temporary
            fakeBtn.click();
            fakeBtn.remove();
        };
    }

    if (overlineBtn) {
        overlineBtn.onclick = () => {
            if (!window.lastFocusedEditor) return;
            window.lastFocusedEditor.focus();
            const sel = window.getSelection();
            if (sel.rangeCount > 0) {
                const range = sel.getRangeAt(0);
                if (!range.collapsed) {
                    const span = document.createElement('span');
                    span.style.textDecoration = 'overline';
                    span.appendChild(range.extractContents());
                    range.insertNode(span);
                }
            }
            const event = new Event('input');
            window.lastFocusedEditor.dispatchEvent(event);
        };
    }

    if (fontSelect) {
        fontSelect.onchange = () => {
            exec('fontName', fontSelect.value);
        };
    }
    if (sizeSelect) {
        sizeSelect.onchange = () => {
            exec('fontSize', sizeSelect.value);
        };
    }

    formatBtns.forEach(btn => {
        btn.onclick = () => exec(btn.dataset.command);
    });

    const imageBtn = document.getElementById('toolbar-image-btn');
    const imageInput = document.getElementById('toolbar-image-input');

    if (imageBtn && imageInput) {
        imageBtn.onclick = () => imageInput.click();

        imageInput.onchange = (e) => {
            let editor = window.lastFocusedEditor;
            if (!editor) {
                const defaultInput = document.getElementById('modal-q-text-combined');
                if (defaultInput && defaultInput._wysiwyg) {
                    editor = defaultInput._wysiwyg;
                }
            }
            if (!editor) return;

            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const dataUrl = event.target.result;
                    const img = document.createElement('img');
                    img.src = dataUrl;
                    img.style.maxWidth = '250px';
                    img.style.height = 'auto';
                    img.style.display = 'block';
                    img.style.margin = '10px auto';

                    editor.focus();

                    // Try to insert at cursor if possible, otherwise append
                    const sel = window.getSelection();
                    if (sel.rangeCount > 0 && editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
                        const range = sel.getRangeAt(0);
                        range.deleteContents();
                        range.insertNode(img);
                        // Move cursor after
                        range.setStartAfter(img);
                        range.collapse(true);
                        sel.removeAllRanges();
                        sel.addRange(range);
                    } else {
                        editor.appendChild(img);
                    }

                    // Trigger sync
                    editor.dispatchEvent(new Event('input'));

                    // Reset input
                    imageInput.value = '';
                };
                reader.readAsDataURL(file);
            }
        };
    }
}

// Helper: Parse string with \(...\) into Text + MathFields
function renderContentToEditor(editor, text) {
    editor.innerHTML = '';
    if (!text) return;

    // Split by \( ... \)
    const parts = text.split(/\\\((.*?)\\\)/g);

    parts.forEach((part, index) => {
        if (index % 2 === 0) {
            if (part) {
                // Use a proper parser for HTML parts
                const doc = new DOMParser().parseFromString(part, 'text/html');
                const nodes = doc.body.childNodes;
                Array.from(nodes).forEach(node => {
                    editor.appendChild(node.cloneNode(true));
                });
            }
        } else {
            try {
                if (window.MathfieldElement || customElements.get('math-field')) {
                    const mf = new (window.MathfieldElement || customElements.get('math-field'))();
                    mf.value = part;
                    mf.style.display = 'inline-block';
                    mf.style.minWidth = '20px';
                    mf.style.margin = '0 4px';
                    mf.style.verticalAlign = 'middle';
                    editor.appendChild(mf);
                } else {
                    const span = document.createElement('span');
                    span.innerHTML = '\\(' + part + '\\)';
                    editor.appendChild(span);
                }
            } catch (e) {
                const textNode = document.createTextNode('\\(' + part + '\\)');
                editor.appendChild(textNode);
            }
        }
    });
}

function refreshDynamicOptions(typeId) {
    const container = document.getElementById('dynamic-options-list');
    const header = document.getElementById('dynamic-options-header');
    if (!container) return;

    container.innerHTML = '';
    const types = Storage.getQuestionTypes();
    const currentType = types.find(t => t.id === typeId);

    if (!currentType || currentType.options === 0) {
        header.style.display = 'none';
        return;
    }

    header.style.display = 'flex';
    for (let i = 0; i < currentType.options; i++) {
        const label = String.fromCharCode(65 + i); // A, B, C...
        const id = `dynamic-opt-${i}`;

        const div = document.createElement('div');
        div.style.display = 'flex';
        div.style.gap = '8px';
        div.style.alignItems = 'start';

        div.innerHTML = `
            <span style="width: 20px; font-weight: bold; margin-top: 8px; font-size: 1rem;">${label}</span>
            <div style="flex: 1; position: relative;">
                <textarea id="${id}" data-opt-idx="${i}" placeholder="Option ${label}" dir="auto" rows="1" 
                    style="width: 100%; padding: 8px; font-family: 'Inter', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu'; font-size: 1.2rem; resize: vertical; line-height: 1.5;"></textarea>
            </div>
        `;
        container.appendChild(div);

        // Initialize Rich Text and Math for this new textarea
        const textarea = document.getElementById(id);
        initWysiwyg(textarea);
    }
}

// MathJax Helper
function renderMath(element) {
    if (window.MathJax) {
        if (MathJax.typesetPromise) {
            MathJax.typesetPromise([element]).catch((err) => console.log('MathJax Error:', err));
        } else {
            // Fallback or initialization wait
            setTimeout(() => {
                if (MathJax.typesetPromise) MathJax.typesetPromise([element]);
            }, 100);
        }
    }
}

// --- Storage Helper ---
const currentUsername = (function () {
    const data = localStorage.getItem('educonnect_session');
    return data ? JSON.parse(data).username : 'admin';
})();

const STORAGE_KEYS = {
    SCHOOL_INFO: `paper_creator_school_info_global`,
    ADMIN_INFO: `paper_creator_admin_info_global`,
    SUBJECTS: `paper_creator_subjects_global`,
    CLASSES: `paper_creator_classes_global`,
    QUESTIONS: `paper_creator_questions_global`,
    QUESTION_TYPES: `paper_creator_question_types_global`,
    CLASS_CONFIGS: `paper_creator_class_configs_global`,
    SUBJECT_CODES: `paper_creator_subject_codes_global`,
    PAPER_TIMES: `paper_creator_paper_times_global`,
    USERS: `paper_creator_users_global`
};

// --- Data Migration for Sharing ---
(function () {
    const keysToMigrate = [
        'SUBJECTS', 'CLASSES', 'QUESTIONS', 'QUESTION_TYPES', 'CLASS_CONFIGS',
        'SUBJECT_CODES', 'PAPER_TIMES'
    ];

    keysToMigrate.forEach(key => {
        const globalKey = STORAGE_KEYS[key];
        const adminKey = globalKey.replace('_global', '_admin');

        if (!localStorage.getItem(globalKey) && localStorage.getItem(adminKey)) {
            console.log(`[Migration] Copying ${key} from admin to global...`);
            localStorage.setItem(globalKey, localStorage.getItem(adminKey));
        }
    });
})();

const Storage = {
    getUsers: () => {
        const data = localStorage.getItem(STORAGE_KEYS.USERS);
        return data ? JSON.parse(data) : [];
    },
    saveUsers: (users) => {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    },
    addUser: (user) => {
        const users = Storage.getUsers();
        user.id = Date.now().toString();
        users.push(user);
        Storage.saveUsers(users);
    },
    deleteUser: (id) => {
        const users = Storage.getUsers().filter(u => u.id !== id);
        Storage.saveUsers(users);
    },
    getSchoolInfo: () => {
        const data = localStorage.getItem(STORAGE_KEYS.SCHOOL_INFO);
        return data ? JSON.parse(data) : { name: '' };
    },
    saveSchoolInfo: (info) => {
        localStorage.setItem(STORAGE_KEYS.SCHOOL_INFO, JSON.stringify(info));
    },
    getAdminInfo: () => {
        const data = localStorage.getItem(STORAGE_KEYS.ADMIN_INFO);
        return data ? JSON.parse(data) : { name: '' };
    },
    saveAdminInfo: (info) => {
        localStorage.setItem(STORAGE_KEYS.ADMIN_INFO, JSON.stringify(info));
    },
    savePaperId: (id) => {
        localStorage.setItem(STORAGE_KEYS.SUBJECT_CODES, id); // Fallback or legacy
    },
    getSubjectCodes: () => {
        const data = localStorage.getItem(STORAGE_KEYS.SUBJECT_CODES);
        return data ? JSON.parse(data) : {};
    },
    saveSubjectCodes: (codes) => {
        localStorage.setItem(STORAGE_KEYS.SUBJECT_CODES, JSON.stringify(codes));
    },
    getSubjects: () => {
        const data = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
        const parsed = data ? JSON.parse(data) : [];
        // Migration: convert strings to objects if needed
        return parsed.map(s => typeof s === 'string' ? { name: s, allowedTypes: ['mcq', 'short', 'long'] } : s);
    },
    saveSubjects: (subjects) => {
        localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
    },
    addSubject: (name) => {
        const subjects = Storage.getSubjects();
        if (!subjects.find(s => s.name === name)) {
            subjects.push({ name, allowedTypes: ['mcq', 'short', 'long'] });
            Storage.saveSubjects(subjects);
            return true;
        }
        return false;
    },
    deleteSubject: (name) => {
        const subjects = Storage.getSubjects().filter(s => s.name !== name);
        Storage.saveSubjects(subjects);
        // Cleanup configs
        const configs = Storage.getClassConfigs();
        Object.keys(configs).forEach(cls => {
            if (configs[cls][name]) delete configs[cls][name];
        });
        Storage.saveClassConfigs(configs);

        // Cleanup codes
        const codes = Storage.getSubjectCodes();
        if (codes[name]) {
            delete codes[name];
            Storage.saveSubjectCodes(codes);
        }
    },
    updateSubjectTypes: (subjectName, allowedTypeIds) => {
        const subjects = Storage.getSubjects();
        const sub = subjects.find(s => s.name === subjectName);
        if (sub) {
            sub.allowedTypes = allowedTypeIds;
            Storage.saveSubjects(subjects);
        }
    },
    renameSubject: (oldName, newName) => {
        const subjects = Storage.getSubjects();
        const sub = subjects.find(s => s.name === oldName);
        if (sub) {
            sub.name = newName;
            Storage.saveSubjects(subjects);
            // Update configs
            const configs = Storage.getClassConfigs();
            Object.keys(configs).forEach(cls => {
                if (configs[cls][oldName]) {
                    configs[cls][newName] = configs[cls][oldName];
                    delete configs[cls][oldName];
                }
            });
            Storage.saveClassConfigs(configs);

            // Update codes
            const codes = Storage.getSubjectCodes();
            if (codes[oldName]) {
                codes[newName] = codes[oldName];
                delete codes[oldName];
                Storage.saveSubjectCodes(codes);
            }
            // Update all questions with this subject
            const questions = Storage.getQuestions();
            questions.forEach(q => {
                if (q.subject === oldName) q.subject = newName;
            });
            Storage.saveAllQuestions(questions);
            return true;
        }
        return false;
    },
    getClasses: () => {
        const data = localStorage.getItem(STORAGE_KEYS.CLASSES);
        return data ? JSON.parse(data) : [];
    },
    saveClasses: (classes) => {
        localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
    },
    addClass: (className) => {
        const classes = Storage.getClasses();
        if (!classes.includes(className)) {
            classes.push(className);
            Storage.saveClasses(classes);
            return true;
        }
        return false;
    },
    getQuestions: () => {
        const data = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
        return data ? JSON.parse(data) : [];
    },
    saveQuestion: (question) => {
        let questions = Storage.getQuestions();
        if (question.id) {
            // Update existing
            const index = questions.findIndex(q => q.id === question.id);
            if (index !== -1) {
                questions[index] = question;
            } else {
                questions.push(question); // Fallback
            }
        } else {
            // Create new
            question.id = Date.now().toString();
            questions.push(question);
        }
        localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
    },
    deleteQuestion: (id) => {
        let questions = Storage.getQuestions();
        questions = questions.filter(q => q.id !== id);
        localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
    },
    saveAllQuestions: (questions) => {
        localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
    },
    getQuestionTypes: () => {
        const data = localStorage.getItem(STORAGE_KEYS.QUESTION_TYPES);
        let types = data ? JSON.parse(data) : [];
        if (types.length === 0) {
            // Default Types
            types = [
                { id: 'mcq', name: 'Multiple Choice (MCQ)', options: 4, category: 'objective' },
                { id: 'short', name: 'Short Question', options: 0, category: 'subjective' },
                { id: 'long', name: 'Long Question', options: 0, category: 'subjective' }
            ];
            Storage.saveQuestionTypes(types);
        }
        return types;
    },
    saveQuestionTypes: (types) => {
        localStorage.setItem(STORAGE_KEYS.QUESTION_TYPES, JSON.stringify(types));
    },
    addQuestionType: (name, options, category) => {
        const types = Storage.getQuestionTypes();
        const id = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
        if (!types.find(t => t.id === id)) {
            types.push({ id, name, options: parseInt(options) || 0, category: category || 'subjective' });
            Storage.saveQuestionTypes(types);
            return true;
        }
        return false;
    },
    deleteQuestionType: (id) => {
        let types = Storage.getQuestionTypes().filter(t => t.id !== id);
        Storage.saveQuestionTypes(types);

        // Cleanup Subject Associations
        const subjects = Storage.getSubjects();
        subjects.forEach(s => {
            s.allowedTypes = s.allowedTypes.filter(tid => tid !== id);
        });
        Storage.saveSubjects(subjects);
    },
    updateQuestionType: (id, name, options, category) => {
        const types = Storage.getQuestionTypes();
        const type = types.find(t => t.id === id);
        if (type) {
            type.name = name;
            type.options = parseInt(options) || 0;
            type.category = category || 'subjective';
            Storage.saveQuestionTypes(types);
            return true;
        }
        return false;
    },
    getClassConfigs: () => {
        const data = localStorage.getItem(STORAGE_KEYS.CLASS_CONFIGS);
        return data ? JSON.parse(data) : {};
    },
    saveClassConfigs: (configs) => {
        localStorage.setItem(STORAGE_KEYS.CLASS_CONFIGS, JSON.stringify(configs));
    },
    saveScratchDraft: (draft) => {
        const drafts = Storage.getScratchDrafts();
        // Check if updating existing
        const idx = drafts.findIndex(d => d.id === draft.id);
        if (idx !== -1) {
            drafts[idx] = draft;
        } else {
            drafts.push(draft);
        }
        localStorage.setItem('paper_creator_scratch_drafts_list', JSON.stringify(drafts));
    },
    getScratchDrafts: () => {
        const data = localStorage.getItem('paper_creator_scratch_drafts_list');
        return data ? JSON.parse(data) : [];
    },
    deleteScratchDraft: (id) => {
        const drafts = Storage.getScratchDrafts().filter(d => d.id !== id);
        localStorage.setItem('paper_creator_scratch_drafts_list', JSON.stringify(drafts));
    },
    getPaperTimes: () => {
        const data = localStorage.getItem(STORAGE_KEYS.PAPER_TIMES);
        return data ? JSON.parse(data) : {};
    },
    savePaperTimes: (times) => {
        localStorage.setItem(STORAGE_KEYS.PAPER_TIMES, JSON.stringify(times));
    }
};

// --- Tab Navigation ---
function setupTabNavigation() {
    const navItems = document.querySelectorAll('.sidebar .nav-item');
    const tabContents = document.querySelectorAll('.tab-content');

    console.log(`[Tab Navigation] Found ${navItems.length} nav items and ${tabContents.length} contents.`);

    navItems.forEach((item, index) => {
        item.addEventListener('click', (e) => {
            const targetId = item.getAttribute('data-tab');
            console.log(`[Tab Navigation] Clicked index ${index}, target: ${targetId}`);

            if (!targetId) return;

            // 1. Highlight Button
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // 2. Toggle Sections
            let matchFound = false;
            tabContents.forEach(content => {
                if (content.id === targetId) {
                    content.style.display = 'block';
                    content.classList.add('active');
                    matchFound = true;
                } else {
                    content.style.display = 'none';
                    content.classList.remove('active');
                }
            });

            if (!matchFound) {
                console.error(`[Tab Navigation] Critical Error: No element found with ID "${targetId}"`);
            }

            // 3. Refresh Specific Tab Content
            try {
                if (targetId === 'paper-tab') {
                    renderPaperModeSelection();
                } else if (targetId === 'question-bank-tab') {
                    renderClassBoxes();
                } else if (targetId === 'settings-tab') {
                    loadSettings();
                } else if (targetId === 'user-management-tab') {
                    loadUserList();
                }
            } catch (err) {
                console.error(`[Tab Navigation] Error refreshing content for ${targetId}:`, err);
            }
        });
    });
}

// --- Settings Module ---
function initSettings() {
    loadSettings();
    setupSettingsListeners();
}

function loadSettings() {
    const schoolInfo = Storage.getSchoolInfo();
    const adminInfo = Storage.getAdminInfo();

    const nameInput = document.getElementById('school-name-input');
    const addressInput = document.getElementById('school-address-input');
    const contactInput = document.getElementById('school-contact-input');

    if (nameInput) nameInput.value = schoolInfo.name || '';
    if (addressInput) addressInput.value = schoolInfo.address || '';
    if (contactInput) contactInput.value = schoolInfo.contact || '';

    // Load Monogram
    const monogramPreview = document.getElementById('monogram-preview');
    const monogramPlaceholder = document.getElementById('monogram-placeholder');
    if (schoolInfo.monogram) {
        if (monogramPreview) {
            monogramPreview.src = schoolInfo.monogram;
            monogramPreview.style.display = 'block';
        }
        if (monogramPlaceholder) monogramPlaceholder.style.display = 'none';
    }

    renderSubjects();
    renderClasses();
    renderQuestionTypes();
    renderPaperTimes();
    renderUsers();
}

function renderSubjectCodes() {
    const list = document.getElementById('subject-codes-list');
    if (!list) return;

    const subjects = Storage.getSubjects();
    const codes = Storage.getSubjectCodes();

    list.innerHTML = '';

    if (subjects.length === 0) {
        list.innerHTML = '<li class="list-group-item text-muted">No subjects added. Add subjects first in "Manage Subjects".</li>';
        return;
    }

    subjects.forEach(sub => {
        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        li.style.padding = '12px 20px';
        li.style.background = '#fff';
        li.style.border = '1px solid #e2e8f0';
        li.style.borderRadius = '10px';
        li.style.marginBottom = '8px';
        li.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';

        const nameSpan = document.createElement('span');
        nameSpan.style.fontWeight = '600';
        nameSpan.style.fontSize = '1.05rem';
        nameSpan.style.color = '#1e293b';
        nameSpan.textContent = `${sub.name}`;

        const entryWrapper = document.createElement('div');
        entryWrapper.style.display = 'flex';
        entryWrapper.style.alignItems = 'center';
        entryWrapper.style.gap = '15px';

        const separator = document.createElement('span');
        separator.textContent = '=';
        separator.style.color = '#94a3b8';
        separator.style.fontWeight = 'bold';

        const codeInput = document.createElement('input');
        codeInput.type = 'text';
        codeInput.maxLength = 4;
        codeInput.placeholder = '0000';
        codeInput.style.width = '70px';
        codeInput.style.textAlign = 'center';
        codeInput.style.padding = '6px';
        codeInput.style.border = '2px solid #e2e8f0';
        codeInput.style.borderRadius = '6px';
        codeInput.style.fontWeight = 'bold';
        codeInput.style.fontSize = '1rem';
        codeInput.style.color = '#2563eb';
        codeInput.value = codes[sub.name] || '';

        // Add digit-only validation
        codeInput.oninput = (e) => {
            e.target.value = e.target.value.replace(/\D/g, '');
            e.target.style.borderColor = e.target.value.length === 4 ? '#10b981' : '#e2e8f0';
        };

        const saveBtn = document.createElement('button');
        saveBtn.className = 'btn-primary';
        saveBtn.style.padding = '6px 12px';
        saveBtn.style.fontSize = '0.85rem';
        saveBtn.style.borderRadius = '6px';
        saveBtn.textContent = 'Save';
        saveBtn.onclick = () => {
            const val = codeInput.value.trim();
            if (val.length > 0 && val.length < 4) {
                alert('Paper code must be exactly 4 digits.');
                return;
            }
            const currentCodes = Storage.getSubjectCodes();
            currentCodes[sub.name] = val;
            Storage.saveSubjectCodes(currentCodes);

            // Visual feedback
            saveBtn.textContent = '✓ Saved';
            saveBtn.style.background = '#10b981';
            setTimeout(() => {
                saveBtn.textContent = 'Save';
                saveBtn.style.background = '';
            }, 2000);
        };

        entryWrapper.appendChild(separator);
        entryWrapper.appendChild(codeInput);
        entryWrapper.appendChild(saveBtn);

        li.appendChild(nameSpan);
        li.appendChild(entryWrapper);
        list.appendChild(li);
    });
}

function renderPaperTimes() {
    const list = document.getElementById('paper-times-list');
    if (!list) return;

    const times = Storage.getPaperTimes();
    list.innerHTML = '';

    const keys = Object.keys(times);
    if (keys.length === 0) {
        list.innerHTML = '<li class="list-group-item text-muted">No specific times set. Defualt is 3 Hours.</li>';
        return;
    }

    keys.forEach(key => {
        const [cls, sub, type] = key.split('_');
        const timeVal = times[key];

        const li = document.createElement('li');
        li.className = 'list-group-item';
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        li.style.padding = '10px 15px';
        li.style.background = '#fff';
        li.style.border = '1px solid #e2e8f0';
        li.style.borderRadius = '8px';
        li.style.marginBottom = '6px';

        li.innerHTML = `
            <div>
                <span style="font-weight:600; color:#1e293b;">${cls} - ${sub} (${type}):</span>
                <span style="margin-left:10px; color:#2563eb; font-weight:700;">${timeVal}</span>
            </div>
        `;

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.style.background = 'none';
        delBtn.style.border = 'none';
        delBtn.style.cursor = 'pointer';
        delBtn.onclick = () => {
            const current = Storage.getPaperTimes();
            delete current[key];
            Storage.savePaperTimes(current);
            renderPaperTimes();
        };

        li.appendChild(delBtn);
        list.appendChild(li);
    });
}

function renderSubjects() {
    const subjects = Storage.getSubjects();
    const qTypes = Storage.getQuestionTypes();
    const list = document.getElementById('subjects-list');
    if (!list) return;

    list.innerHTML = '';
    subjects.forEach(sub => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.flexDirection = 'column';
        li.style.alignItems = 'stretch';
        li.style.gap = '5px';
        li.style.padding = '10px';

        const topRow = document.createElement('div');
        topRow.style.display = 'flex';
        topRow.style.justifyContent = 'space-between';
        topRow.style.alignItems = 'center';
        topRow.innerHTML = `<strong style="font-size: 1.1rem;">${sub.name}</strong>`;

        const subActions = document.createElement('div');
        subActions.style.display = 'flex';
        subActions.style.gap = '10px';

        const editBtn = document.createElement('button');
        editBtn.textContent = '✏️';
        editBtn.style.background = 'none';
        editBtn.style.border = 'none';
        editBtn.style.cursor = 'pointer';
        editBtn.onclick = () => {
            const input = document.getElementById('new-subject-input');
            const addBtn = document.getElementById('add-subject-btn');
            const cancelBtn = document.getElementById('cancel-subject-btn');
            input.value = sub.name;
            addBtn.textContent = 'Update Subject';
            addBtn.dataset.editName = sub.name;
            if (cancelBtn) cancelBtn.style.display = 'block';
            input.focus();
        };

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.style.background = 'none';
        delBtn.style.border = 'none';
        delBtn.style.cursor = 'pointer';
        delBtn.onclick = () => {
            if (confirm(`Delete subject "${sub.name}"?`)) {
                Storage.deleteSubject(sub.name);
                renderSubjects();
            }
        };

        subActions.appendChild(editBtn);
        subActions.appendChild(delBtn);
        topRow.appendChild(subActions);

        li.appendChild(topRow);
        list.appendChild(li);
    });
    updateDropdowns(); // Update dropdowns whenever list changes
    renderSubjectCodes(); // Keep paper codes list in sync
}

function renderClasses() {
    const classes = Storage.getClasses();
    const subjects = Storage.getSubjects();
    const qTypes = Storage.getQuestionTypes();
    const configs = Storage.getClassConfigs();
    const list = document.getElementById('classes-list');
    if (!list) return;

    list.innerHTML = '';
    classes.forEach(cls => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.flexDirection = 'column';
        li.style.alignItems = 'stretch';
        li.style.borderBottom = '1px solid #eee';
        li.style.paddingBottom = '15px';
        li.style.marginBottom = '15px';

        const topRow = document.createElement('div');
        topRow.style.display = 'flex';
        topRow.style.justifyContent = 'space-between';
        topRow.style.alignItems = 'center';
        topRow.innerHTML = `<strong style="font-size: 1.1rem; color: #333;">${cls}</strong>`;

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.style.background = 'none';
        delBtn.style.border = 'none';
        delBtn.style.cursor = 'pointer';
        delBtn.onclick = () => {
            if (confirm(`Delete class "${cls}"?`)) {
                let currentClasses = Storage.getClasses().filter(c => c !== cls);
                Storage.saveClasses(currentClasses);
                // Also cleanup configs
                const currentConfigs = Storage.getClassConfigs();
                delete currentConfigs[cls];
                Storage.saveClassConfigs(currentConfigs);
                renderClasses();
            }
        };
        topRow.appendChild(delBtn);
        li.appendChild(topRow);

        const subContainer = document.createElement('div');
        subContainer.style.marginLeft = '15px';
        subContainer.style.marginTop = '10px';
        subContainer.style.display = 'flex';
        subContainer.style.flexDirection = 'column';
        subContainer.style.gap = '8px';

        const subTitle = document.createElement('div');
        subTitle.style.fontSize = '0.85rem';
        subTitle.style.color = '#666';
        subTitle.style.marginBottom = '5px';
        subTitle.textContent = "Assigned Subjects & Question Types:";
        subContainer.appendChild(subTitle);

        subjects.forEach(sub => {
            const subRow = document.createElement('div');
            subRow.style.background = '#f9fafb';
            subRow.style.border = '1px solid #e5e7eb';
            subRow.style.borderRadius = '6px';
            subRow.style.padding = '8px 12px';

            const subLabel = document.createElement('label');
            subLabel.style.display = 'flex';
            subLabel.style.alignItems = 'center';
            subLabel.style.gap = '8px';
            subLabel.style.fontWeight = '500';
            subLabel.style.cursor = 'pointer';

            const subCheck = document.createElement('input');
            subCheck.type = 'checkbox';
            subCheck.checked = !!(configs[cls] && configs[cls][sub.name]);

            subLabel.appendChild(subCheck);
            subLabel.appendChild(document.createTextNode(sub.name));
            subRow.appendChild(subLabel);

            const typeConfig = document.createElement('div');
            typeConfig.style.display = subCheck.checked ? 'flex' : 'none';
            typeConfig.style.flexWrap = 'wrap';
            typeConfig.style.gap = '12px';
            typeConfig.style.marginLeft = '24px';
            typeConfig.style.marginTop = '8px';
            typeConfig.style.padding = '8px';
            typeConfig.style.borderTop = '1px dashed #d1d5db';
            typeConfig.style.fontSize = '0.85rem';

            qTypes.forEach(qt => {
                const qtLabel = document.createElement('label');
                qtLabel.style.display = 'flex';
                qtLabel.style.alignItems = 'center';
                qtLabel.style.gap = '4px';
                qtLabel.style.cursor = 'pointer';

                const qtCheck = document.createElement('input');
                qtCheck.type = 'checkbox';
                qtCheck.value = qt.id;
                if (configs[cls] && configs[cls][sub.name]) {
                    qtCheck.checked = configs[cls][sub.name].includes(qt.id);
                }

                qtCheck.onchange = () => {
                    const currentConfigs = Storage.getClassConfigs();
                    if (!currentConfigs[cls]) currentConfigs[cls] = {};
                    const selectedTypes = Array.from(typeConfig.querySelectorAll('input:checked')).map(i => i.value);
                    currentConfigs[cls][sub.name] = selectedTypes;
                    Storage.saveClassConfigs(currentConfigs);
                    updateDropdowns();
                };

                qtLabel.appendChild(qtCheck);
                qtLabel.appendChild(document.createTextNode(qt.name));
                typeConfig.appendChild(qtLabel);
            });

            subCheck.onchange = () => {
                typeConfig.style.display = subCheck.checked ? 'flex' : 'none';
                const currentConfigs = Storage.getClassConfigs();
                if (subCheck.checked) {
                    if (!currentConfigs[cls]) currentConfigs[cls] = {};
                    // If first time enabling, default to standard types if they exist
                    if (!currentConfigs[cls][sub.name]) {
                        currentConfigs[cls][sub.name] = ['mcq', 'short', 'long'].filter(id => qTypes.find(t => t.id === id));
                        // Refresh UI checks
                        Array.from(typeConfig.querySelectorAll('input')).forEach(i => {
                            if (currentConfigs[cls][sub.name].includes(i.value)) i.checked = true;
                        });
                    }
                } else {
                    if (currentConfigs[cls]) delete currentConfigs[cls][sub.name];
                }
                Storage.saveClassConfigs(currentConfigs);
                updateDropdowns();
            };

            subRow.appendChild(typeConfig);
            subContainer.appendChild(subRow);
        });

        li.appendChild(subContainer);
        list.appendChild(li);
    });
    updateDropdowns(); // Update dropdowns whenever list changes
}

function renderQuestionTypes() {
    const types = Storage.getQuestionTypes();
    const list = document.getElementById('qtypes-list');
    if (!list) return;

    list.innerHTML = '';
    types.forEach(t => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';

        const info = document.createElement('span');
        info.innerHTML = `<strong>${t.name}</strong> (${t.options} Options) <span style="font-size: 0.75rem; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; margin-left: 8px; text-transform: uppercase;">${t.category || 'subjective'}</span>`;

        li.appendChild(info);

        const actions = document.createElement('div');
        actions.style.display = 'flex';
        actions.style.gap = '10px';
        actions.style.alignItems = 'center';

        const editBtn = document.createElement('button');
        editBtn.textContent = '✏️';
        editBtn.style.background = 'none';
        editBtn.style.border = 'none';
        editBtn.style.cursor = 'pointer';
        editBtn.onclick = () => {
            const nameInput = document.getElementById('new-qtype-name');
            const optInput = document.getElementById('new-qtype-options');
            const categorySelect = document.getElementById('new-qtype-category');
            const addBtn = document.getElementById('add-qtype-btn');
            const cancelBtn = document.getElementById('cancel-qtype-edit');
            nameInput.value = t.name;
            optInput.value = t.options;
            if (categorySelect) categorySelect.value = t.category || 'subjective';
            addBtn.textContent = 'Update Type';
            addBtn.dataset.editId = t.id;
            if (cancelBtn) cancelBtn.style.display = 'block';
            nameInput.focus();
        };
        actions.appendChild(editBtn);

        const delBtn = document.createElement('button');
        delBtn.textContent = '×';
        delBtn.style.background = 'none';
        delBtn.style.border = 'none';
        delBtn.style.color = '#ef4444';
        delBtn.style.fontSize = '1.2rem';
        delBtn.style.cursor = 'pointer';
        delBtn.onclick = () => {
            if (confirm(`Delete question type "${t.name}"?`)) {
                Storage.deleteQuestionType(t.id);
                renderQuestionTypes();
            }
        };

        if (!['mcq', 'short', 'long'].includes(t.id)) {
            actions.appendChild(delBtn);
        }
        li.appendChild(actions);
        list.appendChild(li);
    });
    updateDropdowns();
}

function renderUsers() {
    const users = Storage.getUsers();
    const mainList = document.getElementById('main-admin-list');
    const subList = document.getElementById('sub-admin-list');
    const clientList = document.getElementById('client-list');

    if (!mainList || !subList || !clientList) return;

    // Clear lists
    mainList.innerHTML = '';
    subList.innerHTML = '';
    clientList.innerHTML = '';

    const createCard = (user) => {
        const card = document.createElement('div');
        card.style.background = '#fff';
        card.style.border = '1px solid #e2e8f0';
        card.style.borderRadius = '10px';
        card.style.padding = '15px';
        card.style.marginBottom = '12px';
        card.style.display = 'flex';
        card.style.justifyContent = 'space-between';
        card.style.alignItems = 'center';
        card.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';

        const permsHtml = user.permissions.map(p => {
            const label = p.replace('_', ' ').toUpperCase();
            return `<span style="background: #f1f5f9; color: #475569; font-size: 0.75rem; padding: 2px 8px; border-radius: 99px; margin-right: 5px;">${label}</span>`;
        }).join('');

        card.innerHTML = `
            <div style="flex: 1;">
                <div style="font-weight: 700; color: #1e293b; font-size: 1.05rem;">${user.name}</div>
                <div style="font-size: 0.85rem; color: #64748b; margin-top: 2px;">
                    <span>📧 ${user.email}</span> | <span>📞 ${user.contact}</span>
                </div>
                <div style="margin-top: 8px;">${permsHtml}</div>
            </div>
            <div style="flex: 1; text-align: center; border-left: 1px solid #f1f5f9; border-right: 1px solid #f1f5f9; padding: 0 20px;">
                <div style="font-size: 0.8rem; color: #94a3b8; text-transform: uppercase; font-weight: 700;">Credentials</div>
                <div style="font-family: monospace; font-size: 0.95rem; margin-top: 5px;">
                    <span style="color: #2563eb; font-weight: bold;">User:</span> ${user.username} <br>
                    <span style="color: #2563eb; font-weight: bold;">Password:</span> ${user.password}
                </div>
            </div>
            <div style="width: 50px; text-align: right;">
                <button class="delete-user-btn" data-id="${user.id}" style="background: none; border: none; cursor: pointer; font-size: 1.2rem; color: #ef4444;" title="Delete User">🗑️</button>
            </div>
        `;

        card.querySelector('.delete-user-btn').onclick = () => {
            if (confirm(`Are you sure you want to delete ${user.name}?`)) {
                Storage.deleteUser(user.id);
                renderUsers();
            }
        };

        return card;
    };

    users.forEach(user => {
        const card = createCard(user);
        if (user.role === 'main_admin') mainList.appendChild(card);
        else if (user.role === 'sub_admin') subList.appendChild(card);
        else if (user.role === 'client') clientList.appendChild(card);
    });

    // Empty state messages
    if (mainList.children.length === 0) mainList.innerHTML = '<p style="color: #94a3b8; font-style: italic;">No main admins added.</p>';
    if (subList.children.length === 0) subList.innerHTML = '<p style="color: #94a3b8; font-style: italic;">No sub admins added.</p>';
    if (clientList.children.length === 0) clientList.innerHTML = '<p style="color: #94a3b8; font-style: italic;">No clients added.</p>';
}

function updateDropdowns() {
    const subjects = Storage.getSubjects();
    const classes = Storage.getClasses();
    const configs = Storage.getClassConfigs();

    const classSelects = ['modal-q-class', 'filter-class', 'paper-class-select', 'time-class-sel'];
    classSelects.forEach(id => {
        const select = document.getElementById(id);
        if (select) {
            const currentVal = select.value;
            select.innerHTML = '<option value="">Select Class</option>';
            classes.forEach(cls => {
                const opt = document.createElement('option');
                opt.value = cls;
                opt.textContent = cls;
                select.appendChild(opt);
            });
            if (classes.includes(currentVal)) select.value = currentVal;
        }
    });

    // Special handling for Modal Subject Dropdown (filter by Class)
    const modalClassSelect = document.getElementById('modal-q-class');
    const modalSubSelect = document.getElementById('modal-q-subject');
    if (modalSubSelect) {
        const currentSub = modalSubSelect.value;
        const selectedClass = modalClassSelect ? modalClassSelect.value : '';

        modalSubSelect.innerHTML = '<option value="">Select Subject</option>';

        // Filter subjects based on configs if a class is selected
        let filteredSubjects = subjects;
        if (selectedClass && configs[selectedClass]) {
            const assignedSubNames = Object.keys(configs[selectedClass]);
            filteredSubjects = subjects.filter(s => assignedSubNames.includes(s.name));
        }

        filteredSubjects.forEach(sub => {
            const opt = document.createElement('option');
            opt.value = sub.name;
            opt.textContent = sub.name;
            modalSubSelect.appendChild(opt);
        });
        if (filteredSubjects.find(s => s.name === currentSub)) modalSubSelect.value = currentSub;
    }

    // Other subject dropdowns (non-modal) stay global
    ['filter-subject', 'paper-subject-select', 'time-sub-sel'].forEach(id => {
        const select = document.getElementById(id);
        if (select) {
            const currentVal = select.value;
            select.innerHTML = '<option value="">Select Subject</option>';
            subjects.forEach(sub => {
                const opt = document.createElement('option');
                opt.value = sub.name;
                opt.textContent = sub.name;
                select.appendChild(opt);
            });
            if (subjects.find(s => s.name === currentVal)) select.value = currentVal;
        }
    });

    // Update Question Types based on modal class + subject
    const qTypeSelect = document.getElementById('modal-q-type');
    // modalClassSelect and modalSubSelect are already defined above
    if (qTypeSelect && modalSubSelect && modalClassSelect) {
        const currentVal = qTypeSelect.value;
        const className = modalClassSelect.value;
        const subName = modalSubSelect.value;
        const allTypes = Storage.getQuestionTypes();
        const configs = Storage.getClassConfigs();

        let allowedTypes = allTypes;
        if (className && subName && configs[className] && configs[className][subName]) {
            const allowedIds = configs[className][subName];
            allowedTypes = allTypes.filter(t => allowedIds.includes(t.id));
        }

        qTypeSelect.innerHTML = '';
        allowedTypes.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.id;
            opt.textContent = t.name;
            qTypeSelect.appendChild(opt);
        });
        if (allowedTypes.find(t => t.id === currentVal)) qTypeSelect.value = currentVal;
    }
}

function setupSettingsListeners() {
    // Settings Sub-Navigation
    const navs = document.querySelectorAll('.settings-nav');

    navs.forEach(nav => {
        const navButtons = nav.querySelectorAll('button');
        const parentTab = nav.closest('.tab-content');
        if (!parentTab) return;
        const sections = parentTab.querySelectorAll('.settings-section');

        navButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const button = e.currentTarget;

                // 1. Update Buttons State
                navButtons.forEach(b => {
                    b.classList.remove('active');
                    b.style.fontWeight = 'normal';
                });
                button.classList.add('active');

                // 2. Hide all sections first
                sections.forEach(s => {
                    s.style.display = 'none';
                    s.classList.remove('active');
                });

                // 3. Show target section
                const targetId = button.getAttribute('data-target');
                if (targetId) {
                    const targetSection = document.getElementById(targetId);
                    if (targetSection) {
                        targetSection.style.display = 'block';
                        setTimeout(() => targetSection.classList.add('active'), 10);
                    }
                }
            });
        });

        // Ensure first tab is active by default for each nav
        if (navButtons.length > 0 && sections.length > 0) {
            const activeBtn = nav.querySelector('button.active') || navButtons[0];
            const targetId = activeBtn.getAttribute('data-target');

            sections.forEach(s => s.style.display = 'none');
            const target = document.getElementById(targetId);
            if (target) {
                target.style.display = 'block';
                target.classList.add('active');
            }
        }
    });

    // Monogram Upload Logic
    const monogramInput = document.getElementById('monogram-upload');
    const monogramPreview = document.getElementById('monogram-preview');
    const monogramPlaceholder = document.getElementById('monogram-placeholder');
    const clearMonogramBtn = document.getElementById('clear-monogram');

    if (monogramInput) {
        monogramInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                if (file.size > 500 * 1024) {
                    alert('File is too large! Please use an image under 500KB.');
                    monogramInput.value = '';
                    return;
                }
                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64 = event.target.result;
                    monogramPreview.src = base64;
                    monogramPreview.style.display = 'block';
                    if (monogramPlaceholder) monogramPlaceholder.style.display = 'none';
                    window._tempMonogram = base64;
                };
                reader.readAsDataURL(file);
            }
        });
    }

    if (clearMonogramBtn) {
        clearMonogramBtn.addEventListener('click', () => {
            monogramInput.value = '';
            monogramPreview.src = '';
            monogramPreview.style.display = 'none';
            if (monogramPlaceholder) monogramPlaceholder.style.display = 'block';
            window._tempMonogram = 'DELETED';
        });
    }

    const addQTypeBtn = document.getElementById('add-qtype-btn');
    // School Info
    // School Info
    const saveSchoolBtn = document.getElementById('save-school-info');
    if (saveSchoolBtn) {
        saveSchoolBtn.addEventListener('click', () => {
            const schoolName = document.getElementById('school-name-input').value;
            const schoolAddress = document.getElementById('school-address-input').value;
            const schoolContact = document.getElementById('school-contact-input').value;

            let monogramValue = Storage.getSchoolInfo().monogram;
            if (window._tempMonogram === 'DELETED') {
                monogramValue = null;
            } else if (window._tempMonogram) {
                monogramValue = window._tempMonogram;
            }

            Storage.saveSchoolInfo({
                name: schoolName,
                address: schoolAddress,
                contact: schoolContact,
                monogram: monogramValue
            });

            alert('Settings Saved Successfully!');
        });
    }

    // Toggle password field visibility based on role
    const roleSelect = document.getElementById('user-role-input');
    const passwordFieldContainer = document.getElementById('password-field-container');
    if (roleSelect && passwordFieldContainer) {
        roleSelect.addEventListener('change', () => {
            if (roleSelect.value === 'main_admin') {
                passwordFieldContainer.style.display = 'block';
            } else {
                passwordFieldContainer.style.display = 'none';
            }
        });
    }

    // Add User Logic
    const addUserBtn = document.getElementById('add-user-btn');
    if (addUserBtn) {
        addUserBtn.addEventListener('click', () => {
            const name = document.getElementById('user-name-input').value.trim();
            const email = document.getElementById('user-email-input').value.trim();
            const contact = document.getElementById('user-contact-input').value.trim();
            const role = document.getElementById('user-role-input').value;
            const perms = Array.from(document.querySelectorAll('.user-perm:checked')).map(cb => cb.value);

            if (!name) {
                alert('Please enter a name');
                return;
            }

            // Generate Username: First word + 2 random digits
            const firstName = name.split(' ')[0].toLowerCase();
            const randomNum = Math.floor(10 + Math.random() * 90);
            const username = firstName + randomNum;

            // Password logic based on role
            let password;
            if (role === 'main_admin') {
                const customPassword = document.getElementById('user-password-input').value.trim();
                if (!customPassword) {
                    alert('Please enter a password for Main Admin');
                    return;
                }
                password = customPassword;
            } else {
                // Generate random password for Sub Admin and Client
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
                password = '';
                for (let i = 0; i < 10; i++) {
                    password += chars.charAt(Math.floor(Math.random() * chars.length));
                }
            }

            const newUser = {
                name,
                email,
                contact,
                role,
                permissions: perms,
                username,
                password
            };

            Storage.addUser(newUser);
            renderUsers();

            // Clear inputs
            document.getElementById('user-name-input').value = '';
            document.getElementById('user-email-input').value = '';
            document.getElementById('user-contact-input').value = '';
            if (role === 'main_admin') {
                document.getElementById('user-password-input').value = '';
            }
            alert(`User added! \nUsername: ${username}\nPassword: ${password}`);
        });
    }

    // Add Subject
    const addSubjectBtn = document.getElementById('add-subject-btn');
    if (addSubjectBtn) {
        addSubjectBtn.addEventListener('click', () => {
            const input = document.getElementById('new-subject-input');
            const subject = input.value.trim();
            const editName = addSubjectBtn.dataset.editName;

            if (subject) {
                if (editName) {
                    if (Storage.renameSubject(editName, subject)) {
                        renderSubjects();
                        input.value = '';
                        addSubjectBtn.textContent = 'Add Subject';
                        delete addSubjectBtn.dataset.editName;
                        const cancelBtn = document.getElementById('cancel-subject-btn');
                        if (cancelBtn) cancelBtn.style.display = 'none';
                        alert(`Subject updated to "${subject}"`);
                    }
                } else {
                    if (Storage.addSubject(subject)) {
                        renderSubjects();
                        input.value = '';
                        alert(`Subject "${subject}" added!`);
                    } else {
                        alert('Subject already exists');
                    }
                }
            } else {
                alert('Please enter a subject name.');
            }
        });
    }

    const cancelSubjectBtn = document.getElementById('cancel-subject-btn');
    if (cancelSubjectBtn) {
        cancelSubjectBtn.addEventListener('click', () => {
            const input = document.getElementById('new-subject-input');
            input.value = '';
            addSubjectBtn.textContent = 'Add Subject';
            delete addSubjectBtn.dataset.editName;
            cancelSubjectBtn.style.display = 'none';
        });
    }

    // Add Class
    const addClassBtn = document.getElementById('add-class-btn');
    if (addClassBtn) {
        addClassBtn.addEventListener('click', () => {
            const input = document.getElementById('new-class-input');
            const className = input.value.trim();
            if (className) {
                if (Storage.addClass(className)) {
                    renderClasses();
                    input.value = '';
                    alert(`Class "${className}" added!`);
                } else {
                    alert('Class already exists');
                }
            } else {
                alert('Please enter a class name.');
            }
        });
    }

    // Add Question Type
    if (addQTypeBtn) {
        addQTypeBtn.addEventListener('click', () => {
            const nameInput = document.getElementById('new-qtype-name');
            const optInput = document.getElementById('new-qtype-options');
            const categorySelect = document.getElementById('new-qtype-category');
            const name = nameInput.value.trim();
            const options = optInput.value;
            const category = categorySelect ? categorySelect.value : 'subjective';
            const editId = addQTypeBtn.dataset.editId;

            if (name) {
                if (editId) {
                    // Update Mode
                    if (Storage.updateQuestionType(editId, name, options, category)) {
                        renderQuestionTypes();
                        renderSubjects();
                        nameInput.value = '';
                        optInput.value = '0';
                        if (categorySelect) categorySelect.value = 'objective';
                        addQTypeBtn.textContent = 'Add Type';
                        delete addQTypeBtn.dataset.editId;
                        const cancelBtn = document.getElementById('cancel-qtype-edit');
                        if (cancelBtn) cancelBtn.style.display = 'none';
                        alert(`Question Type "${name}" updated!`);
                    }
                } else {
                    // Add Mode
                    if (Storage.addQuestionType(name, options, category)) {
                        renderQuestionTypes();
                        renderSubjects();
                        nameInput.value = '';
                        optInput.value = '0';
                        if (categorySelect) categorySelect.value = 'objective';
                        alert(`Question Type "${name}" added!`);
                    } else {
                        alert('Question Type already exists');
                    }
                }
            } else {
                alert('Please enter a type name.');
            }
        });
    }

    const cancelQTypeBtn = document.getElementById('cancel-qtype-edit');
    if (cancelQTypeBtn) {
        cancelQTypeBtn.addEventListener('click', () => {
            const nameInput = document.getElementById('new-qtype-name');
            const optInput = document.getElementById('new-qtype-options');
            const categorySelect = document.getElementById('new-qtype-category');
            const addBtn = document.getElementById('add-qtype-btn');
            nameInput.value = '';
            optInput.value = '0';
            if (categorySelect) categorySelect.value = 'objective';
            addBtn.textContent = 'Add Type';
            delete addBtn.dataset.editId;
            cancelQTypeBtn.style.display = 'none';
        });
    }

    // Add Paper Time
    const addTimeBtn = document.getElementById('add-paper-time-btn');
    if (addTimeBtn) {
        addTimeBtn.onclick = () => {
            const cls = document.getElementById('time-class-sel').value;
            const sub = document.getElementById('time-sub-sel').value;
            const type = document.getElementById('time-type-sel').value;
            const timeVal = document.getElementById('time-value-input').value.trim();

            if (!cls || !sub || !type || !timeVal) {
                alert('Please fill all fields (Class, Subject, Type, and Time).');
                return;
            }

            const times = Storage.getPaperTimes();
            const key = `${cls}_${sub}_${type}`;
            times[key] = timeVal.toUpperCase();
            Storage.savePaperTimes(times);
            renderPaperTimes();
            document.getElementById('time-value-input').value = '';
            alert('Time setting added successfully!');
        };
    }

}

// --- Question Bank Module ---
function initQuestionBank() {
    setupQuestionBankListeners();
    renderClassBoxes(); // Initial view is Class Boxes
}

// Global state for Unit Memory & Type Memory
let lastUsedUnit = '';
let lastUsedType = 'mcq'; // Default to mcq

function setupQuestionBankListeners() {
    const modalId = 'modal-overlay';
    const modal = document.getElementById(modalId);
    // Global open button is hidden now, but keeping listener just in case or for reuse
    const openBtn = document.getElementById('show-add-question-modal');
    const closeBtn = document.getElementById('close-modal-btn');
    const cancelBtn = document.getElementById('cancel-question-btn');
    const saveBtn = document.getElementById('save-question-btn');

    if (openBtn && modal) openBtn.addEventListener('click', () => {
        // Default open behavior (New Question)
        document.getElementById('modal-q-id').value = ''; // Clear ID
        document.getElementById('modal-q-unit').value = lastUsedUnit || '1'; // Default to 1 or last used
        document.getElementById('modal-q-number').value = '1'; // Default Q Number
        document.getElementById('modal-q-type').value = lastUsedType; // Pre-fill Last Type

        // Clear All Fields
        const combinedText = document.getElementById('modal-q-text-combined');
        combinedText.value = '';
        if (combinedText._wysiwyg) renderContentToEditor(combinedText._wysiwyg, '');

        // Clear children of dynamic list
        const types = Storage.getQuestionTypes();
        types.forEach(t => {
            for (let i = 0; i < t.options; i++) {
                const el = document.getElementById(`dynamic-opt-${i}`);
                if (el) {
                    el.value = '';
                    if (el._wysiwyg) renderContentToEditor(el._wysiwyg, '');
                }
            }
        });

        // Trigger change event to show/hide options based on pre-filled type
        const typeSelect = document.getElementById('modal-q-type');
        const event = new Event('change');
        typeSelect.dispatchEvent(event);

        modal.style.display = 'flex';
    });

    if (closeBtn && modal) closeBtn.addEventListener('click', () => modal.style.display = 'none');
    if (cancelBtn && modal) cancelBtn.addEventListener('click', () => modal.style.display = 'none');

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    }

    const typeSelect = document.getElementById('modal-q-type');
    if (typeSelect) {
        typeSelect.addEventListener('change', (e) => {
            refreshDynamicOptions(e.target.value);
        });
    }

    const modalSubSelect = document.getElementById('modal-q-subject');
    if (modalSubSelect) {
        modalSubSelect.addEventListener('change', () => {
            updateDropdowns(); // Re-filter q-types for new subject
        });
    }

    const modalClassSelect = document.getElementById('modal-q-class');
    if (modalClassSelect) {
        modalClassSelect.addEventListener('change', () => {
            updateDropdowns(); // Re-filter subjects for new class
        });
    }

    if (saveBtn) saveBtn.addEventListener('click', saveNewQuestion);

    // Keyboard Navigation for Fast Entry
    modal.addEventListener('keydown', (e) => {
        const typeSelect = document.getElementById('modal-q-type');
        const types = Storage.getQuestionTypes();
        const currentType = types.find(t => t.id === typeSelect.value);
        let numOptions = currentType ? currentType.options : 0;

        // Define dynamic tab order
        const order = [
            'modal-q-type',
            'modal-q-unit',
            'modal-q-text-combined'
        ];
        for (let i = 0; i < numOptions; i++) {
            order.push(`dynamic-opt-${i}`);
        }
        order.push('save-question-btn');

        const target = e.target;
        const targetId = target.dataset.originalId || target.id;
        const currIdx = order.indexOf(targetId);

        // Arrow Down -> Next Field
        if (e.key === 'ArrowDown') {
            if (currIdx !== -1 && currIdx < order.length - 1) {
                e.preventDefault();
                let nextId = order[currIdx + 1];
                const el = document.getElementById(nextId);
                if (el) {
                    if (el._wysiwyg) el._wysiwyg.focus();
                    else el.focus();
                }
            }
        }

        // Arrow Up -> Previous Field
        if (e.key === 'ArrowUp') {
            if (currIdx > 0) {
                e.preventDefault();
                let prevId = order[currIdx - 1];
                const el = document.getElementById(prevId);
                if (el) {
                    if (el._wysiwyg) el._wysiwyg.focus();
                    else el.focus();
                }
            }
        }

        // Enter -> Allow default (New Line in Textarea)
        // Except for Save Button -> Submit
        if (e.key === 'Enter' && target.id === 'save-question-btn') {
            saveNewQuestion();
        }
    });

    // Filters removed from listeners as we use folder navigation now

    // Auto-Resize Textareas
    const textareas = modal.querySelectorAll('textarea');
    textareas.forEach(textarea => {
        textarea.style.overflowY = 'hidden'; // Hide scrollbar
        textarea.addEventListener('input', function () {
            this.style.height = 'auto';
            this.style.height = (this.scrollHeight) + 'px';
        });
    });
}

// Helper: Split text into English and Urdu parts
function splitEnUr(text) {
    if (!text) return { en: '', ur: '', ar: '' };

    // Regex to find RTL characters (Urdu/Arabic)
    const rtlRegex = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
    // Specifically look for Arabic vowels/marks indicating Quranic Arabic
    const arabicRegex = /[\u064B-\u0652\u06D6-\u06DC]/;

    let plainText = text.replace(/<[^>]*>/g, (match) => ' '.repeat(match.length));
    const match = plainText.match(rtlRegex);

    if (!match) {
        return { en: text.trim(), ur: '', ar: '' };
    }

    const firstRtlIndex = match.index;
    const enText = text.substring(0, firstRtlIndex).trim();
    const rtlText = text.substring(firstRtlIndex).trim();

    // Determine if the RTL part is Arabic or Urdu
    if (arabicRegex.test(rtlText)) {
        return { en: enText, ur: '', ar: rtlText };
    } else {
        return { en: enText, ur: rtlText, ar: '' };
    }
}


function saveNewQuestion() {
    const id = document.getElementById('modal-q-id').value;
    const type = document.getElementById('modal-q-type').value;
    const classVal = document.getElementById('modal-q-class').value;
    const subjectVal = document.getElementById('modal-q-subject').value;
    const unitVal = document.getElementById('modal-q-unit').value;
    const qNumber = document.getElementById('modal-q-number').value;
    const combinedText = document.getElementById('modal-q-text-combined').value;

    if (!classVal || !subjectVal) {
        alert('Please select a Class and Subject.');
        return;
    }
    if (combinedText) {
        // Valid
    } else {
        alert('Please enter the question text.');
        return;
    }

    if (unitVal) lastUsedUnit = unitVal; // Remember Unit for next add
    if (type) lastUsedType = type; // Remember Type for next add

    const { en: textEn, ur: textUr, ar: textAr } = splitEnUr(combinedText);

    const partNum = document.getElementById('modal-q-part').value;
    const partStyle = document.getElementById('modal-q-num-style').value;

    const session = typeof AuthManager !== 'undefined' ? AuthManager.getSession() : null;
    const currentUsername = session ? session.username : 'admin';
    const all = Storage.getQuestions();

    const question = {
        id: id || null, // Pass ID if editing
        type,
        class: classVal,
        subject: subjectVal,
        unit: unitVal || 'N/A', // Save Unit Number
        qNumber: qNumber || '', // Save Question Number
        textEn,
        textUr,
        textAr,
        options: [],
        partNumbering: partNum,
        partStyle: partStyle,
        author: id ? (all.find(x => x.id === id)?.author || currentUsername) : currentUsername,
        createdAt: id ? (all.find(x => x.id === id)?.createdAt || new Date().toISOString()) : new Date().toISOString()
    };

    const types = Storage.getQuestionTypes();
    const currentType = types.find(t => t.id === type);

    if (currentType && currentType.options > 0) {
        question.cols = document.getElementById('modal-mcq-columns').value; // Get Column layout
        for (let i = 0; i < currentType.options; i++) {
            const el = document.getElementById(`dynamic-opt-${i}`);
            if (el) {
                const { en, ur, ar } = splitEnUr(el.value);
                question.options.push({ en, ur, ar });
            }
        }
    }

    Storage.saveQuestion(question);

    // Render current view
    const currentClass = document.getElementById('questions-list').getAttribute('data-current-class');
    const currentSubject = document.getElementById('questions-list').getAttribute('data-current-subject');

    if (currentClass && currentSubject) {
        renderQuestionsForSubject(currentClass, currentSubject);
    }

    if (id) {
        // Edit Mode: Close Modal
        document.getElementById('modal-overlay').style.display = 'none';
        alert('Question Updated!');
    } else {
        // Add Mode: Keep Open & Clear Data for continuous entry
        // Clear Text & Options
        const textInput = document.getElementById('modal-q-text-combined');
        textInput.value = '';
        textInput.style.height = 'auto'; // Reset height
        if (textInput._wysiwyg) renderContentToEditor(textInput._wysiwyg, '');

        const currentTypes = Storage.getQuestionTypes();
        currentTypes.forEach(t => {
            for (let i = 0; i < t.options; i++) {
                const el = document.getElementById(`dynamic-opt-${i}`);
                if (el) {
                    el.value = '';
                    el.style.height = 'auto';
                    if (el._wysiwyg) renderContentToEditor(el._wysiwyg, '');
                }
            }
        });

        // Focus back on text for next question
        if (textInput._wysiwyg) textInput._wysiwyg.focus();
        else textInput.focus();

        // Show Feedback on Button
        const saveBtn = document.getElementById('save-question-btn');
        const originalText = saveBtn.textContent;
        saveBtn.textContent = 'Saved! Add Next';
        saveBtn.style.background = '#22c55e'; // Green

        setTimeout(() => {
            saveBtn.textContent = originalText;
            saveBtn.style.background = '#000';
        }, 1500);
    }
}



// 1. Render Class Boxes (Level 1)
function renderClassBoxes() {
    const questionsContainer = document.getElementById('questions-list');

    // Clear state
    questionsContainer.removeAttribute('data-current-class');
    questionsContainer.removeAttribute('data-current-subject');
    questionsContainer.innerHTML = '';

    const classes = Storage.getClasses();

    if (classes.length === 0) {
        questionsContainer.innerHTML = '<p class="text-muted">No classes found. Please add classes in Settings first.</p>';
        return;
    }

    // Show main header
    const mainHeader = document.querySelector('#question-bank-tab .header');
    if (mainHeader) mainHeader.style.display = 'block';

    const title = document.createElement('h2');
    title.textContent = 'Select Class';
    title.style.marginTop = '0';
    title.style.marginBottom = '15px'; // Reduced from 25px
    title.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    title.style.webkitBackgroundClip = 'text';
    title.style.webkitTextFillColor = 'transparent';
    title.style.fontWeight = '700';
    questionsContainer.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'class-box-grid';
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(5, 1fr)';
    grid.style.gap = '20px';
    grid.style.maxWidth = '100%';
    grid.style.margin = '0 auto';

    // Sort classes numerically (e.g., "1", "2", "10" -> 1, 2, 10)
    const sortedClasses = [...classes].sort((a, b) => {
        const numA = parseInt(a) || 0;
        const numB = parseInt(b) || 0;
        if (numA !== numB) return numA - numB;
        return a.localeCompare(b); // Fallback to string comparison
    });

    sortedClasses.forEach((cls, index) => {
        const box = createGridBox(cls, '📁', () => renderSubjectBoxes(cls), index);
        grid.appendChild(box);
    });

    questionsContainer.appendChild(grid);

    // Hide filters if they exist
    const existingFilters = document.getElementById('filter-row');
    if (existingFilters) existingFilters.style.display = 'none';
    // Hide global add button if visible
    const globalAddContainer = document.getElementById('global-add-btn-container');
    if (globalAddContainer) globalAddContainer.style.display = 'none';
}

// 2. Render Subject Boxes (Level 2)
function renderSubjectBoxes(className) {
    const questionsContainer = document.getElementById('questions-list');
    questionsContainer.setAttribute('data-current-class', className);
    questionsContainer.removeAttribute('data-current-subject');
    questionsContainer.innerHTML = '';

    // Show main header
    const mainHeader = document.querySelector('#question-bank-tab .header');
    if (mainHeader) mainHeader.style.display = 'block';

    // Header with Back Button
    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.marginBottom = '15px'; // Reduced from 20px
    header.style.gap = '15px';

    header.innerHTML = `
        <button id="back-to-classes" class="btn-secondary" style="padding: 5px 10px;">← Back</button>
        <h2 style="margin: 0;">${className} > Select Subject</h2>
    `;
    questionsContainer.appendChild(header);

    document.getElementById('back-to-classes').addEventListener('click', renderClassBoxes);

    const subjects = Storage.getSubjects();

    if (subjects.length === 0) {
        questionsContainer.insertAdjacentHTML('beforeend', '<p class="text-muted">No subjects found. Please add subjects in Settings first.</p>');
        return;
    }

    const configs = Storage.getClassConfigs();
    const classConfig = configs[className] || {};
    const assignedSubNames = Object.keys(classConfig);

    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(5, 1fr)';
    grid.style.gap = '20px';
    grid.style.maxWidth = '100%';
    grid.style.margin = '0 auto';

    let boxIndex = 0;
    subjects.forEach(sub => {
        const subName = typeof sub === 'string' ? sub : sub.name;
        // Only show subjects assigned to this class
        if (assignedSubNames.includes(subName)) {
            const box = createGridBox(subName, '📘', () => renderQuestionsForSubject(className, subName), boxIndex);
            grid.appendChild(box);
            boxIndex++;
        }
    });

    if (grid.children.length === 0) {
        questionsContainer.insertAdjacentHTML('beforeend', '<p class="text-muted">No subjects assigned to this class yet. Please configure them in Settings.</p>');
    } else {
        questionsContainer.appendChild(grid);
    }
}

// Helper to create grid boxes
function createGridBox(label, icon, onClick, index = 0) {
    const box = document.createElement('div');
    box.className = 'grid-box';

    // Premium gradient backgrounds - cycle through colors
    const gradients = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        'linear-gradient(135deg, #30cfd0 0%, #330867 100%)'
    ];

    const gradient = gradients[index % gradients.length];

    box.style.background = `linear-gradient(145deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))`;
    box.style.backdropFilter = 'blur(10px)';
    box.style.border = '1px solid rgba(255,255,255,0.3)';
    box.style.borderRadius = '12px';
    box.style.padding = '20px 15px';
    box.style.cursor = 'pointer';
    box.style.textAlign = 'center';
    box.style.boxShadow = '0 8px 32px 0 rgba(31, 38, 135, 0.15)';
    box.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
    box.style.position = 'relative';
    box.style.overflow = 'hidden';
    box.style.minHeight = '100px';
    box.style.display = 'flex';
    box.style.flexDirection = 'column';
    box.style.alignItems = 'center';
    box.style.justifyContent = 'center';

    box.innerHTML = `
        <div style="font-size: 2rem; margin-bottom: 8px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1)); transition: transform 0.3s ease;">${icon}</div>
        <h3 style="margin: 0; font-size: 0.95rem; font-weight: 600; color: #1e293b; transition: color 0.3s ease;">${label}</h3>
        <div style="position: absolute; bottom: 0; left: 0; right: 0; height: 3px; background: ${gradient}; transform: scaleX(0); transition: transform 0.3s ease;"></div>
    `;

    box.addEventListener('mouseenter', () => {
        box.style.transform = 'translateY(-8px) scale(1.02)';
        box.style.boxShadow = '0 20px 40px 0 rgba(31, 38, 135, 0.25)';
        box.style.background = `linear-gradient(145deg, rgba(255,255,255,1), rgba(255,255,255,0.95))`;
        const iconEl = box.querySelector('div');
        if (iconEl) iconEl.style.transform = 'scale(1.1) rotate(5deg)';
        const underline = box.querySelector('div:last-child');
        if (underline) underline.style.transform = 'scaleX(1)';
    });
    box.addEventListener('mouseleave', () => {
        box.style.transform = 'translateY(0) scale(1)';
        box.style.boxShadow = '0 8px 32px 0 rgba(31, 38, 135, 0.15)';
        box.style.background = `linear-gradient(145deg, rgba(255,255,255,0.9), rgba(255,255,255,0.7))`;
        const iconEl = box.querySelector('div');
        if (iconEl) iconEl.style.transform = 'scale(1) rotate(0deg)';
        const underline = box.querySelector('div:last-child');
        if (underline) underline.style.transform = 'scaleX(0)';
    });

    box.addEventListener('click', onClick);
    return box;
}

// 3. Render Questions List (Level 3) with Icons
function renderQuestionsForSubject(className, subjectName) {
    const questionsContainer = document.getElementById('questions-list');
    questionsContainer.setAttribute('data-current-class', className);
    questionsContainer.setAttribute('data-current-subject', subjectName);
    questionsContainer.innerHTML = '';

    // Hide main header to maximize area
    const mainHeader = document.querySelector('#question-bank-tab .header');
    if (mainHeader) mainHeader.style.display = 'none';

    // Header
    const header = document.createElement('div');
    header.style.position = 'sticky';
    header.style.top = '0';
    header.style.zIndex = '100';
    header.style.background = '#fff'; /* Ensure solid bg */
    header.style.padding = '5px 0'; /* Reduced from 10px */
    header.style.borderBottom = '1px solid #e4e4e7'; /* Separator */
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.style.marginBottom = '10px'; /* Reduced from 20px */
    header.style.flexWrap = 'wrap';
    header.style.gap = '10px';

    header.innerHTML = `
        <div style="display: flex; align-items: center; gap: 15px;">
             <button id="back-to-subjects" class="btn-secondary" style="padding: 5px 10px;">← Back</button>
             <h2 style="margin: 0;">${className} > ${subjectName}</h2>
        </div>
        <div style="display: flex; gap: 10px; align-items: center;">
             <button id="bulk-delete-btn" class="btn-primary" style="background: #ef4444; display: none;">
                🗑️ Delete Selected (<span id="selected-count">0</span>)
             </button>
             <button id="context-add-question-btn" style="padding: 10px 20px; background: #000; color: #fff; border: none; border-radius: 4px; cursor: pointer;">
                + Add New Question
             </button>
        </div>
    `;
    questionsContainer.appendChild(header);

    // Modal Close logic moved to global scope

    // Contextual Add Logic
    document.getElementById('back-to-subjects').addEventListener('click', () => renderSubjectBoxes(className));
    document.getElementById('context-add-question-btn').addEventListener('click', () => {
        const modal = document.getElementById('modal-overlay');
        document.getElementById('modal-q-id').value = ''; // Reset ID for new
        // Fill dropdowns first so options exist
        updateDropdowns();

        document.getElementById('modal-q-class').value = className;

        // Secondary update to filter subjects for this class
        updateDropdowns();
        document.getElementById('modal-q-subject').value = subjectName;
        document.getElementById('modal-q-unit').value = lastUsedUnit || '1'; // Default to 1 or last used
        document.getElementById('modal-q-number').value = '1'; // Default Q Number

        // Final update to filter question types for this class + subject
        updateDropdowns();

        document.getElementById('modal-q-type').value = lastUsedType;

        const textInput = document.getElementById('modal-q-text-combined');
        textInput.value = '';
        if (textInput._wysiwyg) renderContentToEditor(textInput._wysiwyg, '');

        // Trigger change to set up dynamic options list
        const typeSelect = document.getElementById('modal-q-type');
        const event = new Event('change');
        typeSelect.dispatchEvent(event);

        modal.style.display = 'flex';
    });

    document.getElementById('bulk-delete-btn').addEventListener('click', () => {
        const selected = Array.from(document.querySelectorAll('.q-checkbox:checked')).map(cb => cb.dataset.id);
        if (selected.length === 0) return;
        if (confirm(`Delete ${selected.length} selected questions?`)) {
            const all = Storage.getQuestions();
            const remaining = all.filter(q => !selected.includes(q.id));
            Storage.saveAllQuestions(remaining);
            renderQuestionsForSubject(className, subjectName);
        }
    });

    const questions = Storage.getQuestions();
    const filtered = questions.filter(q => q.class === className && q.subject === subjectName);

    if (filtered.length === 0) {
        questionsContainer.insertAdjacentHTML('beforeend', '<p style="color: #666;">No questions added for this subject yet.</p>');
        return;
    }

    const listDiv = document.createElement('div');
    listDiv.id = 'inner-questions-list';
    listDiv.dataset.class = className;
    listDiv.dataset.subject = subjectName;
    questionsContainer.appendChild(listDiv);

    // Grouping & Sorting logic...
    const units = {};
    filtered.forEach(q => {
        const u = q.unit && q.unit !== 'N/A' ? q.unit : 'Unassigned';
        if (!units[u]) units[u] = [];
        units[u].push(q);
    });

    const sortedUnits = Object.keys(units).sort((a, b) => {
        if (a === 'Unassigned') return 1;
        if (b === 'Unassigned') return -1;
        return parseInt(a) - parseInt(b);
    });

    sortedUnits.forEach(unit => {
        // Unit Header (Title)
        const unitTitle = document.createElement('h3');
        unitTitle.style.marginTop = '10px';
        unitTitle.style.marginBottom = '10px';
        unitTitle.textContent = unit === 'Unassigned' ? 'General / Unassigned' : `Unit ${unit}`;
        listDiv.appendChild(unitTitle);

        // Table Header
        const tableHeader = document.createElement('div');
        tableHeader.className = 'questions-table-header';
        tableHeader.innerHTML = `
            <div style="width: 30px; display: flex; align-items: center; justify-content: center;">
                <input type="checkbox" id="select-all-qs" style="width: 18px; height: 18px; cursor: pointer;">
            </div>
            <div class="q-sr-no" style="font-weight: bold;">No.</div>
            <div class="q-content" style="font-weight: bold;">Question Statement</div>
            <div class="q-actions" style="font-weight: bold; justify-content: center;">Action</div>
        `;
        listDiv.appendChild(tableHeader);

        const selectAllCb = tableHeader.querySelector('#select-all-qs');
        selectAllCb.addEventListener('change', (e) => {
            const isChecked = e.target.checked;
            document.querySelectorAll('.q-checkbox').forEach(cb => {
                cb.checked = isChecked;
            });
            updateBulkDeleteVisibility();
        });

        const unitQuestions = units[unit];
        const mcqs = unitQuestions.filter(q => q.type === 'mcq');
        const shorts = unitQuestions.filter(q => q.type === 'short');
        const longs = unitQuestions.filter(q => q.type === 'long');

        const renderGroup = (group, sectionTitle) => {
            if (group.length === 0) return;

            // Partition / Section Header
            const partition = document.createElement('div');
            partition.style.background = '#e2e8f0'; // Light blue-gray bold bg
            partition.style.padding = '8px 15px';
            partition.style.fontWeight = '800'; // Thicker
            partition.style.fontSize = '0.9rem'; // Slightly larger
            partition.style.color = '#000'; // Pitch black
            partition.style.textTransform = 'uppercase';
            partition.style.letterSpacing = '0.1em';
            partition.style.borderLeft = '2px solid #000';
            partition.style.borderRight = '2px solid #000';
            partition.style.borderBottom = '2px solid #000';
            partition.style.marginTop = '0';
            partition.style.marginBottom = '0';
            partition.textContent = sectionTitle;
            listDiv.appendChild(partition);

            const session = typeof AuthManager !== 'undefined' ? AuthManager.getSession() : null;
            const isAdmin = session && session.role === 'admin';
            const currentUsername = session ? session.username : null;

            group.forEach((q, idx) => {
                const item = document.createElement('div');
                item.className = 'question-item';
                item.dataset.id = q.id;

                // Permission Checks
                const creationDate = q.createdAt ? new Date(q.createdAt) : new Date(0);
                const hoursOld = (new Date() - creationDate) / (1000 * 60 * 60);
                const isAuthor = q.author === currentUsername;
                const canEdit = isAdmin || (isAuthor && hoursOld < 48);
                const canDelete = isAdmin; // Only Admin can delete

                let partLabel = (q.partNumbering && q.partNumbering !== 'none')
                    ? getPartLabel(q.partNumbering, q.partStyle || 'roman_paren')
                    : '';

                let displayLabel = '';
                if (q.qNumber) {
                    displayLabel = `Q.${q.qNumber}`;
                    if (partLabel) displayLabel += ` ${partLabel}`;
                } else {
                    displayLabel = partLabel || `${idx + 1}`;
                }

                let optionsHtml = '';
                if (q.options && q.options.length > 0) {
                    const cols = q.cols || '4';
                    let listGridStyle = `grid-template-columns: repeat(${cols}, 1fr);`;

                    let innerOpts = '';
                    q.options.forEach((opt, i) => {
                        const label = String.fromCharCode(65 + i);
                        innerOpts += `<div>(${label}) ${opt.en} ${opt.ur ? '<span class="urdu-text">' + opt.ur + '</span>' : ''}</div>`;
                    });

                    optionsHtml = `
                        <div style="width: 100%; display: grid; ${listGridStyle} gap: 2px; margin-top: 2px; font-size: 0.75rem; color: #000; font-weight: 600;">
                            ${innerOpts}
                        </div>
                    `;
                }

                const extractImages = (html) => {
                    const temp = document.createElement('div');
                    temp.innerHTML = html || '';
                    const imgs = Array.from(temp.querySelectorAll('img')).map(i => i.outerHTML);
                    temp.querySelectorAll('img').forEach(i => i.remove());
                    return { text: temp.innerHTML, imgs };
                };
                const enD = extractImages(q.textEn);
                const urD = extractImages(q.textUr);
                const arD = extractImages(q.textAr);
                const allImgs = [...enD.imgs, ...urD.imgs, ...arD.imgs].join('');

                item.innerHTML = `
                    <div style="width: 30px; display: ${isAdmin ? 'flex' : 'none'}; align-items: center; justify-content: center;">
                        <input type="checkbox" class="q-checkbox" data-id="${q.id}" style="width: 18px; height: 18px; cursor: pointer;">
                    </div>
                    <div class="q-sr-no">${displayLabel}</div>
                    <div class="q-content">
                        <div style="width: 100%; display: flex; justify-content: space-between; align-items: baseline;">
                            <span class="english-text" style="flex: 1;">${enD.text}</span>
                            ${urD.text ? `<span class="urdu-text" style="flex: 1; border-left: 1px solid #ccc; padding-left: 10px; margin-left: 10px;">${urD.text}</span>` : ''}
                            ${arD.text ? `<span class="arabic-text" style="flex: 1; border-left: 1px solid #ccc; padding-left: 10px; margin-left: 10px;">${arD.text}</span>` : ''}
                        </div>
                        ${allImgs ? `<div style="text-align: center; margin: 10px 0;">${allImgs}</div>` : ''}
                        ${optionsHtml}
                        <div style="font-size: 10px; color: #94a3b8; margin-top: 4px;">Added by: ${q.author || 'system'} | ${q.createdAt ? new Date(q.createdAt).toLocaleDateString() : 'legacy'}</div>
                    </div>
                    <div class="q-actions">
                        ${isAdmin ? `<button class="btn-icon" onclick="handleQuestionAction('copy', '${q.id}')" title="Duplicate" style="color: #2563eb;">📋</button>` : ''}
                        ${isAdmin ? `<button class="btn-icon btn-up" onclick="handleQuestionAction('up', '${q.id}')" data-id="${q.id}" title="Move Up" style="color: #4b5563;">▲</button>` : ''}
                        ${isAdmin ? `<button class="btn-icon btn-down" onclick="handleQuestionAction('down', '${q.id}')" data-id="${q.id}" title="Move Down" style="color: #4b5563;">▼</button>` : ''}
                        ${canEdit ? `<button class="btn-icon" onclick="handleQuestionAction('edit', '${q.id}')" title="Edit" style="color: #d97706;">✏️</button>` : ''}
                        ${canDelete ? `<button class="btn-icon" onclick="handleQuestionAction('delete', '${q.id}')" title="Delete" style="color: #ef4444;">🗑️</button>` : ''}
                        ${(!canEdit && !canDelete) ? '<span style="font-size: 12px; color: #cbd5e1;">Locked</span>' : ''}
                    </div>
                `;
                listDiv.appendChild(item);
            });
        };

        renderGroup(mcqs, 'Multiple Choice Questions');
        renderGroup(shorts, 'Short Questions');
        renderGroup(longs, 'Long Questions');
    });

    // Add listeners after all groups rendered
    document.querySelectorAll('.q-checkbox').forEach(cb => {
        cb.addEventListener('change', updateBulkDeleteVisibility);
    });

    function updateBulkDeleteVisibility() {
        const selected = document.querySelectorAll('.q-checkbox:checked');
        const count = selected.length;
        const btn = document.getElementById('bulk-delete-btn');
        const countSpan = document.getElementById('selected-count');

        if (count > 0) {
            btn.style.display = 'inline-flex';
            countSpan.textContent = count;
        } else {
            btn.style.display = 'none';
        }

        // Keep Select All in sync
        const selectAll = document.getElementById('select-all-qs');
        const total = document.querySelectorAll('.q-checkbox').length;
        if (selectAll) {
            selectAll.checked = (count === total && total > 0);
        }
    }



    // listeners removed

    // Render Math in List
    renderMath(questionsContainer);
}

// Global Action Handler
window.handleQuestionAction = (action, id) => {
    const listDiv = document.getElementById('inner-questions-list');
    const className = listDiv.dataset.class;
    const subjectName = listDiv.dataset.subject;
    const all = Storage.getQuestions();

    if (action === 'delete') {
        if (confirm('Delete this question?')) {
            Storage.deleteQuestion(id);
            renderQuestionsForSubject(className, subjectName);
        }
    } else if (action === 'copy') {
        const index = all.findIndex(x => x.id === id);
        if (index !== -1) {
            const q = all[index];
            const newQ = JSON.parse(JSON.stringify(q));
            newQ.id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
            all.splice(index + 1, 0, newQ);
            Storage.saveAllQuestions(all);
            renderQuestionsForSubject(className, subjectName);
        }
    } else if (action === 'up') {
        const btn = document.querySelector(`.btn-up[data-id="${id}"]`);
        if (!btn) return;
        const row = btn.closest('.question-item');
        let prev = row.previousElementSibling;
        while (prev && !prev.classList.contains('question-item')) {
            prev = prev.previousElementSibling;
        }

        if (prev && prev.classList.contains('question-item')) {
            const prevId = prev.dataset.id;
            const idx1 = all.findIndex(x => x.id === id);
            const idx2 = all.findIndex(x => x.id === prevId);

            if (idx1 !== -1 && idx2 !== -1) {
                [all[idx1], all[idx2]] = [all[idx2], all[idx1]];
                Storage.saveAllQuestions(all);
                renderQuestionsForSubject(className, subjectName);
            }
        }
    } else if (action === 'down') {
        const btn = document.querySelector(`.btn-down[data-id="${id}"]`);
        if (!btn) return;
        const row = btn.closest('.question-item');
        let next = row.nextElementSibling;
        while (next && !next.classList.contains('question-item')) {
            next = next.nextElementSibling;
        }

        if (next && next.classList.contains('question-item')) {
            const nextId = next.dataset.id;
            const idx1 = all.findIndex(x => x.id === id);
            const idx2 = all.findIndex(x => x.id === nextId);

            if (idx1 !== -1 && idx2 !== -1) {
                [all[idx1], all[idx2]] = [all[idx2], all[idx1]];
                Storage.saveAllQuestions(all);
                renderQuestionsForSubject(className, subjectName);
            }
        }
    } else if (action === 'edit') {
        const q = all.find(item => item.id === id);
        if (q) {
            const modal = document.getElementById('modal-overlay');
            document.getElementById('modal-q-id').value = q.id;
            document.getElementById('modal-q-class').value = q.class;
            document.getElementById('modal-q-subject').value = q.subject;

            // Trigger dropdown filtering for this subject
            updateDropdowns();

            document.getElementById('modal-q-type').value = q.type;
            const unitVal = q.unit === 'N/A' ? '' : q.unit;
            document.getElementById('modal-q-unit').value = unitVal;
            document.getElementById('modal-q-number').value = q.qNumber || '';
            document.getElementById('modal-q-part').value = q.partNumbering || 'none';
            document.getElementById('modal-q-num-style').value = q.partStyle || 'roman_paren';

            // Combine Text again for display
            const textCombined = q.textEn + (q.textUr ? ' ' + q.textUr : '');
            const textInput = document.getElementById('modal-q-text-combined');
            textInput.value = textCombined;

            if (textInput._wysiwyg) {
                renderContentToEditor(textInput._wysiwyg, textCombined);
            } else {
                textInput.style.display = 'block'; // Fallback
            }

            refreshDynamicOptions(q.type);

            if (q.options && q.options.length > 0) {
                q.options.forEach((opt, i) => {
                    const el = document.getElementById(`dynamic-opt-${i}`);
                    if (el) {
                        const val = (opt.en || '') + (opt.ur ? ' ' + opt.ur : '');
                        el.value = val;
                        if (el._wysiwyg) renderContentToEditor(el._wysiwyg, val);
                    }
                });
                const colEl = document.getElementById('modal-mcq-columns');
                if (colEl) colEl.value = q.cols || '4';
            }

            modal.style.display = 'flex';

            // Render Keys if needed
            if (!modal.getAttribute('data-keys-rendered')) {
                const keysContainer = document.getElementById('math-keys-container');
                if (keysContainer) renderMath(keysContainer);
                modal.setAttribute('data-keys-rendered', 'true');
            }
        }
    }
};


// --- Paper Generator Module ---
// --- Paper Generator Module ---
// --- Paper Generator Module ---
function initPaperGenerator() {
    // Initial view: Show Mode Selection (Scratch vs Bank)
    try {
        renderPaperModeSelection();
    } catch (e) {
        console.error("Initial paper mode render failed:", e);
    }
}

function renderPaperModeSelection() {
    const tab = document.getElementById('paper-tab');
    if (!tab) return;

    // Always reset the tab content to ensure clean state
    tab.innerHTML = `
        <div class="header">
            <h1>Create Paper</h1>
            <p class="text-muted">Choose how you want to create your paper.</p>
        </div>
        <div id="paper-selection-container"></div>
    `;

    const container = document.getElementById('paper-selection-container');
    container.innerHTML = '';

    const title = document.createElement('h2');
    title.textContent = 'Select Generation Mode';
    title.style.marginBottom = '25px';
    container.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'mode-selection-grid';
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(280px, 1fr))';
    grid.style.gap = '25px';

    // Option 1: From Scratch
    const scratchBox = createPremiumModeBox('Create from Scratch', '✍️', 'Draft your paper question by question with full control.', () => {
        console.log('[Mode Selection] "Create from Scratch" clicked.');
        renderScratchPaperFlow();
    });

    // Option 2: From Question Bank
    const bankBox = createPremiumModeBox('Create from Question Bank', '📚', 'Generate papers automatically or manually from your saved database.', () => {
        renderMethodSelection();
    });

    grid.appendChild(scratchBox);
    grid.appendChild(bankBox);
    container.appendChild(grid);
}

function createPremiumModeBox(title, icon, description, onClick) {
    const box = document.createElement('div');
    box.style.cssText = `
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 30px;
        cursor: pointer;
        text-align: center;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 15px;
    `;

    box.innerHTML = `
        <div style="font-size: 3rem; background: #f8fafc; width: 80px; height: 80px; display: flex; align-items: center; justify-content: center; border-radius: 50%; margin-bottom: 10px;">${icon}</div>
        <h3 style="margin: 0; font-size: 1.4rem; font-weight: 700; color: #1e293b;">${title}</h3>
        <p style="margin: 0; font-size: 0.95rem; color: #64748b; line-height: 1.5;">${description}</p>
        <div style="margin-top: 10px; color: #2563eb; font-weight: 600; font-size: 0.9rem; display: flex; align-items: center; gap: 5px;">
            Get Started <span style="font-size: 1.2rem;">→</span>
        </div>
    `;

    box.addEventListener('mouseenter', () => {
        box.style.transform = 'translateY(-8px)';
        box.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
        box.style.borderColor = '#2563eb';
    });
    box.addEventListener('mouseleave', () => {
        box.style.transform = 'translateY(0)';
        box.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)';
        box.style.borderColor = '#e2e8f0';
    });

    box.addEventListener('click', onClick);
    return box;
}

function renderScratchPaperFlow() {
    console.log('[Scratch Flow] Opening...');
    const container = document.getElementById('paper-selection-container');
    if (!container) {
        console.error('[Scratch Flow] Container "paper-selection-container" not found. Trying to find paper-tab...');
        const tab = document.getElementById('paper-tab');
        if (tab) {
            tab.innerHTML = '<div id="paper-selection-container"></div>';
            renderScratchPaperFlow();
            return;
        }
        alert('Critical Error: Could not find paper creator container.');
        return;
    }
    container.innerHTML = '<div style="padding: 20px; color: #64748b;">Loading Scratch Mode...</div>';

    // Hide default header to save space
    const tabHeader = document.querySelector('#paper-tab .header');
    if (tabHeader) tabHeader.style.display = 'none';

    const classes = Storage.getClasses();
    const configs = Storage.getClassConfigs();

    // --- State Persistence Recovery ---
    let savedData = {};
    try {
        const raw = localStorage.getItem('scratch_paper_draft');
        if (raw) savedData = JSON.parse(raw);
    } catch (e) {
        console.warn('[Scratch Flow] Failed to parse draft, starting fresh:', e);
    }

    let paperSections = savedData.sections || [];
    let currentClass = savedData.class || '';
    let currentSubject = savedData.subject || '';
    let currentPaperType = savedData.paperType || 'Objective';

    const saveDraft = () => {
        localStorage.setItem('scratch_paper_draft', JSON.stringify({
            sections: paperSections,
            class: currentClass,
            subject: currentSubject,
            paperType: currentPaperType
        }));
        // Show a brief "Saved" toast or indicator
        const indicator = document.getElementById('scratch-save-indicator');
        if (indicator) {
            indicator.style.opacity = '1';
            setTimeout(() => indicator.style.opacity = '0', 2000);
        }
    };

    // --- Layout ---
    const dashboard = document.createElement('div');
    dashboard.style.cssText = `
        max-width: 1200px;
        margin: 0 auto;
        animation: fadeIn 0.4s ease-out;
    `;

    // 1. Control Panel - Unified Single Row
    const controlPanel = document.createElement('div');
    controlPanel.style.cssText = `
        background: #fff;
        border-radius: 12px;
        border: 1px solid #e2e8f0;
        margin-bottom: 25px;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
        padding: 5px 12px;
        display: flex;
        justify-content: flex-start;
        align-items: center;
        gap: 8px;
        flex-wrap: nowrap;
        overflow: hidden;
    `;

    controlPanel.innerHTML = `
        <button id="scratch-exit-btn" class="btn-secondary" style="height:36px; padding:0 12px; white-space: nowrap; font-size:0.85rem; font-weight:600; border-radius:6px; display:flex; align-items:center; gap:6px;">← Exit</button>
        
        <select id="scratch-class-sel" style="padding: 0 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 600; min-width: 100px; font-size:0.85rem; height:36px; cursor:pointer; background: white;">
            <option value="" disabled selected>Select Class</option>
            ${classes.map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>

        <select id="scratch-subject-sel" style="padding: 0 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; color:#94a3b8; font-weight: 600; min-width: 130px; font-size:0.85rem; height:36px; cursor:pointer;" disabled>
            <option value="" disabled selected>Select Subject</option>
        </select>

        <select id="scratch-paper-type" style="padding: 0 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 600; min-width: 100px; background: #fff; font-size:0.85rem; height:36px; cursor:pointer;">
            <option value="Objective">Objective</option>
            <option value="Subjective">Subjective</option>
        </select>

        <button id="scratch-add-btn" style="padding: 0 15px; background: #2563eb; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; opacity: ${currentSubject ? '1' : '0.5'}; pointer-events: ${currentSubject ? 'auto' : 'none'}; white-space: nowrap; font-size:0.85rem; height:36px; transition: all 0.2s;">
            <span style="font-size:1.2rem; line-height: 1;">+</span> Write Question
        </button>

        <button id="scratch-preview-btn" style="padding: 0 15px; background: #0f172a; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; white-space: nowrap; font-size:0.85rem; height:36px; transition: all 0.2s;">Preview Paper</button>
        
        <button id="scratch-drafts-btn" style="padding: 0 15px; background: #10b981; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; white-space: nowrap; font-size:0.85rem; height:36px; transition: all 0.2s;">💾 Save & View Drafts</button>

        <div style="display:flex; align-items:center; gap:8px; padding-left: 8px; border-left: 1px solid #e2e8f0;">
            <div id="scratch-save-indicator" style="font-size: 0.7rem; color: #10b981; font-weight: 800; opacity: 0; transition: opacity 0.3s; white-space: nowrap;">✓ SAVED</div>
            <span id="live-marks-status" style="font-size: 0.85rem; padding: 4px 10px; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 6px; color: #1e293b; font-weight: 700; white-space: nowrap; min-width: 70px; text-align: center;">0 Marks</span>
        </div>
    `;

    dashboard.appendChild(controlPanel);

    // 2. Blueprint List
    const paperList = document.createElement('div');
    paperList.id = "scratch-items-list";
    dashboard.appendChild(paperList);

    // --- State Logic ---
    const clsSel = dashboard.querySelector('#scratch-class-sel');
    const subSel = dashboard.querySelector('#scratch-subject-sel');
    const addBtn = dashboard.querySelector('#scratch-add-btn');
    const typeSel = dashboard.querySelector('#scratch-paper-type');

    // --- Initialization ---
    if (currentClass) {
        clsSel.value = currentClass;
        // Trigger manual update for subject list
        const val = currentClass;
        const subjectsListRaw = Storage.getSubjects();
        const classConfig = configs[val] || {};
        const assignedSubNames = Object.keys(classConfig);
        const validSubjects = subjectsListRaw.filter(s => assignedSubNames.includes(s.name));

        subSel.innerHTML = `<option value="" disabled>Select Subject</option>` +
            validSubjects.map(s => `<option value="${s.name}" ${s.name === currentSubject ? 'selected' : ''}>${s.name}</option>`).join('');

        if (validSubjects.length > 0) {
            subSel.disabled = false;
            subSel.style.background = "#fff";
            subSel.style.color = "#000";
        }
    }
    if (currentPaperType) {
        typeSel.value = currentPaperType;
    }

    const renderBlueprintRef = () => {
        renderBlueprint(paperSections, paperList, (updated) => {
            paperSections = updated;
            saveDraft();
            updateLiveMarks();
        });
    };

    const updateLiveMarks = () => {
        const total = paperSections.reduce((sum, sec) => sum + (parseInt(sec.config.marks) || 0), 0);
        const marksEl = dashboard.querySelector('#live-marks-status');
        if (marksEl) marksEl.innerText = `${total} Marks`;
    };

    renderBlueprintRef();
    updateLiveMarks();

    clsSel.onchange = () => {
        const val = clsSel.value;
        currentClass = val;

        // Reset Subject & Button
        currentSubject = '';
        addBtn.disabled = true;
        addBtn.style.opacity = '0.5';
        addBtn.style.cursor = 'not-allowed';
        addBtn.style.pointerEvents = 'none';
        paperList.innerHTML = `<div style="text-align:center; padding:60px; color:#94a3b8; background: #fff; border-radius: 12px; border: 1px dashed #cbd5e1;"><div style="font-size:2.5rem; margin-bottom:15px;">📄</div><p>Select a Subject.</p></div>`;

        const subjectsListRaw = Storage.getSubjects();
        const classConfig = configs[val] || {};
        const assignedSubNames = Object.keys(classConfig);
        const validSubjects = subjectsListRaw.filter(s => assignedSubNames.includes(s.name));

        subSel.innerHTML = `<option value="" disabled selected>Select Subject</option>` +
            validSubjects.map(s => `<option value="${s.name}">${s.name}</option>`).join('');

        if (validSubjects.length > 0) {
            subSel.disabled = false;
            subSel.style.background = "#fff";
            subSel.style.color = "#000";
        } else {
            subSel.disabled = true;
            subSel.style.background = "#f8fafc";
        }
    };

    subSel.onchange = () => {
        currentSubject = subSel.value;
        if (currentSubject) {
            addBtn.disabled = false;
            addBtn.style.opacity = '1';
            addBtn.style.cursor = 'pointer';
            addBtn.style.pointerEvents = 'auto';
            paperList.innerHTML = `<div style="text-align:center; padding:40px; color:#94a3b8;">Start adding questions!</div>`;
        }
    };

    addBtn.onclick = () => {
        openScratchQuestionModal();
    };

    const exitBtn = dashboard.querySelector('#scratch-exit-btn');
    if (exitBtn) {
        exitBtn.onclick = () => {
            // Restore Header
            if (tabHeader) tabHeader.style.display = 'block';
            renderPaperModeSelection();
        };
    }

    typeSel.onchange = (e) => {
        currentPaperType = e.target.value;
        saveDraft();
    };

    // Clear the loading message before appending
    container.innerHTML = '';
    container.appendChild(dashboard);

    // Consolidated Drafts Logic: Save then Open Modal
    const draftsBtn = dashboard.querySelector('#scratch-drafts-btn');
    if (draftsBtn) {
        draftsBtn.onclick = () => {
            // 1. Try to Save Current if applicable
            if (currentClass && currentSubject && paperSections.length > 0) {
                try {
                    const draft = {
                        id: Date.now(),
                        sections: JSON.parse(JSON.stringify(paperSections)),
                        class: currentClass,
                        subject: currentSubject,
                        paperType: currentPaperType,
                        savedAt: new Date().toISOString()
                    };
                    Storage.saveScratchDraft(draft);

                    // Reset Workspace (Clear added questions from page)
                    paperSections = [];
                    renderBlueprintRef();
                    updateLiveMarks();

                    // Minimal indicator
                    const indicator = document.getElementById('scratch-save-indicator');
                    if (indicator) {
                        indicator.innerText = "✓ SAVED & CLEARED";
                        indicator.style.opacity = '1';
                        setTimeout(() => indicator.style.opacity = '0', 2000);
                    }
                } catch (err) {
                    console.error("Draft Auto-Save Error:", err);
                }
            }

            // 2. Open Modal
            openDraftsManagerModal((loadedDraft) => {
                // Restore logic
                paperSections = loadedDraft.sections;
                currentClass = loadedDraft.class;
                currentSubject = loadedDraft.subject;
                currentPaperType = loadedDraft.paperType || 'Objective';

                // Update UI
                clsSel.value = currentClass;
                typeSel.value = currentPaperType;

                // Trigger subject update manually
                const subjectsListRaw = Storage.getSubjects();
                const classConfig = configs[currentClass] || {};
                const assignedSubNames = Object.keys(classConfig);
                const validSubjects = subjectsListRaw.filter(s => assignedSubNames.includes(s.name));

                subSel.innerHTML = `<option value="" disabled>Select Subject</option>` +
                    validSubjects.map(s => `<option value="${s.name}" ${s.name === currentSubject ? 'selected' : ''}>${s.name}</option>`).join('');
                subSel.value = currentSubject; // Explicitly set value
                subSel.disabled = false;
                subSel.style.background = "#fff";
                subSel.style.color = "#000";

                addBtn.disabled = false;
                addBtn.style.opacity = '1';
                addBtn.style.cursor = 'pointer';
                addBtn.style.pointerEvents = 'auto';

                saveDraft();
                renderBlueprintRef();
                updateLiveMarks();

                // Show feedback
                const indicator = document.getElementById('scratch-save-indicator');
                if (indicator) {
                    indicator.innerText = "✓ LOADED";
                    indicator.style.opacity = '1';
                    setTimeout(() => {
                        indicator.style.opacity = '0';
                        indicator.innerText = "✓ SAVED";
                    }, 2000);
                }
            }, () => {
                // Save Handler (used for the "Save Current" button inside the modal)
                if (!currentClass || !currentSubject) {
                    alert('Select Class and Subject first!');
                    return false;
                }
                if (paperSections.length === 0) {
                    alert('No questions to save! Please add some questions first.');
                    return false;
                }
                const draft = {
                    id: Date.now(),
                    sections: JSON.parse(JSON.stringify(paperSections)), // Deep copy 
                    class: currentClass,
                    subject: currentSubject,
                    paperType: currentPaperType,
                    savedAt: new Date().toISOString()
                };
                Storage.saveScratchDraft(draft);
                return true;
            });
        };
    }

    dashboard.querySelector('#scratch-preview-btn').onclick = () => {
        if (paperSections.length === 0) return alert('Draft at least one question!');

        // Preserve State: Hide dashboard instead of replacing
        dashboard.style.display = 'none';

        const previewWrapper = document.createElement('div');
        previewWrapper.className = 'scratch-preview-wrapper';
        container.appendChild(previewWrapper);

        renderAutoPaperView(currentClass, currentSubject, paperSections, previewWrapper, () => {
            // On Back: Restore
            previewWrapper.remove();
            dashboard.style.display = 'block';
        }, currentPaperType, null, 'A');
    };
    function openScratchQuestionModal(editSection = null) {
        const modalId = 'scratch-q-modal';
        let modal = document.getElementById(modalId);
        if (modal) modal.remove();

        // Populate Config from Edit Section if exists
        let initialText = '';
        let initialOptions = null;

        if (editSection) {
            const q = editSection.questions[0].question;
            const cfg = editSection.config;

            // Reconstruct text (English + Urdu)
            initialText = q.textEn + (q.textUr ? '\n' + q.textUr : '');
            initialOptions = q.options;

            // Setup Config for auto-population
            window.lastScratchConfig = {
                type: cfg.type,
                qNo: cfg.label,
                part: q.partNumbering,
                style: cfg.numbering,
                marks: cfg.marks,
                cols: q.cols
            };
        }

        const allTypes = Storage.getQuestionTypes();
        const configs = Storage.getClassConfigs();
        const enabledIDs = configs[currentClass]?.[currentSubject];

        // Filter types if configuration exists, otherwise default to all
        const qTypes = (enabledIDs && Array.isArray(enabledIDs))
            ? allTypes.filter(t => enabledIDs.includes(t.id))
            : allTypes;

        modal = document.createElement('div');
        modal.id = modalId;
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(4px);
            display: flex; align-items: center; justify-content: center; z-index: 2000;
            animation: fadeIn 0.2s ease-out;
        `;

        modal.innerHTML = `
            <div style="background: #fff; width: 95vw; max-width: 1800px; height: auto; max-height: 95vh; border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);">
                <!-- Header -->
                <div style="padding: 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
                    <h3 style="margin: 0; color: #0f172a;">Add Question</h3>
                    <button id="close-sq-modal" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #64748b;">&times;</button>
                </div>

                <!-- Body (Scrollable) -->
                <div style="flex: 1; overflow-y: auto; padding: 25px;">
                    
                    <!-- Row 1: Configuration & Type (Merged) -->
                    <div class="scratch-modal-row" style="margin-bottom: 10px;">
                         <div style="display: grid; grid-template-columns: auto auto auto auto auto; gap: 20px; align-items: end; justify-content: start;">
                            <!-- Type -->
                            <div>
                                <label style="font-size:0.75rem; font-weight:700; color:#64748b; margin-bottom:4px; display:block;">TYPE</label>
                                <select id="sq-type" style="width:100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-weight: 600;">
                                    ${qTypes.map(t => `<option value="${t.id}" ${window.lastScratchConfig?.type === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
                                </select>
                            </div>
                            <!-- Q No -->
                            <div>
                                <label style="font-size:0.75rem; font-weight:700; color:#64748b; margin-bottom:4px; display:block;">Q. NO</label>
                                <input type="number" id="sq-no" value="${window.lastScratchConfig?.qNo || (paperSections.length + 1)}" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
                            </div>
                            <!-- Part No -->
                            <div>
                                <label style="font-size:0.75rem; font-weight:700; color:#64748b; margin-bottom:4px; display:block;">PART NO.</label>
                                <select id="sq-part" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
                                    <option value="">None</option>
                                    <option value="1" ${(!window.lastScratchConfig?.part || (window.lastScratchConfig?.part && String(parseInt(window.lastScratchConfig.part) + 1) === '1')) ? 'selected' : ''}>One</option>
                                    <option value="2" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '2' ? 'selected' : ''}>Two</option>
                                    <option value="3" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '3' ? 'selected' : ''}>Three</option>
                                    <option value="4" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '4' ? 'selected' : ''}>Four</option>
                                    <option value="5" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '5' ? 'selected' : ''}>Five</option>
                                    <option value="6" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '6' ? 'selected' : ''}>Six</option>
                                    <option value="7" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '7' ? 'selected' : ''}>Seven</option>
                                    <option value="8" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '8' ? 'selected' : ''}>Eight</option>
                                    <option value="9" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '9' ? 'selected' : ''}>Nine</option>
                                    <option value="10" ${(window.lastScratchConfig?.part ? String(parseInt(window.lastScratchConfig.part) + 1) : '') === '10' ? 'selected' : ''}>Ten</option>
                                </select>
                            </div>
                            <!-- Style -->
                            <div>
                                <label style="font-size:0.75rem; font-weight:700; color:#64748b; margin-bottom:4px; display:block;">STYLE</label>
                                <select id="sq-num-style" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
                                    <option value="roman_paren" ${window.lastScratchConfig?.style === 'roman_paren' ? 'selected' : ''}>Roman (i), (ii)</option>
                                    <option value="numeric_paren" ${window.lastScratchConfig?.style === 'numeric_paren' ? 'selected' : ''}>Numeric 1, 2</option>
                                    <option value="alpha_paren" ${window.lastScratchConfig?.style === 'alpha_paren' ? 'selected' : ''}>English (a), (b)</option>
                                    <option value="urdu_paren" ${window.lastScratchConfig?.style === 'urdu_paren' ? 'selected' : ''}>Urdu (الف), (ب)</option>
                                    <option value="none">None</option>
                                </select>
                            </div>
                             <!-- Marks -->
                             <div>
                                <label style="font-size:0.75rem; font-weight:700; color:#64748b; margin-bottom:4px; display:block;">MARKS</label>
                                <input type="number" id="sq-marks" value="${window.lastScratchConfig?.marks || 2}" style="width:100%; padding:8px; border:1px solid #cbd5e1; border-radius:6px;">
                            </div>
                         </div>
                    </div>

                    <!-- Row 2: Formatting Toolbar -->
                    <div class="scratch-modal-row" style="margin-bottom: 0; background: #f8fafc; border: 1px solid #9ca3af; border-bottom: none; border-radius: 8px 8px 0 0; padding: 8px;">
                        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
                            <!-- Math -->
                            <div style="display: flex; gap: 4px; border-right: 1px solid #e2e8f0; padding-right: 8px;">
                                <button type="button" id="sq-math-btn" class="toolbar-btn" title="Insert Math" style="padding: 4px 8px; cursor: pointer; background: white; border: 1px solid #cbd5e1; border-radius: 4px; font-weight: bold;">∑</button>
                            </div>

                            <!-- Fonts -->
                            <div style="display: flex; gap: 4px; border-right: 1px solid #e2e8f0; padding-right: 8px;">
                                <select id="sq-font-family" style="padding: 4px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 0.8rem; width: auto;">
                                    <option value="'Inter', sans-serif">Std</option>
                                    <option value="'Jameel Noori Nastaleeq', sans-serif">Urdu</option>
                                </select>
                                <select id="sq-font-size" style="padding: 4px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 0.8rem; width: auto;">
                                    <option value="3">Sm</option>
                                    <option value="4" selected>Nm</option>
                                    <option value="5">Lg</option>
                                    <option value="6">XL</option>
                                </select>
                            </div>

                            <!-- Format -->
                            <div style="display: flex; gap: 4px;">
                                <button type="button" class="sq-fmt-btn" data-cmd="bold" title="Bold" style="padding: 4px 8px; cursor: pointer; background: white; border: 1px solid #cbd5e1; border-radius: 4px; font-weight: bold;">B</button>
                                <button type="button" class="sq-fmt-btn" data-cmd="italic" title="Italic" style="padding: 4px 8px; cursor: pointer; background: white; border: 1px solid #cbd5e1; border-radius: 4px; font-style: italic;">I</button>
                                <button type="button" class="sq-fmt-btn" data-cmd="underline" title="Underline" style="padding: 4px 8px; cursor: pointer; background: white; border: 1px solid #cbd5e1; border-radius: 4px; text-decoration: underline;">U</button>
                                <button type="button" id="sq-overline-btn" title="Aboveline" style="padding: 4px 8px; cursor: pointer; background: white; border: 1px solid #cbd5e1; border-radius: 4px; text-decoration: overline; font-weight: bold;">A</button>
                                <button type="button" id="sq-image-btn" title="Attach Picture" style="padding: 4px 8px; cursor: pointer; background: white; border: 1px solid #cbd5e1; border-radius: 4px; font-weight: bold;">🖼️</button>
                                <input type="file" id="sq-image-input" accept="image/*" style="display: none;">
                            </div>
                        </div>
                    </div>

                    <!-- Row 3: Content (Attached to Toolbar) -->
                    <div class="scratch-modal-row" style="margin-bottom: 10px;">
                        <div style="position: relative;">
                            <textarea id="sq-text-combined" rows="6" dir="auto" style="width: 100%; padding: 10px; font-family: 'Inter', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', sans-serif; resize: vertical; font-size: 1.3rem; line-height: 1.6; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;" placeholder="Type Question Text..."></textarea>
                        </div>
                    </div>

                    <!-- Row 4: MCQ Options (Conditional) -->
                    <div id="sq-mcq-options" style="display:none; background: #f8fafc; padding: 10px; border-radius: 8px; border: 1px solid #9ca3af; margin-top: 5px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                            <label style="font-weight:600; font-size: 0.8rem;">MCQ Options</label>
                            <div style="display: flex; gap: 10px; font-size: 0.75rem; align-items: center;">
                                <select id="sq-cols-select" style="padding: 4px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 0.8rem;">
                                    <option value="4" ${(!window.lastScratchConfig?.cols || window.lastScratchConfig?.cols === '4') ? 'selected' : ''}>4 Options / Row</option>
                                    <option value="2" ${window.lastScratchConfig?.cols === '2' ? 'selected' : ''}>2 Options / Row</option>
                                    <option value="1" ${window.lastScratchConfig?.cols === '1' ? 'selected' : ''}>1 Option / Row</option>
                                </select>
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr; gap: 8px; border-top: 1px solid #9ca3af; padding-top: 10px;">
                            <div style="display: flex; align-items: start; gap: 8px;">
                                <span style="font-weight: bold; width: 20px; padding-top: 10px;">A</span>
                                <textarea id="sq-opt-0" class="sq-opt" placeholder="Option A" style="flex: 1; padding:6px; border:1px solid #cbd5e1; border-radius:4px; font-size: 0.9rem; resize: vertical; min-height: 30px;"></textarea>
                            </div>
                            <div style="display: flex; align-items: start; gap: 8px;">
                                <span style="font-weight: bold; width: 20px; padding-top: 10px;">B</span>
                                <textarea id="sq-opt-1" class="sq-opt" placeholder="Option B" style="flex: 1; padding:6px; border:1px solid #cbd5e1; border-radius:4px; font-size: 0.9rem; resize: vertical; min-height: 30px;"></textarea>
                            </div>
                            <div style="display: flex; align-items: start; gap: 8px;">
                                <span style="font-weight: bold; width: 20px; padding-top: 10px;">C</span>
                                <textarea id="sq-opt-2" class="sq-opt" placeholder="Option C" style="flex: 1; padding:6px; border:1px solid #cbd5e1; border-radius:4px; font-size: 0.9rem; resize: vertical; min-height: 30px;"></textarea>
                            </div>
                            <div style="display: flex; align-items: start; gap: 8px;">
                                <span style="font-weight: bold; width: 20px; padding-top: 10px;">D</span>
                                <textarea id="sq-opt-3" class="sq-opt" placeholder="Option D" style="flex: 1; padding:6px; border:1px solid #cbd5e1; border-radius:4px; font-size: 0.9rem; resize: vertical; min-height: 30px;"></textarea>
                            </div>
                        </div>
                    </div>

                </div>

                <!-- Footer -->
                <div style="padding: 20px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; gap: 10px; background: #fff;">
                    <button id="cancel-sq-modal" style="padding: 10px 20px; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; cursor: pointer;">Cancel</button>
                    <button id="save-sq-btn" style="padding: 10px 20px; background: #0f172a; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">${editSection ? 'Update Question' : 'Add Question'}</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // --- Logic inside Modal ---
        const typeInput = modal.querySelector('#sq-type');
        const marksInput = modal.querySelector('#sq-marks');
        const mcqDiv = modal.querySelector('#sq-mcq-options');
        const combinedText = modal.querySelector('#sq-text-combined');

        // Init Editor
        initWysiwyg(combinedText);
        if (initialText && combinedText._wysiwyg) {
            renderContentToEditor(combinedText._wysiwyg, initialText);
        }

        // Init MCQ Editors with keyboard navigation
        const mcqIds = ['sq-opt-0', 'sq-opt-1', 'sq-opt-2', 'sq-opt-3'];
        modal.querySelectorAll('.sq-opt').forEach((opt, idx) => {
            initWysiwyg(opt);

            // Populate Option if exists
            if (initialOptions && initialOptions[idx] && opt._wysiwyg) {
                const optText = initialOptions[idx].en + (initialOptions[idx].ur ? ' ' + initialOptions[idx].ur : '');
                renderContentToEditor(opt._wysiwyg, optText);
            }

            // Wait for wysiwyg div to be created
            setTimeout(() => {
                const editor = opt._wysiwyg;
                if (editor) {
                    editor.addEventListener('keydown', (e) => {
                        if (e.key === 'ArrowDown' && idx < 3) {
                            // Move to next if at end or empty
                            // Simplified: Just move if pressing Down at the end? 
                            // Or simpler: Enter key moves to next? 
                            // The user asked for "move cursor by key board down arrow"
                            // To allow multiline editing, we should only preventDefault if we really want to switch.
                            // But usually options are single lines. 
                            const next = document.getElementById(mcqIds[idx + 1]);
                            if (next && next._wysiwyg) {
                                // e.preventDefault(); // Let's not prevent default immediately unless at bottom, but hard to detect in contentEditable.
                                // For ease of use, let's assume if they hit Down, they want to move unless they are in the middle of text.
                                // But checking cursor position in contentEditable is tricky.
                                // Let's just focus next.
                                // e.preventDefault();
                                // next._wysiwyg.focus();
                            }
                        }
                    });
                }
            }, 0);
        });

        // Manual Arrow Key Handler for the specific MCQ Grid
        // Since contentEditable traps keys, we need to be careful.
        // Let's implement a specific listener on the valid editors.

        const handleArrowNav = (e, idx) => {
            // idx -1 = Question Text
            // idx 0-3 = MCQ Options

            if (e.key === 'ArrowDown') {
                if (idx === -1) {
                    // From Question to Opt 0
                    // Only if Type is MCQ
                    if (typeInput.value === 'mcq') {
                        const next = document.getElementById(mcqIds[0]);
                        if (next && next._wysiwyg) next._wysiwyg.focus();
                    }
                } else if (idx < 3) {
                    // From Opt to items
                    const next = document.getElementById(mcqIds[idx + 1]);
                    if (next && next._wysiwyg) next._wysiwyg.focus();
                }
            }
            if (e.key === 'ArrowUp') {
                if (idx === 0) {
                    // From Opt 0 to Question
                    if (combinedText._wysiwyg) combinedText._wysiwyg.focus();
                } else if (idx > 0) {
                    const prev = document.getElementById(mcqIds[idx - 1]);
                    if (prev && prev._wysiwyg) prev._wysiwyg.focus();
                }
            }
        };

        // Attach to Question Text
        setTimeout(() => {
            if (combinedText._wysiwyg) {
                combinedText._wysiwyg.addEventListener('keydown', (e) => {
                    // If Arrow Down at end? Or just Arrow Down?
                    if (e.key === 'ArrowDown') {
                        // Check if last line? Simplified: Just allow navigation.
                        handleArrowNav(e, -1);
                    }
                });
            }
        }, 100);

        modal.querySelectorAll('.sq-opt').forEach((opt, idx) => {
            // We need to attach to the visual editor
            setTimeout(() => {
                if (opt._wysiwyg) {
                    opt._wysiwyg.style.minHeight = '50px'; // Match Question Bank height
                    opt._wysiwyg.style.flex = '1'; // Expand width
                    opt._wysiwyg.style.width = '100%'; // Ensure full width
                    opt._wysiwyg.addEventListener('keydown', (e) => {
                        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                            handleArrowNav(e, idx);
                        }
                    });
                }
            }, 100);
        });

        // Type Change Logic
        const handleTypeChange = () => {
            const t = typeInput.value;
            if (t === 'mcq') {
                mcqDiv.style.display = 'block';
                marksInput.value = 1;
            } else {
                mcqDiv.style.display = 'none';
                if (t === 'short') marksInput.value = 2;
                if (t === 'long') marksInput.value = 5;
            }
            // Update total marks display if needed, though we removed that visual element to save space
            // document.getElementById('sq-total-calc').innerText = marksInput.value; 
        };

        typeInput.addEventListener('change', handleTypeChange);
        // marksInput.addEventListener('input', () => { ... });

        handleTypeChange(); // Init

        // Toolbar Logic - Manually attached for Scratch Modal
        const exec = (cmd, val = null) => {
            if (!window.lastFocusedEditor) return;
            window.lastFocusedEditor.focus();
            document.execCommand(cmd, false, val);
            // Trigger sync
            window.lastFocusedEditor.dispatchEvent(new Event('input'));
        };

        modal.querySelectorAll('.sq-fmt-btn').forEach(b => {
            b.onclick = () => exec(b.dataset.cmd);
        });

        const fontSel = modal.querySelector('#sq-font-family');
        if (fontSel) fontSel.onchange = () => exec('fontName', fontSel.value);

        const sizeSel = modal.querySelector('#sq-font-size');
        if (sizeSel) sizeSel.onchange = () => exec('fontSize', sizeSel.value);

        const overlineBtn = modal.querySelector('#sq-overline-btn');
        if (overlineBtn) {
            overlineBtn.onclick = () => {
                if (!window.lastFocusedEditor) return;
                window.lastFocusedEditor.focus();
                const sel = window.getSelection();
                if (sel.rangeCount > 0 && !sel.getRangeAt(0).collapsed) {
                    const span = document.createElement('span');
                    span.style.textDecoration = 'overline';
                    span.appendChild(sel.getRangeAt(0).extractContents());
                    sel.getRangeAt(0).insertNode(span);
                    window.lastFocusedEditor.dispatchEvent(new Event('input'));
                }
            };
        }

        const mathBtn = modal.querySelector('#sq-math-btn');
        if (mathBtn) {
            mathBtn.onclick = () => {
                if (window.lastFocusedEditor) {
                    const tid = window.lastFocusedEditor.dataset.originalId || window.lastFocusedEditor.id;
                    const fake = document.createElement('button');
                    fake.className = 'math-toggle-btn';
                    fake.setAttribute('data-target', tid);
                    document.body.appendChild(fake);
                    fake.click();
                    fake.remove();
                }
            };
        }

        const imgBtn = modal.querySelector('#sq-image-btn');
        const imgInput = modal.querySelector('#sq-image-input');
        if (imgBtn && imgInput) {
            imgBtn.onclick = () => imgInput.click();
            imgInput.onchange = (e) => {
                const file = e.target.files[0];
                if (file && window.lastFocusedEditor) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const img = document.createElement('img');
                        img.src = event.target.result;
                        img.style.maxWidth = '250px';
                        img.style.display = 'block';
                        img.style.margin = '10px auto';
                        window.lastFocusedEditor.focus();
                        // Insert at cursor or append
                        const sel = window.getSelection();
                        if (sel.rangeCount > 0 && window.lastFocusedEditor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
                            const range = sel.getRangeAt(0);
                            range.deleteContents();
                            range.insertNode(img);
                        } else {
                            window.lastFocusedEditor.appendChild(img);
                        }
                        window.lastFocusedEditor.dispatchEvent(new Event('input'));
                        imgInput.value = '';
                    };
                    reader.readAsDataURL(file);
                }
            };
        }

        // Close logic
        const closeModal = () => modal.remove();
        document.getElementById('close-sq-modal').onclick = closeModal;
        document.getElementById('cancel-sq-modal').onclick = closeModal;

        // Save Logic
        document.getElementById('save-sq-btn').onclick = () => {
            const combinedVal = combinedText.value;

            if (!combinedVal.trim()) {
                alert('Please enter question content.');
                return;
            }

            // USE helper
            const { en: textEnVal, ur: textUrVal } = splitEnUr(combinedVal);

            const type = typeInput.value;
            const marks = parseInt(marksInput.value) || 0;
            const options = [];

            if (type === 'mcq') {
                modal.querySelectorAll('.sq-opt').forEach(opt => {
                    options.push({ en: opt.value, ur: '' });
                });
            }

            const qNo = document.getElementById('sq-no').value;
            const part = document.getElementById('sq-part').value;
            const style = document.getElementById('sq-num-style').value;

            const cols = document.getElementById('sq-cols-select').value;

            // Persist Config
            window.lastScratchConfig = {
                qNo: qNo,
                part: part,
                style: style,
                marks: marks,
                type: type, // Persist Type
                cols: cols
            };

            const newQ = {
                id: 'scratch-' + Date.now(),
                class: currentClass,
                subject: currentSubject,
                type,
                unit: "0",
                textEn: textEnVal,
                textUr: textUrVal,
                options,
                cols: cols,
                questionNo: qNo,
                partNumbering: part,
                partStyle: style
            };

            const newSection = {
                config: { type, label: qNo, count: 1, attempt: 1, marks, numbering: style, header: '' },
                questions: [{ question: newQ, isPaired: false }]
            };

            paperSections.push(newSection);

            // Save & Refresh
            const all = Storage.getQuestions();
            all.push(newQ);
            Storage.saveAllQuestions(all);

            renderBlueprintRef(); // Use the ref to ensure persistence

            // Show success toast notification
            showToast(
                `Question ${qNo} added successfully! Total: ${paperSections.length} question${paperSections.length > 1 ? 's' : ''}`,
                'Preview Paper',
                () => {
                    // Close modal and trigger preview
                    closeModal();
                    document.getElementById('scratch-preview-btn')?.click();
                }
            );

            if (editSection) {
                closeModal();
            } else {
                // Keep open and clear for next question
                combinedText.value = '';
                if (combinedText._wysiwyg) combinedText._wysiwyg.innerHTML = '';

                modal.querySelectorAll('.sq-opt').forEach(opt => {
                    opt.value = '';
                    if (opt._wysiwyg) opt._wysiwyg.innerHTML = '';
                });

                // Auto-increment logic
                const qNoInput = document.getElementById('sq-no');
                const partSel = document.getElementById('sq-part');

                if (partSel && partSel.value && partSel.value !== "") {
                    let nextPart = parseInt(partSel.value) + 1;
                    if (nextPart > 10) {
                        partSel.value = "1";
                        if (qNoInput) qNoInput.value = parseInt(qNoInput.value) + 1;
                    } else {
                        partSel.value = String(nextPart);
                    }
                } else if (qNoInput) {
                    qNoInput.value = parseInt(qNoInput.value) + 1;
                }

                // Update persistent config so re-opening modal uses next numbers
                window.lastScratchConfig.qNo = qNoInput ? qNoInput.value : qNo;
                window.lastScratchConfig.part = partSel ? partSel.value : part;

                // Show success feedback
                const saveBtn = document.getElementById('save-sq-btn');
                const originalText = saveBtn.textContent;
                saveBtn.textContent = 'Question Added! ✓';
                saveBtn.style.background = '#10b981';
                setTimeout(() => {
                    saveBtn.textContent = originalText;
                    saveBtn.style.background = '#0f172a';
                    saveBtn.style.color = 'white';
                }, 1500);

                // Focus back to main text
                setTimeout(() => {
                    if (combinedText._wysiwyg) combinedText._wysiwyg.focus();
                }, 10);
            }
        };
    }

    // Render Blueprint
    function renderBlueprint(sections = paperSections, list = paperList, onUpdate = null) {
        if (!Array.isArray(sections) || sections.length === 0) {
            list.innerHTML = `<div style="text-align:center; padding:60px; color:#94a3b8; background: #fff; border-radius: 12px; border: 1px dashed #cbd5e1;"><div style="font-size:2.5rem; margin-bottom:15px;">📄</div><p style="font-size:1.1rem; color:#64748b;">No questions added yet.</p></div>`;
            return;
        }

        list.innerHTML = '';

        const registeredTypes = Storage.getQuestionTypes();
        const usedTypes = new Set(sections.map(s => s.config?.type).filter(t => t));

        // 1. Process standard types in order
        registeredTypes.forEach(typeObj => {
            if (usedTypes.has(typeObj.id)) {
                renderTypeSection(typeObj.id, typeObj.name);
                usedTypes.delete(typeObj.id);
            }
        });

        // 2. Process any remaining types
        usedTypes.forEach(typeId => {
            renderTypeSection(typeId, "Other Questions");
        });

        function renderTypeSection(typeId, typeName) {
            const typeSections = sections.filter(s => s.config?.type === typeId);
            if (typeSections.length === 0) return;

            // Header
            const header = document.createElement('div');
            header.style.cssText = "background: #f1f5f9; padding: 12px 15px; font-weight: 700; color: #1e293b; border-bottom: 1px solid #e2e8f0; margin-top: 20px; border-radius: 8px 8px 0 0; text-transform: uppercase; font-size: 0.9rem; letter-spacing: 0.05em; border: 1px solid #e2e8f0; border-bottom: none;";
            if (list.children.length === 0) header.style.marginTop = '0';
            header.textContent = typeName;
            list.appendChild(header);

            // Wrapper
            const groupWrapper = document.createElement('div');
            groupWrapper.style.cssText = "border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px; overflow: hidden; background: #fff;";

            typeSections.forEach((sec, localIdx) => {
                const questionData = sec.questions?.[0]?.question;
                if (!questionData) return;

                const q = questionData;
                const item = document.createElement('div');
                // Use Grid for Table-like structure:
                // Col 1: Q.No (e.g. Q.2) - fixed width
                // Col 2: Part (e.g. (i)) - fixed width
                // Col 3: Content - flex
                // Col 4: Marks - fixed width
                // Col 5: Actions - fixed width
                item.style.cssText = `
                    display: grid;
                    grid-template-columns: 80px 50px 1fr 80px 80px;
                    border-bottom: 1px solid #cbd5e1;
                    background: #fff;
                    align-items: stretch;
                `;

                // If it's the first item, add top border? Wrapper handles it usually, but let's be safe
                if (localIdx === 0) {
                    // wrapper has border, so we are good on sides/bottom mostly.
                }

                // Logic: If this is the FIRST time we see this QuestionNo in this Type section, show "Q.X". 
                // Else show empty.

                let qNumLabel = `Q.${q.questionNo}`;
                let showMainLabel = true;
                let isNewGroup = false;

                if (localIdx > 0) {
                    const prevSec = typeSections[localIdx - 1];
                    const prevQ = prevSec.questions[0].question;
                    // Robust comparison
                    if (String(prevQ.questionNo).trim() === String(q.questionNo).trim()) {
                        showMainLabel = false;
                        qNumLabel = "";
                    } else {
                        isNewGroup = true;
                    }
                }

                if (isNewGroup) {
                    item.style.borderTop = '2px solid #94a3b8'; // Visual separator for new question group
                }

                let partLabel = "-";
                if (q.partNumbering && q.partNumbering !== 'none') {
                    const pNum = parseInt(q.partNumbering);
                    const style = sec.config.numbering;

                    if (style === 'roman_paren') {
                        const romans = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
                        partLabel = `(${romans[pNum - 1] || pNum})`;
                    } else if (style === 'alpha_paren') {
                        const alphas = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
                        partLabel = `(${alphas[pNum - 1] || pNum})`;
                    } else if (style === 'urdu_paren') {
                        const urdu = ["الف", "ب", "ج", "د", "ہ", "و", "ز", "ح", "ط", "ی"];
                        partLabel = `(${urdu[pNum - 1] || pNum})`;
                    } else {
                        partLabel = `(${pNum})`;
                    }
                } else {
                    // No part numbering
                    partLabel = "";
                }

                // Options HTML
                let optionsHtml = '';
                if (q.options && q.options.length > 0) {
                    const cols = q.cols || '4';
                    let listGridStyle = `grid-template-columns: repeat(${cols}, 1fr);`;
                    if (cols === '1') listGridStyle = 'grid-template-columns: 1fr;';

                    let innerOpts = '';
                    q.options.forEach((opt, i) => {
                        const label = String.fromCharCode(65 + i);
                        innerOpts += `<div style="padding: 2px;"><b style="font-size: 0.85em;">(${label})</b> ${opt.en} ${opt.ur ? '<span class="urdu-text">' + opt.ur + '</span>' : ''}</div>`;
                    });
                    optionsHtml = `<div style="width: 100%; display: grid; ${listGridStyle} gap: 5px; margin-top: 8px; font-size: 0.95rem; color: #334155;">${innerOpts}</div>`;
                }

                const cellStyle = "padding: 8px; border-right: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 0.95rem; color: #334155;";
                const contentCellStyle = "padding: 8px; border-right: 1px solid #cbd5e1; display: flex; flex-direction: column; justify-content: center; color: #0f172a; font-size: 1.1rem; line-height: 1.5; font-family: 'Inter', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', sans-serif;";

                // Q Number Cell with Controls
                let qNumHtml = '';
                if (showMainLabel) {
                    qNumHtml = `${qNumLabel}`;
                }

                item.innerHTML = `
                    <div style="${cellStyle} font-weight:bold; background: #f8fafc;">${qNumHtml}</div>
                    <div style="${cellStyle} font-weight:600;">${partLabel}</div>
                    
                    <div style="${contentCellStyle}">
                        <div style="width: 100%;">
                            <span style="margin-right: 10px;">${q.textEn}</span>
                            ${q.textUr ? `<span class="urdu-text" style="float: right; text-align: right; direction: rtl; display: inline-block; margin-left: 15px;">${q.textUr}</span>` : ''}
                        </div>
                        ${optionsHtml}
                    </div>

                    <div style="${cellStyle} font-weight:600; flex-direction: column; gap: 4px;">
                        <span>${sec.config.marks} Marks</span>
                    </div>

                    <div style="padding: 8px; display: flex; align-items: center; justify-content: center; gap: 8px;">
                        <button class="edit-btn" style="color:#d97706; background:none; border:none; cursor:pointer; padding: 5px;" title="Edit">✏️</button>
                        <button class="rm-btn" style="color:#ef4444; background:none; border:none; cursor:pointer; padding: 5px;" title="Delete">🗑️</button>
                    </div>
                `;

                // Action Listeners

                item.querySelector('.rm-btn').onclick = () => {
                    const idx = sections.findIndex(s => s.questions[0].question.id === q.id);
                    if (idx > -1 && confirm('Remove this question?')) {
                        sections.splice(idx, 1);
                        if (onUpdate) onUpdate(sections);
                        renderBlueprint(sections, list, onUpdate);
                    }
                };

                item.querySelector('.edit-btn').onclick = () => {
                    const idx = sections.findIndex(s => s.questions[0].question.id === q.id);
                    if (idx > -1) {
                        const removedSection = sections.splice(idx, 1)[0];
                        if (onUpdate) onUpdate(sections);
                        renderBlueprint(sections, list, onUpdate);
                        openScratchQuestionModal(removedSection);
                    }
                };

                groupWrapper.appendChild(item);
            });
            list.appendChild(groupWrapper);
        }
        updateStats();

        function updateStats() {
            let total = 0;
            sections.forEach(s => total += (parseInt(s.config.marks) || 0));
            const liveMarks = document.getElementById('live-marks-status');
            if (liveMarks) liveMarks.textContent = `${total} Marks`;
        }
    }
}

function renderMethodSelection() {
    const container = document.getElementById('paper-selection-container');
    if (!container) return;
    container.innerHTML = '';

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.gap = '15px';
    header.style.marginBottom = '20px';

    const backBtn = document.createElement('button');
    backBtn.textContent = '← Back';
    backBtn.className = 'btn-secondary';
    backBtn.onclick = renderPaperModeSelection;

    const title = document.createElement('h2');
    title.textContent = 'Select Method';
    title.style.margin = '0';

    header.appendChild(backBtn);
    header.appendChild(title);
    container.appendChild(header);

    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(280px, 1fr))';
    grid.style.gap = '25px';

    const manualBox = createPremiumModeBox('Manual Selection', '🖐️', 'Pick specific questions from the bank for each section.', () => {
        renderPaperSelectionUnified('manual');
    });

    const autoBox = createPremiumModeBox('Automatic Selection', '🤖', 'Quickly generate a paper based on a set pattern and units.', () => {
        renderPaperSelectionUnified('auto');
    });

    grid.appendChild(manualBox);
    grid.appendChild(autoBox);
    container.appendChild(grid);
}

function renderPaperSelectionUnified(mode) {
    const container = document.getElementById('paper-selection-container');
    if (!container) return;
    container.innerHTML = '';

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.gap = '15px';
    header.style.marginBottom = '25px';

    const backBtn = document.createElement('button');
    backBtn.textContent = '← Back';
    backBtn.className = 'btn-secondary';
    backBtn.onclick = renderMethodSelection;

    const title = document.createElement('h2');
    title.textContent = mode === 'manual' ? 'Manual Selection' : 'Automatic Generation';
    title.style.margin = '0';

    header.appendChild(backBtn);
    header.appendChild(title);
    container.appendChild(header);

    const classes = Storage.getClasses();
    const subjects = Storage.getSubjects();
    const configs = Storage.getClassConfigs();

    if (classes.length === 0) {
        container.innerHTML += '<p class="text-muted">No classes found. Please add classes in Settings.</p>';
        return;
    }

    const card = document.createElement('div');
    card.style.cssText = `
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 30px;
        max-width: 500px;
        margin: 0 auto;
        box-shadow: 0 4px 6px rgba(0,0,0,0.05);
    `;

    card.innerHTML = `
        <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #1e293b;">Select Class</label>
            <select id="unified-class-select" style="width: 100%; padding: 12px; font-size: 1.1rem; border-radius: 8px; border: 1px solid #cbd5e1;">
                <option value="">-- Choose Class --</option>
                ${classes.map(c => `<option value="${c}">${c}</option>`).join('')}
            </select>
        </div>
        <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #1e293b;">Select Subject</label>
            <select id="unified-subject-select" style="width: 100%; padding: 12px; font-size: 1.1rem; border-radius: 8px; border: 1px solid #cbd5e1;" disabled>
                <option value="">-- Select Class First --</option>
            </select>
        </div>
        <div style="margin-bottom: 30px;">
            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #1e293b;">Select Paper Type</label>
            <select id="unified-type-select" style="width: 100%; padding: 12px; font-size: 1.1rem; border-radius: 8px; border: 1px solid #cbd5e1;">
                <option value="FULL PAPER">Full Paper</option>
                <option value="OBJECTIVE">Objective</option>
                <option value="SUBJECTIVE">Subjective</option>
            </select>
        </div>
        <button id="unified-continue-btn" class="btn-primary" style="width: 100%; padding: 14px; font-size: 1.1rem; justify-content: center;" disabled>
            Continue to Configuration →
        </button>
    `;

    container.appendChild(card);

    const classSelect = card.querySelector('#unified-class-select');
    const subSelect = card.querySelector('#unified-subject-select');
    const continueBtn = card.querySelector('#unified-continue-btn');

    classSelect.addEventListener('change', () => {
        const selectedClass = classSelect.value;
        subSelect.innerHTML = '<option value="">-- Choose Subject --</option>';

        if (selectedClass) {
            const classConfig = configs[selectedClass] || {};
            const assignedSubNames = Object.keys(classConfig);
            const validSubjects = subjects.filter(s => assignedSubNames.includes(s.name));

            if (validSubjects.length > 0) {
                validSubjects.forEach(sub => {
                    const opt = document.createElement('option');
                    opt.value = sub.name;
                    opt.textContent = sub.name;
                    subSelect.appendChild(opt);
                });
                subSelect.disabled = false;
            } else {
                subSelect.innerHTML = '<option value="">No Subjects Assigned</option>';
                subSelect.disabled = true;
            }
        } else {
            subSelect.innerHTML = '<option value="">-- Select Class First --</option>';
            subSelect.disabled = true;
        }
        checkReady();
    });

    subSelect.addEventListener('change', checkReady);

    function checkReady() {
        if (classSelect.value && subSelect.value) {
            continueBtn.disabled = false;
            continueBtn.style.opacity = '1';
        } else {
            continueBtn.disabled = true;
            continueBtn.style.opacity = '0.6';
        }
    }

    continueBtn.addEventListener('click', () => {
        const type = card.querySelector('#unified-type-select').value;
        if (mode === 'manual') {
            renderPaperConfigForm(classSelect.value, subSelect.value, [], type);
        } else {
            renderAutoGeneratorModal(classSelect.value, subSelect.value, type);
        }
    });
}


function renderAutoGeneratorModal(className, subjectName, paperType = "FULL PAPER") {
    let genModal = document.getElementById('gen-modal');
    if (!genModal) {
        genModal = document.createElement('div');
        genModal.id = 'gen-modal';
        genModal.style.position = 'fixed';
        genModal.style.top = '0';
        genModal.style.left = '0';
        genModal.style.width = '100%';
        genModal.style.height = '100%';
        genModal.style.background = 'rgba(0,0,0,0.5)';
        genModal.style.zIndex = '2000';
        genModal.style.display = 'none';
        genModal.style.justifyContent = 'center';
        genModal.style.alignItems = 'center';
        document.body.appendChild(genModal);
    }

    // Fetch Data
    const cls = String(className).trim();
    const sub = String(subjectName).trim();
    const allQuestions = Storage.getQuestions();
    const relevantQuestions = allQuestions.filter(q => String(q.class).trim() === cls && String(q.subject).trim() === sub);
    const units = [...new Set(relevantQuestions.map(q => q.unit).filter(u => u && u !== 'N/A'))].sort((a, b) => parseInt(a) - parseInt(b));

    // Filter question types based on settings (Class Configs)
    const allQTypes = Storage.getQuestionTypes();
    const classConfigs = Storage.getClassConfigs();
    const allowedTypeIds = (classConfigs[className] && classConfigs[className][subjectName])
        ? classConfigs[className][subjectName]
        : ['mcq', 'short', 'long'];
    const qTypes = allQTypes.filter(t => allowedTypeIds.includes(t.id));

    // Helper: Render Unit Inputs
    const renderUnitInputs = (uniqId) => {
        let html = `<div style="margin-top:10px; padding-top:10px; border-top:1px dashed #ddd;">
            <strong style="display:block; margin-bottom:5px; font-size:0.9rem;">Questions per Unit:</strong>
            <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap:10px;">`;
        if (units.length === 0) {
            html += `<span class="text-muted" style="grid-column: 1 / -1;">No units found (questions have N/A unit)</span>`;
        }
        units.forEach(u => {
            html += `
                <div style="display:flex; align-items:center; gap:5px; font-size:0.85rem;">
                    <span>Unit ${u}:</span>
                    <input type="number" class="unit-input-${uniqId}" data-unit="${u}" value="0" min="0" style="width:40px; padding:2px;">
                </div>
            `;
        });
        html += `</div></div>`;
        return html;
    };

    genModal.innerHTML = `
        <div style="background:white; padding:25px; border-radius:8px; width:800px; max-width:95%; max-height:90vh; overflow-y:auto; position:relative;">
            <button id="close-gen-modal" style="position:absolute; top:15px; right:15px; border:none; background:none; font-size:1.5rem; cursor:pointer;">&times;</button>
            <h2 style="margin-top:0;">Automatic Paper Generator</h2>
            <p class="text-muted">Configure pattern for <strong>${subjectName} (${className})</strong></p>

            <div style="background:#f4f4f5; padding:15px; border-radius:6px; margin-bottom:20px; display:flex; gap:10px; align-items:center;">
                <label style="font-weight:bold;">Add Section:</label>
                <select id="add-sec-type" style="padding:8px; border-radius:4px; border:1px solid #ddd;">
                    ${qTypes.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                </select>
                <button id="btn-add-section" class="btn-secondary" style="background:#000; color:white; border:none;">+ Add</button>
            </div>

            <form id="auto-gen-form">
                <div id="sections-container"></div>

                <div style="text-align:right; margin-top:20px; border-top:1px solid #eee; padding-top:15px; display:flex; justify-content:flex-end; gap:10px;">
                    <button type="button" id="cancel-auto-gen" class="btn-secondary" style="padding:12px 25px; font-size:1rem; background:#eee; border:1px solid #ccc; color:#333;">Cancel</button>
                    <button type="button" id="start-auto-gen" class="btn-primary" style="padding:12px 25px; font-size:1rem;">Generate Paper</button>
                    <p id="gen-error" style="color:red; margin-top:10px; display:none;"></p>
                </div>
            </form>
        </div>
    `;

    genModal.style.display = 'flex';
    document.getElementById('close-gen-modal').onclick = () => genModal.style.display = 'none';

    // Back to Selection Button
    const autoBackBtn = document.createElement('button');
    autoBackBtn.textContent = '← Back';
    autoBackBtn.className = 'btn-secondary';
    autoBackBtn.style.cssText = "position:absolute; top:15px; left:15px; padding:5px 12px;";
    autoBackBtn.onclick = () => {
        genModal.style.display = 'none';
        renderPaperSelectionUnified('auto');
    };
    const contentDiv = genModal.querySelector('div');
    if (contentDiv) contentDiv.appendChild(autoBackBtn);
    document.getElementById('cancel-auto-gen').onclick = () => genModal.style.display = 'none';

    const container = document.getElementById('sections-container');
    let sectionCounter = 0;

    const addSection = (typeId, config = null) => {
        sectionCounter++;
        const typeObj = qTypes.find(t => t.id === typeId);
        const typeName = typeObj ? typeObj.name : typeId;
        const uniqId = Date.now() + Math.random().toString(36).substr(2, 5);

        const div = document.createElement('div');
        div.className = 'pattern-section dynamic-section';
        div.dataset.type = typeId;
        div.dataset.id = uniqId;
        div.style.cssText = "background:#fff; padding:15px; border-radius:6px; margin-bottom:15px; border:1px solid #e5e7eb; position:relative;";

        let innerFields = '';

        // Common Input: Question Label (e.g. Q1)
        const defaultLabel = config && config.label ? config.label : `Q${sectionCounter} `;
        const defaultHeader = config && config.header ? config.header : '';

        // Top Row: Title + Remove
        let headerHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; border-bottom:1px solid #eee; padding-bottom:10px;">
                <h3 style="margin:0; font-size:1rem; color:#333;">${typeName} Section</h3>
                <button type="button" class="btn-remove-sec" style="color:red; background:none; border:none; cursor:pointer; font-weight:bold;">Remove</button>
            </div>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:15px; margin-bottom:10px;">
            <div>
                <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Section Header</label>
                <input type="text" class="sec-header-title" value="${defaultHeader}" placeholder="Optional Title" style="width:100%; padding:5px;">
            </div>
            <div>
                <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">${typeId === 'long' ? 'Start From Question #' : 'Q Label'}</label>
                <input type="text" class="sec-label" value="${defaultLabel}" style="width:100%; padding:5px;">
            </div>
            `;

        if (typeId === 'mcq') {
            headerHtml += `
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Total MCQs</label>
                   <input type="number" class="sec-count" value="${config && config.count !== undefined ? config.count : 10}" min="0" style="width:100%; padding:5px;">
                </div>
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Marks Each</label>
                   <input type="number" class="sec-marks" value="${config && config.marks !== undefined ? config.marks : 1}" min="0" style="width:100%; padding:5px;">
                </div>
             `;
        } else if (typeId === 'short') {
            headerHtml += `
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Total Parts</label>
                   <input type="number" class="sec-count" value="${config && config.count !== undefined ? config.count : 8}" min="0" style="width:100%; padding:5px;">
                </div>
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">To Attempt</label>
                   <input type="number" class="sec-attempt" value="${config && config.attempt !== undefined ? config.attempt : 5}" min="0" style="width:100%; padding:5px;">
                </div>
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Marks Each</label>
                   <input type="number" class="sec-marks" value="${config && config.marks !== undefined ? config.marks : 2}" min="0" style="width:100%; padding:5px;">
                </div>
             `;
        } else if (typeId === 'long') {
            headerHtml += `
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Questions</label>
                   <input type="number" class="sec-count" value="${config && config.count !== undefined ? config.count : 3}" min="0" style="width:100%; padding:5px;">
                </div>
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">To Attempt</label>
                   <input type="number" class="sec-attempt" value="${config && config.attempt !== undefined ? config.attempt : 2}" min="0" style="width:100%; padding:5px;">
                </div>
             `;
            // Long Q specific: Parts
            // Long Q specific: Parts
            const pCount = config && config.partsCount !== undefined ? config.partsCount : 2;

            innerFields += `
            <div style="grid-column: 1 / -1; background:#f9f9f9; padding:10px; border-radius:4px; margin-top:5px;">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                    <label style="font-weight:bold; font-size:0.85rem;">Parts per Question:</label>
                    <select class="sec-parts-count" style="padding:4px;">
                        <option value="0" ${pCount === 0 ? 'selected' : ''}>None (Single Question)</option>
                        <option value="2" ${pCount === 2 ? 'selected' : ''}>2 Parts (a, b)</option>
                        <option value="3" ${pCount === 3 ? 'selected' : ''}>3 Parts (a, b, c)</option>
                    </select>
                </div>
                <div class="sec-parts-config" style="display:flex; gap:10px; flex-wrap:wrap;">
                    <!-- Populated by JS -->
                </div>
            </div>
            `;
        } else {
            // Generic
            headerHtml += `
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Total Qs</label>
                   <input type="number" class="sec-count" value="${config && config.count !== undefined ? config.count : 5}" min="0" style="width:100%; padding:5px;">
                </div>
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">To Attempt</label>
                   <input type="number" class="sec-attempt" value="${config && config.attempt !== undefined ? config.attempt : 5}" min="0" style="width:100%; padding:5px;">
                </div>
                <div>
                   <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Marks Each</label>
                   <input type="number" class="sec-marks" value="${config && config.marks !== undefined ? config.marks : 2}" min="0" style="width:100%; padding:5px;">
                </div>
             `;
        }

        // Add Numbering Option to ALL sections
        headerHtml += `
            <div>
                <label style="font-size:0.85rem; font-weight:bold; display:block; margin-bottom:5px;">Numbering</label>
                <select class="sec-numbering" style="width:100%; padding:5px;">
                    <option value="roman_paren">(i), (ii)</option>
                    <option value="roman">i, ii</option>
                    <option value="digit_paren">(1), (2)</option>
                    <option value="digit">1, 2</option>
                    <option value="alpha_lower_paren">(a), (b)</option>
                    <option value="alpha_upper_paren">(A), (B)</option>
                    <option value="urdu_paren">(الف), (ب)</option>
                </select>
            </div>
            `;

        headerHtml += `</div>`; // Close grid

        div.innerHTML = headerHtml + innerFields + (typeId === 'long' ? '' : renderUnitInputs(uniqId));
        container.appendChild(div);

        // Events
        div.querySelector('.btn-remove-sec').onclick = () => div.remove();

        if (typeId === 'long') {
            const sel = div.querySelector('.sec-parts-count');
            const countInp = div.querySelector('.sec-count');
            const cfg = div.querySelector('.sec-parts-config');

            // Change container layout for list
            cfg.style.display = 'block';
            cfg.style.maxHeight = '300px';
            cfg.style.overflowY = 'auto';

            const renderConfigs = () => {
                const pCount = parseInt(sel.value);
                const qCount = parseInt(countInp.value) || 0;
                cfg.innerHTML = '';

                // Try to get base label number?
                // const baseLbl = div.querySelector('.sec-label').value; 
                // Just use generic indexing for config.

                for (let q = 0; q < qCount; q++) {
                    let inner = '';
                    if (pCount === 0) {
                        inner = `
                            <div style="display:flex; gap:10px; align-items:center;">
                                <label style="font-size:0.8rem;">Marks: <input type="number" class="q-mark" value="10" style="width:50px;"></label>
                                <label style="font-size:0.8rem;">From Unit: <input type="number" class="q-unit" placeholder="Any" style="width:60px;"></label>
                            </div>
                        `;
                    } else {
                        for (let p = 0; p < pCount; p++) {
                            const lbl = String.fromCharCode(65 + p);
                            const defMark = p === 0 ? 5 : 4;
                            inner += `
                                <div style="display:flex; gap:10px; align-items:center; margin-top:5px; padding-top:2px;">
                                    <span style="font-size:0.8rem; font-weight:bold; width:50px;">Part ${lbl}:</span>
                                    <label style="font-size:0.8rem;">Marks: <input type="number" class="q-part-mark" data-part="${p}" value="${defMark}" style="width:50px;"></label>
                                    <label style="font-size:0.8rem;">From Unit: <input type="number" class="q-part-unit" data-part="${p}" placeholder="Any" style="width:60px;"></label>
                                </div>
                            `;
                        }
                    }

                    cfg.innerHTML += `
                        <div class="long-q-config" data-idx="${q}" style="margin-bottom:10px; border:1px solid #ccc; padding:8px; border-radius:4px; background:#fff;">
                            <div style="font-weight:bold; font-size:0.9rem; margin-bottom:5px; border-bottom:1px solid #eee;">Question ${q + 1}</div>
                            ${inner}
                        </div>
                    `;
                }
            };

            sel.onchange = renderConfigs;
            countInp.oninput = renderConfigs;
            renderConfigs();
        }
    };

    document.getElementById('btn-add-section').onclick = (e) => {
        e.preventDefault();
        const type = document.getElementById('add-sec-type').value;
        addSection(type);
    };

    // Pre-populate defaults? User requests empty.
    // addSection('mcq');
    // addSection('short'); 
    // addSection('short');
    // addSection('long');  

    // Update labels manually for defaults
    // ... logic to update labels? 
    // They are Q1, Q2, Q3, Q4 by sectionCounter.

    document.getElementById('start-auto-gen').onclick = () => {
        try {
            const sections = [];
            const sectionDivs = container.querySelectorAll('.dynamic-section');

            sectionDivs.forEach(div => {
                const type = div.dataset.type;
                const uniqId = div.dataset.id;
                const label = div.querySelector('.sec-label').value;
                const header = div.querySelector('.sec-header-title').value;
                const count = parseInt(div.querySelector('.sec-count').value) || 0;
                const numbering = div.querySelector('.sec-numbering') ? div.querySelector('.sec-numbering').value : 'roman_paren';

                // Unit Map
                const inputs = div.querySelectorAll(`.unit-input-${uniqId}`);
                const unitMap = {};
                let unitTotal = 0;
                inputs.forEach(inp => {
                    const val = parseInt(inp.value) || 0;
                    if (val > 0) {
                        unitMap[inp.dataset.unit] = val;
                        unitTotal += val;
                    }
                });

                const secData = { type, label, header, count, numbering, unitMap, unitTotal };

                if (type === 'mcq') {
                    secData.marks = parseInt(div.querySelector('.sec-marks').value) || 1;
                } else if (type === 'short') {
                    secData.attempt = parseInt(div.querySelector('.sec-attempt').value) || 0;
                    secData.marks = parseInt(div.querySelector('.sec-marks').value) || 2;
                } else if (type === 'long') {
                    secData.attempt = parseInt(div.querySelector('.sec-attempt').value) || 0;

                    const pCntInput = div.querySelector('.sec-parts-count');
                    const pVal = pCntInput ? parseInt(pCntInput.value) : 2;

                    secData.partsCount = pVal;
                    secData.hasParts = pVal > 0;
                    secData.questionsConfig = [];

                    // Iterate over individual Q configs
                    const qDivs = div.querySelectorAll('.long-q-config');
                    qDivs.forEach(qDiv => {
                        const qCfg = {};
                        if (pVal > 0) {
                            qCfg.partMarks = [];
                            qCfg.partUnits = [];
                            qDiv.querySelectorAll('.q-part-mark').forEach(inp => qCfg.partMarks.push(parseInt(inp.value) || 0));
                            qDiv.querySelectorAll('.q-part-unit').forEach(inp => {
                                const val = inp.value;
                                const u = val ? parseInt(val) : NaN;
                                qCfg.partUnits.push(isNaN(u) ? null : u);
                            });
                        } else {
                            const qMarkInp = qDiv.querySelector('.q-mark');
                            qCfg.marks = qMarkInp ? (parseInt(qMarkInp.value) || 10) : 10;

                            const qUnitInp = qDiv.querySelector('.q-unit');
                            const u = qUnitInp && qUnitInp.value ? parseInt(qUnitInp.value) : NaN;
                            qCfg.unit = isNaN(u) ? null : u;
                        }
                        secData.questionsConfig.push(qCfg);
                    });
                } else {
                    // Generic
                    secData.attempt = parseInt(div.querySelector('.sec-attempt').value) || 0;
                    secData.marks = parseInt(div.querySelector('.sec-marks').value) || 1;
                }

                sections.push(secData);
            });

            generateRandomPaper(className, subjectName, { sections }, paperType);
            genModal.style.display = 'none';
        } catch (e) {
            console.error(e);
            alert("Error generating paper: " + e.message);
        }
    };
}

function generateRandomPaper(className, subjectName, config, paperType = "FULL PAPER") {
    const cls = String(className).trim();
    const sub = String(subjectName).trim();
    const allQuestions = Storage.getQuestions();
    const relevantQuestions = allQuestions.filter(q => String(q.class).trim() === cls && String(q.subject).trim() === sub);

    // Shuffle Array Helper
    const shuffle = (array) => {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    };

    // Helper: Select N random questions
    const selectQuestions = (questions, count, unitMap, unitTotal) => {
        let selection = [];
        let pool = [...questions];

        if (unitTotal > 0) {
            Object.keys(unitMap).forEach(unit => {
                const limit = unitMap[unit];
                const unitQs = pool.filter(q => q.unit === unit);
                const picked = shuffle(unitQs).slice(0, limit);
                selection = [...selection, ...picked];

                const pickedIds = picked.map(q => q.id);
                pool = pool.filter(q => !pickedIds.includes(q.id));
            });
        }

        const remainingNeeded = count - selection.length;
        if (remainingNeeded > 0) {
            const randomPick = shuffle(pool).slice(0, remainingNeeded);
            selection = [...selection, ...randomPick];
        }
        return selection;
    };

    // Process Sections
    const generatedSections = [];

    // We need to track used question IDs globally to avoid duplicates across sections (if types overlap?)
    // Usually MCQs don't overlap with Longs. But Short vs Long could overlap if data is messy.
    // Let's assume types segregate them.

    // Pools
    let pools = {
        mcq: relevantQuestions.filter(q => q.type === 'mcq'),
        short: relevantQuestions.filter(q => q.type === 'short'),
        long: relevantQuestions.filter(q => q.type === 'long')
        // other types...
    };

    config.sections.forEach(sec => {
        const type = sec.type;
        const pool = pools[type] || [];

        let questions = [];

        if (type === 'long') {
            // New Logic for Long Questions (Single or Paired) with Per-Question Config
            const mainQCount = sec.count;

            for (let i = 0; i < mainQCount; i++) {
                const qCfg = (sec.questionsConfig && sec.questionsConfig[i]) ? sec.questionsConfig[i] : {};

                if (sec.hasParts) {
                    // Paired
                    const parts = [];
                    const pCount = sec.partsCount;

                    for (let p = 0; p < pCount; p++) {
                        const targetUnit = qCfg && qCfg.partUnits ? qCfg.partUnits[p] : null;

                        let candidatePool = pool.filter(q => !q.used);
                        if (targetUnit) {
                            candidatePool = candidatePool.filter(q => q.chapter == targetUnit || q.unit == targetUnit);
                        }

                        // Retry without unit if empty? Or strict? 
                        // User likely wants strict, but let's duplicate logic of broadening if empty currently used?
                        if (candidatePool.length === 0 && targetUnit) {
                            // strict for now, or fallback to any
                            candidatePool = pool.filter(q => !q.used);
                        }

                        if (candidatePool.length > 0) {
                            const pick = candidatePool[Math.floor(Math.random() * candidatePool.length)];
                            pick.used = true;
                            parts.push(pick);
                        }
                    }
                    if (parts.length > 0) {
                        questions.push({ isPaired: true, parts: parts });
                    }
                } else {
                    // Single Long Question
                    const targetUnit = qCfg ? qCfg.unit : null;
                    let candidatePool = pool.filter(q => !q.used);

                    if (targetUnit) {
                        candidatePool = candidatePool.filter(q => q.chapter == targetUnit || q.unit == targetUnit);
                    }

                    if (candidatePool.length === 0 && targetUnit) {
                        candidatePool = pool.filter(q => !q.used);
                    }

                    if (candidatePool.length > 0) {
                        const pick = candidatePool[Math.floor(Math.random() * candidatePool.length)];
                        pick.used = true;
                        questions.push({ question: pick, isPaired: false });
                    }
                }
            }

        } else {
            // Standard Logic (MCQ, Short only)
            // Use `selectQuestions` helper which handles unit map
            questions = selectQuestions(pool, sec.count, sec.unitMap, sec.unitTotal).map(q => ({ question: q, isPaired: false }));
        }
        // Remove used questions from the pool for the next section
        // This part needs to be outside the if/else for long questions
        // and should be based on the `questions` array that was just populated.
        const pickedIds = questions.flatMap(item => {
            if (item.isPaired) {
                return item.parts.map(p => p.id);
            } else {
                return [item.question.id];
            }
        });
        pools[type] = pools[type].filter(x => !pickedIds.includes(x.id));

        generatedSections.push({
            config: sec,
            startQNum: 0,
            questions: questions
        });
    });

    renderAutoPaperView(className, subjectName, generatedSections, null, null, paperType, null, 'A');
}

const makeTablesResizable = () => {
    const tables = document.querySelectorAll('#paper-tab table');
    tables.forEach(table => {
        const row = table.rows[0];
        if (!row) return;
        Array.from(row.cells).forEach(cell => {
            if (cell.querySelector('.resizer')) return;
            cell.style.position = 'relative';
            const resizer = document.createElement('div');
            resizer.className = 'resizer';
            resizer.style.cssText = 'width:8px; height:100%; position:absolute; right:-4px; top:0; cursor:col-resize; z-index:10;';

            resizer.addEventListener('mouseenter', () => resizer.style.borderRight = '2px solid #3b82f6');
            resizer.addEventListener('mouseleave', () => resizer.style.borderRight = 'none');

            cell.appendChild(resizer);

            let startX, startW;

            const onMouseMove = (e) => {
                requestAnimationFrame(() => {
                    const dx = e.clientX - startX;
                    cell.style.width = `${startW + dx} px`;
                });
            };

            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };

            const onMouseDown = (e) => {
                e.preventDefault();
                startX = e.clientX;
                startW = cell.getBoundingClientRect().width;
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            };

            resizer.addEventListener('mousedown', onMouseDown);
        });
    });
};

function renderPaperConfigForm(className, subjectName, initialSections = [], paperType = "FULL PAPER") {
    const container = document.getElementById('paper-selection-container');
    if (!container) return;
    container.innerHTML = '';

    // Fetch available units for this class/subject
    const cls = String(className).trim();
    const sub = String(subjectName).trim();
    const allQuestions = Storage.getQuestions();
    const relevantQs = allQuestions.filter(q => String(q.class).trim() === cls && String(q.subject).trim() === sub);
    const units = [...new Set(relevantQs.map(q => q.unit).filter(u => u && u !== 'N/A'))].sort((a, b) => parseInt(a) - parseInt(b));

    // Filter question types based on settings (Class Configs)
    const allQTypes = Storage.getQuestionTypes();
    const classConfigs = Storage.getClassConfigs();
    const allowedTypeIds = (classConfigs[className] && classConfigs[className][subjectName])
        ? classConfigs[className][subjectName]
        : ['mcq', 'short', 'long'];
    const qTypes = allQTypes.filter(t => allowedTypeIds.includes(t.id));

    const configHeader = document.createElement('div');
    configHeader.style.cssText = "background:#fff; padding:8px 15px; border-radius:8px; border:1px solid #e4e4e7; margin-bottom:10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);";

    configHeader.innerHTML = `
        <div style="display:flex; align-items:center; gap:12px; margin-bottom:10px; border-bottom:2px solid #000; padding-bottom:8px;">
            <button id="config-back-btn" class="btn-secondary" style="padding: 3px 10px; font-size: 0.85rem;">← Back</button>
            <h2 style="margin:0; font-size:1.4rem; flex:1;">Paper Blueprint: ${subjectName}</h2>
            <div style="font-weight:bold; background:#000; color:#fff; padding:4px 12px; border-radius:4px; font-size:0.9rem;">Class ${className}</div>
        </div>
        
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:15px; margin-bottom:15px; align-items: end;">
            <div class="form-group">
                <label style="font-weight:700;">Question Type</label>
                <select id="config-q-type" class="premium-select">
                    ${qTypes.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label style="font-weight:700;">Question No.</label>
                <input type="text" id="config-q-no" class="premium-input" value="Q1" placeholder="e.g. Q1">
            </div>
            <div class="form-group">
                <label style="font-weight:700;">Total Questions</label>
                <input type="number" id="config-total-qs" class="premium-input" value="10">
            </div>
            <div class="form-group">
                <label style="font-weight:700;">To Attempt</label>
                <input type="number" id="config-attempt-qs" class="premium-input" value="10">
            </div>
            <div class="form-group">
                <label style="font-weight:700;">Marks Each</label>
                <input type="number" id="config-marks" class="premium-input" value="1">
            </div>
            <div class="form-group">
                <label style="font-weight:700;">Part Numbering</label>
                <select id="config-numbering" class="premium-select">
                    <option value="roman_paren">Roman (i, ii)</option>
                    <option value="digit_paren">Digits (1, 2)</option>
                    <option value="alpha_lower_paren">English (a, b)</option>
                    <option value="urdu_paren">Urdu (الف, ب)</option>
                </select>
            </div>
            <div class="form-group" style="grid-column: span 2;">
                <label style="font-weight:700; display:block; margin-bottom:8px;">Select Units to Load</label>
                <div id="unit-checkboxes" style="display:flex; flex-wrap:wrap; gap:8px; padding:8px; background:#f9fafb; border:1px solid #e5e7eb; border-radius:6px; min-height:42px; align-items:center;">
                    ${units.length > 0 ? units.map(u => `
                        <label class="unit-check-label" style="padding: 4px 10px; margin:0;">
                            <input type="checkbox" class="unit-check" value="${u}" checked>
                            <span style="font-size:0.8rem;">Unit ${u}</span>
                        </label>
                    `).join('') : '<span class="text-muted" style="font-size:0.8rem;">No units found.</span>'}
                </div>
            </div>
        </div>

        <div style="display:flex; gap:15px;">
            <button id="load-questions-btn" class="btn-primary" style="flex:1.5; padding:14px; font-size:1rem; letter-spacing:0.5px; box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);">
                🔍 LOAD QUESTIONS FROM BANK
            </button>
            <button id="preview-paper-btn" class="btn-secondary" style="flex:1; padding:14px; font-size:1rem; border:2px solid #000; background:transparent; color:#000;">
                👁️ PREVIEW FINAL PAPER
            </button>
        </div>
    `;

    // Add some styles for the premium look
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
        .premium-select, .premium-input {
            width: 100%;
            padding: 10px 12px;
            border: 1px solid #d1d5db;
            border-radius: 6px;
            font-size: 0.95rem;
            transition: border-color 0.2s, box-shadow 0.2s;
        }
        .premium-select:focus, .premium-input:focus {
            border-color: #000;
            box-shadow: 0 0 0 3px rgba(0, 0, 0, 0.05);
            outline: none;
        }
        .unit-check-label {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            padding: 6px 12px;
            background: #fff;
            border: 1px solid #d1d5db;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 500;
            transition: all 0.2s;
            user-select: none;
        }
        .unit-check-label:hover {
            border-color: #000;
            background: #f3f4f6;
        }
    `;
    document.head.appendChild(styleSheet);

    const selectionArea = document.createElement('div');
    selectionArea.id = 'selection-pool-area';
    selectionArea.style.cssText = "margin-top:15px; display:none; border-top:2px solid #000; padding-top:15px;";
    selectionArea.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
            <h3 style="margin:0; font-size:1.25rem;">Select Questions to Add</h3>
            <div style="font-size:0.9rem; color:#6b7280;" id="qs-found-count"></div>
        </div>
        <div id="selection-list-container" style="background:#fff; border:1px solid #e4e4e7; border-radius:8px; overflow:hidden; max-height:600px; overflow-y:auto; box-shadow:0 10px 15px -3px rgba(0,0,0,0.1);">
            <table style="width:100%; border-collapse:collapse; table-layout:fixed;">
                <thead style="background:#f9fafb; position:sticky; top:0; z-index:10; border-bottom:2px solid #e5e7eb;">
                    <tr>
                        <th style="padding:12px; width:50px; text-align:center;"><input type="checkbox" id="select-all-qs" style="width:18px; height:18px;"></th>
                        <th style="padding:12px; text-align:left;">Question Content</th>
                        <th style="padding:12px; width:80px; text-align:center;">Unit</th>
                    </tr>
                </thead>
                <tbody id="qs-pool-body"></tbody>
            </table>
        </div>
        <div style="margin-top:20px; display:flex; justify-content:center;">
            <button id="add-selected-btn" class="btn-primary" style="padding:15px 40px; font-size:1.1rem; border-radius:30px; background:#000; box-shadow:0 10px 15px -3px rgba(0,0,0,0.2);">
                ➕ ADD SELECTED QUESTIONS TO BLUEPRINT
            </button>
        </div>
    `;

    const summaryArea = document.createElement('div');
    summaryArea.id = 'paper-summary-area';
    summaryArea.style.cssText = "margin-top:20px; background:#fff; padding:20px; border-radius:12px; border:2px solid #000; box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);";
    summaryArea.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <h3 style="margin:0; font-size:1.3rem; display:flex; align-items:center; gap:10px;">
                📋 Paper Build Order
            </h3>
            <span id="total-sections-badge" style="background:#f3f4f6; padding:4px 12px; border-radius:20px; font-size:0.85rem; font-weight:700;">0 Sections</span>
        </div>
        <div id="paper-sections-list">
            <div style="text-align:center; padding:40px; color:#9ca3af; border:2px dashed #e5e7eb; border-radius:8px;">
                <div style="font-size:2rem; margin-bottom:10px;">📂</div>
                Your paper blueprint is empty. Load and add questions above to begin.
            </div>
        </div>
    `;

    container.appendChild(configHeader);
    container.appendChild(selectionArea);
    container.appendChild(summaryArea);

    // Back Button Logic
    document.getElementById('config-back-btn').onclick = () => {
        if (paperSections.length > 0) {
            if (!confirm('Going back will clear your current blueprint. Continue?')) return;
        }
        renderPaperSelectionUnified('manual');
    };

    let paperSections = initialSections || [];

    // Load Questions Logic
    document.getElementById('load-questions-btn').onclick = () => {
        const type = document.getElementById('config-q-type').value;
        const selectedUnits = Array.from(document.querySelectorAll('.unit-check:checked')).map(cb => cb.value);

        const tbody = document.getElementById('qs-pool-body');
        const countDisplay = document.getElementById('qs-found-count');
        selectionArea.style.display = 'block';
        tbody.innerHTML = '<tr><td colspan="3" style="padding:40px; text-align:center;">Searching...</td></tr>';

        const filtered = allQuestions.filter(q =>
            String(q.class).trim() === cls &&
            String(q.subject).trim() === sub &&
            q.type === type &&
            (selectedUnits.length === 0 || selectedUnits.includes(String(q.unit)))
        );

        countDisplay.textContent = `Found ${filtered.length} questions`;

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="padding:40px; text-align:center; color:#9ca3af;">No questions match your criteria in the bank.</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(q => `
            <tr style="border-bottom:1px solid #f3f4f6; transition:background 0.2s;">
                <td style="padding:15px; text-align:center;">
                    <input type="checkbox" class="q-select-check" value="${q.id}" style="width:18px; height:18px;">
                </td>
                <td style="padding:15px;">
                    <div style="display:flex; justify-content:space-between; gap:20px;">
                        <span style="flex:1;">${q.textEn}</span>
                        ${q.textUr ? `<span class="urdu-text" style="flex:1; text-align:right;">${q.textUr}</span>` : ''}
                    </div>
                </td>
                <td style="padding:15px; text-align:center; font-weight:600; color:#4b5563;">U-${q.unit || 'N/A'}</td>
            </tr>
        `).join('');

        document.getElementById('select-all-qs').onchange = (e) => {
            document.querySelectorAll('.q-select-check').forEach(cb => cb.checked = e.target.checked);
        };

        selectionArea.scrollIntoView({ behavior: 'smooth' });
    };

    // Add selected to paper
    document.getElementById('add-selected-btn').onclick = () => {
        const selectedIds = Array.from(document.querySelectorAll('.q-select-check:checked')).map(cb => cb.value);
        if (selectedIds.length === 0) {
            alert('Please select at least one question from the list.');
            return;
        }

        const type = document.getElementById('config-q-type').value;
        const label = document.getElementById('config-q-no').value;
        const total = parseInt(document.getElementById('config-total-qs').value) || selectedIds.length;
        const attempt = parseInt(document.getElementById('config-attempt-qs').value) || total;
        const marks = parseInt(document.getElementById('config-marks').value) || 1;
        const numbering = document.getElementById('config-numbering').value;

        const questions = selectedIds.map(id => allQuestions.find(q => q.id === id));

        paperSections.push({
            config: { type, label, count: total, attempt, marks, numbering, header: '' },
            questions: questions.map(q => ({ question: q, isPaired: false }))
        });

        renderSectionsSummary();
        selectionArea.style.display = 'none';

        const currentNum = parseInt(label.replace(/\D/g, '')) || 1;
        document.getElementById('config-q-no').value = `Q${currentNum + 1} `;

        summaryArea.scrollIntoView({ behavior: 'smooth' });
    };

    const renderSectionsSummary = () => {
        const list = document.getElementById('paper-sections-list');
        const badge = document.getElementById('total-sections-badge');
        badge.textContent = `${paperSections.length} Section${paperSections.length !== 1 ? 's' : ''}`;

        if (paperSections.length === 0) {
            list.innerHTML = `
                <div style="text-align:center; padding:40px; color:#9ca3af; border:2px dashed #e5e7eb; border-radius:8px;">
                    <div style="font-size:2rem; margin-bottom:10px;">📂</div>
                    Your paper blueprint is empty. Load and add questions above to begin.
                </div>
            `;
            return;
        }

        list.innerHTML = paperSections.map((sec, idx) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:15px; border:1px solid #e5e7eb; margin-bottom:12px; border-radius:8px; background:#fff; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
                <div style="display:flex; align-items:center; gap:15px;">
                    <div style="background:#000; color:#fff; width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:bold;">${idx + 1}</div>
                    <div>
                        <div style="font-weight:800; font-size:1.1rem;">${sec.config.label}: ${sec.config.type.toUpperCase()}</div>
                        <div style="font-size:0.85rem; color:#6b7280;">
                            ${sec.questions.length} Selected • Attempt ${sec.config.attempt}/${sec.config.count} • ${sec.config.marks} Marks Each
                        </div>
                    </div>
                </div>
                <button class="btn-icon" style="color:#ef4444; width:32px; height:32px; border:1px solid #fee2e2; border-radius:6px; background:#fef2f2;" onclick="removeSection(${idx})">🗑️</button>
            </div>
        `).join('');
    };

    window.removeSection = (idx) => {
        paperSections.splice(idx, 1);
        renderSectionsSummary();
    };

    // Initial render if we have data
    if (paperSections.length > 0) renderSectionsSummary();

    // Preview Final Paper
    document.getElementById('preview-paper-btn').onclick = () => {
        if (paperSections.length === 0) {
            alert('Add some sections first!');
            return;
        }
        renderAutoPaperView(className, subjectName, paperSections, null, () => {
            if (confirm('Going back to selection will clear your current blueprint. Continue?')) {
                renderPaperModeSelection();
            }
        }, paperType, () => renderPaperConfigForm(className, subjectName, paperSections, paperType), 'A');
    };
}

function generatePaperInternal(classVal, subjectVal) {
    // Logic extracted from old generatePaper
    const allQuestions = Storage.getQuestions();
    const relevantQuestions = allQuestions.filter(q => q.class === classVal && q.subject === subjectVal);

    if (relevantQuestions.length === 0) {
        alert('No questions found for this Class and Subject.');
        return;
    }

    const mcqs = relevantQuestions.filter(q => q.type === 'mcq');
    const shortQs = relevantQuestions.filter(q => q.type === 'short');
    const longQs = relevantQuestions.filter(q => q.type === 'long');

    renderPaperView(classVal, subjectVal, mcqs, shortQs, longQs);
}

function renderPaperView(className, subjectName, mcqs, shortQs, longQs) {
    const schoolInfo = Storage.getSchoolInfo();
    const paperTab = document.getElementById('paper-tab');

    let html = `
        <div class="paper-actions" style="margin-bottom: 20px; display:flex; align-items:center; flex-wrap:wrap; gap:10px;">
            <button class="btn-secondary back-btn">Back to Selection</button>
            <button id="print-portrait-btn" class="btn-primary">Print in Portrait Style</button>
            <button id="print-landscape-btn" class="btn-primary">Print in Landscape Style</button>
            <button id="export-word-btn" class="btn-secondary" style="background: #2b5797; color: white; border: none;">📝 Export as MS Word</button>
            
            <div style="display: flex; align-items: center; gap: 10px; margin-left: auto; background: #f1f5f9; padding: 5px 15px; border-radius: 8px; border: 1px solid #e2e8f0;">
                <span style="font-size: 0.8rem; font-weight: 600; color: #475569;">Font Size:</span>
                <input type="range" class="font-size-slider" min="0.7" max="1.5" step="0.05" value="1.05" style="width: 100px; cursor: pointer;">
                <span class="font-size-val" style="font-size: 0.8rem; font-weight: 700; width: 35px; color: #1e293b;">1.05</span>
            </div>
        </div>
        <div class="paper-output" style="--q-font-size: 1.05rem;">
            <style>
                .editable-field:hover { background: #f0f9ff; outline: 1px dashed #ccc; cursor: text; }
                .editable-field:focus { background: #fffbe6; outline: 2px solid #fbbf24; }
                .paper-question .q-text-en, .paper-question .q-text-ur { font-size: var(--q-font-size) !important; }
                .paper-options { font-size: calc(var(--q-font-size) * 0.9) !important; }
            </style>
            <div class="paper-header" style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; border-bottom: 2px solid black; margin-bottom: 8px;">
                <div style="width: 80px; text-align: left;">
                    ${schoolInfo.monogram ? `<img src="${schoolInfo.monogram}" style="height: 70px; width: 70px; object-fit: contain;">` : ''}
                </div>
                <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
                    <div style="display: flex; flex-direction: column; align-items: flex-start; width: max-content; padding-top: 10px; padding-left: 20px; position: relative;">
                        <!-- Row 1: School Name + Version -->
                        <div style="display: flex; align-items: baseline; gap: 15px; margin-bottom: 2px;">
                            <h1 class="editable-field" contenteditable="true" style="margin:0; text-transform:uppercase; font-size: 1.2rem; white-space: nowrap;">
                                ${schoolInfo.name || 'SCHOOL NAME'}
                            </h1>
                            <span style="background-color: black !important; color: white !important; padding: 1px 6px; border-radius: 4px; font-size: 0.8rem; font-weight: bold; border: 1px solid black; white-space: nowrap; print-color-adjust: exact; -webkit-print-color-adjust: exact;">Version A</span>
                        </div>
                    
                        <!-- Row 2: Class, Subject, Paper Type, Code -->
                        <div style="display: flex; gap: 20px; font-weight: bold; font-size: 0.9rem; margin-bottom: 2px; text-transform: uppercase;">
                            <span>CLASS: <span class="editable-field" contenteditable="true">${className}</span></span>
                            <span>SUBJECT: <span class="editable-field" contenteditable="true">${subjectName}</span></span>
                            <span>PAPER TYPE: <span class="editable-field" contenteditable="true">FULL PAPER</span></span>
                            <span>PAPER CODE: <span class="editable-field" contenteditable="true">${Math.floor(1000 + Math.random() * 9000)}</span></span>
                        </div>

                        <!-- Row 3: Marks and Time -->
                        <div style="display: flex; gap: 40px; font-weight: bold; font-size: 0.9rem; text-transform: uppercase;">
                            <span>TOTAL MARKS: <span class="editable-field" contenteditable="true">100</span></span>
                            <span>TOTAL TIME: <span class="editable-field" contenteditable="true">3 HOURS</span></span>
                        </div>
                    </div>
                </div>
                <div style="width: 80px;"></div>
            </div>
            `;

    // Helper to render question row with wrap logic
    const renderQRow = (idx, q) => {
        const extractImages = (html) => {
            const temp = document.createElement('div');
            temp.innerHTML = html || '';
            const imgs = Array.from(temp.querySelectorAll('img')).map(i => i.outerHTML);
            temp.querySelectorAll('img').forEach(i => i.remove());
            return { text: temp.innerHTML, imgs };
        };
        const enD = extractImages(q.textEn);
        const urD = extractImages(q.textUr);
        const arD = extractImages(q.textAr);
        const allImgs = [...enD.imgs, ...urD.imgs, ...arD.imgs].join('');

        const displayLabel = (q.partNumbering && q.partNumbering !== 'none')
            ? getPartLabel(q.partNumbering, q.partStyle || 'roman_paren')
            : `${idx + 1}.`;

        return `
            <table class="paper-question" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border-left: 1pt solid black; border-right: 1pt solid black; border-bottom: 1pt solid black; margin: 0; page-break-inside: avoid;">
                <tr>
                    <td style="width: 40px; border-right: 1pt solid black; text-align: center; font-weight: bold; vertical-align: top; padding: 4px;">${displayLabel}</td>
                    <td style="padding: 0; vertical-align: top;">
                        <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                            <tr>
                                ${enD.text ? `<td class="english-text q-text-en editable-field" contenteditable="true" style="text-align: left; padding: 4px; font-weight: bold;">${enD.text}</td>` : ''}
                                ${urD.text ? `<td class="urdu-text q-text-ur editable-field" contenteditable="true" style="text-align: right; width: ${enD.text ? '45%' : '100%'}; padding: 4px; font-weight: bold; ${enD.text ? 'border-left: 1pt solid black;' : ''}">${urD.text}</td>` : ''}
                                ${arD.text ? `<td class="arabic-text q-text-ar editable-field" contenteditable="true" style="text-align: right; width: ${enD.text || urD.text ? '45%' : '100%'}; padding: 4px; font-weight: bold; ${enD.text || urD.text ? 'border-left: 1pt solid black;' : ''}">${arD.text}</td>` : ''}
                            </tr>
                        </table>
                        ${allImgs ? `<div style="text-align: center; padding: 3px 0; border-top: 1pt solid black;">${allImgs}</div>` : ''}
                        ${(q.options && q.options.length > 0) ? renderDynamicOptions(q) : ''}
                    </td>
                </tr>
            </table>
            `;
    };

    const renderDynamicOptions = (q) => {
        const cols = parseInt(q.cols) || 4;
        const width = (100 / cols) + '%';

        let optsHtml = '<table cellspacing="0" cellpadding="4" style="width:100%; border-collapse: collapse; border: none; margin-top: 0;"><tr>';
        q.options.forEach((opt, i) => {
            if (i > 0 && i % cols === 0) optsHtml += '</tr><tr>';
            const label = String.fromCharCode(65 + i);
            const isTableEdge = (i + 1) % cols === 0;
            optsHtml += `<td style="width:${width}; border: 1pt solid black; border-top: none; border-left: none; border-bottom: none; ${isTableEdge ? 'border-right: none;' : ''} vertical-align: top; padding: 2px 4px;">
                <div style="display: flex; justify-content: space-between; align-items: baseline; width: 100%; gap: 5px;">
                    <div style="text-align: left; white-space: nowrap;">
                        (${label}) ${opt.en ? `<span class="editable-field english-text" contenteditable="true">${opt.en}</span>` : ''}
                    </div>
                    <div style="text-align: right; flex: 1;">
                        ${opt.ur ? `<span class="editable-field urdu-text" contenteditable="true" style="display: block;">${opt.ur}</span>` : ''}
                        ${opt.ar ? `<span class="editable-field arabic-text" contenteditable="true" style="display: block;">${opt.ar}</span>` : ''}
                    </div>
                </div>
            </td>`;
        });
        const remaining = q.options.length % cols;
        if (remaining > 0) {
            const fillCount = cols - remaining;
            for (let k = 0; k < fillCount; k++) {
                const isTableEdge = (remaining + k + 1) % cols === 0;
                optsHtml += `<td style="width:${width}; border: 1pt solid black; border-top: none; border-left: none; border-bottom: none; ${isTableEdge ? 'border-right: none;' : ''}"></td>`;
            }
        }

        optsHtml += '</tr></table>';

        return `
            <div class="paper-options" style="padding: 0; border-top: 1pt solid black;">
                ${optsHtml}
            </div>
            `;
    };

    if (mcqs.length > 0) {
        html += `<div class="paper-section" style="margin-top: 5px;">
            <h3 style="border: 1pt solid black; padding: 2px 5px; margin: 0; font-size: 1rem; text-transform: uppercase; background: #f8f9fa;">Q1. Multiple Choice Questions</h3>`;
        mcqs.forEach((q, idx) => {
            html += renderQRow(idx, q);
        });
        html += `</div>`;
    }

    if (shortQs.length > 0) {
        html += `<div class="paper-section" style="margin-top: 10px;">
        <h3 style="border: 1pt solid black; padding: 2px 5px; margin: 0; font-size: 1rem; text-transform: uppercase; background: #f8f9fa;">Q2. Short Questions</h3>`;
        shortQs.forEach((q, idx) => {
            html += renderQRow(idx, q);
        });
        html += `</div > `;
    }

    if (longQs.length > 0) {
        html += `<div class="paper-section" style="margin-top: 10px;">
        <h3 style="border: 1pt solid black; padding: 2px 5px; margin: 0; font-size: 1rem; text-transform: uppercase; background: #f8f9fa;">Q3. Long Questions</h3>`;
        longQs.forEach((q, idx) => {
            html += renderQRow(idx, q);
        });
        html += `</div > `;
    }

    html += `</div > `;
    const pContainer = document.getElementById('paper-selection-container');
    const target = pContainer || paperTab;
    target.innerHTML = html;

    // Listeners for Portrait/Landscape/Back
    target.querySelector('.back-btn').onclick = () => renderPaperClassSelection();

    const setOrientationAndPrint = (ori) => {
        let style = document.getElementById('print-orientation-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'print-orientation-style';
            document.head.appendChild(style);
        }
        style.textContent = `
            @page { size: ${ori}; margin: 1cm; }
            @media print {
                .paper-question img { max-width: 100% !important; margin: 10px auto !important; }
            }
        `;
        window.print();
    };

    target.querySelector('#print-portrait-btn').onclick = () => setOrientationAndPrint('portrait');
    target.querySelector('#print-landscape-btn').onclick = () => setOrientationAndPrint('landscape');

    target.querySelector('#export-word-btn').onclick = () => {
        const content = target.querySelector('.paper-output');
        const fontSize = content.style.getPropertyValue('--q-font-size') || '1.05rem';
        const fileName = `${className}_${subjectName}_Paper.doc`;
        const styles = `
            <style>
                @page { margin: 15mm; }
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: ${fontSize}; }
                table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; width: 100%; }
                td { mso-line-height-rule: exactly; }
                .urdu-text { direction: rtl; font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', serif; font-size: 1.25em; }
                .paper-question { border: 1pt solid black; border-top: none; mso-border-alt: solid black 1.0pt; }
                .paper-section h3 { border: 1pt solid black; background: #f8f9fa; text-transform: uppercase; font-size: 1.1em; padding: 5px; mso-border-alt: solid black 1.0pt; }
                .q-text-en, .q-text-ur { font-size: ${fontSize} !important; }
                .editable-field { border: none !important; }
                h1 { white-space: nowrap !important; line-height: 1.2; mso-line-height-rule: exactly; }
            </style>
        `;
        const header = "<html xmlns:v='urn:schemas-microsoft-com:vml' xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns:m='http://schemas.microsoft.com/office/2004/12/omml' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->" + styles + "</head><body>";
        const footer = "</body></html>";
        const html = header + content.innerHTML + footer;
        const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
    };

    // Font Size Slider Logic
    const slider = target.querySelector('.font-size-slider');
    const valDisplay = target.querySelector('.font-size-val');
    const outputCont = target.querySelector('.paper-output');
    if (slider && outputCont) {
        slider.oninput = () => {
            valDisplay.textContent = slider.value;
            outputCont.style.setProperty('--q-font-size', slider.value + 'rem');
        };
    }

    // Render MathJax
    renderMath(target);
}

function renderAutoPaperView(className, subjectName, sections, targetContainer = null, onBack = null, paperType = "", onAddMore = null, paperVer = null) {
    if (!sections || sections.length === 0) return;
    const schoolInfo = Storage.getSchoolInfo();
    const projectVersion = "v1.4.0"; // From version.json

    // Paper Code Logic
    const subjectCodes = Storage.getSubjectCodes();
    const subjectCode = subjectCodes[subjectName];

    // Priority: 1. Subject-specific code from settings. 2. Randomly generated persistent code for this paper.
    const pKey = `paperCode_instance_${className}_${subjectName}`;
    let paperId = localStorage.getItem(pKey);

    if (subjectCode) {
        paperId = subjectCode;
    } else if (!paperId) {
        paperId = Math.floor(1000 + Math.random() * 9000);
        localStorage.setItem(pKey, paperId);
    }

    // Calculate total marks based on attempts
    const totalMarks = sections.reduce((sum, sec, idx, arr) => {
        // Only count each group's total once
        const isFirst = arr.findIndex(s => String(s.config.label).trim() === String(sec.config.label).trim() && s.config.type === sec.config.type) === idx;
        if (!isFirst) return sum;
        const filtered = arr.filter(s => String(s.config.label).trim() === String(sec.config.label).trim() && s.config.type === sec.config.type);
        const attempt = parseInt(sec.config.attempt) || filtered.length;
        const marks = parseInt(sec.config.marks) || 0;
        return sum + (marks * attempt);
    }, 0);

    let html = `
        <div class="paper-actions" style="margin-bottom: 20px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
            <button class="btn-secondary back-btn">Back to Selection</button>
            <button id="print-paper-btn" class="btn-primary">🖨️ Print Paper</button>
            <button id="export-word-btn" class="btn-secondary" style="background: #2b5797; color: white; border: none;">📝 Export as MS Word</button>
            <button id="shuffle-mcqs-btn" class="btn-secondary" style="background: #f59e0b; color: white; border: none;">🔀 Shuffle MCQs ${paperVer ? `(Version ${paperVer})` : ''}</button>
            
            <div style="display: flex; align-items: center; gap: 10px; margin-left: auto; background: #f1f5f9; padding: 5px 15px; border-radius: 8px; border: 1px solid #e2e8f0;">
                <span style="font-size: 0.8rem; font-weight: 600; color: #475569;">Font Size:</span>
                <input type="range" class="font-size-slider" min="0.7" max="1.5" step="0.05" value="1.1" style="width: 100px; cursor: pointer;">
                <span class="font-size-val" style="font-size: 0.8rem; font-weight: 700; width: 35px; color: #1e293b;">1.1</span>
            </div>
        </div>
        <div class="paper-output" style="--q-font-size: 1.1rem;">
            <style>
                .editable-field:hover { background: #f0f9ff; outline: 1px dashed #ccc; cursor: text; }
                .editable-field:focus { background: #fffbe6; outline: 2px solid #fbbf24; }
                .paper-question .q-text-en, .paper-question .q-text-ur { font-size: var(--q-font-size) !important; }
                .paper-options { font-size: calc(var(--q-font-size) * 0.85) !important; }
            </style>
            <div class="paper-header" style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 5px; border-bottom: 2px solid black; margin-bottom: 10px;">
                <div style="width: 160px; text-align: right; padding-right: 30px;">
                    ${schoolInfo.monogram ? `<img src="${schoolInfo.monogram}" style="height: 70px; width: 70px; object-fit: contain;">` : ''}
                </div>
                <div style="flex: 1; display: flex; flex-direction: column; align-items: center;">
                    <div style="display: flex; flex-direction: column; align-items: flex-start; width: max-content; padding-top: 10px; padding-left: 20px; position: relative;">
                        <!-- Row 1: School Name + Version -->
                        <div style="display: flex; align-items: baseline; gap: 15px; margin-bottom: 2px;">
                            <h1 class="editable-field" contenteditable="true" style="margin:0; text-transform:uppercase; font-size: 1.2rem; white-space: nowrap;">
                                ${schoolInfo.name || 'SCHOOL NAME'}
                            </h1>
                            ${paperVer ? `<span style="background-color: black !important; color: white !important; padding: 1px 6px; border-radius: 4px; font-size: 0.8rem; font-weight: bold; border: 1px solid black; white-space: nowrap; print-color-adjust: exact; -webkit-print-color-adjust: exact;">Version ${paperVer}</span>` : ''}
                        </div>
                    
                        <!-- Row 2: Class, Subject, Paper Type -->
                        <div style="display: flex; gap: 20px; font-weight: bold; font-size: 0.95rem; margin-bottom: 2px; text-transform: uppercase;">
                            <span>CLASS: <span class="editable-field" contenteditable="true">${className}</span></span>
                            <span>SUBJECT: <span class="editable-field" contenteditable="true">${subjectName}</span></span>
                            <span>PAPER TYPE: <span class="editable-field" contenteditable="true">${paperType || 'FULL PAPER'}</span></span>
                        </div>

                        <!-- Row 3: Marks, Time, and Code -->
                        <div style="display: flex; gap: 20px; font-weight: bold; font-size: 0.95rem; text-transform: uppercase;">
                            <span>TOTAL MARKS: <span class="editable-field" contenteditable="true">${totalMarks}</span></span>
                            <span>TOTAL TIME: <span class="editable-field" contenteditable="true">${(() => {
            const times = Storage.getPaperTimes();
            const pType = (paperType || 'FULL PAPER').toUpperCase();
            const key = `${className}_${subjectName}_${pType}`;
            return times[key] || '3 HOURS';
        })()}</span></span>
                            <span>PAPER CODE: <span class="editable-field" contenteditable="true">${paperId}</span></span>
                        </div>
                    </div>
                </div>
                <div style="width: 80px;"></div>
            </div>
    `;

    // Helpers
    const renderDynamicOptions = (q) => {
        const cols = parseInt(q.cols) || 4;
        const width = (100 / cols) + '%';

        let optsHtml = '<table cellspacing="0" cellpadding="4" style="width:100%; border-collapse: collapse; border: none; margin-top: 0;"><tr>';
        q.options.forEach((opt, i) => {
            if (i > 0 && i % cols === 0) optsHtml += '</tr><tr>';
            const label = String.fromCharCode(65 + i);
            const isTableEdge = (i + 1) % cols === 0;
            optsHtml += `<td style="width:${width}; border: 1pt solid black; border-top: none; border-left: none; border-bottom: none; ${isTableEdge ? 'border-right: none;' : ''} vertical-align: top; padding: 2px 4px;">
                <div style="display: flex; justify-content: space-between; align-items: baseline; width: 100%; gap: 5px;">
                    <div style="text-align: left; white-space: nowrap;">
                        (${label}) ${opt.en ? `<span class="editable-field english-text" contenteditable="true">${opt.en}</span>` : ''}
                    </div>
                    <div style="text-align: right; flex: 1;">
                        ${opt.ur ? `<span class="editable-field urdu-text" contenteditable="true" style="display: block;">${opt.ur}</span>` : ''}
                        ${opt.ar ? `<span class="editable-field arabic-text" contenteditable="true" style="display: block;">${opt.ar}</span>` : ''}
                    </div>
                </div>
            </td>`;
        });
        const remaining = q.options.length % cols;
        if (remaining > 0) {
            const fillCount = cols - remaining;
            for (let k = 0; k < fillCount; k++) {
                const isTableEdge = (remaining + k + 1) % cols === 0;
                optsHtml += `<td style="width:${width}; border: 1pt solid black; border-top: none; border-left: none; border-bottom: none; ${isTableEdge ? 'border-right: none;' : ''}"></td>`;
            }
        }

        optsHtml += '</tr></table>';

        return `
            <div class="paper-options" style="padding: 0; border-top: 1pt solid black; font-family: 'Inter', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', sans-serif;">
                ${optsHtml}
            </div>
            `;
    };

    const extractImages = (html) => {
        const temp = document.createElement('div');
        temp.innerHTML = html || '';
        const imgs = Array.from(temp.querySelectorAll('img')).map(i => i.outerHTML);
        temp.querySelectorAll('img').forEach(i => i.remove());
        return { text: temp.innerHTML, imgs };
    };

    // Render Logic
    let currentGroupType = null;
    let currentGroupLabel = null;
    let idxWithinGroup = 1;
    const allTypes = Storage.getQuestionTypes();

    sections.forEach((sec) => {
        const typeObj = allTypes.find(t => t.id === sec.config.type);
        const typeName = typeObj ? typeObj.name : sec.config.type;

        // Group Header
        if (sec.config.label !== currentGroupLabel || sec.config.type !== currentGroupType) {
            currentGroupLabel = sec.config.label;
            currentGroupType = sec.config.type;
            idxWithinGroup = 1;

            const filteredGroup = sections.filter(s => String(s.config.label).trim() === String(sec.config.label).trim() && s.config.type === sec.config.type);
            const totalCount = filteredGroup.length;
            const attemptCount = parseInt(sec.config.attempt) || totalCount;
            const perQMarks = parseInt(sec.config.marks) || 0;
            const groupTotal = perQMarks * attemptCount;
            const cleanLabel = String(sec.config.label).replace(/^q\.?\s*/i, '').trim();

            const urduMap = { 1: "ایک", 2: "دو", 3: "تین", 4: "چار", 5: "پانچ", 6: "چھ", 7: "سات", 8: "آٹھ", 9: "نو", 10: "دس" };
            const countUrdu = urduMap[attemptCount] || attemptCount;
            let urduInst = (sec.config.type === 'mcq' || (typeObj && typeObj.category === 'objective')) ? "درست جواب کا انتخاب کریں۔" : `${countUrdu} سوالات کے جوابات تحریر کریں۔`;

            html += `
                <div contenteditable="true" spellcheck="false" style="border: 1px solid black; padding: 2px 5px; margin: 0; font-weight: bold; font-size: 1rem; line-height: 1.2; clear: both; page-break-after: avoid; outline: none; display: flex; justify-content: space-between; align-items: baseline; transition: background 0.2s;">
                    <div>
                        <span class="editable-field" contenteditable="true" style="text-transform: uppercase;">Q.${cleanLabel}. ${typeName}</span>
                        <span class="editable-field" contenteditable="true" style="font-weight: normal; margin-left: 10px; font-size: 0.85rem;">(Attempt any ${attemptCount}) ${perQMarks} x ${attemptCount} = ${groupTotal}</span>
                    </div>
                    <div class="urdu-text" style="direction: rtl;">${urduInst}</div>
                </div>
            `;
        }

        sec.questions.forEach((qObj) => {
            const q = qObj.question;
            const enD = extractImages(q.textEn);
            const urD = extractImages(q.textUr);
            const arD = extractImages(q.textAr);
            const allImgs = [...enD.imgs, ...urD.imgs, ...arD.imgs].join('');

            let displayLabel = (q.partNumbering && q.partNumbering !== 'none')
                ? getPartLabel(q.partNumbering, q.partStyle || sec.config.numbering)
                : `${idxWithinGroup}.`;

            html += `
                <table class="paper-question" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border-left: 1pt solid black; border-right: 1pt solid black; border-bottom: 1pt solid black; margin: 0; page-break-inside: avoid; font-family: 'Inter', 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', sans-serif;">
                    <tr>
                        <td style="width: 40px; border-right: 1pt solid black; text-align: center; font-weight: bold; vertical-align: top; padding: 4px;">${displayLabel}</td>
                        <td style="padding: 0; vertical-align: top;">
                            <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse;">
                                <tr>
                                    ${enD.text ? `<td class="english-text q-text-en editable-field" contenteditable="true" style="text-align: left; padding: 4px; font-weight: bold;">${enD.text}</td>` : ''}
                                    ${urD.text ? `<td class="urdu-text q-text-ur editable-field" contenteditable="true" style="text-align: right; width: ${enD.text ? '45%' : '100%'}; padding: 4px; font-weight: bold; ${enD.text ? 'border-left: 1pt solid black;' : ''}">${urD.text}</td>` : ''}
                                    ${arD.text ? `<td class="arabic-text q-text-ar editable-field" contenteditable="true" style="text-align: right; width: ${enD.text || urD.text ? '45%' : '100%'}; padding: 4px; font-weight: bold; ${enD.text || urD.text ? 'border-left: 1pt solid black;' : ''}">${arD.text}</td>` : ''}
                                </tr>
                            </table>
                            ${allImgs ? `<div style="text-align: center; padding: 3px 0; border-top: 1pt solid black;">${allImgs}</div>` : ''}
                            ${(q.options && q.options.length > 0) ? renderDynamicOptions(q) : ''}
                        </td>
                    </tr>
                </table>
            `;
            idxWithinGroup++;
        });
    });

    html += `</div>`; // Close output

    const container = targetContainer || document.getElementById('paper-selection-container');
    container.innerHTML = html;

    // Font Size Slider Logic
    const slider = container.querySelector('.font-size-slider');
    const valDisplay = container.querySelector('.font-size-val');
    const outputCont = container.querySelector('.paper-output');
    if (slider && outputCont) {
        slider.oninput = () => {
            valDisplay.textContent = slider.value;
            outputCont.style.setProperty('--q-font-size', slider.value + 'rem');
        };
    }

    // Listeners for Portrait/Landscape/Back
    const backBtn = container.querySelector('.back-btn');
    if (backBtn) {
        backBtn.onclick = () => {
            if (onBack) onBack();
            else renderPaperModeSelection();
        };
    }

    const setOrientationAndPrint = (ori) => {
        let style = document.getElementById('print-orientation-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'print-orientation-style';
            document.head.appendChild(style);
        }
        style.textContent = `
            @page { size: ${ori}; margin: 1cm; }
            @media print {
                .paper-question img { max-width: 100% !important; margin: 10px auto !important; }
            }
        `;
        window.print();
    };

    const printBtn = container.querySelector('#print-paper-btn');
    if (printBtn) {
        printBtn.onclick = () => {
            setOrientationAndPrint('portrait');
        };
    }

    const exportBtn = container.querySelector('#export-word-btn');
    if (exportBtn) {
        exportBtn.onclick = () => {
            const content = container.querySelector('.paper-output');
            const fontSize = content.style.getPropertyValue('--q-font-size') || '1.1rem';
            const fileName = `${className}_${subjectName}_Paper.doc`;
            const styles = `
                <style>
                    @page { margin: 15mm; }
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: ${fontSize}; }
                    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; width: 100%; }
                    td { mso-line-height-rule: exactly; }
                    .urdu-text { direction: rtl; font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', serif; font-size: 1.25em; }
                    .paper-question { border: 1pt solid black; border-top: none; mso-border-alt: solid black 1.0pt; }
                    .paper-section h3 { border: 1pt solid black; background: #f8f9fa; text-transform: uppercase; font-size: 1.1em; padding: 5px; mso-border-alt: solid black 1.0pt; }
                    .q-text-en, .q-text-ur { font-size: ${fontSize} !important; }
                    .editable-field { border: none !important; }
                    h1 { white-space: nowrap !important; line-height: 1.2; mso-line-height-rule: exactly; }
                </style>
            `;
            const header = "<html xmlns:v='urn:schemas-microsoft-com:vml' xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns:m='http://schemas.microsoft.com/office/2004/12/omml' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->" + styles + "</head><body>";
            const footer = "</body></html>";
            const html = header + content.innerHTML + footer;
            const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.click();
            URL.revokeObjectURL(url);
        };
    }

    // SHUFFLE LOGIC
    const shuffleBtn = container.querySelector('#shuffle-mcqs-btn');
    if (shuffleBtn) {
        shuffleBtn.onclick = () => {
            const versions = ['A', 'B', 'C', 'D'];
            const currentIdx = versions.indexOf(paperVer);
            const nextVer = versions[(currentIdx + 1) % versions.length];

            // Deep clone sections to avoid mutating original list permanently in this session
            // But we actually want to shuffle the questions within sections
            const shuffledSections = JSON.parse(JSON.stringify(sections));

            shuffledSections.forEach(sec => {
                const typeObj = allTypes.find(t => t.id === sec.config.type);
                const isObjective = (sec.config.type === 'mcq' || (typeObj && typeObj.category === 'objective'));

                if (isObjective && sec.questions.length > 1) {
                    // Capture original numbering sequence
                    const originalNumbers = sec.questions.map(qObj => ({
                        partNumbering: qObj.question.partNumbering,
                        partStyle: qObj.question.partStyle
                    }));

                    // Fisher-Yates shuffle of the content
                    for (let i = sec.questions.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [sec.questions[i], sec.questions[j]] = [sec.questions[j], sec.questions[i]];
                    }

                    // Re-assign numbering in original order
                    sec.questions.forEach((qObj, idx) => {
                        qObj.question.partNumbering = originalNumbers[idx].partNumbering;
                        qObj.question.partStyle = originalNumbers[idx].partStyle;
                    });
                }
            });

            renderAutoPaperView(className, subjectName, shuffledSections, targetContainer, onBack, paperType, onAddMore, nextVer);
        };
    }

    // If we're in a flow that allows adding more questions
    if (onAddMore) {
        const addMore = document.createElement('button');
        addMore.textContent = '➕ Add More Questions';
        addMore.className = 'btn-primary';
        addMore.style.marginLeft = '10px';
        addMore.style.background = '#059669';
        addMore.onclick = onAddMore;
        const actions = container.querySelector('.paper-actions');
        if (actions) actions.appendChild(addMore);
    }

    renderMath(container);
}

// Helper for Part Label (needed in scope)
function getPartLabel(numStr, style) {
    const pNum = parseInt(numStr);
    if (isNaN(pNum)) return numStr;

    const toRoman = (num) => {
        const lookup = { m: 1000, cm: 900, d: 500, cd: 400, c: 100, xc: 90, l: 50, xl: 40, x: 10, ix: 9, v: 5, iv: 4, i: 1 };
        let roman = '';
        const keys = Object.keys(lookup);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            while (num >= lookup[k]) {
                roman += k;
                num -= lookup[k];
            }
        }
        return roman;
    };

    switch (style) {
        case 'roman_paren': return `(${toRoman(pNum)})`;
        case 'roman': return toRoman(pNum);
        case 'digit_paren': return `(${pNum})`;
        case 'digit': return pNum.toString();
        case 'alpha_lower_paren': return `(${String.fromCharCode(96 + pNum)})`;
        case 'alpha_upper_paren': return `(${String.fromCharCode(64 + pNum)})`;
        case 'alpha_paren': return `(${String.fromCharCode(96 + pNum)})`;
        case 'urdu_paren':
            const urduChars = ["الف", "ب", "ج", "د", "ہ", "و", "ز", "ح", "ط", "ی"];
            return `(${urduChars[pNum - 1] || pNum})`;
        default: return `(${pNum})`;
    }
}

// 4. Math Editor Modal Logic
// 4. Math Editor Modal Logic
function initMathToolbar() {
    const modal = document.getElementById('math-editor-modal');
    // MathLive element
    const mf = document.getElementById('math-field');
    // Fallback Input
    const fallbackInput = document.getElementById('math-fallback-input');

    let activeTargetId = null;

    // Helper: Check if MathLive is working
    const isMathLiveActive = () => {
        // Just check if element upgraded
        return mf.executeCommand !== undefined || (mf.shadowRoot !== null && mf.shadowRoot !== undefined);
    };

    // State for restore
    let savedRange = null;

    // Toggle Buttons (Open Modal) - Using Event Delegation for Dynamic Fields
    document.body.addEventListener('click', (e) => {
        const btn = e.target.closest('.math-toggle-btn');
        if (!btn) return;

        e.preventDefault();
        activeTargetId = btn.getAttribute('data-target');

        // Capture Selection if WYSIWYG
        const targetInput = document.getElementById(activeTargetId);
        if (targetInput && targetInput._wysiwyg) {
            const editor = targetInput._wysiwyg;
            const sel = window.getSelection();
            if (sel.rangeCount > 0) {
                const range = sel.getRangeAt(0);
                if (editor.contains(range.commonAncestorContainer)) {
                    savedRange = range;
                } else {
                    savedRange = null;
                }
            } else {
                savedRange = null;
            }
        } else {
            savedRange = null;
        }

        // Determine mode
        if (isMathLiveActive()) {
            mf.style.display = 'block';
            if (fallbackInput) fallbackInput.style.display = 'none';
            if (mf.setValue) mf.setValue(''); else mf.value = '';
        } else {
            if (isMathLiveActive()) {
                mf.style.display = 'block';
                if (fallbackInput) fallbackInput.style.display = 'none';
            } else {
                mf.style.display = 'none';
                if (fallbackInput) {
                    fallbackInput.style.display = 'block';
                    fallbackInput.value = '';
                }
            }
        }

        modal.style.display = 'flex';

        setTimeout(() => {
            if (isMathLiveActive()) mf.focus();
            else if (fallbackInput) fallbackInput.focus();
        }, 100);

        if (!modal.getAttribute('data-keys-rendered')) {
            renderMath(document.getElementById('math-keys-container'));
            modal.setAttribute('data-keys-rendered', 'true');
        }
    });

    // Close / Cancel
    const closeModal = () => {
        modal.style.display = 'none';
        if (document.activeElement === mf) document.activeElement.blur();
    };
    document.getElementById('close-math-modal').addEventListener('click', closeModal);
    document.getElementById('math-cancel-btn').addEventListener('click', closeModal);

    // Tab Switching Logic
    document.querySelectorAll('.math-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all tabs
            document.querySelectorAll('.math-tab-btn').forEach(b => b.classList.remove('active'));
            // Add active class to clicked tab
            btn.classList.add('active');

            // Hide all groups
            document.querySelectorAll('.math-key-group').forEach(g => g.style.display = 'none');
            // Show target group
            const targetGroup = document.getElementById(`group - ${btn.dataset.tab} `);
            if (targetGroup) targetGroup.style.display = 'block';
        });
    });

    // Keypad Buttons -> Insert into Math Field OR Fallback
    document.querySelectorAll('.math-key').forEach(btn => {
        btn.addEventListener('click', () => {
            // Get raw latex from attribute
            let latex = btn.getAttribute('data-latex');

            // Normalize double backslashes to single backslashes for MathLive command
            latex = latex.replace(/\\\\/g, '\\');

            if (isMathLiveActive()) {
                // MathLive Insert
                if (typeof mf.insert === 'function') {
                    mf.insert(latex, { focus: true });
                } else if (mf.executeCommand) {
                    mf.executeCommand('insert', latex);
                    mf.focus();
                } else {
                    console.error('MathLive API not found on element');
                }
            } else if (fallbackInput) {
                // Fallback Insert
                const start = fallbackInput.selectionStart;
                const end = fallbackInput.selectionEnd;
                const text = fallbackInput.value;
                fallbackInput.value = text.substring(0, start) + latex + text.substring(end);
                fallbackInput.focus();
                fallbackInput.selectionStart = fallbackInput.selectionEnd = start + latex.length;
            }
        });
    });

    // Insert Final Equation
    document.getElementById('math-insert-btn').addEventListener('click', () => {
        if (!activeTargetId) return;

        let finalLatex = '';
        if (isMathLiveActive()) {
            finalLatex = mf.getValue('latex');
        } else if (fallbackInput) {
            finalLatex = fallbackInput.value.trim();
        }

        if (!finalLatex || finalLatex.trim() === '') {
            closeModal();
            return;
        }

        const targetInput = document.getElementById(activeTargetId);

        // CHECK FOR WYSIWYG MODE
        if (targetInput._wysiwyg) {
            const editor = targetInput._wysiwyg;
            try {
                // Create Math Field
                // Try to use constructor if available
                let mf;
                if (window.MathfieldElement) {
                    mf = new MathfieldElement();
                } else if (customElements.get('math-field')) {
                    mf = new (customElements.get('math-field'))();
                } else {
                    mf = document.createElement('math-field');
                }

                // Clean LaTeX: Remove empty placeholders
                const cleanLatex = finalLatex.replace(/\\placeholder\{\}/g, '');
                mf.value = cleanLatex;
                mf.style.display = 'inline-block';
                mf.style.minWidth = '20px';
                mf.style.margin = '0 4px';
                mf.style.verticalAlign = 'middle';

                // Use saved range if available
                if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
                    // Check context for Urdu (RTL)
                    let textContext = "";
                    if (savedRange.startContainer.nodeType === Node.TEXT_NODE) {
                        textContext = savedRange.startContainer.textContent;
                    } else if (savedRange.startContainer instanceof Element) {
                        textContext = savedRange.startContainer.innerText || "";
                    }
                    const isUrdu = /[\u0600-\u06FF]/.test(textContext);

                    savedRange.deleteContents();
                    savedRange.insertNode(mf);

                    // Add a space after. For Urdu, add RLM (\u200F) to enforce RTL direction
                    // \u00A0 is nbsp
                    const spacerContent = isUrdu ? '\u200F\u00A0' : '\u00A0';
                    const space = document.createTextNode(spacerContent);
                    mf.after(space);

                    // Move cursor after space
                    const newRange = document.createRange();
                    newRange.setStartAfter(space);
                    newRange.collapse(true);
                    const sel = window.getSelection();
                    sel.removeAllRanges();
                    sel.addRange(newRange);
                } else {
                    editor.appendChild(mf);
                    // Add space default
                    const space = document.createTextNode('\u00A0');
                    editor.appendChild(space);
                }

                // Clear saved range
                savedRange = null;

                // Trigger Input Event on editor to sync
                editor.dispatchEvent(new Event('input'));
            } catch (e) {
                console.error("WYSIWYG Insert Error", e);
                // Fallback to text append
                const formula = ` \\(${finalLatex} \\)`;
                targetInput.value += formula;
                renderContentToEditor(editor, targetInput.value);
            }
        } else {
            // Standard Textarea Insert
            const formula = ` \\(${finalLatex} \\)`;
            const start = targetInput.selectionStart;
            const end = targetInput.selectionEnd;
            const text = targetInput.value;

            targetInput.value = text.substring(0, start) + formula + text.substring(end);
            targetInput.dispatchEvent(new Event('input'));
        }

        closeModal();
    });
}


// --- Drafts Manager Modal Helper ---
function openDraftsManagerModal(onLoadCallback, onSaveCallback) {
    const modalId = 'drafts-manager-modal';
    let modal = document.getElementById(modalId);
    if (modal) modal.remove();

    const renderList = () => {
        const listContainer = document.getElementById('drafts-list-container');
        if (!listContainer) return;

        const currentDrafts = Storage.getScratchDrafts().sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));

        if (currentDrafts.length === 0) {
            listContainer.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #64748b;">
                    <div style="font-size: 2rem; margin-bottom: 10px;">📂</div>
                    <p>No saved drafts found.</p>
                </div>
            `;
            return;
        }

        listContainer.innerHTML = '';
        const table = document.createElement('table');
        table.style.width = '100%';
        table.style.borderCollapse = 'collapse';

        table.innerHTML = `
            <thead>
                <tr style="background: #f8fafc; text-align: left; border-bottom: 2px solid #e2e8f0; color: #475569; font-size: 0.85rem; text-transform: uppercase;">
                    <th style="padding: 12px;">Class</th>
                    <th style="padding: 12px;">Subject</th>
                    <th style="padding: 12px;">Notes</th>
                    <th style="padding: 12px;">Questions</th>
                    <th style="padding: 12px;">Saved On</th>
                    <th style="padding: 12px; text-align: center;">Actions</th>
                </tr>
            </thead>
            <tbody>
                ${currentDrafts.map(d => `
                    <tr style="border-bottom: 1px solid #e2e8f0; font-size: 0.95rem;">
                        <td style="padding: 12px; font-weight: 600;">${d.class}</td>
                        <td style="padding: 12px;">${d.subject}</td>
                        <td style="padding: 12px; font-size: 0.85rem; color: #64748b;">${d.paperType || 'Paper'}</td>
                        <td style="padding: 12px;">${d.sections ? d.sections.length : 0}</td>
                        <td style="padding: 12px; color: #64748b; font-size: 0.85rem;">${new Date(d.savedAt).toLocaleString()}</td>
                        <td style="padding: 12px; text-align: center;">
                            <button class="load-draft-btn" data-id="${d.id}" style="padding: 6px 12px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer; margin-right: 5px; font-size: 0.8rem;">Edit ✏️</button>
                            <button class="delete-draft-btn" data-id="${d.id}" style="padding: 6px 12px; background: #ef4444; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 0.8rem;">🗑️</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        `;
        listContainer.appendChild(table);

        // Listeners for dynamic buttons
        listContainer.querySelectorAll('.load-draft-btn').forEach(btn => {
            btn.onclick = () => {
                const id = btn.dataset.id;
                // ID is stored as number usually if Date.now(), but attributes are strings
                const draft = currentDrafts.find(d => String(d.id) === String(id));
                if (draft) {
                    onLoadCallback(draft);
                    modal.remove();
                }
            };
        });

        listContainer.querySelectorAll('.delete-draft-btn').forEach(btn => {
            btn.onclick = () => {
                const id = btn.dataset.id;
                if (confirm('Are you sure you want to delete this draft?')) {
                    // Since ID might be number, we need to handle type
                    const targetId = isNaN(Number(id)) ? id : Number(id);
                    Storage.deleteScratchDraft(targetId);
                    renderList();
                }
            };
        });
    };

    modal = document.createElement('div');
    modal.id = modalId;
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center; z-index: 2000;
        animation: fadeIn 0.2s ease-out;
    `;

    modal.innerHTML = `
        <div style="background: #fff; width: 90vw; max-width: 900px; max-height: 85vh; border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);">
            <div style="padding: 20px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; background: #f8fafc;">
                <h3 style="margin: 0; color: #0f172a; display: flex; align-items: center; gap: 10px;">📂 Saved Drafts</h3>
                <button id="close-drafts-modal" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #64748b;">&times;</button>
            </div>

            <div style="padding: 20px; border-bottom: 1px solid #f1f5f9; background: #fff;">
                 <button id="save-current-draft-btn" style="width: 100%; padding: 12px; background: #10b981; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 1rem; transition: background 0.2s;">
                    <span>💾</span> Save Current Paper as New Draft
                 </button>
            </div>

            <div id="drafts-list-container" style="flex: 1; overflow-y: auto; padding: 20px;">
                <!-- List goes here -->
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    renderList();

    document.getElementById('close-drafts-modal').onclick = () => modal.remove();

    if (onSaveCallback) {
        document.getElementById('save-current-draft-btn').onclick = () => {
            if (onSaveCallback()) {
                renderList(); // Refresh list to show new save
                // Visual feedback
                const btn = document.getElementById('save-current-draft-btn');
                const orig = btn.innerHTML;
                btn.innerHTML = '<span>✓</span> Saved!';
                btn.style.background = '#059669';
                setTimeout(() => {
                    btn.innerHTML = orig;
                    btn.style.background = '#10b981';
                }, 1500);
            }
        };
    } else {
        document.getElementById('save-current-draft-btn').style.display = 'none';
    }
}

initApp();
// --- User Management Module ---
function initUserManagement() {
    const createBtn = document.getElementById('pc-create-user-btn');
    const cancelBtn = document.getElementById('pc-cancel-edit-btn');
    const updateAdminBtn = document.getElementById('pc-update-admin-btn');

    if (!createBtn) return;

    loadUserList();

    // Set current admin username in input
    const session = AuthManager.getSession();
    const adminUserInp = document.getElementById('pc-admin-username');
    if (adminUserInp && session && session.role === 'admin') {
        adminUserInp.value = session.username;
    }

    createBtn.addEventListener('click', () => {
        const username = document.getElementById('pc-new-user-name').value.trim();
        const password = document.getElementById('pc-new-user-pass').value.trim();
        const fullname = document.getElementById('pc-new-user-fullname').value.trim();
        const qBankPerm = document.getElementById('pc-perm-qbank').checked;
        const pSettingsPerm = document.getElementById('pc-perm-psettings').checked;
        const msg = document.getElementById('pc-user-msg');
        const originalUsername = document.getElementById('pc-edit-user-original-name').value;

        if (!username) {
            msg.textContent = 'Username is required';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
            return;
        }

        const permissions = { qBank: qBankPerm, pSettings: pSettingsPerm };

        let result;
        if (originalUsername) {
            // EDIT MODE
            result = AuthManager.updateUser(originalUsername, username, password, fullname, permissions);
        } else {
            // CREATE MODE
            if (!password) {
                msg.textContent = 'Password is required for new accounts';
                msg.style.color = '#ef4444';
                msg.style.display = 'block';
                return;
            }
            result = AuthManager.createUser(username, password, 'contributor', fullname, permissions);
        }

        if (result.success) {
            msg.textContent = result.message;
            msg.style.color = '#10b981';
            msg.style.display = 'block';
            resetContributorForm();
            loadUserList();
            setTimeout(() => { msg.style.display = 'none'; }, 3000);
        } else {
            msg.textContent = result.message;
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
        }
    });

    if (cancelBtn) {
        cancelBtn.onclick = resetContributorForm;
    }

    if (updateAdminBtn) {
        updateAdminBtn.onclick = () => {
            const newName = document.getElementById('pc-admin-username').value.trim();
            const newPass = document.getElementById('pc-admin-new-pass').value;
            const confirmPass = document.getElementById('pc-admin-confirm-pass').value;
            const msg = document.getElementById('pc-admin-msg');

            if (!newName || !newPass) {
                msg.textContent = 'Username and Password are required';
                msg.style.color = '#ef4444';
                msg.style.display = 'block';
                return;
            }

            if (newPass !== confirmPass) {
                msg.textContent = 'Passwords do not match';
                msg.style.color = '#ef4444';
                msg.style.display = 'block';
                return;
            }

            if (confirm('Updating Admin credentials will log you out. Continue?')) {
                const result = AuthManager.updateAdmin(newName, newPass);
                if (result.success) {
                    alert('Credentials Updated. Please login with your new username.');
                    window.location.reload();
                } else {
                    msg.textContent = result.message;
                    msg.style.color = '#ef4444';
                    msg.style.display = 'block';
                }
            }
        };
    }
}

function resetContributorForm() {
    document.getElementById('contributor-form-title').textContent = 'Add New Contributor';
    document.getElementById('pc-create-user-btn').textContent = 'Create Contributor';
    document.getElementById('pc-cancel-edit-btn').style.display = 'none';
    document.getElementById('pc-edit-user-original-name').value = '';
    document.getElementById('pc-new-user-name').value = '';
    document.getElementById('pc-new-user-pass').value = '';
    document.getElementById('pc-new-user-fullname').value = '';
    document.getElementById('pc-perm-qbank').checked = true;
    document.getElementById('pc-perm-psettings').checked = false;
}

function loadUserList() {
    const list = document.getElementById('pc-users-list');
    if (!list) return;

    const users = AuthManager.getUsers();
    list.innerHTML = '';

    Object.keys(users).forEach(uname => {
        const u = users[uname];
        if (u.role === 'admin') return;

        const p = u.permissions || { qBank: false, pSettings: false };
        const permsText = [];
        if (p.qBank) permsText.push('Q-Bank');
        if (p.pSettings) permsText.push('Settings');
        const permsString = permsText.length > 0 ? permsText.join(', ') : 'None';

        const li = document.createElement('li');
        li.style.cssText = 'padding: 15px 20px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; background: white; transition: background 0.2s;';
        li.onmouseover = () => li.style.background = '#f8fafc';
        li.onmouseout = () => li.style.background = 'white';

        li.innerHTML = `
            <div style="flex: 1;">
                <strong style="display: block; font-size: 1.05rem; color: #0f172a;">${uname}</strong>
                <div style="font-size: 0.85rem; color: #64748b; margin-top: 2px;">
                    <span style="color: #1e293b; font-weight: 500;">${u.fullName || 'No Name'}</span> | Access: <span style="color: #2563eb; font-weight: 600;">${permsString}</span>
                </div>
            </div>
            <div style="display: flex; gap: 10px;">
                <button class="pc-edit-user-btn" data-username="${uname}" style="background: #f1f5f9; border: none; color: #475569; cursor: pointer; border-radius: 6px; padding: 8px 12px; font-size: 0.9rem; font-weight: 600;" title="Edit User">Edit ✏️</button>
                <button class="pc-delete-user-btn" data-username="${uname}" style="background: #fff1f2; border: none; color: #ef4444; cursor: pointer; border-radius: 6px; padding: 8px 12px; font-size: 0.9rem;" title="Delete User">🗑️</button>
            </div>
        `;
        list.appendChild(li);
    });

    // Edit Listeners
    list.querySelectorAll('.pc-edit-user-btn').forEach(btn => {
        btn.onclick = () => {
            const uname = btn.dataset.username;
            const users = AuthManager.getUsers();
            const u = users[uname];
            if (!u) return;

            // Fill Form
            document.getElementById('contributor-form-title').textContent = `Edit User: ${uname}`;
            document.getElementById('pc-create-user-btn').textContent = 'Update User';
            document.getElementById('pc-cancel-edit-btn').style.display = 'inline-block';
            document.getElementById('pc-edit-user-original-name').value = uname;
            document.getElementById('pc-new-user-name').value = uname;
            document.getElementById('pc-new-user-pass').value = ''; // Password redacted
            document.getElementById('pc-new-user-fullname').value = u.fullName || '';
            document.getElementById('pc-perm-qbank').checked = u.permissions?.qBank || false;
            document.getElementById('pc-perm-psettings').checked = u.permissions?.pSettings || false;

            // Scroll to form
            document.getElementById('contributor-form-title').scrollIntoView({ behavior: 'smooth' });
        };
    });

    // Delete Listeners
    list.querySelectorAll('.pc-delete-user-btn').forEach(btn => {
        btn.onclick = () => {
            const uname = btn.dataset.username;
            if (confirm(`Delete account "${uname}"? \nThis cannot be undone.`)) {
                const users = AuthManager.getUsers();
                delete users[uname];
                localStorage.setItem('paper_creator_users', JSON.stringify(users));
                loadUserList();
            }
        };
    });
}

// --- Query Management Module (Admin Only) ---
function initQueryManagement() {
    const list = document.getElementById('pc-query-list');
    const clearBtn = document.getElementById('pc-clear-queries-btn');
    if (!list) return;

    const loadQueries = () => {
        const QUERIES_KEY = 'educonnect_queries_global';
        const queries = JSON.parse(localStorage.getItem(QUERIES_KEY) || '[]');

        if (queries.length === 0) {
            list.innerHTML = `
                <li style="padding: 40px; text-align: center; color: #64748b;">
                    <div style="font-size: 2.5rem; margin-bottom: 10px;">📩</div>
                    <p>No queries or suggestions yet.</p>
                </li>
            `;
            return;
        }

        list.innerHTML = '';
        queries.reverse().forEach(q => {
            const li = document.createElement('li');
            li.style.cssText = 'padding: 20px; border-bottom: 1px solid #f1f5f9; background: white;';
            li.innerHTML = `
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <div>
                        <strong style="color: #0f172a; font-size: 1.1rem;">${q.subject}</strong>
                        <div style="font-size: 0.8rem; color: #64748b; margin-top: 2px;">
                            From: <span style="font-weight: 600; color: #2563eb;">${q.fullName} (${q.from})</span> | ${new Date(q.timestamp).toLocaleString()}
                        </div>
                    </div>
                </div>
                <div style="color: #475569; line-height: 1.6; font-size: 0.95rem; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; white-space: pre-wrap;">${q.message}</div>
            `;
            list.appendChild(li);
        });
    };

    loadQueries();

    if (clearBtn) {
        clearBtn.onclick = () => {
            if (confirm('Are you sure you want to clear all received queries?')) {
                localStorage.setItem('educonnect_queries_global', '[]');
                loadQueries();
            }
        };

        // Auto-refresh when tab is clicked
        const queryTabBtn = document.querySelector('.nav-item[data-tab="query-tab"]');
        if (queryTabBtn) {
            queryTabBtn.addEventListener('click', loadQueries);
        }
    }
}
