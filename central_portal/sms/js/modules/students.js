
(function () {
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};

    window.App.Modules.initStudents = function (container) {
        console.log("Initializing Students Module");
        const settings = window.Store.getSettings();
        const classes = (settings.classes || []).sort((a, b) => {
            const pA = parseFloat(a.priority) || 0;
            const pB = parseFloat(b.priority) || 0;
            if (pA !== pB) return pA - pB;
            return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        // State for current view
        let currentClassKey = null; // format: "ClassName|Section"

        // Show class selection grid by default
        renderClassGrid();

        function renderClassGrid() {
            container.innerHTML = `
                <div class="class-selection-container" style="animation: fadeIn 0.4s ease-out;">
                    <div style="text-align: center; margin-bottom: 2.5rem;">
                        <h1 style="font-family: var(--font-heading); font-size: 2.2rem; color: var(--text-primary); margin-bottom: 0.5rem;">Student Records</h1>
                        <p style="color: var(--text-secondary); font-size: 1.1rem;">Select a class to manage students</p>
                    </div>

                    ${classes.length > 0 ? `
                        <div class="class-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                            ${classes.map(cls => {
                const sections = (cls.sections || '').split(',').map(s => s.trim()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                return sections.map(section => `
                                    <div class="card class-card" data-class="${cls.name}" data-section="${section}" 
                                         style="cursor: pointer; position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border: 2px solid transparent; border-radius: var(--radius-lg); padding: 1.5rem; display: flex; align-items: center; gap: 1rem;">
                                        <div style="width: 50px; height: 50px; border-radius: 12px; background: var(--primary-gradient); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;">
                                            <ion-icon name="people-outline"></ion-icon>
                                        </div>
                                        <div style="flex: 1;">
                                            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--text-primary);">${cls.name}</h3>
                                            <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">Section: ${section || 'General'}</p>
                                        </div>
                                        <div style="color: var(--primary-color); font-size: 1.2rem; opacity: 0.5;">
                                            <ion-icon name="arrow-forward-outline"></ion-icon>
                                        </div>
                                    </div>
                                `).join('');
            }).join('')}
                        </div>
                    ` : `
                        <div style="text-align: center; padding: 4rem; background: rgba(255,255,255,0.5); border-radius: var(--radius-lg); border: 2px dashed var(--border-color);">
                            <ion-icon name="alert-circle-outline" style="font-size: 3rem; color: var(--text-light); margin-bottom: 1rem;"></ion-icon>
                            <h3 style="color: var(--text-primary); margin-bottom: 0.5rem;">No Classes Configured</h3>
                            <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">Please configure classes in the Settings tab first.</p>
                            <button class="btn btn-primary" onclick="document.querySelector('[data-view=settings]').click()">
                                Go to Settings
                            </button>
                        </div>
                    `}
                </div>

                <style>
                    .class-card:hover {
                        transform: translateY(-5px);
                        border-color: var(--primary-color) !important;
                        box-shadow: var(--shadow-lg);
                        background: #fff;
                    }
                    .class-card {
                        background: rgba(255, 255, 255, 0.7);
                        backdrop-filter: blur(10px);
                    }
                </style>
            `;

            // Add click listeners to cards
            container.querySelectorAll('.class-card').forEach(card => {
                card.addEventListener('click', () => {
                    const className = card.dataset.class;
                    const section = card.dataset.section;
                    currentClassKey = `${className}|${section}`;
                    initStudentManagement(className, section);
                });
            });
        }

        function initStudentManagement(className, section) {
            let students = (window.Store ? window.Store.getStudents() : [])
                .filter(s => s.className === className && (s.section === section || (!s.section && !section)));

            const ALL_COLUMNS = [
                { key: 'rollNumber', label: 'Roll<br>No.', width: '60px' },
                { key: 'enrollmentNumber', label: 'Enrol<br>No.', width: '80px' },
                { key: 'name', label: 'Name', width: '180px' },
                { key: 'fatherName', label: 'Father Name', width: '180px' },
                { key: 'bForm', label: 'B-Form', width: '130px' },
                { key: 'dob', label: 'DOB', width: '100px' },
                { key: 'contactNumber', label: 'Contact', width: '120px' },
                { key: 'address', label: 'Residence', width: '220px' },
                { key: 'identificationMark', label: 'Identification Mark', width: '180px' },
                { key: 'religion', label: 'Religion', width: '80px' },
                { key: 'isHafiz', label: 'Hafiz', width: '60px' },
                { key: 'subjectGroup', label: 'Group', width: '90px' },
                { key: 'admissionDate', label: 'Adm Date', width: '100px' },
                { key: 'medium', label: 'Medium', width: '90px' },
                { key: 'isOrphan', label: 'Orphan', width: '70px' },
                { key: 'isDisabled', label: 'Speciality', width: '100px' }
            ];

            let visibleColumns = JSON.parse(localStorage.getItem('sms_visible_columns')) || ALL_COLUMNS.map(c => c.key);

            renderLayout(className, section);
            renderTable(students);

            function renderLayout(className, section) {
                // Fetch updated classes for navigation
                const settings = window.Store.getSettings();
                const allClasses = (settings.classes || []).sort((a, b) => {
                    const pA = parseFloat(a.priority) || 0;
                    const pB = parseFloat(b.priority) || 0;
                    if (pA !== pB) return pA - pB;
                    return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
                });

                const currentClassObj = allClasses.find(c => c.name === className);
                const currentSections = currentClassObj ? (currentClassObj.sections || '').split(',').map(s => s.trim()).filter(s => s !== '') : [];
                // If section is empty string, we treat it as 'General' or just empty option

                const classOptions = allClasses.map(c => `<option value="${c.name}" ${c.name === className ? 'selected' : ''}>${c.name}</option>`).join('');

                let sectionOptions = '';
                if (currentSections.length > 0) {
                    sectionOptions = currentSections.map(s => `<option value="${s}" ${s === section ? 'selected' : ''}>${s}</option>`).join('');
                } else {
                    sectionOptions = `<option value="" selected>General</option>`;
                }

                container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem;">
                         <button id="back-to-grid" class="btn btn-secondary" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px; flex-shrink: 0;">
                            <ion-icon name="arrow-back-outline"></ion-icon>
                         </button>
                         
                         <div>
                             <h2 style="margin: 0; font-weight: 800; color: #1e293b; font-size: 1.5rem; letter-spacing: -0.5px;">${className} <span style="color: #64748b; font-weight: 600;">(Section: ${section || 'General'})</span></h2>
                         </div>
                    </div>

                    <div class="toolbar">
                        <div class="search-bar">
                            <ion-icon name="search-outline"></ion-icon>
                            <input type="text" id="student-search" placeholder="Search by name, roll no...">
                        </div>
                        <div class="filters">
                            <select id="filter-group" class="form-control">
                                <option value="">All Groups</option>
                                <option value="Biology">Biology</option>
                                <option value="Computer">Computer</option>
                            </select>
                            <select id="filter-medium" class="form-control">
                                <option value="">All Mediums</option>
                                <option value="English">English</option>
                                <option value="Urdu">Urdu</option>
                            </select>
                            <button id="select-columns-btn" class="btn btn-secondary" type="button">
                                <ion-icon name="list-outline"></ion-icon> Columns
                            </button>
                            <button id="print-db-btn" class="btn btn-secondary" type="button">
                                <ion-icon name="print-outline"></ion-icon> Print
                            </button>
                            <button id="add-student-btn" class="btn btn-primary" type="button">
                                <ion-icon name="add-circle-outline"></ion-icon> Add Student
                            </button>
                        </div>
                    </div>

                    <div class="card table-container no-print">
                        <table id="students-table">
                            <thead id="students-head"></thead>
                            <tbody id="students-body"></tbody>
                        </table>
                    </div>

                `;


                document.getElementById('back-to-grid').addEventListener('click', renderClassGrid);

                const addBtn = document.getElementById('add-student-btn');
                if (addBtn) addBtn.addEventListener('click', () => openStudentModal());

                const printBtn = document.getElementById('print-db-btn');
                if (printBtn) printBtn.addEventListener('click', printDatabase);

                const selectColsBtn = document.getElementById('select-columns-btn');
                if (selectColsBtn) selectColsBtn.addEventListener('click', openColumnSelectorModal);

                // Filters
                const searchInput = document.getElementById('student-search');
                const groupFilter = document.getElementById('filter-group');
                const mediumFilter = document.getElementById('filter-medium');

                const filterData = () => {
                    const query = searchInput.value.toLowerCase();
                    const group = groupFilter.value;
                    const medium = mediumFilter.value;

                    const filtered = students.filter(s => {
                        const matchesSearch = s.name.toLowerCase().includes(query) ||
                            s.rollNumber.toLowerCase().includes(query) ||
                            s.fatherName.toLowerCase().includes(query);
                        const matchesGroup = group ? s.subjectGroup === group : true;
                        const matchesMedium = medium ? s.medium === medium : true;
                        return matchesSearch && matchesGroup && matchesMedium;
                    });
                    renderTable(filtered);
                };

                searchInput.addEventListener('input', filterData);
                groupFilter.addEventListener('change', filterData);
                mediumFilter.addEventListener('change', filterData);

                // Initial render of the table
                renderTable(students);
            }

            function printDatabase() {
                const date = new Date().toLocaleDateString();
                const activeCols = ALL_COLUMNS.filter(c => visibleColumns.includes(c.key));

                // Layout for the table (used for both Preview and Print)
                const tableHTML = `
                <div style="text-align:center; margin-bottom:1rem;">
                    <h1>Student Database Records</h1>
                    <p>Printed on: ${window.App.formatDate(new Date().toISOString())}</p>
                    <p style="font-size: 0.8rem; color: #666;">Showing ${activeCols.length} columns</p>
                </div>
                <table class="print-table" style="width: 100%; border-collapse: collapse; border: 1px solid #000;">
                    <thead>
                        <tr>
                            ${activeCols.map(c => `<th style="border: 1px solid #000; padding: 4px 6px; background: #f1f5f9; font-size: 9pt; text-align: left; white-space: nowrap; word-break: keep-all;">${c.label}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${students.map(s => `
                            <tr>
                                ${activeCols.map(c => {
                    let val = s[c.key] || '-';
                    if (c.key === 'isHafiz') val = s.isHafiz ? 'Yes' : 'No';
                    if (c.key === 'isOrphan') val = s.isOrphan ? 'Yes' : 'No';
                    if (c.key === 'isDisabled') val = s.isDisabled ? 'Yes' : 'No';
                    if (c.key === 'dob' || c.key === 'admissionDate') val = window.App.formatDate(s[c.key]);
                    return `<td style="border: 1px solid #000; padding: 4px 6px; font-size: 8.5pt;">${val}</td>`;
                }).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;

                // 1. Create Preview Container (Modal Body)
                const previewContainer = document.createElement('div');
                previewContainer.style.overflowX = 'auto'; // Enable Horizontal Scroll
                previewContainer.style.width = '100%';
                previewContainer.style.paddingBottom = '1rem'; // Space for scrollbar
                previewContainer.innerHTML = tableHTML;

                // 2. Create Footer with Buttons
                const footer = document.createElement('div');
                footer.style.display = 'flex';
                footer.style.justifyContent = 'flex-end';
                footer.style.gap = '10px';
                footer.innerHTML = `
                <button class="btn btn-secondary" id="preview-close">Close</button>
                <button class="btn btn-primary" id="preview-print">
                    <ion-icon name="print-outline"></ion-icon> Print Now
                </button>
            `;

                // 3. Bind Events
                footer.querySelector('#preview-close').addEventListener('click', window.App.closeModal);

                footer.querySelector('#preview-print').addEventListener('click', () => {
                    window.App.fastPrint(tableHTML);
                });

                // 4. Open Modal with WIDE option for full data view
                window.App.openModal('Database Print Preview (Full Records)', previewContainer, footer, { wide: true });
            }

            function renderTable(data) {
                const thead = document.getElementById('students-head');
                const tbody = document.getElementById('students-body');
                const activeCols = ALL_COLUMNS.filter(c => visibleColumns.includes(c.key));

                // Render Headers
                if (thead) {
                    thead.innerHTML = `
                    <tr>
                        ${activeCols.map(c => {
                        const isCenter = ['rollNumber', 'enrollmentNumber'].includes(c.key);
                        return `<th style="min-width: ${c.width}; padding: 5px 8px; font-size: 0.85rem; color: #000; font-weight: bold; ${isCenter ? 'text-align: center;' : ''}">${c.label}</th>`;
                    }).join('')}
                        <th style="min-width: 100px; padding: 5px 8px; font-size: 0.85rem; text-align: center; color: #000; font-weight: bold;">Actions</th>
                    </tr>
                `;
                }

                if (!tbody) return;
                tbody.innerHTML = '';

                if (data.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="${activeCols.length + 1}" style="text-align:center; padding: 2rem;">No students found.</td></tr>`;
                    return;
                }

                // Delegation on tbody for better performance and reliability
                tbody.addEventListener('click', handleTableClick);

                data.forEach(student => {
                    const tr = document.createElement('tr');
                    tr.style.cursor = 'pointer';
                    tr.dataset.id = student.id;

                    let rowHTML = '';
                    activeCols.forEach(c => {
                        let value = student[c.key] || '-';
                        if (c.key === 'name') value = `<strong>${student.name}</strong>`;
                        if (c.key === 'isHafiz') value = `<span class="badge ${student.isHafiz ? 'badge-success' : ''}">${student.isHafiz ? 'Yes' : 'No'}</span>`;
                        if (c.key === 'isOrphan') value = student.isOrphan ? 'Yes' : 'No';
                        if (c.key === 'isDisabled') value = student.isDisabled ? 'Disabled' : 'No';
                        if (c.key === 'subjectGroup') value = `<span class="badge">${student.subjectGroup}</span>`;
                        if (c.key === 'dob' || c.key === 'admissionDate') value = window.App.formatDate(student[c.key]);

                        const isCenter = ['rollNumber', 'enrollmentNumber'].includes(c.key);
                        rowHTML += `<td style="padding: 2px 8px; font-size: 0.8rem; color: #000; font-weight: bold; ${isCenter ? 'text-align: center;' : ''}">${value}</td>`;
                    });

                    tr.innerHTML = `
                    ${rowHTML}
                    <td style="padding: 2px 8px;">
                        <div class="action-buttons">
                            <button class="icon-btn edit" data-id="${student.id}" style="padding: 2px;">
                                <ion-icon name="create-outline"></ion-icon>
                            </button>
                            <button class="icon-btn delete" data-id="${student.id}" style="padding: 2px;">
                                <ion-icon name="trash-outline"></ion-icon>
                            </button>
                        </div>
                    </td>
                `;
                    tbody.appendChild(tr);
                });
            }

            function handleTableClick(e) {
                const tr = e.target.closest('tr');
                if (!tr) return;

                // Check if delete button was clicked
                if (e.target.closest('.delete')) {
                    e.stopPropagation();
                    const btn = e.target.closest('.delete');
                    if (confirm('Are you sure you want to delete this student?')) {
                        deleteStudent(btn.dataset.id);
                    }
                    return;
                }

                // Edit button or Row click -> Open Modal
                const id = tr.dataset.id;
                const student = students.find(s => s.id == id);
                if (student) openStudentModal(student);
            }

            function deleteStudent(id) {
                window.Store.deleteStudent(id);
                students = window.Store.getStudents();
                // Re-render whole table to simpler detach/attach Listeners
                // But here we are within the module init. 
                // Simplest way is simply re-running renderTable logic or reloading view
                // Let's re-render table
                const tbody = document.getElementById('students-body');
                // Remove old listener to avoid duplicates if we re-run renderTable completely
                tbody.removeEventListener('click', handleTableClick);
                renderTable(students);
            }

            // Persistence for new entry defaults
            let lastUsedReligion = localStorage.getItem('sms_last_religion') || 'Islam';
            let lastUsedGroup = localStorage.getItem('sms_last_group') || 'Biology';
            let lastUsedMedium = localStorage.getItem('sms_last_medium') || 'English';

            function openStudentModal(student = null) {
                const isEdit = !!student;

                // Auto-calculate next roll number for new entries
                let nextRoll = '';
                if (!isEdit) {
                    const rollNums = students.map(s => parseInt(s.rollNumber)).filter(n => !isNaN(n));
                    nextRoll = rollNums.length > 0 ? Math.max(...rollNums) + 1 : 1;
                }

                const formContainer = document.createElement('div');

                formContainer.innerHTML = `
                <form id="student-form">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                        <input type="hidden" name="id" value="${student ? student.id : ''}">
                        <div class="form-group">
                            <label>Roll Number</label>
                            <input type="text" name="rollNumber" class="form-control" required value="${student ? student.rollNumber : nextRoll}">
                        </div>
                        <div class="form-group">
                            <label>Enrollment Number</label>
                            <input type="text" name="enrollmentNumber" class="form-control" value="${student ? student.enrollmentNumber : ''}">
                        </div>
                        <div class="form-group">
                            <label>Student Name</label>
                            <input type="text" name="name" class="form-control" required value="${student ? student.name : ''}">
                        </div>
                        <div class="form-group">
                            <label>Father/Guardian Name</label>
                            <input type="text" name="fatherName" class="form-control" required value="${student ? student.fatherName : ''}">
                        </div>
                        <div class="form-group">
                            <label>B-Form (12 digits)</label>
                            <input type="text" name="bForm" class="form-control" maxlength="12" value="${student ? student.bForm : ''}">
                        </div>
                        <div class="form-group">
                            <label>Date of Birth</label>
                            <input type="date" name="dob" class="form-control" value="${student ? student.dob : ''}">
                        </div>
                        <div class="form-group">
                            <label>Contact Number</label>
                            <input type="text" name="contactNumber" class="form-control" value="${student ? student.contactNumber : ''}">
                        </div>
                        <div class="form-group">
                            <label>Religion</label>
                            <select name="religion" class="form-control">
                                <option value="Islam" ${(student ? student.religion : lastUsedReligion) === 'Islam' ? 'selected' : ''}>Islam</option>
                                <option value="Christianity" ${(student ? student.religion : lastUsedReligion) === 'Christianity' ? 'selected' : ''}>Christianity</option>
                                <option value="Other" ${(student ? student.religion : lastUsedReligion) === 'Other' ? 'selected' : ''}>Other</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Subject Group</label>
                            <select name="subjectGroup" class="form-control">
                                <option value="Biology" ${(student ? student.subjectGroup : lastUsedGroup) === 'Biology' ? 'selected' : ''}>Biology</option>
                                <option value="Computer" ${(student ? student.subjectGroup : lastUsedGroup) === 'Computer' ? 'selected' : ''}>Computer</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Medium</label>
                            <select name="medium" class="form-control">
                                <option value="English" ${(student ? student.medium : lastUsedMedium) === 'English' ? 'selected' : ''}>English</option>
                                <option value="Urdu" ${(student ? student.medium : lastUsedMedium) === 'Urdu' ? 'selected' : ''}>Urdu</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Class (Auto)</label>
                            <input type="text" name="className" class="form-control" value="${student ? student.className : className}" readonly style="background: #eee;">
                        </div>
                        <div class="form-group">
                            <label>Section (Auto)</label>
                            <input type="text" name="section" class="form-control" value="${student ? student.section : section}" readonly style="background: #eee;">
                        </div>
                        <div class="form-group">
                            <label>Identification Mark</label>
                            <input type="text" name="identificationMark" class="form-control" value="${student ? student.identificationMark : ''}">
                        </div>
                        <div class="form-group">
                            <label>Admission Date</label>
                            <input type="date" name="admissionDate" class="form-control" value="${student ? student.admissionDate : ''}">
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Residence/Address</label>
                        <textarea name="address" class="form-control" rows="2">${student ? student.address : 'Chak No. 225 FortAbbas'}</textarea>
                    </div>
                     <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-top: 1rem;">
                       <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <input type="checkbox" name="isHafiz" id="isHafiz" ${student && student.isHafiz ? 'checked' : ''}>
                            <label for="isHafiz" style="margin:0;">Hafiz-e-Quran</label>
                       </div>
                       <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <input type="checkbox" name="isOrphan" id="isOrphan" ${student && student.isOrphan ? 'checked' : ''}>
                            <label for="isOrphan" style="margin:0;">Orphan</label>
                       </div>
                       <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <input type="checkbox" name="isDisabled" id="isDisabled" ${student && student.isDisabled ? 'checked' : ''}>
                            <label for="isDisabled" style="margin:0;">Speciality (Disabled)</label>
                       </div>
                    </div>
                </form>
            `;

                const footer = document.createElement('div');
                footer.style.display = 'flex';
                footer.style.gap = '10px';
                footer.innerHTML = `
                <button class="btn btn-secondary" id="cancel-btn">Cancel</button>
                ${!isEdit ? `<button class="btn btn-primary" id="save-next-btn" style="background: #059669; border-color: #059669;">Save & Next</button>` : ''}
                <button class="btn btn-primary" id="save-btn">Save Record</button>
            `;

                footer.querySelector('#cancel-btn').addEventListener('click', window.App.closeModal);
                const handleSave = (shouldClose) => {
                    const form = document.getElementById('student-form');
                    if (!form.checkValidity()) {
                        form.reportValidity();
                        return;
                    }

                    const formData = new FormData(form);
                    const id = formData.get('id');
                    const newStudent = {
                        id: id ? id : null,
                        rollNumber: formData.get('rollNumber'),
                        enrollmentNumber: formData.get('enrollmentNumber'),
                        name: formData.get('name'),
                        fatherName: formData.get('fatherName'),
                        bForm: formData.get('bForm'),
                        dob: formData.get('dob'),
                        contactNumber: formData.get('contactNumber'),
                        religion: formData.get('religion'),
                        subjectGroup: formData.get('subjectGroup'),
                        medium: formData.get('medium'),
                        className: formData.get('className'),
                        section: formData.get('section'),
                        identificationMark: formData.get('identificationMark'),
                        admissionDate: formData.get('admissionDate'),
                        address: formData.get('address'),
                        isHafiz: formData.get('isHafiz') === 'on',
                        isOrphan: formData.get('isOrphan') === 'on',
                        isDisabled: formData.get('isDisabled') === 'on'
                    };

                    window.Store.saveStudent(newStudent);

                    // Persist defaults for session
                    lastUsedReligion = newStudent.religion;
                    lastUsedGroup = newStudent.subjectGroup;
                    lastUsedMedium = newStudent.medium;
                    localStorage.setItem('sms_last_religion', lastUsedReligion);
                    localStorage.setItem('sms_last_group', lastUsedGroup);
                    localStorage.setItem('sms_last_medium', lastUsedMedium);

                    // Update local students list and re-render
                    students = window.Store.getStudents().filter(s =>
                        s.className === className && (s.section === section || (!s.section && !section))
                    );

                    // Re-attach listener after re-render
                    const tbody = document.getElementById('students-body');
                    tbody.removeEventListener('click', handleTableClick);
                    renderTable(students);

                    if (shouldClose) {
                        window.App.closeModal();
                    } else {
                        // "Save & Next" logic: Clear specific fields and increment roll
                        form.querySelector('[name="id"]').value = '';
                        form.querySelector('[name="name"]').value = '';
                        form.querySelector('[name="fatherName"]').value = '';
                        form.querySelector('[name="enrollmentNumber"]').value = '';
                        form.querySelector('[name="bForm"]').value = '';
                        form.querySelector('[name="dob"]').value = '';
                        form.querySelector('[name="contactNumber"]').value = '';
                        form.querySelector('[name="identificationMark"]').value = '';
                        form.querySelector('[name="admissionDate"]').value = '';
                        form.querySelector('[name="isHafiz"]').checked = false;
                        form.querySelector('[name="isOrphan"]').checked = false;
                        form.querySelector('[name="isDisabled"]').checked = false;

                        // Increment roll number
                        const rollInput = form.querySelector('[name="rollNumber"]');
                        const currentRoll = parseInt(rollInput.value);
                        if (!isNaN(currentRoll)) {
                            rollInput.value = currentRoll + 1;
                        }

                        // Focus name field for next entry
                        form.querySelector('[name="name"]').focus();
                        console.log("Student saved. Ready for next record.");
                    }
                };

                footer.querySelector('#save-btn').addEventListener('click', (e) => {
                    e.preventDefault();
                    handleSave(true);
                });

                footer.querySelector('#save-next-btn')?.addEventListener('click', (e) => {
                    e.preventDefault();
                    handleSave(false);
                });

                // Add Keyboard Navigation for Arrow Keys
                formContainer.addEventListener('keydown', (e) => {
                    const focusable = Array.from(formContainer.querySelectorAll('input:not([type=hidden]), select, textarea'));
                    const index = focusable.indexOf(document.activeElement);
                    if (index === -1) return;

                    let nextIndex = -1;
                    const itemsPerRow = 2;

                    switch (e.key) {
                        case 'ArrowDown':
                            if (index < 12) nextIndex = index + itemsPerRow;
                            else if (index === 12 || index === 13) nextIndex = 14;
                            else if (index === 14) nextIndex = 15;
                            break;

                        case 'ArrowUp':
                            if (index >= 15) nextIndex = 14;
                            else if (index === 14) nextIndex = 12;
                            else if (index >= itemsPerRow) nextIndex = index - itemsPerRow;
                            break;

                        case 'ArrowRight':
                            nextIndex = index + 1;
                            break;

                        case 'ArrowLeft':
                            nextIndex = index - 1;
                            break;
                    }

                    if (nextIndex >= 0 && nextIndex < focusable.length) {
                        e.preventDefault();
                        focusable[nextIndex].focus();
                        if (focusable[nextIndex].select) focusable[nextIndex].select();
                    }
                });

                window.App.openModal(isEdit ? 'Edit Student' : 'Add New Student', formContainer, footer);
            }

            function openColumnSelectorModal() {
                const formContainer = document.createElement('div');
                formContainer.innerHTML = `
                <p style="margin-bottom: 1rem; color: #666;">Select the columns you want to display in the table and printouts.</p>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem;">
                    ${ALL_COLUMNS.map(c => `
                        <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; padding: 0.5rem; border: 1px solid #eee; border-radius: 4px;">
                            <input type="checkbox" value="${c.key}" ${visibleColumns.includes(c.key) ? 'checked' : ''} class="col-toggle">
                            <span>${c.label}</span>
                        </label>
                    `).join('')}
                </div>
            `;

                const footer = document.createElement('div');
                footer.style.display = 'flex';
                footer.style.gap = '10px';
                footer.innerHTML = `
                <button class="btn btn-secondary" id="select-all-cols">Select All</button>
                <button class="btn btn-secondary" id="clear-all-cols">Clear All</button>
                <button class="btn btn-primary" id="apply-cols">Accept & Apply</button>
            `;

                footer.querySelector('#select-all-cols').addEventListener('click', () => {
                    formContainer.querySelectorAll('.col-toggle').forEach(cb => cb.checked = true);
                });

                footer.querySelector('#clear-all-cols').addEventListener('click', () => {
                    formContainer.querySelectorAll('.col-toggle').forEach(cb => cb.checked = false);
                });

                footer.querySelector('#apply-cols').addEventListener('click', () => {
                    const selected = Array.from(formContainer.querySelectorAll('.col-toggle:checked')).map(cb => cb.value);
                    if (selected.length === 0) {
                        alert('Please select at least one column.');
                        return;
                    }
                    visibleColumns = selected;
                    localStorage.setItem('sms_visible_columns', JSON.stringify(visibleColumns));
                    renderTable(students);
                    window.App.closeModal();
                });

                window.App.openModal('Select Columns to Display', formContainer, footer);
            }
        };
    };
})();
