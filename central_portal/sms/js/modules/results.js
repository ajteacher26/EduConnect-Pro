
(function () {
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};

    window.App.Modules.initResults = function (container) {
        // Clear shared container listeners to prevent module cross-talk
        container.onclick = null;
        container.onchange = null;

        const dynamicPrintStyle = document.getElementById('dynamic-print-style');
        if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';

        container.innerHTML = `
            <div class="results-hub" style="animation: fadeIn 0.4s ease-out; padding: 1rem;">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 400px)); gap: 2rem; justify-content: center; max-width: 1000px; margin: 2rem auto;">
                    <div class="card hub-card" id="open-monthly-results" 
                         style="cursor: pointer; padding: 2.5rem; border-radius: 24px; border: 2px solid #e2e8f0; background: white; transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 1.5rem; box-shadow: var(--shadow-premium);">
                        <div style="width: 90px; height: 90px; border-radius: 20px; background: linear-gradient(135deg, #6366f1 0%, #4338ca 100%); color: white; display: flex; align-items: center; justify-content: center; font-size: 3rem; box-shadow: 0 10px 20px rgba(99, 102, 241, 0.3);">
                            <ion-icon name="stats-chart-outline"></ion-icon>
                        </div>
                        <div>
                            <h3 style="font-size: 1.75rem; font-weight: 800; color: #1e293b; margin-bottom: 0.75rem;">Class Result</h3>
                            <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6;">Maintain and update subject-wise marks for all students. Generate statistical sheets.</p>
                        </div>
                        <div style="margin-top: auto; color: #6366f1; font-weight: 700; display: flex; align-items: center; gap: 0.5rem; font-size: 1.1rem;">
                            Go to Records <ion-icon name="arrow-forward-outline"></ion-icon>
                        </div>
                    </div>
                    <div class="card hub-card" id="open-result-cards" 
                         style="cursor: pointer; padding: 2.5rem; border-radius: 24px; border: 2px solid #e2e8f0; background: white; transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 1.5rem; box-shadow: var(--shadow-premium);">
                        <div style="width: 90px; height: 90px; border-radius: 20px; background: linear-gradient(135deg, #a855f7 0%, #7e22ce 100%); color: white; display: flex; align-items: center; justify-content: center; font-size: 3rem; box-shadow: 0 10px 20px rgba(168, 85, 247, 0.3);">
                            <ion-icon name="document-text-outline"></ion-icon>
                        </div>
                        <div>
                            <h3 style="font-size: 1.75rem; font-weight: 800; color: #1e293b; margin-bottom: 0.75rem;">Result Cards</h3>
                            <p style="color: #64748b; font-size: 1.05rem; line-height: 1.6;">Generate personalized, print-ready report cards for students with detailed subject-wise marks.</p>
                        </div>
                        <div style="margin-top: auto; color: #a855f7; font-weight: 700; display: flex; align-items: center; gap: 0.5rem; font-size: 1.1rem;">
                            Generate Cards <ion-icon name="arrow-forward-outline"></ion-icon>
                        </div>
                    </div>
                </div>
            </div>
            <style>
                .hub-card:hover { transform: translateY(-10px); border-color: #6366f1 !important; }
            </style>
        `;

        container.querySelector('#open-monthly-results').onclick = () => window.App.Modules.initMonthlyResults(container);
        container.querySelector('#open-result-cards').onclick = () => {
            if (window.App.Modules.initReportCards) window.App.Modules.initReportCards(container);
            else console.error("initReportCards module not found");
        };
    };

    window.App.Modules.initMonthlyResults = function (container) {
        // Essential: Clear ANY previous onclick that might belong to the Results Hub or other modules
        container.onclick = null;
        container.onchange = null;

        const dynamicPrintStyle = document.getElementById('dynamic-print-style');
        if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';

        const settings = window.Store.getSettings();
        const classes = (settings.classes || []).sort((a, b) => {
            const pA = parseFloat(a.priority) || 0;
            const pB = parseFloat(b.priority) || 0;
            if (pA !== pB) return pA - pB;
            return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
        });

        renderClassGrid();

        function renderClassGrid() {
            container.innerHTML = `
                <div class="class-selection-container" style="animation: fadeIn 0.4s ease-out;">
                    <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem;">
                         <button id="back-to-hub" class="btn btn-secondary" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px;">
                            <ion-icon name="arrow-back-outline"></ion-icon>
                        </button>
                        <h1 style="font-family: var(--font-heading); font-size: 2rem; color: var(--text-primary); margin: 0;">Class Result</h1>
                    </div>
                    <div class="class-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                        ${classes.map(cls => {
                const sections = (cls.sections || '').split(',').map(s => s.trim()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                return sections.map(section => `
                                <div class="card class-card" data-class="${cls.name}" data-section="${section}" 
                                     style="cursor: pointer; border-radius: var(--radius-lg); padding: 1.5rem; display: flex; align-items: center; gap: 1rem;">
                                    <div style="width: 50px; height: 50px; border-radius: 12px; background: var(--accent-gradient); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
                                        <ion-icon name="stats-chart-outline"></ion-icon>
                                    </div>
                                    <div style="flex: 1;">
                                        <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700;">${cls.name}</h3>
                                        <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">Section: ${section || 'General'}</p>
                                    </div>
                                </div>
                            `).join('');
            }).join('')}
                    </div>
                </div>
            `;

            container.querySelector('#back-to-hub').addEventListener('click', () => {
                window.App.Modules.initResults(container);
            });

            container.querySelectorAll('.class-card').forEach(card => {
                card.addEventListener('click', () => {
                    initResultsManagement(card.dataset.class, card.dataset.section);
                });
            });
        }

        function initResultsManagement(className, section) {
            const PRIORITY = {
                'urdu': 1, 'english': 2, 'islamiyat': 3, 'tarjma': 4, 'turjma': 4, 'tarjuma': 4,
                'pak studies': 5, 'math': 6, 'physics': 7, 'chemistry': 8, 'biology': 9, 'computer': 9
            };

            const classKey = `${className}|${section || ''}`;
            const classSubjects = (settings.subjectsByClass || {})[classKey] || [];
            const sortedSubjects = [...classSubjects].sort((a, b) => {
                const subA = a.toLowerCase();
                const subB = b.toLowerCase();
                const keyA = Object.keys(PRIORITY).find(p => subA.includes(p));
                const keyB = Object.keys(PRIORITY).find(p => subB.includes(p));
                return (PRIORITY[keyA] || 99) - (PRIORITY[keyB] || 99);
            });

            let currentExamType = 'Monthly';
            const now = new Date();
            const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
            let currentExamTitle = `${months[now.getMonth()]} ${now.getFullYear()}`;

            // Helper to get fresh data and render
            const refresh = () => {
                const students = window.Store.getStudents().filter(s => s.className === className && (s.section === section || (!s.section && !section)));
                const results = window.Store.getResults();
                const viewData = prepareViewData(students, results, sortedSubjects, currentExamType, currentExamTitle);
                renderMainTable(container, viewData, sortedSubjects, currentExamType, currentExamTitle, className, section, students, results);
            };

            const handleClicks = (e) => {
                // Check if this container still belongs to Results Management view
                if (!container.querySelector('.top-bar-horizontal')) return;

                const btn = e.target.closest('button');
                if (!btn) return;

                const sId = btn.dataset.id;

                if (btn.id === 'back-to-grid') {
                    container.onclick = null; // Important: Clear our own listener
                    renderClassGrid();
                }
                if (btn.id === 'print-results-btn') {
                    e.preventDefault();
                    e.stopPropagation();
                    window.print();
                }
                if (btn.id === 'add-marks-global-btn') {
                    e.preventDefault();
                    e.stopPropagation();
                    openUnifiedMarkEntryModal(null, className, section, sortedSubjects, currentExamType, currentExamTitle, refresh);
                }
                if (btn.id === 'clear-results-btn') {
                    if (confirm('Clear ALL results for THIS class selection, CURRENT exam type, and CURRENT exam title?')) {
                        let allRes = window.Store.getResults();
                        const students = window.Store.getStudents().filter(s => s.className === className && (s.section === section || (!s.section && !section)));
                        allRes = allRes.filter(r =>
                            !(r.examType === currentExamType &&
                                (r.examTitle || '').toLowerCase().trim() === (currentExamTitle || '').toLowerCase().trim() &&
                                students.some(s => s.id === r.studentId))
                        );
                        window.Store.set(window.Store.STORAGE_KEYS.RESULTS, allRes);
                        refresh();
                    }
                }

                if (sId) {
                    if (btn.classList.contains('send-whatsapp-result')) {
                        const allStudents = window.Store.getStudents();
                        const studentRec = allStudents.find(s => s.id === sId);
                        if (studentRec) {
                            const results = window.Store.getResults();
                            const studentsInClass = allStudents.filter(s => s.className === className && (s.section === section || (!s.section && !section)));
                            const viewData = prepareViewData(studentsInClass, results, sortedSubjects, currentExamType, currentExamTitle);
                            const studentData = viewData.find(d => d.id === sId);
                            sendResultWhatsApp(studentData || studentRec, sortedSubjects, currentExamType, currentExamTitle);
                        }
                    } else if (btn.classList.contains('edit-result')) {
                        openUnifiedMarkEntryModal(sId, className, section, sortedSubjects, currentExamType, currentExamTitle, refresh);
                    } else if (btn.classList.contains('delete-result')) {
                        if (confirm('Delete results for this student for the CURRENT exam type and title?')) {
                            const allResults = window.Store.getResults();
                            const resToDel = allResults.find(r => r.studentId === sId && r.examType === currentExamType && (r.examTitle || '').toLowerCase().trim() === (currentExamTitle || '').toLowerCase().trim());
                            if (resToDel) {
                                window.Store.deleteResultById(resToDel.id);
                                refresh();
                            }
                        }
                    }
                }

                if (btn.classList.contains('load-record-btn')) {
                    currentExamTitle = btn.dataset.title;
                    refresh();
                }
                if (btn.classList.contains('delete-record-group-btn')) {
                    if (confirm(`Are you sure you want to delete ALL records for "${btn.dataset.title}"?`)) {
                        let allRes = window.Store.getResults();
                        const students = window.Store.getStudents().filter(s => s.className === className && (s.section === section || (!s.section && !section)));
                        allRes = allRes.filter(r =>
                            !(r.examType === currentExamType &&
                                (r.examTitle || 'Untitiled') === btn.dataset.title &&
                                students.some(s => s.id === r.studentId))
                        );
                        window.Store.set(window.Store.STORAGE_KEYS.RESULTS, allRes);
                        refresh();
                    }
                }
            };

            const handleChanges = (e) => {
                if (e.target.id === 'exam-type-filter') {
                    currentExamType = e.target.value;
                    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
                    currentExamTitle = `${months[new Date().getMonth()]} ${new Date().getFullYear()}`;
                    refresh();
                }
            };

            // Event listeners
            container.onclick = (e) => {
                if (!container.querySelector('.results-management-container')) return;
                handleClicks(e);
            };

            container.onchange = (e) => {
                if (!container.querySelector('.results-management-container')) return;
                handleChanges(e);
            };

            refresh();
        }

        function prepareViewData(students, results, sortedSubjects, currentExamType, currentExamTitle) {
            let data = students.map(student => {
                const result = results.find(r =>
                    r.studentId === student.id &&
                    r.examType === currentExamType &&
                    (r.examTitle || '').toLowerCase().trim() === (currentExamTitle || '').toLowerCase().trim()
                ) || { subjects: {} };

                let totalObtained = 0;
                let totalMax = 0;
                let failedCount = 0;

                const group = (student.subjectGroup || '').toLowerCase();
                sortedSubjects.forEach(subjectName => {
                    const subjectLower = subjectName.toLowerCase();
                    const isRelevant = group === 'biology' ? (!subjectLower.includes('computer') && !subjectLower.includes('comp')) : group === 'computer' ? (!subjectLower.includes('biology') && !subjectLower.includes('bio')) : true;
                    if (!isRelevant) return;

                    const resSubjects = result.subjects || {};
                    const subKey = Object.keys(resSubjects).find(k => k.trim().toLowerCase() === subjectName.trim().toLowerCase());
                    const sub = subKey ? resSubjects[subKey] : null;
                    const isOptional = sub && (sub.isOptional === true || String(sub.isOptional) === 'true' || String(sub.isOptional) === 'on');
                    if (isOptional) return;

                    const max = (sub && sub.total !== undefined) ? parseFloat(sub.total) : 10;
                    totalMax += max;

                    if (sub && sub.obtained !== undefined && sub.obtained !== null && sub.obtained !== '-') {
                        const obt = parseFloat(sub.obtained) || 0;
                        totalObtained += obt;
                        if ((obt / max) < 0.33) failedCount++;
                    }
                });

                return {
                    ...student,
                    totalObtained,
                    totalMax,
                    percentage: totalMax > 0 ? parseFloat(((totalObtained / totalMax) * 100).toFixed(2)) : 0,
                    failedCount,
                    subjects: result.subjects || {}
                };
            });

            const sorted = [...data].sort((a, b) => b.percentage - a.percentage);
            return data.map(d => ({ ...d, position: sorted.findIndex(s => s.id === d.id) + 1 }));
        }

        function renderMainTable(container, data, sortedSubjects, currentExamType, currentExamTitle, className, section, students, results) {
            const settings = window.Store.getSettings();
            const subjectStats = sortedSubjects.map(subjectName => {
                let present = 0, absent = 0, passed = 0, failed = 0, totalMaxForSubject = 0;
                data.forEach(student => {
                    const subKey = Object.keys(student.subjects || {}).find(k => k.trim().toLowerCase() === subjectName.trim().toLowerCase());
                    const sub = subKey ? student.subjects[subKey] : null;
                    if (sub && (sub.isOptional === true || String(sub.isOptional) === 'true')) return;

                    const group = (student.subjectGroup || '').toLowerCase();
                    const subjectLower = subjectName.toLowerCase();
                    const isRelevant = group === 'biology' ? (!subjectLower.includes('computer') && !subjectLower.includes('comp')) : group === 'computer' ? (!subjectLower.includes('biology') && !subjectLower.includes('bio')) : true;
                    if (!isRelevant) return;

                    if (sub && sub.obtained !== undefined && sub.obtained !== '-') {
                        present++;
                        const obt = parseFloat(sub.obtained) || 0;
                        const max = parseFloat(sub.total) || 10;
                        totalMaxForSubject = max;
                        if ((obt / max) >= 0.33) passed++; else failed++;
                    } else {
                        absent++;
                    }
                });
                return { present, absent, passed, failed, passPerc: present > 0 ? ((passed / present) * 100).toFixed(1) : 0, totalMaxForSubject };
            });

            container.innerHTML = `
                <div class="results-management-container" style="animation: fadeIn 0.4s ease-out;">
                    <div class="top-bar-horizontal no-print" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <button id="back-to-grid" class="btn btn-secondary" style="border-radius: 50%; width: 40px; height: 40px;"><ion-icon name="arrow-back-outline"></ion-icon></button>
                        <div>
                            <h1 style="color: #000; margin-bottom: 0.1rem; font-size: 1.5rem;">${settings.schoolName}</h1>
                            <h2 style="color: var(--primary-color); margin: 0; font-size: 1.1rem;">${className} - ${section || 'General'}</h2>
                        </div>
                    </div>
                    <div class="toolbar" style="display: flex; gap: 1rem; align-items: center; background: white; padding: 0.75rem 1.25rem; border-radius: 15px; box-shadow: var(--shadow-sm); border: 1px solid var(--border-color);">
                        <div style="display: flex; align-items: center; gap: 0.75rem; background: #f8fafc; padding: 0.5rem 1rem; border-radius: 12px; border: 2px solid var(--primary-color);">
                            <label style="font-weight: 800; color: #475569; font-size: 0.75rem; text-transform: uppercase;">Type</label>
                            <select id="exam-type-filter" style="border: none; background: transparent; font-weight: 800; color: var(--primary-color); outline: none;">
                                <option value="Monthly" ${currentExamType === 'Monthly' ? 'selected' : ''}>Monthly</option>
                                <option value="Quarterly" ${currentExamType === 'Quarterly' ? 'selected' : ''}>Quarterly</option>
                                <option value="Annual" ${currentExamType === 'Annual' ? 'selected' : ''}>Annual</option>
                                <option value="Semester" ${currentExamType === 'Semester' ? 'selected' : ''}>Semester</option>
                            </select>
                        </div>
                        <button id="add-marks-global-btn" class="btn btn-primary" style="background: #10b981; border: none;"><ion-icon name="add-circle-outline"></ion-icon> Add Result</button>
                        <button id="print-results-btn" class="btn btn-primary"><ion-icon name="print-outline"></ion-icon> Print</button>
                        <button id="clear-results-btn" class="btn btn-primary" style="background: #f43f5e; border: none;"><ion-icon name="trash-outline"></ion-icon> Clear</button>
                    </div>
                </div>

                <div class="card table-container" style="max-height: 75vh; overflow: auto; padding: 0; border: 1px solid #000;">
                    <table style="width: 100%; border-collapse: collapse; border: 1px solid #000;">
                        <thead>
                            <tr style="background: #f8fafc;">
                                <th colspan="${sortedSubjects.length + 8}" style="text-align: center; border: 1px solid #000; padding: 8px;">${settings.schoolName} - ${className} ${section ? '(' + section + ')' : ''} - ${currentExamType} Result (${currentExamTitle})</th>
                                <th class="no-print" style="border: 1px solid #000;"></th>
                            </tr>
                            <tr>
                                <th rowspan="2" style="border: 1px solid #000; text-align: center; font-size: 0.75rem;">Sr</th>
                                <th rowspan="2" style="border: 1px solid #000; text-align: center; font-size: 0.75rem;">Roll</th>
                                <th rowspan="2" style="border: 1px solid #000; text-align: left; font-size: 0.75rem; padding: 5px 10px;">Name</th>
                                ${sortedSubjects.map(sub => `<th style="border: 1px solid #000; text-align:center; font-size:0.75rem; min-width:80px;">${sub}</th>`).join('')}
                                <th rowspan="2" style="border: 1px solid #000; text-align:center; font-size:0.7rem;">Total</th>
                                <th rowspan="2" style="border: 1px solid #000; text-align:center; font-size:0.7rem;">Obt</th>
                                <th rowspan="2" style="border: 1px solid #000; text-align:center; font-size:0.7rem;">%</th>
                                <th rowspan="2" style="border: 1px solid #000; text-align:center; font-size:0.7rem;">Fail</th>
                                <th rowspan="2" style="border: 1px solid #000; text-align:center; font-size:0.7rem;">Pos</th>
                                <th rowspan="2" class="no-print" style="border: 1px solid #000; text-align:center; font-size:0.7rem;">Action</th>
                            </tr>
                            <tr>${sortedSubjects.map((sub, i) => `<th style="border: 1px solid #000; text-align:center; font-size:0.7rem;">${subjectStats[i].totalMaxForSubject || 10}</th>`).join('')}</tr>
                        </thead>
                        <tbody>
                            ${data.map((student, idx) => `
                                <tr>
                                    <td style="border: 1px solid #000; padding: 3px; font-size: 0.7rem; text-align: center;">${idx + 1}</td>
                                    <td style="border: 1px solid #000; padding: 3px; font-size: 0.7rem; text-align: center;">${student.rollNumber}</td>
                                    <td style="border: 1px solid #000; padding: 3px 8px; font-size: 0.7rem;"><strong>${student.name}</strong></td>
                                    ${sortedSubjects.map(subjectName => {
                const subKey = Object.keys(student.subjects || {}).find(k => k.trim().toLowerCase() === subjectName.trim().toLowerCase());
                const sub = subKey ? student.subjects[subKey] : null;
                const group = (student.subjectGroup || '').toLowerCase();
                const subjectLower = subjectName.toLowerCase();
                const isRelevant = group === 'biology' ? (!subjectLower.includes('computer') && !subjectLower.includes('comp')) : group === 'computer' ? (!subjectLower.includes('biology') && !subjectLower.includes('bio')) : true;
                if (!isRelevant) return `<td style="border: 1px solid #000; text-align: center; background: #f3f4f6;">N/A</td>`;
                if (sub && (sub.isOptional === true || String(sub.isOptional) === 'true')) return `<td style="border: 1px solid #000; text-align: center; background: #f1f5f9; font-style: italic;">OPT</td>`;
                return `<td style="border: 1px solid #000; text-align: center; font-size: 0.7rem;">${sub && sub.obtained !== undefined ? sub.obtained : '-'}</td>`;
            }).join('')}
                                    <td style="border: 1px solid #000; font-weight:bold; font-size: 0.7rem; text-align: center;">${student.totalMax}</td>
                                    <td style="border: 1px solid #000; font-weight:bold; font-size: 0.7rem; text-align: center;">${student.totalObtained}</td>
                                    <td style="border: 1px solid #000; font-size: 0.7rem; text-align: center;">${student.percentage}%</td>
                                    <td style="border: 1px solid #000; font-size: 0.7rem; text-align: center; color: ${student.failedCount > 0 ? 'red' : 'black'};">${student.failedCount}</td>
                                    <td style="border: 1px solid #000; text-align: center; font-size: 0.7rem; font-weight: bold;">${student.position}</td>
                                    <td class="no-print" style="border: 1px solid #000; text-align: center;">
                                        <div style="display: flex; gap: 5px; justify-content: center;">
                                            <button class="icon-btn send-whatsapp-result" data-id="${student.id}" style="color: #25d366;"><ion-icon name="logo-whatsapp"></ion-icon></button>
                                            <button class="icon-btn edit-result" data-id="${student.id}" style="color: #4f46e5;"><ion-icon name="create-outline"></ion-icon></button>
                                            <button class="icon-btn delete-result" data-id="${student.id}" style="color: #dc2626;"><ion-icon name="trash-outline"></ion-icon></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <div class="history-section no-print" style="margin-top: 2rem;">
                    <div style="background: #f1f5f9; padding: 1.2rem; border-radius: 12px; border: 1px solid #cbd5e1;">
                         <h3 style="margin: 0 0 1rem 0;">History of Records</h3>
                         <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem;">
                            ${(() => {
                    const classResults = results.filter(r => students.some(s => s.id === r.studentId) && r.examType === currentExamType);
                    const uniqueTitles = [...new Set(classResults.map(r => r.examTitle || 'Untitiled'))];
                    if (uniqueTitles.length === 0) return `<div style="grid-column: 1/-1; text-align: center; color: #64748b;">No records found.</div>`;
                    return uniqueTitles.map(title => `
                                    <div class="card" style="padding: 0.8rem; display: flex; align-items: center; justify-content: space-between;">
                                        <div style="font-weight: 700;">${title}</div>
                                        <div style="display: flex; gap: 5px;">
                                            <button class="icon-btn load-record-btn" data-title="${title}" style="color: #6366f1;"><ion-icon name="cloud-download-outline"></ion-icon></button>
                                            <button class="icon-btn delete-record-group-btn" data-title="${title}" style="color: #f43f5e;"><ion-icon name="trash-outline"></ion-icon></button>
                                        </div>
                                    </div>
                                `).join('');
                })()}
                         </div>
                    </div>
                </div>
                </div>
                <!-- VERSION 2.6.4 -->
            `;
        }

        function openUnifiedMarkEntryModal(selectedId, className, section, sortedSubjects, currentExamType, currentExamTitle, onUpdate) {
            const students = window.Store.getStudents().filter(s => s.className === className && (s.section === section || (!s.section && !section)));
            const modalContent = document.createElement('div');
            modalContent.style.width = '900px';

            modalContent.innerHTML = `
                <div style="display: flex; gap: 1rem; margin-bottom: 1rem; background: #f1f5f9; padding: 1rem; border-radius: 12px;">
                    <div style="flex: 2;">
                        <label style="display: block; font-size: 0.75rem; font-weight: 800; margin-bottom: 4px;">Search Student</label>
                        <select id="modal-student-select" class="form-control" style="font-weight: 700; height: 45px;">
                            <option value="">-- Select Student --</option>
                            ${students.map(s => `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${s.rollNumber} - ${s.name}</option>`).join('')}
                        </select>
                    </div>
                    <div style="flex: 1;">
                        <label style="display: block; font-size: 0.75rem; font-weight: 800; margin-bottom: 4px;">Exam Type</label>
                        <input type="text" class="form-control" value="${currentExamType}" readonly style="background: #eee; height: 45px;">
                    </div>
                    <div style="flex: 2;">
                        <label style="display: block; font-size: 0.75rem; font-weight: 800; margin-bottom: 4px;">Exam Title</label>
                        <input type="text" id="modal-exam-title" class="form-control" style="height: 45px;" value="${currentExamTitle}">
                    </div>
                </div>
                <div id="marks-table-container"></div>
            `;

            const footer = document.createElement('div');
            footer.style.display = 'flex';
            footer.style.justifyContent = 'flex-end';
            footer.style.gap = '10px';
            footer.innerHTML = `
                <button class="btn btn-secondary" id="modal-close-btn">Cancel</button>
                <button class="btn btn-primary" id="modal-save-next-btn">Save & Next</button>
                <button class="btn btn-primary" id="modal-save-btn">Save & Close</button>
            `;

            const saveCurrent = () => {
                const sId = modalContent.querySelector('#modal-student-select').value;
                if (!sId) return;
                const form = modalContent.querySelector('#modal-result-form');
                if (!form) return;
                const fd = new FormData(form);
                const newSubs = {};
                sortedSubjects.forEach(sub => {
                    const group = (students.find(s => s.id === sId)?.subjectGroup || '').toLowerCase();
                    const subLower = sub.toLowerCase();
                    const isRel = group === 'biology' ? (!subLower.includes('computer') && !subLower.includes('comp')) : group === 'computer' ? (!subLower.includes('biology') && !subLower.includes('bio')) : true;
                    if (!isRel) return;

                    newSubs[sub] = {
                        total: parseFloat(fd.get(`total_${sub}`)) || 10,
                        obtained: fd.get(`optional_${sub}`) === 'on' ? '-' : (fd.get(`obtained_${sub}`) || '0'),
                        isOptional: fd.get(`optional_${sub}`) === 'on'
                    };
                });
                const title = modalContent.querySelector('#modal-exam-title').value.trim();
                window.Store.saveResult({ studentId: sId, subjects: newSubs, examType: currentExamType, examTitle: title });
                if (onUpdate) onUpdate();
            };

            const updateTable = (sId) => {
                const container = modalContent.querySelector('#marks-table-container');
                if (!sId) {
                    container.innerHTML = `<p style="padding: 3rem; text-align: center; color: #94a3b8;">Select a student to enter marks.</p>`;
                    return;
                }
                const student = students.find(s => s.id === sId);
                const title = modalContent.querySelector('#modal-exam-title').value.trim();
                const res = window.Store.getResults().find(r => r.studentId === sId && r.examType === currentExamType && (r.examTitle || '').toLowerCase().trim() === title.toLowerCase().trim()) || { subjects: {} };

                const group = (student.subjectGroup || '').toLowerCase();
                const filtered = sortedSubjects.filter(sub => {
                    const sl = sub.toLowerCase();
                    if (group === 'biology' && (sl.includes('computer') || sl.includes('comp'))) return false;
                    if (group === 'computer' && (sl.includes('biology') || sl.includes('bio'))) return false;
                    return true;
                });

                container.innerHTML = `
                    <form id="modal-result-form">
                        <table style="width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1;">
                            <thead style="background: #f1f5f9;">
                                <tr>
                                    <th style="padding: 8px; text-align: left; border: 1px solid #cbd5e1;">Subject</th>
                                    <th style="padding: 8px; text-align: center; border: 1px solid #cbd5e1; width: 100px;">Total</th>
                                    <th style="padding: 8px; text-align: center; border: 1px solid #cbd5e1; width: 100px;">Obtained</th>
                                    <th style="padding: 8px; text-align: center; border: 1px solid #cbd5e1; width: 80px;">Optional</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${filtered.map(sub => {
                    const sKey = Object.keys(res.subjects || {}).find(k => k.trim().toLowerCase() === sub.trim().toLowerCase());
                    const sData = (sKey ? res.subjects[sKey] : null) || { total: 10, obtained: 0, isOptional: false };
                    const isOpt = sData.isOptional === true || String(sData.isOptional) === 'true';
                    return `
                                        <tr data-subject="${sub}" style="${isOpt ? 'background:#f8fafc; opacity:0.6;' : ''}">
                                            <td style="padding: 8px; border: 1px solid #cbd5e1;">${sub}</td>
                                            <td style="padding: 4px; border: 1px solid #cbd5e1;"><input type="number" name="total_${sub}" class="form-control" value="${sData.total}" ${isOpt ? 'disabled' : ''} style="text-align: center;"></td>
                                            <td style="padding: 4px; border: 1px solid #cbd5e1;"><input type="text" name="obtained_${sub}" class="form-control obtained-input" value="${sData.obtained}" ${isOpt ? 'disabled' : ''} style="text-align: center; font-weight:700;"></td>
                                            <td style="padding: 4px; border: 1px solid #cbd5e1; text-align:center;"><input type="checkbox" name="optional_${sub}" class="optional-checkbox" ${isOpt ? 'checked' : ''}></td>
                                        </tr>
                                    `;
                }).join('')}
                            </tbody>
                        </table>
                    </form>
                `;

                container.querySelectorAll('.optional-checkbox').forEach(cb => {
                    cb.onchange = (e) => {
                        const row = e.target.closest('tr');
                        row.querySelectorAll('input:not(.optional-checkbox)').forEach(i => i.disabled = e.target.checked);
                        row.style.opacity = e.target.checked ? '0.6' : '1';
                    };
                });

                container.querySelectorAll('.obtained-input').forEach((input, idx, all) => {
                    input.onkeydown = (e) => {
                        if (e.key === 'ArrowDown') { e.preventDefault(); all[idx + 1]?.focus(); }
                        if (e.key === 'ArrowUp') { e.preventDefault(); all[idx - 1]?.focus(); }
                    };
                    input.onfocus = () => input.select();
                });
            };

            modalContent.querySelector('#modal-student-select').onchange = (e) => {
                saveCurrent();
                updateTable(e.target.value);
            };

            footer.querySelector('#modal-save-btn').onclick = () => {
                saveCurrent();
                window.App.closeModal();
            };

            footer.querySelector('#modal-save-next-btn').onclick = () => {
                saveCurrent();
                const sel = modalContent.querySelector('#modal-student-select');
                const nextIdx = (students.findIndex(s => s.id === sel.value) + 1) % students.length;
                sel.value = students[nextIdx].id;
                updateTable(sel.value);
            };

            footer.querySelector('#modal-close-btn').onclick = () => window.App.closeModal();

            window.App.openModal('Enter Marks', modalContent, footer, { wide: true });
            if (selectedId) updateTable(selectedId);
        }

        async function sendResultWhatsApp(student, sortedSubjects, examType, examTitle) {
            const settings = window.Store.getSettings();
            // Fetch fresh from store to ensure we have the most up-to-date row data
            const allStudents = window.Store.getStudents();
            const studentRec = allStudents.find(s => s.id === (student.id || student.studentId));
            const contact = studentRec ? (studentRec.contactNumber || '') : (student.contactNumber || '');

            if (!contact) { alert(`No contact found for ${student.name}`); return; }

            const offscreen = document.createElement('div');
            offscreen.style.position = 'absolute'; offscreen.style.left = '-9999px';
            document.body.appendChild(offscreen);

            const rows = sortedSubjects.map((subName, i) => {
                const subKey = Object.keys(student.subjects || {}).find(k => k.trim().toLowerCase() === subName.trim().toLowerCase());
                const sData = subKey ? student.subjects[subKey] : null;
                if (sData && (sData.isOptional === true || String(sData.isOptional) === 'true')) return '';
                return `
                    <tr style="border-bottom: 1px solid #000;">
                        <td style="padding: 5px; border-right: 1px solid #000; text-align: center;">${i + 1}</td>
                        <td style="padding: 5px; border-right: 1px solid #000;">${subName}</td>
                        <td style="padding: 5px; border-right: 1px solid #000; text-align: center;">${sData?.total || 10}</td>
                        <td style="padding: 5px; text-align: center; font-weight: bold;">${sData?.obtained || '-'}</td>
                    </tr>
                `;
            }).join('');

            offscreen.innerHTML = `
                <div id="capture-card" style="width: 500px; padding: 25px; background: white; border: 4px solid #000; font-family: sans-serif; color: #000;">
                    <div style="text-align: center; border-bottom: 2px solid #000; margin-bottom: 10px; padding-bottom: 5px;">
                        <h1 style="margin: 0; font-size: 1.4rem;">${settings.schoolName}</h1>
                        <h2 style="margin: 5px 0 0 0; font-size: 1rem; color: #4338ca;">${examTitle} (${examType})</h2>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 10px;">
                        <span>Name: ${student.name}</span>
                        <span>Roll: ${student.rollNumber}</span>
                    </div>
                    <table style="width: 100%; border-collapse: collapse; border: 2px solid #000;">
                        <thead style="background: #f1f5f9; border-bottom: 2px solid #000;">
                            <tr><th style="padding: 5px; border-right: 1px solid #000;">Sr</th><th style="padding: 5px; border-right: 1px solid #000;">Subject</th><th style="padding: 5px; border-right: 1px solid #000;">Max</th><th style="padding: 5px;">Obt</th></tr>
                        </thead>
                        <tbody>${rows}</tbody>
                        <tfoot style="background: #eee; font-weight: bold; border-top: 2px solid #000;">
                            <tr><td colspan="2" style="padding: 8px; border-right: 1px solid #000;">GRAND TOTAL</td><td style="padding: 8px; text-align: center; border-right: 1px solid #000;">${student.totalMax}</td><td style="padding: 8px; text-align: center;">${student.totalObtained}</td></tr>
                        </tfoot>
                    </table>
                    <div style="margin-top: 10px; display: flex; justify-content: space-between; font-weight: bold;">
                        <span>Percentage: ${student.percentage}%</span>
                        <span>Position: ${student.position}</span>
                    </div>
                </div>
            `;

            try {
                const canvas = await html2canvas(offscreen.querySelector('#capture-card'), { scale: 2 });
                const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
                if (navigator.clipboard && navigator.clipboard.write) {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    const cleanNo = contact.replace(/[^0-9]/g, '');
                    const url = `https://wa.me/${cleanNo.startsWith('0') ? '92' + cleanNo.substring(1) : (cleanNo.startsWith('92') ? cleanNo : '92' + cleanNo)}`;
                    alert("✅ Result Card Copied. Paste in WhatsApp (Ctrl+V).");
                    window.open(url, '_blank');
                }
            } catch (err) {
                console.error(err);
                alert("Image fallback: Sending text summary.");
                const msg = `Result of *${student.name}* (${student.rollNumber})\nTotal: ${student.totalObtained}/${student.totalMax} (${student.percentage}%)`;
                const cn = contact.replace(/[^0-9]/g, '');
                window.open(`https://wa.me/${cn.startsWith('0') ? '92' + cn.substring(1) : (cn.startsWith('92') ? cn : '92' + cn)}?text=${encodeURIComponent(msg)}`, '_blank');
            } finally {
                document.body.removeChild(offscreen);
            }
        }
    };
})();
