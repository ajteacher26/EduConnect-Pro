/**
 * Store - Data Persistence Layer using LocalStorage
 */

const Store = (() => {
    const STORAGE_KEYS = {
        STUDENTS: 'sms_students',
        TEACHERS: 'sms_teachers',
        RESULTS: 'sms_results',
        SETTINGS: 'sms_settings',
        TIMETABLE: 'sms_timetable',
        ATTENDANCE: 'sms_attendance'
    };

    // --- Helpers ---
    const get = (key) => JSON.parse(localStorage.getItem(key)) || (key === STORAGE_KEYS.SETTINGS ? {} : []);
    const set = (key, data) => localStorage.setItem(key, JSON.stringify(data));

    // --- Student Methods ---
    const getStudents = () => get(STORAGE_KEYS.STUDENTS);

    const saveStudent = (student) => {
        const students = getStudents();
        const existingIndex = students.findIndex(s => s.id === student.id);

        if (existingIndex >= 0) {
            students[existingIndex] = student;
        } else {
            // Robust ID generation to prevent duplicates even in rapid succession
            student.id = 'std_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
            students.push(student);
        }
        set(STORAGE_KEYS.STUDENTS, students);
        return student;
    };

    const deleteStudent = (id) => {
        const students = getStudents().filter(s => s.id !== id);
        set(STORAGE_KEYS.STUDENTS, students);
    };

    // --- Teacher Methods ---
    const getTeachers = () => {
        let teachers = get(STORAGE_KEYS.TEACHERS);
        // Seed default teachers if empty
        if (teachers.length === 0) {
            const initialTeachers = [
                { id: 1, name: "Ali Ahmed", subject: "Mathematics", qualifications: "M.Sc Mathematics", teachingClasses: "FSc, High" },
                { id: 2, name: "Sara Khan", subject: "English", qualifications: "M.A English", teachingClasses: "High, Elementary" },
                { id: 3, name: "Zubair Shah", subject: "Urdu", qualifications: "M.A Urdu", teachingClasses: "Middle, Primary" },
                { id: 4, name: "Muhammad Usman", subject: "Biology", qualifications: "M.Sc Biology", teachingClasses: "FSc, High" },
                { id: 5, name: "Ayesha Gillani", subject: "Computer Science", qualifications: "MCS", teachingClasses: "FSc, High, Middle" },
                { id: 6, name: "Ahmad Raza", subject: "Physics", qualifications: "M.Sc Physics", teachingClasses: "FSc, High" }
            ];
            teachers = initialTeachers;
            set(STORAGE_KEYS.TEACHERS, teachers);
        }
        return teachers;
    };

    const saveTeachers = (newTeachers) => {
        set(STORAGE_KEYS.TEACHERS, newTeachers);
    };

    const deleteTeacher = (id) => {
        const teachers = getTeachers().filter(t => t.id !== id);
        set(STORAGE_KEYS.TEACHERS, teachers);
    };

    // --- Result Methods ---
    const getResults = () => get(STORAGE_KEYS.RESULTS);

    const saveResult = (result) => {
        const results = getResults();
        // Check if result exists for this student, exam type, AND title
        const existingIndex = results.findIndex(r =>
            r.studentId === result.studentId &&
            r.examType === result.examType &&
            (r.examTitle || '') === (result.examTitle || '')
        );

        if (existingIndex >= 0) {
            results[existingIndex] = { ...results[existingIndex], ...result };
        } else {
            // Generate a unique ID for this specific result record
            result.id = 'res_' + Date.now() + Math.random().toString(33).substr(2, 5);
            results.push(result);
        }
        set(STORAGE_KEYS.RESULTS, results);
    };

    const deleteResult = (studentId) => {
        const results = getResults().filter(r => r.studentId !== studentId);
        set(STORAGE_KEYS.RESULTS, results);
    };

    const deleteResultById = (id) => {
        const results = getResults().filter(r => r.id !== id);
        set(STORAGE_KEYS.RESULTS, results);
    };

    const clearResults = () => {
        set(STORAGE_KEYS.RESULTS, []);
    };

    // --- Settings Methods ---
    const getSettings = () => {
        const settings = get(STORAGE_KEYS.SETTINGS);
        if (!settings.schoolName) {
            settings.schoolName = "High School Management System";
        }
        if (!settings.className) {
            settings.className = "Class 10th";
        }
        if (!settings.reportTitle) {
            settings.reportTitle = "Annual Result Card";
        }
        if (!settings.classIncharge) {
            settings.classIncharge = "Ahmad Raza";
        }
        return settings;
    };

    const saveSettings = (settings) => {
        set(STORAGE_KEYS.SETTINGS, settings);
    };

    // --- Timetable Methods ---
    const getTimetable = () => get(STORAGE_KEYS.TIMETABLE);
    const saveTimetable = (timetable) => set(STORAGE_KEYS.TIMETABLE, timetable);

    // --- Attendance Methods ---
    const getAttendance = () => get(STORAGE_KEYS.ATTENDANCE);
    const saveAttendance = (record) => {
        const records = getAttendance();
        const existingIndex = records.findIndex(r =>
            r.classKey === record.classKey &&
            r.date === record.date
        );
        if (existingIndex >= 0) {
            records[existingIndex] = record;
        } else {
            records.push(record);
        }
        set(STORAGE_KEYS.ATTENDANCE, records);
    };

    // --- Data Integrity Migration ---
    const fixDuplicateStudentIds = () => {
        console.log("Checking for duplicate student IDs...");
        const students = getStudents();
        const results = getResults();
        const attendance = getAttendance();

        const ids = new Set();
        const duplicates = [];
        let changed = false;

        students.forEach(s => {
            if (!s.id || ids.has(s.id)) {
                duplicates.push(s);
            } else {
                ids.add(s.id);
            }
        });

        if (duplicates.length > 0) {
            console.warn(`Found ${duplicates.length} duplicate or missing student IDs. Fixing...`);
            duplicates.forEach(s => {
                const oldId = s.id;
                const newId = 'std_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
                s.id = newId;

                // Update related results
                results.forEach(r => {
                    if (r.studentId === oldId) {
                        r.studentId = newId;
                        changed = true;
                    }
                });

                // Update related attendance
                attendance.forEach(day => {
                    if (day.data && day.data[oldId]) {
                        day.data[newId] = day.data[oldId];
                        delete day.data[oldId];
                        changed = true;
                    }
                });

                changed = true;
            });

            if (changed) {
                set(STORAGE_KEYS.STUDENTS, students);
                set(STORAGE_KEYS.RESULTS, results);
                set(STORAGE_KEYS.ATTENDANCE, attendance);
                console.log("Student ID migration complete.");
            }
        }
    };

    return {
        STORAGE_KEYS,
        set,
        getStudents,
        saveStudent,
        deleteStudent,
        getTeachers,
        saveTeachers,
        getResults,
        saveResult,
        deleteResult,
        deleteResultById,
        clearResults,
        getSettings,
        saveSettings,
        getTimetable,
        saveTimetable,
        getAttendance,
        saveAttendance,
        fixDuplicateStudentIds
    };
})();

// Expose Store globally
window.Store = Store;

// Auto-run migration on load
Store.fixDuplicateStudentIds();
