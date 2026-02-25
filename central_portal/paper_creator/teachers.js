// Teachers Management Module

function initTeachersTab() {
    console.log('Initializing Teachers Tab...');

    const addTeacherForm = document.getElementById('add-teacher-form');
    if (!addTeacherForm) {
        console.warn('Teachers form not found');
        return;
    }

    // Populate class and subject dropdowns
    populateTeacherDropdowns();

    // Handle form submission
    addTeacherForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const teacherName = document.getElementById('teacher-name').value.trim();
        const className = document.getElementById('teacher-class').value;
        const subjectName = document.getElementById('teacher-subject').value;

        if (!teacherName || !className || !subjectName) {
            alert('Please fill all fields');
            return;
        }

        // Add teacher assignment
        const result = TeacherStorage.addTeacher(teacherName, className, subjectName);

        if (result.success) {
            addTeacherForm.reset();
            renderTeachersList();
            showToast('✅ Teacher assignment added successfully!');
        } else {
            alert(result.message);
        }
    });

    // Initial render
    renderTeachersList();
}

// Teacher Storage Manager
const TeacherStorage = {
    getTeachers() {
        const data = localStorage.getItem('paper_creator_teachers');
        return data ? JSON.parse(data) : [];
    },

    saveTeachers(teachers) {
        localStorage.setItem('paper_creator_teachers', JSON.stringify(teachers));
    },

    addTeacher(name, className, subject) {
        const teachers = this.getTeachers();

        // Check for duplicate assignment
        const exists = teachers.some(t =>
            t.name === name && t.class === className && t.subject === subject
        );

        if (exists) {
            return { success: false, message: 'This assignment already exists' };
        }

        teachers.push({
            id: Date.now().toString(),
            name: name,
            class: className,
            subject: subject,
            createdAt: new Date().toISOString()
        });

        this.saveTeachers(teachers);
        return { success: true };
    },

    deleteTeacher(id) {
        const teachers = this.getTeachers();
        const filtered = teachers.filter(t => t.id !== id);
        this.saveTeachers(filtered);
    },

    getTeachersByClass(className) {
        return this.getTeachers().filter(t => t.class === className);
    },

    getTeachersBySubject(subject) {
        return this.getTeachers().filter(t => t.subject === subject);
    },

    getTeacherByName(name) {
        return this.getTeachers().filter(t => t.name === name);
    }
};

// Populate dropdowns with classes and subjects
function populateTeacherDropdowns() {
    const classSelect = document.getElementById('teacher-class');
    const subjectSelect = document.getElementById('teacher-subject');

    if (!classSelect || !subjectSelect) return;

    // Get classes from Storage
    const classes = Storage.getClasses();
    classSelect.innerHTML = '<option value="">Select Class</option>';
    classes.forEach(cls => {
        const option = document.createElement('option');
        option.value = cls;
        option.textContent = cls;
        classSelect.appendChild(option);
    });

    // Get subjects from Storage
    const subjects = Storage.getSubjects();
    subjectSelect.innerHTML = '<option value="">Select Subject</option>';
    subjects.forEach(sub => {
        const option = document.createElement('option');
        option.value = sub;
        option.textContent = sub;
        subjectSelect.appendChild(option);
    });
}

// Render teachers list
function renderTeachersList() {
    const container = document.getElementById('teachers-list');
    if (!container) return;

    const teachers = TeacherStorage.getTeachers();

    if (teachers.length === 0) {
        container.innerHTML = '<p style="color: #64748b;">No teacher assignments yet.</p>';
        return;
    }

    // Group by teacher name
    const groupedByTeacher = {};
    teachers.forEach(t => {
        if (!groupedByTeacher[t.name]) {
            groupedByTeacher[t.name] = [];
        }
        groupedByTeacher[t.name].push(t);
    });

    let html = '';

    Object.keys(groupedByTeacher).sort().forEach(teacherName => {
        const assignments = groupedByTeacher[teacherName];

        html += `
            <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid #000;">
                <h3 style="margin: 0 0 15px 0; font-size: 1.1rem; color: #18181b;">
                    👨‍🏫 ${teacherName}
                    <span style="font-size: 0.85rem; color: #64748b; font-weight: normal;">(${assignments.length} assignment${assignments.length > 1 ? 's' : ''})</span>
                </h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px;">
        `;

        assignments.forEach(assignment => {
            html += `
                <div style="background: white; padding: 12px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #e2e8f0;">
                    <div>
                        <div style="font-weight: 600; color: #18181b;">${assignment.class}</div>
                        <div style="font-size: 0.85rem; color: #64748b;">${assignment.subject}</div>
                    </div>
                    <button onclick="deleteTeacherAssignment('${assignment.id}')" 
                            style="background: #fee2e2; color: #dc2626; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 0.85rem; font-weight: 600;">
                        Delete
                    </button>
                </div>
            `;
        });

        html += `
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// Delete teacher assignment
function deleteTeacherAssignment(id) {
    if (confirm('Are you sure you want to delete this assignment?')) {
        TeacherStorage.deleteTeacher(id);
        renderTeachersList();
        showToast('✅ Assignment deleted successfully!');
    }
}

// Add to main app initialization
const originalInitApp = window.initApp;
window.initApp = function () {
    if (typeof originalInitApp === 'function') {
        originalInitApp();
    }

    // Initialize teachers tab
    setTimeout(() => {
        initTeachersTab();
    }, 500);
};
