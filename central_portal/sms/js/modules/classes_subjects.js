/**
 * Classes & Subjects Module - Manage school classes and assign subjects
 */

(function () {
    'use strict';

    // Initialize the Classes & Subjects View
    const initClassesSubjects = (container) => {
        container.innerHTML = `
            <div class="settings-container">
                <!-- Horizontal Button Row -->
                <div class="settings-buttons-row" style="margin-bottom: 1.5rem;">
                    <button class="settings-tab-btn active" data-tab="classes">
                        <ion-icon name="business-outline"></ion-icon>
                        Manage Classes
                    </button>
                    <button class="settings-tab-btn" data-tab="subjects">
                        <ion-icon name="book-outline"></ion-icon>
                        Manage Subjects
                    </button>
                    <button class="settings-tab-btn" data-tab="abbreviations">
                        <ion-icon name="text-outline"></ion-icon>
                        Subjects Abbreviation
                    </button>
                </div>

                <!-- Content Area -->
                <div class="classes-subjects-content" id="classes-subjects-content" style="padding: 0.5rem;">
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
                loadTabContent(btn.dataset.tab);
            });
        });

        // Load default content
        loadTabContent('classes');
    };

    // Load Tab Content Based on Selected Button
    const loadTabContent = (tab) => {
        const contentArea = document.getElementById('classes-subjects-content');

        switch (tab) {
            case 'classes':
                renderClassesManagement(contentArea);
                break;
            case 'subjects':
                renderSubjectsManagement(contentArea);
                break;
            case 'abbreviations':
                renderSubjectAbbreviations(contentArea);
                break;
        }
    };

    // ===== CLASSES MANAGEMENT =====
    const renderClassesManagement = (container) => {
        const settings = window.Store.getSettings();
        const classesWithIndex = (settings.classes || []).map((c, idx) => ({ ...c, originalIndex: idx }));

        // Primary sort: Priority (numeric), Secondary sort: Name (numeric-aware)
        const sortedClasses = [...classesWithIndex].sort((a, b) => {
            const pA = parseFloat(a.priority) || 0;
            const pB = parseFloat(b.priority) || 0;
            if (pA !== pB) return pA - pB;
            return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        container.innerHTML = `
            <div class="settings-section">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3>Classes Management</h3>
                    <button id="add-class-modal-btn" class="btn btn-primary">
                        <ion-icon name="add-circle-outline"></ion-icon> Add New Class
                    </button>
                </div>

                <!-- Classes List (Table View) -->
                <div class="data-list">
                    <h4>Configured Classes</h4>
                    <div class="card" style="padding: 0; overflow: hidden; border: 1.5px solid #e2e8f0; width: fit-content; min-width: 100%;">
                        <table style="width: 100%; border-collapse: collapse; table-layout: auto;">
                            <thead>
                                <tr style="background: #f1f5f9; border-bottom: 2px solid #e2e8f0;">
                                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-size: 0.85rem; color: #000; white-space: nowrap;">Class Name</th>
                                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-size: 0.85rem; color: #000; white-space: nowrap; width: 80px;">Priority</th>
                                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-size: 0.85rem; color: #000; white-space: nowrap;">Sections</th>
                                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-size: 0.85rem; color: #000; white-space: nowrap;">Medium</th>
                                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-size: 0.85rem; color: #000; white-space: nowrap;">Group</th>
                                    <th style="padding: 0.5rem 0.75rem; text-align: center; font-size: 0.85rem; color: #000; width: 100px; white-space: nowrap;">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="classes-table-body">
                                ${sortedClasses.length > 0 ? sortedClasses.map((cls) => `
                                    <tr style="border-bottom: 1px solid #f1f5f9;">
                                        <td style="padding: 0.4rem 0.75rem; font-weight: 700; color: #000; line-height: 1.2;">${cls.name}</td>
                                        <td style="padding: 0.4rem 0.75rem; color: #000; font-weight: 700; line-height: 1.2;">${cls.priority || '0'}</td>
                                        <td style="padding: 0.4rem 0.75rem; color: #000; font-weight: 600; line-height: 1.2;">${cls.sections || '—'}</td>
                                        <td style="padding: 0.4rem 0.75rem; color: #000; line-height: 1.2;">${cls.medium || '—'}</td>
                                        <td style="padding: 0.4rem 0.75rem; color: #000; line-height: 1.2;">${cls.group || '—'}</td>
                                        <td style="padding: 0.4rem 0.75rem; line-height: 1.2;">
                                            <div class="action-cell">
                                                <button class="icon-btn edit class-edit-btn" data-class-index="${cls.originalIndex}" style="color: var(--primary-color); height: 28px; width: 28px; font-size: 1rem;">
                                                    <ion-icon name="create-outline"></ion-icon>
                                                </button>
                                                <button class="icon-btn delete class-delete-btn" data-class-index="${cls.originalIndex}" style="color: #ef4444; height: 28px; width: 28px; font-size: 1rem;">
                                                    <ion-icon name="trash-outline"></ion-icon>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('') : `
                                    <tr><td colspan="6" style="padding: 2rem; text-align: center; color: #94a3b8;">No classes configured yet.</td></tr>
                                `}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('add-class-modal-btn').addEventListener('click', () => openClassModal(container));

        container.querySelectorAll('.class-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const index = parseInt(btn.dataset.classIndex);
                openClassModal(container, index);
            });
        });

        container.querySelectorAll('.class-delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deleteClass(parseInt(btn.dataset.classIndex)));
        });
    };

    const openClassModal = (container, editIndex = null) => {
        const settings = window.Store.getSettings();
        const classes = settings.classes || [];
        const isEdit = editIndex !== null;
        const cls = isEdit ? classes[editIndex] : null;

        const form = document.createElement('div');
        form.innerHTML = `
            <div class="form-grid" style="display: grid; grid-template-columns: 1fr; gap: 1rem;">
                <div style="display: grid; grid-template-columns: 1fr 100px; gap: 1rem;">
                    <div class="form-group">
                        <label>Class Name</label>
                        <input type="text" id="modal-class-name" class="form-control" placeholder="e.g. Class 10" value="${isEdit ? cls.name : ''}">
                    </div>
                    <div class="form-group">
                        <label>Priority</label>
                        <input type="number" id="modal-class-priority" class="form-control" placeholder="1" value="${isEdit ? (cls.priority || '') : ''}">
                    </div>
                </div>
                <div class="form-group">
                    <label>Sections (comma separated)</label>
                    <input type="text" id="modal-class-sections" class="form-control" placeholder="A, B, C" value="${isEdit ? (cls.sections || '') : ''}">
                </div>
                <div class="form-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                    <div>
                        <label>Medium</label>
                        <input type="text" id="modal-class-medium" class="form-control" placeholder="English" value="${isEdit ? (cls.medium || '') : ''}">
                    </div>
                    <div>
                        <label>Group</label>
                        <input type="text" id="modal-class-group" class="form-control" placeholder="Biology" value="${isEdit ? (cls.group || '') : ''}">
                    </div>
                </div>
            </div>
        `;

        const footer = document.createElement('div');
        footer.style.display = 'flex';
        footer.style.gap = '1rem';
        footer.style.width = '100%';

        if (isEdit) {
            footer.innerHTML = `
                <button class="btn btn-secondary" style="flex: 1;" onclick="window.App.closeModal()">Cancel</button>
                <button id="modal-save-update" class="btn btn-primary" style="flex: 1.2;">
                    <ion-icon name="checkmark-done-outline"></ion-icon> Update Class
                </button>
            `;
        } else {
            footer.innerHTML = `
                <button class="btn btn-secondary" style="flex: 1;" onclick="window.App.closeModal()">Cancel</button>
                <button id="modal-save-next" class="btn btn-primary" style="flex: 1.2; background: var(--accent-gradient);">
                    <ion-icon name="arrow-forward-outline"></ion-icon> Save & Next
                </button>
                <button id="modal-save-close" class="btn btn-primary" style="flex: 1.2;">
                    <ion-icon name="save-outline"></ion-icon> Save & Close
                </button>
            `;
        }

        window.App.openModal(isEdit ? 'Edit Class' : 'Add New Class', form, footer);

        const classNameInput = document.getElementById('modal-class-name');
        const classPriorityInput = document.getElementById('modal-class-priority');
        const sectionsInput = document.getElementById('modal-class-sections');
        const mediumInput = document.getElementById('modal-class-medium');
        const groupInput = document.getElementById('modal-class-group');
        const inputs = [classNameInput, classPriorityInput, sectionsInput, mediumInput, groupInput];

        form.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                const index = inputs.indexOf(e.target);
                if (index < inputs.length - 1) inputs[index + 1].focus();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                const index = inputs.indexOf(e.target);
                if (index > 0) inputs[index - 1].focus();
            } else if (e.key === 'Enter') {
                if (isEdit) document.getElementById('modal-save-update').click();
                else document.getElementById('modal-save-next').click();
            }
        });

        const saveClassData = () => {
            const currentSettings = window.Store.getSettings();
            const currentClasses = [...(currentSettings.classes || [])];

            const data = {
                name: classNameInput.value.trim(),
                priority: classPriorityInput.value.trim(),
                sections: sectionsInput.value.trim(),
                medium: mediumInput.value.trim(),
                group: groupInput.value.trim()
            };

            if (!data.name) {
                alert('Class name is required');
                return false;
            }

            if (isEdit) {
                currentClasses[editIndex] = data;
            } else {
                currentClasses.push(data);
            }

            window.Store.saveSettings({ ...currentSettings, classes: currentClasses });
            renderClassesManagement(container);
            return true;
        };

        const clearForm = () => {
            inputs.forEach(input => input.value = '');
            classNameInput.focus();
        };

        if (isEdit) {
            document.getElementById('modal-save-update').addEventListener('click', () => {
                if (saveClassData()) {
                    window.App.closeModal();
                }
            });
        } else {
            document.getElementById('modal-save-next').addEventListener('click', () => {
                if (saveClassData()) {
                    clearForm();
                }
            });

            document.getElementById('modal-save-close').addEventListener('click', () => {
                if (saveClassData()) {
                    window.App.closeModal();
                }
            });
        }
    };

    const deleteClass = (index) => {
        if (!confirm('Are you sure you want to delete this class?')) return;
        const settings = window.Store.getSettings();
        const classes = settings.classes || [];
        classes.splice(index, 1);
        window.Store.saveSettings({ ...settings, classes });
        renderClassesManagement(document.getElementById('classes-subjects-content'));
    };

    // ===== SUBJECTS MANAGEMENT =====
    const renderSubjectsManagement = (container) => {
        const settings = window.Store.getSettings();
        const classes = (settings.classes || []).sort((a, b) => {
            const pA = parseFloat(a.priority) || 0;
            const pB = parseFloat(b.priority) || 0;
            if (pA !== pB) return pA - pB;
            return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
        });
        const subjectsByClass = settings.subjectsByClass || {};

        // Helper to get priority for sorting mappings
        const getClassPriority = (classKey) => {
            const [name] = classKey.split('|');
            const cls = classes.find(c => c.name === name);
            return cls ? (parseFloat(cls.priority) || 0) : 999;
        };

        const sortedEntries = Object.entries(subjectsByClass).sort(([keyA], [keyB]) => {
            const pA = getClassPriority(keyA);
            const pB = getClassPriority(keyB);
            if (pA !== pB) return pA - pB;
            return keyA.localeCompare(keyB, undefined, { numeric: true });
        });

        container.innerHTML = `
            <div class="settings-section">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div>
                        <h3 style="margin: 0; display: flex; align-items: center; gap: 10px;">
                            <ion-icon name="book-outline" style="color: var(--primary-color);"></ion-icon>
                            Subjects Management
                        </h3>
                        <p style="margin: 0; color: #64748b; font-size: 0.9rem;">Assign subjects to specific classes and sections.</p>
                    </div>
                </div>

                <!-- Add/Update Subjects Form -->
                <div class="settings-form" style="margin-bottom: 2.5rem; background: #fafafa; border: 1.5px solid #e2e8f0; padding: 1.5rem; border-radius: 14px;">
                    <h4 style="margin-top: 0; margin-bottom: 1.2rem; color: #1e293b; display: flex; align-items: center; gap: 8px;">
                        <ion-icon name="add-circle-outline" style="color: var(--primary-color);"></ion-icon>
                        Assign Subjects to Class
                    </h4>
                    ${classes.length === 0 ?
                '<p style="color: #f97316; font-weight: 600;">⚠️ Please configure classes first.</p>' :
                `
                        <form id="add-subjects-form">
                            <div style="display: grid; grid-template-columns: 1.2fr 1.5fr; gap: 1rem; margin-bottom: 1rem;">
                                <div class="form-group">
                                    <label style="font-weight: 700;">Select Class & Section</label>
                                    <select id="subject-class-select" class="form-control" required style="height: 45px; border-radius: 10px; font-weight: 600;">
                                        <option value="">Choose a class</option>
                                         ${classes.map(cls => {
                    const sections = (cls.sections || '').split(',').map(s => s.trim()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                    return sections.map(section =>
                        `<option value="${cls.name}|${section}">${cls.name}${section ? ' - Section ' + section : ''}</option>`
                    ).join('');
                }).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label style="font-weight: 700;">Subjects (comma-separated)</label>
                                    <textarea id="subjects-input" class="form-control" placeholder="Math, English, Science, Urdu" required style="min-height: 45px; height: 45px; border-radius: 10px; font-weight: 600; padding: 10px; resize: none; overflow: hidden; transition: height 0.2s ease;"></textarea>
                                </div>
                            </div>
                            <div style="text-align: right;">
                                <button type="submit" class="btn btn-primary" style="padding: 0.8rem 2.5rem; border-radius: 12px; font-weight: 800;">
                                    <ion-icon name="save-outline"></ion-icon> Save Configuration
                                </button>
                            </div>
                        </form>
                        `
            }
                </div>
                
                <!-- Subjects List -->
                <div class="data-list">
                    <h4 style="margin-bottom: 1rem; color: #000;">Mapped Subjects</h4>
                    <div class="teachers-table">
                        <div class="teachers-table-header" style="grid-template-columns: 60px 1.5fr 3fr 120px; background: #f1f5f9; padding: 0.5rem 1rem; color: #000; font-weight: 800; font-size: 0.8rem;">
                            <div class="col-sr">Sr.</div>
                            <div class="col-name">Class & Section</div>
                            <div class="col-detail">Subjects</div>
                            <div class="col-actions">Actions</div>
                        </div>
                        <div class="teachers-table-body">
                            ${sortedEntries.length > 0 ?
                sortedEntries.map(([classKey, subjects], index) => {
                    const [className, section] = classKey.split('|');
                    return `
                                    <div class="teachers-table-row" style="grid-template-columns: 60px 1.5fr 3fr 120px; color: #000; font-weight: 600; padding: 0.4rem 1rem;">
                                        <div class="col-sr">${index + 1}</div>
                                        <div class="col-name">
                                            <strong style="color: #000;">${className}${section ? ' - ' + section : ''}</strong>
                                        </div>
                                        <div class="col-detail">
                                            <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                                                ${subjects.map(s => `<span style="background: #f1f5f9; color: #000; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; border: 1px solid #e2e8f0;">${s}</span>`).join('')}
                                            </div>
                                        </div>
                                        <div class="col-actions">
                                            <button class="icon-btn edit edit-subjects-btn" data-class-key="${classKey}" style="color: var(--primary-color); height: 28px; width: 28px;">
                                                <ion-icon name="create-outline"></ion-icon>
                                            </button>
                                            <button class="icon-btn delete delete-subjects-btn" data-class-key="${classKey}" style="color: #ef4444; height: 28px; width: 28px;">
                                                <ion-icon name="trash-outline"></ion-icon>
                                            </button>
                                        </div>
                                    </div>
                                `;
                }).join('')
                : `
                                <div style="padding: 3rem; text-align: center; color: #94a3b8; background: white;">
                                    <ion-icon name="book-outline" style="font-size: 3rem; opacity: 0.3; margin-bottom: 1rem;"></ion-icon>
                                    <p>No subjects mapped to classes yet.</p>
                                </div>
                                `
            }
                        </div>
                    </div>
                </div>
            </div>
        `;

        const subjectsInput = document.getElementById('subjects-input');
        const autoResize = () => {
            if (!subjectsInput) return;
            subjectsInput.style.height = '45px';
            subjectsInput.style.height = Math.max(45, subjectsInput.scrollHeight) + 'px';
        };

        if (subjectsInput) {
            subjectsInput.addEventListener('input', autoResize);
        }

        if (classes.length > 0) {
            document.getElementById('add-subjects-form').addEventListener('submit', (e) => {
                e.preventDefault();
                const classKey = document.getElementById('subject-class-select').value;
                const subjectsText = document.getElementById('subjects-input').value.trim();
                const subjectsList = subjectsText.split(',').map(s => s.trim()).filter(s => s);

                if (!classKey || subjectsList.length === 0) return;

                const updatedSubjectsByClass = { ...subjectsByClass, [classKey]: subjectsList };
                window.Store.saveSettings({ ...settings, subjectsByClass: updatedSubjectsByClass });

                alert('Subjects updated successfully!');
                renderSubjectsManagement(container);
            });
        }

        container.querySelectorAll('.edit-subjects-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const classKey = btn.dataset.classKey;
                const subjects = subjectsByClass[classKey] || [];

                document.getElementById('subject-class-select').value = classKey;
                subjectsInput.value = subjects.join(', ');
                autoResize();
                subjectsInput.focus();
            });
        });

        container.querySelectorAll('.delete-subjects-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const classKey = btn.dataset.classKey;
                if (confirm('Delete subjects for this class?')) {
                    deleteClassSubjects(classKey);
                }
            });
        });
    };

    const deleteClassSubjects = (classKey) => {
        const settings = window.Store.getSettings();
        const subjectsByClass = settings.subjectsByClass || {};
        delete subjectsByClass[classKey];
        window.Store.saveSettings({ ...settings, subjectsByClass });
        renderSubjectsManagement(document.getElementById('classes-subjects-content'));
    };

    // ===== SUBJECT ABBREVIATIONS =====
    const renderSubjectAbbreviations = (container) => {
        const settings = window.Store.getSettings();
        const subjectsByClass = settings.subjectsByClass || {};
        const subjectAbbreviations = settings.subjectAbbreviations || {};

        // Get all unique subjects from all classes
        const allSubjects = new Set();
        Object.values(subjectsByClass).forEach(subjList => {
            subjList.forEach(s => allSubjects.add(s));
        });

        const sortedSubjects = Array.from(allSubjects).sort((a, b) => a.localeCompare(b));

        container.innerHTML = `
            <div class="settings-section">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <div>
                        <h3 style="margin: 0; display: flex; align-items: center; gap: 10px;">
                            <ion-icon name="text-outline" style="color: var(--primary-color);"></ion-icon>
                            Subjects Abbreviation
                        </h3>
                        <p style="margin: 0; color: #64748b; font-size: 0.9rem;">Define short names for subjects to be used in compact views.</p>
                    </div>
                    <button id="save-abbreviations-btn" class="btn btn-primary" style="padding: 0.6rem 1.5rem; border-radius: 10px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                        <ion-icon name="save-outline" style="font-size: 1.2rem;"></ion-icon>
                        Save Abbreviations
                    </button>
                </div>

                <div class="card" style="padding: 0; overflow: hidden; border: 1.5px solid #e2e8f0; border-radius: 14px; box-shadow: var(--shadow-sm);">
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 1rem; text-align: center; width: 80px; color: #475569; font-weight: 800; text-transform: uppercase; font-size: 0.75rem;">Sr. No</th>
                                <th style="padding: 1rem; text-align: left; color: #475569; font-weight: 800; text-transform: uppercase; font-size: 0.75rem;">Subject Name</th>
                                <th style="padding: 1rem; text-align: left; width: 250px; color: #475569; font-weight: 800; text-transform: uppercase; font-size: 0.75rem;">Abbreviation (Edit Below)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sortedSubjects.length > 0 ? sortedSubjects.map((subject, idx) => `
                                <tr style="border-bottom: 1px solid #f1f5f9; transition: background 0.2s;">
                                    <td style="padding: 0.8rem 1rem; text-align: center; color: #64748b; font-weight: 700;">${idx + 1}</td>
                                    <td style="padding: 0.8rem 1rem; font-weight: 800; color: #1e293b;">${subject}</td>
                                    <td style="padding: 0.5rem 1rem;">
                                        <input type="text" class="form-control abbr-input" 
                                               data-subject="${subject.replace(/"/g, '&quot;')}" 
                                               value="${subjectAbbreviations[subject] || ''}" 
                                               placeholder="e.g. ${subject.substring(0, 3).toUpperCase()}"
                                               style="height: 38px; border-radius: 8px; font-weight: 700; border: 2px solid #e2e8f0; width: 100%;">
                                    </td>
                                </tr>
                            `).join('') : `
                                <tr>
                                    <td colspan="3" style="padding: 3rem; text-align: center; color: #94a3b8;">
                                        <ion-icon name="alert-circle-outline" style="font-size: 2.5rem; opacity: 0.3;"></ion-icon>
                                        <p style="margin-top: 10px;">No subjects found. Please add subjects in "Manage Subjects" first.</p>
                                    </td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        // Keyboard Navigation (Up/Down arrows)
        const abbrInputs = container.querySelectorAll('.abbr-input');
        abbrInputs.forEach((input, index) => {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (index < abbrInputs.length - 1) abbrInputs[index + 1].focus();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (index > 0) abbrInputs[index - 1].focus();
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    document.getElementById('save-abbreviations-btn').click();
                }
            });
        });

        document.getElementById('save-abbreviations-btn')?.addEventListener('click', () => {
            const inputs = container.querySelectorAll('.abbr-input');
            const newAbbrs = {};
            inputs.forEach(input => {
                const subj = input.dataset.subject;
                const abbr = input.value.trim();
                if (abbr) newAbbrs[subj] = abbr;
            });

            const currentSettings = window.Store.getSettings();
            window.Store.saveSettings({ ...currentSettings, subjectAbbreviations: newAbbrs });

            // Visual feedback
            const btn = document.getElementById('save-abbreviations-btn');
            const originalHTML = btn.innerHTML;
            btn.style.background = '#10b981';
            btn.innerHTML = '<ion-icon name="checkmark-outline"></ion-icon> Saved!';
            setTimeout(() => {
                btn.style.background = '';
                btn.innerHTML = originalHTML;
            }, 2000);
        });
    };

    // Export to Window
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};
    window.App.Modules.initClassesSubjects = initClassesSubjects;

})();
