import * as Storage from './storage.js';

export const init = () => {
    loadSettings();
    setupEventListeners();
};

const loadSettings = () => {
    // Load School Info
    const schoolInfo = Storage.getSchoolInfo();
    document.getElementById('school-name-input').value = schoolInfo.name || '';

    // Load Subjects
    renderSubjects();

    // Load Classes
    renderClasses();
};

const renderSubjects = () => {
    const subjects = Storage.getSubjects();
    const list = document.getElementById('subjects-list');
    list.innerHTML = '';
    subjects.forEach(sub => {
        const li = document.createElement('li');
        li.textContent = sub;
        list.appendChild(li);
    });
    updateDropdowns();
};

const renderClasses = () => {
    const classes = Storage.getClasses();
    const list = document.getElementById('classes-list');
    list.innerHTML = '';
    classes.forEach(cls => {
        const li = document.createElement('li');
        li.textContent = cls;
        list.appendChild(li);
    });
    updateDropdowns();
};

const updateDropdowns = () => {
    // Update dropdowns in other tabs (Add Question, Create Paper)
    const subjects = Storage.getSubjects();
    const classes = Storage.getClasses();

    const subjectSelects = ['modal-q-subject', 'filter-subject', 'paper-subject-select'];
    const classSelects = ['modal-q-class', 'filter-class', 'paper-class-select'];

    subjectSelects.forEach(id => {
        const select = document.getElementById(id);
        if (select) {
            const currentVal = select.value;
            select.innerHTML = '<option value="">Select Subject</option>';
            subjects.forEach(sub => {
                const opt = document.createElement('option');
                opt.value = sub;
                opt.textContent = sub;
                select.appendChild(opt);
            });
            if (subjects.includes(currentVal)) select.value = currentVal;
        }
    });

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
};

const setupEventListeners = () => {
    // Save School Info
    document.getElementById('save-school-info').addEventListener('click', () => {
        const name = document.getElementById('school-name-input').value;
        Storage.saveSchoolInfo({ name });
        alert('School Info Saved');
    });

    // Add Subject
    document.getElementById('add-subject-btn').addEventListener('click', () => {
        const input = document.getElementById('new-subject-input');
        const subject = input.value.trim();
        if (subject) {
            if (Storage.addSubject(subject)) {
                renderSubjects();
                input.value = '';
                alert(`Subject "${subject}" added successfully!`);
            } else {
                alert('Subject already exists');
            }
        } else {
            alert('Please enter a subject name first.');
        }
    });

    // Add Class
    document.getElementById('add-class-btn').addEventListener('click', () => {
        const input = document.getElementById('new-class-input');
        const className = input.value.trim();
        if (className) {
            if (Storage.addClass(className)) {
                renderClasses();
                input.value = '';
                alert(`Class "${className}" added successfully!`);
            } else {
                alert('Class already exists');
            }
        } else {
            alert('Please enter a class name first.');
        }
    });
};
