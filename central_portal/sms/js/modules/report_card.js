
(function () {
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};

    let _container = null;
    let _settings = null;
    let _classes = [];
    let _results = [];
    let _students = [];
    let _currentIndex = 0;
    let _currentExamType = 'Monthly';
    let _currentExamTitle = '';
    let _studentRanks = new Map();
    let _showMonogram = true;
    let _showIncharge = true;

    // Default configuration for card appearance
    window.printLayoutConfig = {
        infoTextSize: 0.9,
        tableFontSize: 0.85,
        obtainedSize: 1.0,
        showAttendance: false,
        compactMode: false
    };

    const PRIORITY = {
        'urdu': 1, 'english': 2, 'islamiyat': 3, 'tarjma': 4, 'turjma': 4, 'tarjuma': 4,
        'pak studies': 5, 'math': 6, 'physics': 7, 'chemistry': 8, 'biology': 9, 'computer': 9
    };

    // Helper to get efficient results lookup map (Pre-normalizes everything for current class)
    function getEfficientResultsMap(results, students, examType, examTitle) {
        const targetTitle = (examTitle || '').toLowerCase().trim();
        const studentIds = new Set(students.map(s => s.id));
        const map = new Map();

        // Scan backwards to favor most recent records
        for (let i = results.length - 1; i >= 0; i--) {
            const r = results[i];
            // Only process if it's the right exam AND belongs to a student in this class
            if (studentIds.has(r.studentId) && r.examType === examType && (r.examTitle || '').toLowerCase().trim() === targetTitle) {
                if (!map.has(r.studentId)) {
                    const normalizedSubjects = {};
                    if (r.subjects) {
                        for (const k in r.subjects) {
                            normalizedSubjects[k.trim().toLowerCase()] = r.subjects[k];
                        }
                    }
                    map.set(r.studentId, { ...r, normalizedSubjects });
                }
            }
        }
        return map;
    }

    function calculateGrade(percentage) {
        if (percentage >= 80) return 'A+';
        if (percentage >= 70) return 'A';
        if (percentage >= 60) return 'B';
        if (percentage >= 50) return 'C';
        if (percentage >= 40) return 'D';
        return 'F';
    }

    function getUniqueTitles(students, results, examType) {
        const studentIds = new Set(students.map(s => s.id));
        const classResults = results.filter(r =>
            studentIds.has(r.studentId) &&
            r.examType === examType
        );
        if (classResults.length === 0) return [];

        // Normalize titles to avoid duplicates due to casing/spacing
        const uniqueTitles = [...new Set(classResults.map(r => (r.examTitle || 'Untitled').trim()))];

        // Further deduplicate case-insensitively
        const seen = new Set();
        return uniqueTitles.filter(t => {
            const lower = t.toLowerCase();
            if (seen.has(lower)) return false;
            seen.add(lower);
            return true;
        }).map(t => {
            const found = classResults.find(r => (r.examTitle || 'Untitled').trim().toLowerCase() === t);
            return found ? (found.examTitle || 'Untitled') : t;
        });
    }

    function calculatePositions(students, resultsMap, sortedSubjects) {
        const studentScores = students.map(s => {
            const result = resultsMap.get(s.id) || { normalizedSubjects: {} };
            let totalObtained = 0;
            let totalMax = 0;
            const group = (s.subjectGroup || '').toLowerCase();

            sortedSubjects.forEach(subjectName => {
                const sub = result.normalizedSubjects[subjectName.trim().toLowerCase()];
                const isOptional = sub && (sub.isOptional === true || String(sub.isOptional) === 'true' || String(sub.isOptional) === 'on');
                if (isOptional) return;

                const subjectLower = subjectName.toLowerCase();
                const isRelevant = group === 'biology' ? (!subjectLower.includes('computer') && !subjectLower.includes('comp')) : group === 'computer' ? (!subjectLower.includes('biology') && !subjectLower.includes('bio')) : true;
                if (!isRelevant) return;

                const max = (sub && sub.total !== undefined) ? parseFloat(sub.total) : 10;
                const obt = (sub && sub.obtained !== undefined && sub.obtained !== '-') ? parseFloat(sub.obtained) : 0;
                totalMax += max;
                totalObtained += obt;
            });
            return { id: s.id, percentage: totalMax > 0 ? (totalObtained / totalMax) * 100 : 0 };
        });

        const sorted = [...studentScores].sort((a, b) => b.percentage - a.percentage);

        // O(N) lookup map for ranks
        const ranksMap = new Map();
        sorted.forEach((item, index) => {
            if (!ranksMap.has(item.id)) ranksMap.set(item.id, index + 1);
        });
        return ranksMap;
    }

    function generateCardHTML(student, className, section, sortedSubjects, resultsData, examType, examTitle, ranksMap, isForBatch = false) {
        let result;
        if (resultsData instanceof Map) {
            result = resultsData.get(student.id) || { normalizedSubjects: {} };
        } else {
            // Fallback for array results (though we should avoid this)
            const targetTitle = (examTitle || '').toLowerCase().trim();
            const raw = [...resultsData].reverse().find(r =>
                r.studentId === student.id && r.examType === examType && (r.examTitle || '').toLowerCase().trim() === targetTitle
            ) || { subjects: {} };

            const normalizedSubjects = {};
            if (raw.subjects) {
                for (const k in raw.subjects) {
                    normalizedSubjects[k.trim().toLowerCase()] = raw.subjects[k];
                }
            }
            result = { ...raw, normalizedSubjects };
        }

        const rankValue = (ranksMap instanceof Map) ? (ranksMap.get(student.id) || '-') : (ranksMap.find(r => r.id === student.id)?.rank || '-');
        let totalObtained = 0;
        let totalMax = 0;
        let failedSubjects = [];
        let absentSubjects = [];

        const group = (student.subjectGroup || '').toLowerCase();
        const filteredSubjects = sortedSubjects.filter(subjectName => {
            const subjectLower = subjectName.toLowerCase();
            if (group === 'biology' && (subjectLower.includes('computer') || subjectLower.includes('comp'))) return false;
            if (group === 'computer' && (subjectLower.includes('biology') || subjectLower.includes('bio'))) return false;

            // Strict check for optional subjects
            const sub = result.normalizedSubjects[subjectName.trim().toLowerCase()];
            const isOptional = sub && (sub.isOptional === true || String(sub.isOptional) === 'true' || String(sub.isOptional) === 'on');
            if (isOptional) return false; // Hide optional subjects entirely

            return true;
        });

        const cfg = window.printLayoutConfig;
        const infoTextSize = `${cfg.infoTextSize}rem !important`;
        const tableFontSize = `${cfg.tableFontSize}rem !important`;
        const grandTotalSize = `${cfg.tableFontSize}rem !important`;
        const obtainedSize = `${cfg.obtainedSize}rem !important`;

        const subjectRows = filteredSubjects.map((subjectName, idx) => {
            const sub = result.normalizedSubjects[subjectName.trim().toLowerCase()];
            const rawObtained = sub && sub.obtained !== undefined ? String(sub.obtained).trim().toUpperCase() : '';
            const isAbsent = rawObtained === 'A' || rawObtained === 'ABS' || rawObtained === '-';

            const max = (sub && sub.total !== undefined) ? parseFloat(sub.total) : 10;
            const obtainedVal = (!isAbsent && rawObtained !== '') ? parseFloat(rawObtained) : 0;

            if (isAbsent) absentSubjects.push(subjectName);
            else if (max > 0 && (obtainedVal / max) < 0.33) failedSubjects.push(subjectName);

            totalObtained += isAbsent ? 0 : obtainedVal;
            totalMax += max;

            let percText = '';
            let gradeText = '';
            let obtainedDisplay = isAbsent ? (rawObtained === '-' ? '-' : 'A') : obtainedVal;

            if (!isAbsent && rawObtained !== '') {
                const percentage = max > 0 ? ((obtainedVal / max) * 100) : 0;
                percText = percentage.toFixed(0) + '%';
                gradeText = calculateGrade(percentage);
            }

            return `
                <tr style="font-weight: 800;">
                    <td style="padding: 0.4rem; border: 2px solid #000; text-align: center; font-size: ${tableFontSize}; width: ${(50 * cfg.colWidthScale)}px;">${idx + 1}</td>
                    <td style="padding: 0.4rem; border: 2px solid #000; font-size: ${tableFontSize}; width: ${cfg.subjWidth}px;">${subjectName}</td>
                    <td style="padding: 0.4rem; border: 2px solid #000; text-align: center; font-size: ${tableFontSize}; width: ${(90 * cfg.colWidthScale)}px;">${max}</td>
                    <td style="padding: 0.4rem; border: 2px solid #010; text-align: center; font-weight: 950; font-size: ${obtainedSize}; width: ${(110 * cfg.colWidthScale)}px;">${obtainedDisplay}</td>
                    <td style="padding: 0.4rem; border: 2px solid #000; text-align: center; font-size: ${tableFontSize}; width: ${(90 * cfg.colWidthScale)}px;">${percText}</td>
                    <td style="padding: 0.4rem; border: 2px solid #000; text-align: center; font-size: ${tableFontSize}; width: ${(90 * cfg.colWidthScale)}px;">${gradeText}</td>
                </tr>
            `;
        }).join('');

        const overallPercentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : 0;
        const cardStyle = isForBatch
            ? 'width: 7.2in; margin: 0 auto; padding: 1rem 2rem; border: none; min-height: 5.8in; display: flex; flex-direction: column; justify-content: flex-start; overflow: visible; box-sizing: border-box; background: white; box-shadow: none;'
            : 'width: 7.2in; margin: 0 auto; padding: 1rem 2rem; border: none; min-height: 5.8in; box-sizing: border-box; background: white; box-shadow: none;';

        const schoolLogo = window.Store.getSettings().schoolLogo;

        return `
            <div class="card result-card" contenteditable="false" spellcheck="false" style="${cardStyle}">
                <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: ${isForBatch ? '0.4rem' : '0.8rem'}; border-bottom: 3px solid #000; padding-bottom: 0.5rem;">
                    ${(_showMonogram && schoolLogo) ? `
                        <div style="width: 80px; height: 80px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
                            <img src="${schoolLogo}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
                        </div>
                    ` : ''}
                    <div style="flex-grow: 1; text-align: center;">
                        <h1 style="font-family: inherit; font-size: calc(${cfg.infoTextSize}rem * 1.6); margin: 0; color: #000; font-weight: 950;">${window.Store.getSettings().schoolName}</h1>
                        <h2 style="font-weight: 800; margin: 0.1rem 0 0 0; font-size: 1.1em; text-transform: uppercase; color: var(--primary-color); letter-spacing: 1px;">${result.examTitle || 'March 2026'}</h2>
                    </div>
                    ${(_showMonogram && schoolLogo) ? `<div style="width: 80px;"></div>` : ''}
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: ${isForBatch ? '0.4rem' : '0.8rem'}; color: #000; font-weight: 700; font-size: ${infoTextSize};">
                    <div>
                        <p>Student Name: <span style="font-weight: 900; font-size: 1.1em;">${student.name}</span></p>
                        <p>Father Name: ${student.fatherName}</p>
                    </div>
                    <div style="text-align: right;">
                        <p>Roll No: <span style="font-weight: 900; font-size: 1.1em;">${student.rollNumber}</span></p>
                        <p>Class: ${className} ${section ? '(' + section + ')' : ''}</p>
                    </div>
                </div>

                <table style="width: ${cfg.tableWidth}%; border-collapse: collapse; margin-bottom: ${isForBatch ? '0.2rem' : '0.8rem'}; border: 3px solid #000; margin-left: auto; margin-right: auto;">
                    <thead style="background: #f0f0f0;">
                        <tr>
                            <th style="border: 2px solid #000; padding: 0.4rem; text-align: center; color: #000; font-weight: 950; font-size: ${tableFontSize};">Sr#</th>
                            <th style="border: 2px solid #000; padding: 0.4rem; text-align: left; color: #000; font-weight: 950; font-size: ${tableFontSize};">Subject</th>
                            <th style="border: 2px solid #000; padding: 0.4rem; text-align: center; color: #000; font-weight: 950; font-size: ${tableFontSize};">Total</th>
                            <th style="border: 2px solid #000; padding: 0.4rem; text-align: center; color: #000; font-weight: 950; font-size: ${tableFontSize};">Obtained</th>
                            <th style="border: 2px solid #000; padding: 0.4rem; text-align: center; color: #000; font-weight: 950; font-size: ${tableFontSize};">%</th>
                            <th style="border: 2px solid #000; padding: 0.4rem; text-align: center; color: #000; font-weight: 950; font-size: ${tableFontSize};">Grade</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${subjectRows}
                        <tr style="font-weight: 900; background: #eee; font-size: ${grandTotalSize};">
                            <td colspan="2" style="border: 2px solid #000; padding: 0.6rem; color: #000;">GRAND TOTAL</td>
                            <td style="border: 2px solid #000; padding: 0.6rem; text-align: center; color: #000;">${totalMax}</td>
                            <td style="border: 2px solid #000; padding: 0.6rem; text-align: center; color: #000; font-weight: 900;">${totalObtained}</td>
                            <td style="border: 2px solid #000; padding: 0.6rem; text-align: center; color: #000;">${overallPercentage}%</td>
                            <td style="border: 2px solid #000; padding: 0.6rem; text-align: center; color: #000;">${calculateGrade(overallPercentage)}</td>
                        </tr>
                        <tr style="font-weight: 900;">
                            <td colspan="2" style="border: 2px solid #000; padding: 0.6rem; color: #000; font-size: ${grandTotalSize};">TOTAL STUDENTS: ${ranksMap.size}</td>
                            <td colspan="3" style="border: 2px solid #000; padding: 0.6rem; color: #000; font-size: ${grandTotalSize}; text-align: right;">POSITION IN CLASS:</td>
                            <td style="border: 2px solid #000; padding: 0.6rem; text-align: center; color: #000; font-size: ${grandTotalSize}; background: #fafafa; font-weight: 900;">${rankValue}</td>
                        </tr>
                        ${(() => {
                let remarks = "";
                const p = parseFloat(overallPercentage);
                let generalReport = "";

                // Determine general report based on percentage
                if (p >= 90) generalReport = "Performance in other subjects is out-standing and brilliant.";
                else if (p >= 80) generalReport = "The child has shown excellent dedication in other subjects.";
                else if (p >= 70) generalReport = "Result in other subjects is very good and promising.";
                else if (p >= 60) generalReport = "Effort in other subjects is good and consistent.";
                else if (p >= 50) generalReport = "Performance in other subjects is satisfactory but needs more focus.";
                else if (p >= 40) generalReport = "The child needs more hard work even in the subjects he/she cleared.";
                else generalReport = "Overall performance is quite weak and requires immediate attention.";

                if (absentSubjects.length > 0 || failedSubjects.length > 0) {
                    let issueParts = [];
                    if (absentSubjects.length > 0) {
                        issueParts.push(`Your child was absent in ${absentSubjects.join(', ')}. Please ensure he/she appears in all exams.`);
                    }
                    if (failedSubjects.length > 0) {
                        const demonstrative = failedSubjects.length > 1 ? "these subjects" : "this subject";
                        issueParts.push(`Special attention is required in ${failedSubjects.join(', ')}. Please focus on ${demonstrative} specifically.`);
                    }

                    // Combine specific issues with the general report
                    remarks = issueParts.join(' ') + " " + generalReport;
                } else {
                    // Standard detailed remarks for students with no failed/absent subjects
                    if (p >= 90) remarks = "Out-standing performance! Your child is a star. Keep up the brilliant work.";
                    else if (p >= 80) remarks = "Excellent performance! We are very proud of the hard work and dedication shown.";
                    else if (p >= 70) remarks = "Very good result. With a little more focus on details, your child can reach the top.";
                    else if (p >= 60) remarks = "Good effort. Consistent study will help in achieving even better grades next time.";
                    else if (p >= 50) remarks = "Satisfactory performance. More attention is required in weak areas to improve further.";
                    else if (p >= 40) remarks = "Below average. Your child needs to put in extra effort and stay more focused on studies.";
                    else remarks = "Poor performance. Immediate attention and regular parent-teacher consultation are advised.";
                }
                return `
                                <tr style="font-weight: 800;">
                                    <td colspan="6" style="border: 2px solid #000; padding: 0.8rem; color: #000; font-size: ${infoTextSize}; text-align: left; line-height: 1.4;">
                                        <span style="color: #4f46e5; font-weight: 950;">Dear Parents,</span> ${remarks}
                                    </td>
                                </tr>
                            `;
            })()}
                    </tbody>
                </table>

                <div style="display: flex; justify-content: space-between; margin-top: ${isForBatch ? '1.5rem' : '4rem'};">
                    ${_showIncharge ? `
                    <div style="text-align: center; width: 220px;">
                        <div style="border-top: 2px solid #000; padding-top: 0.3rem; color: #000; font-weight: 800; font-size: ${infoTextSize};">Class Incharge</div>
                    </div>
                    ` : `<div></div>`}
                    <div style="text-align: center; width: 220px;">
                        <div style="border-top: 2px solid #000; padding-top: 0.3rem; color: #000; font-weight: 800; font-size: ${infoTextSize};">Principal Signature</div>
                    </div>
                </div>
            </div>
        `;
    }

    function renderView(className, section, sortedSubjects) {
        const resultsMap = getEfficientResultsMap(_results, _students, _currentExamType, _currentExamTitle);
        try {
            _studentRanks = calculatePositions(_students, resultsMap, sortedSubjects); // Now returns a Map
        } catch (e) {
            console.error("Rank calculation error:", e);
            _studentRanks = new Map();
        }

        _container.innerHTML = `
            <div class="toolbar no-print" style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 1.5rem; background: white; padding: 0.6rem 1rem; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm);">
                <button id="back-to-grid" class="btn btn-secondary" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px;">
                    <ion-icon name="arrow-back-outline"></ion-icon>
                </button>
                
                <div style="display: flex; align-items: center; gap: 0.4rem; background: #f8fafc; padding: 4px 10px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                    <label style="font-weight: 800; color: #64748b; font-size: 0.65rem; text-transform: uppercase;">Exam:</label>
                    <select id="report-exam-type" style="border: none; background: transparent; font-weight: 700; color: var(--primary-color); outline: none; cursor: pointer; font-size: 0.9rem;">
                        <option value="Monthly" ${_currentExamType === 'Monthly' ? 'selected' : ''}>Monthly</option>
                        <option value="Quarterly" ${_currentExamType === 'Quarterly' ? 'selected' : ''}>Quarterly</option>
                        <option value="Annual" ${_currentExamType === 'Annual' ? 'selected' : ''}>Annual</option>
                        <option value="Semester" ${_currentExamType === 'Semester' ? 'selected' : ''}>Semester</option>
                    </select>
                </div>
                
                <div style="display: flex; align-items: center; gap: 0.4rem; background: #f8fafc; padding: 4px 10px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                    <label style="font-weight: 800; color: #64748b; font-size: 0.65rem; text-transform: uppercase;">Record:</label>
                    <select id="report-exam-title" style="border: none; background: transparent; font-weight: 700; color: var(--primary-color); outline: none; cursor: pointer; font-size: 0.9rem;">
                        ${(() => {
                const titles = getUniqueTitles(_students, _results, _currentExamType);
                return titles.length > 0
                    ? titles.map(t => `<option value="${t}" ${_currentExamTitle === t ? 'selected' : ''}>${t}</option>`).join('')
                    : `<option value="">No Records</option>`;
            })()}
                    </select>
                </div>
                
                <div style="display: flex; align-items: center; gap: 0.4rem; background: #f8fafc; padding: 4px 10px; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                    <button id="prev-btn" class="icon-btn" ${_currentIndex === 0 ? 'disabled' : ''} style="background: transparent; border: none; padding: 0;">
                        <ion-icon name="caret-back-circle" style="font-size: 1.6rem; color: var(--primary-color);"></ion-icon>
                    </button>
                    <span style="font-weight: 700; font-size: 0.9rem; min-width: 45px; text-align: center;">${_currentIndex + 1} / ${_students.length}</span>
                    <button id="next-btn" class="icon-btn" ${_currentIndex === _students.length - 1 ? 'disabled' : ''} style="background: transparent; border: none; padding: 0;">
                        <ion-icon name="caret-forward-circle" style="font-size: 1.6rem; color: var(--primary-color);"></ion-icon>
                    </button>
                </div>

                <div style="display: flex; align-items: center; gap: 1rem; background: #e2e8f0; padding: 4px 12px; border-radius: var(--radius-md); border: 1px solid #cbd5e1; margin: 0 0.5rem;">
                    <label style="display: flex; align-items: center; gap: 0.4rem; cursor: pointer; font-weight: 700; font-size: 0.75rem; color: #475569;">
                        <input type="checkbox" id="toggle-monogram" ${_showMonogram ? 'checked' : ''} style="width: 16px; height: 16px;"> Monogram
                    </label>
                    <label style="display: flex; align-items: center; gap: 0.4rem; cursor: pointer; font-weight: 700; font-size: 0.75rem; color: #475569;">
                        <input type="checkbox" id="toggle-incharge" ${_showIncharge ? 'checked' : ''} style="width: 16px; height: 16px;"> Incharge
                    </label>
                </div>

                <div style="margin-left: auto; display: flex; gap: 0.6rem;">
                    <button id="whatsapp-btn" class="btn btn-secondary" style="border-color: #25d366; color: #25d366; padding: 0.5rem 0.9rem;"><ion-icon name="logo-whatsapp"></ion-icon> WhatsApp</button>
                    <button id="download-img-btn" class="btn btn-primary" style="padding: 0.5rem 0.9rem;"><ion-icon name="download-outline"></ion-icon> Download One</button>
                    <button id="download-all-btn" class="btn btn-secondary" style="border-color: var(--primary-color); color: var(--primary-color); padding: 0.5rem 0.9rem;"><ion-icon name="archive-outline"></ion-icon> Download All (ZIP)</button>
                </div>
            </div>

            <div id="single-card-view" class="card-preview-container" style="background: #f1f5f9; padding: 2rem 0; min-height: 100vh;">
                ${generateCardHTML(_students[_currentIndex], className, section, sortedSubjects, resultsMap, _currentExamType, _currentExamTitle, _studentRanks, false)}
            </div>

            <div id="batch-print-view" class="only-print" style="display: none;"></div>
        `;

        // --- HELPER: Generate Image from Card ---
        const generateImageBlob = async (specificElement = null) => {
            const cardElement = specificElement || _container.querySelector('.result-card');

            // Temporary styles for clean capture
            const originalShadow = cardElement.style.boxShadow;
            if (cardElement.style) cardElement.style.boxShadow = 'none';

            try {
                const canvas = await html2canvas(cardElement, {
                    scale: 2,
                    useCORS: true,
                    backgroundColor: '#ffffff',
                    logging: false,
                    allowTaint: true
                });

                if (cardElement.style) cardElement.style.boxShadow = originalShadow;
                return new Promise(resolve => canvas.toBlob(resolve, 'image/png', 0.9));
            } catch (e) {
                console.error("html2canvas capture failed:", e);
                if (cardElement.style) cardElement.style.boxShadow = originalShadow;
                throw e;
            }
        };

        // Event Listeners
        _container.querySelector('#back-to-grid').addEventListener('click', () => window.App.Modules.initReportCards(_container));

        _container.querySelector('#report-exam-type')?.addEventListener('change', (e) => {
            _currentExamType = e.target.value;
            const titles = getUniqueTitles(_students, _results, _currentExamType);
            _currentExamTitle = titles.length > 0 ? titles[titles.length - 1] : '';
            renderView(className, section, sortedSubjects);
        });

        _container.querySelector('#report-exam-title')?.addEventListener('change', (e) => {
            _currentExamTitle = e.target.value;
            renderView(className, section, sortedSubjects);
        });

        _container.querySelector('#prev-btn')?.addEventListener('click', () => {
            if (_currentIndex > 0) {
                _currentIndex--;
                renderView(className, section, sortedSubjects);
            }
        });

        _container.querySelector('#next-btn')?.addEventListener('click', () => {
            if (_currentIndex < _students.length - 1) {
                _currentIndex++;
                renderView(className, section, sortedSubjects);
            }
        });

        _container.querySelector('#toggle-monogram')?.addEventListener('change', (e) => {
            _showMonogram = e.target.checked;
            renderView(className, section, sortedSubjects);
        });

        _container.querySelector('#toggle-incharge')?.addEventListener('change', (e) => {
            _showIncharge = e.target.checked;
            renderView(className, section, sortedSubjects);
        });

        _container.querySelector('#download-all-btn')?.addEventListener('click', async () => {
            const btn = _container.querySelector('#download-all-btn');
            const originalText = btn.innerHTML;

            if (!window.JSZip) {
                alert("Critical Error: ZIP library not loaded. Please refresh the page.");
                return;
            }

            try {
                btn.innerHTML = '<ion-icon name="sync-outline" class="spin"></ion-icon> Starting...';
                btn.disabled = true;

                const resultsMap = getEfficientResultsMap(_results, _students, _currentExamType, _currentExamTitle);
                const zip = new JSZip();
                const folderName = `${_currentClass}_${_currentSection}_Results`.replace(/\s+/g, '_');
                const resultsFolder = zip.folder(folderName);

                // Create a hidden workspace for rendering cards one by one
                const workspace = document.createElement('div');
                workspace.style.position = 'fixed';
                workspace.style.left = '0';
                workspace.style.top = '0';
                workspace.style.zIndex = '-9999';
                workspace.style.visibility = 'hidden';
                workspace.style.background = 'white';
                document.body.appendChild(workspace);

                for (let i = 0; i < _students.length; i += 2) {
                    const s1 = _students[i];
                    const s2 = _students[i + 1];

                    const progress = Math.min(i + 2, _students.length);
                    btn.innerHTML = `<ion-icon name="sync-outline" class="spin"></ion-icon> Rendering ${progress}/${_students.length}...`;

                    // Render one or two cards in a single container
                    workspace.innerHTML = `
                        <div id="render-pair" style="background: white; padding: 0.5in; display: flex; flex-direction: column; align-items: center; gap: 0.5in; width: 8.5in; border: 1px solid #eee;">
                             ${generateCardHTML(s1, className, section, sortedSubjects, resultsMap, _currentExamType, _currentExamTitle, _studentRanks, true)}
                             ${s2 ? generateCardHTML(s2, className, section, sortedSubjects, resultsMap, _currentExamType, _currentExamTitle, _studentRanks, true) : ''}
                        </div>
                    `;

                    // Small delay to let DOM settle and browser breathe
                    await new Promise(r => setTimeout(r, 150));

                    const pairContainer = workspace.querySelector('#render-pair');
                    const blob = await generateImageBlob(pairContainer);

                    const fileName = s2
                        ? `Cards_${s1.rollNumber}_${s2.rollNumber}.png`
                        : `Cards_${s1.rollNumber}.png`;

                    resultsFolder.file(fileName, blob);
                }

                btn.innerHTML = '<ion-icon name="sync-outline" class="spin"></ion-icon> Creating ZIP...';
                const content = await zip.generateAsync({ type: "blob" });
                saveAs(content, `${folderName}.zip`);

                document.body.removeChild(workspace);
                alert(`✅ Success! All ${_students.length} result cards have been bundled into ${folderName}.zip`);
            } catch (err) {
                console.error("Download All Error:", err);
                alert("The process failed. This usually happens if there is too much data for the browser's memory. Please try downloading cards individually or in smaller groups.");
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });

        _container.querySelector('#download-img-btn')?.addEventListener('click', async () => {
            const btn = _container.querySelector('#download-img-btn');
            const originalText = btn.innerHTML;
            try {
                btn.innerHTML = '<ion-icon name="sync-outline" class="spin"></ion-icon> Saving...';
                btn.disabled = true;
                const blob = await generateImageBlob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `Result_${_students[_currentIndex].rollNumber}_${_students[_currentIndex].name.replace(/\s+/g, '_')}.png`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 100);
            } catch (err) {
                alert("Could not generate file. Please try again.");
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });

        _container.querySelector('#whatsapp-btn')?.addEventListener('click', async () => {
            const btn = _container.querySelector('#whatsapp-btn');
            const originalText = btn.innerHTML;

            try {
                const current = _students[_currentIndex];
                const allStudents = window.Store.getStudents();

                // Fetch the latest record by matching Name, Roll, and Father Name as requested
                const student = allStudents.find(s =>
                    String(s.rollNumber).trim() === String(current.rollNumber).trim() &&
                    s.name.trim().toLowerCase() === current.name.trim().toLowerCase() &&
                    s.fatherName.trim().toLowerCase() === current.fatherName.trim().toLowerCase() &&
                    s.className === className
                ) || current;

                if (!student.contactNumber || student.contactNumber.trim() === '') {
                    alert(`⚠️ No contact number found for ${student.name}.\nPlease add a contact number in the 'Student Records' tab.`);
                    return;
                }

                btn.innerHTML = '<ion-icon name="sync-outline" class="spin"></ion-icon> Preparing...';
                btn.disabled = true;

                const contact = student.contactNumber.trim();
                const blob = await generateImageBlob();

                // 1. Try Clipboard
                let copied = false;
                if (navigator.clipboard && navigator.clipboard.write) {
                    try {
                        const item = new ClipboardItem({ 'image/png': blob });
                        await navigator.clipboard.write([item]);
                        copied = true;
                    } catch (e) { console.warn("Clipboard write failed", e); }
                }

                // 2. Open WhatsApp
                const cleanNo = contact.replace(/[^0-9]/g, '');
                // Handle Pakistan numbers (starting with 0, 92, or just the number)
                let finalNo = cleanNo;
                if (cleanNo.startsWith('0')) {
                    finalNo = '92' + cleanNo.substring(1);
                } else if (!cleanNo.startsWith('92')) {
                    finalNo = '92' + cleanNo;
                }

                const waUrl = `https://wa.me/${finalNo}`;

                if (copied) {
                    alert(`✅ Result Card for ${student.name} copied to clipboard!\n\nOpening WhatsApp for ${contact}...\nJust press Ctrl+V to paste the card.`);
                } else {
                    // Fallback to Blob Download if clipboard fails
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `Result_${student.rollNumber}.png`;
                    link.click();
                    setTimeout(() => URL.createObjectURL(url), 100);
                    alert("Clipboard access blocked. The Result Card has been downloaded to your computer instead.\n\nPlease attach it manually in WhatsApp.");
                }
                window.open(waUrl, '_blank');

            } catch (err) {
                console.error("WhatsApp Error:", err);
                alert("Error generating result card image.");
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        });

        function getOrdinal(n) {
            if (n === '-') return '';
            const s = ["th", "st", "nd", "rd"];
            const v = n % 100;
            return (s[(v - 20) % 10] || s[v] || s[0]);
        }
    }

    function initReportCardManagement(className, section) {
        _students = (window.Store ? window.Store.getStudents() : [])
            .filter(s => s.className === className && (s.section === section || (!s.section && !section)));
        _results = window.Store.getResults();
        _currentIndex = 0;
        _currentExamType = 'Monthly';

        if (_students.length === 0) {
            _container.innerHTML = `
                <div style="text-align: center; padding: 4rem;">
                    <button id="back-to-grid" class="btn btn-secondary" style="margin-bottom: 1rem;"><ion-icon name="arrow-back-outline"></ion-icon> Back</button>
                    <p>No students found for this class and section.</p>
                </div>
            `;
            _container.querySelector('#back-to-grid').addEventListener('click', () => window.App.Modules.initReportCards(_container));
            return;
        }

        const classKey = `${className}|${section || ''}`;
        const classSubjects = (_settings.subjectsByClass || {})[classKey] || [];
        const sortedSubjects = [...classSubjects].sort((a, b) => {
            const keyA = Object.keys(PRIORITY).find(p => a.toLowerCase().includes(p));
            const keyB = Object.keys(PRIORITY).find(p => b.toLowerCase().includes(p));
            return (PRIORITY[keyA] || 99) - (PRIORITY[keyB] || 99);
        });

        const titles = getUniqueTitles(_students, _results, _currentExamType);
        _currentExamTitle = titles.length > 0 ? titles[titles.length - 1] : '';

        renderView(className, section, sortedSubjects);
    }

    window.App.Modules.initReportCards = function (container) {
        console.log("Initializing Report Cards module...");
        _container = container;
        _settings = window.Store.getSettings();
        _classes = (_settings.classes || []).sort((a, b) => {
            const valA = parseFloat(a.priority) || 0;
            const valB = parseFloat(b.priority) || 0;
            return valA - valB;
        });
        console.log("Classes loaded:", _classes.length);

        // Inject Styles - Optimized for performance and rendering reliability
        const dynamicPrintStyle = document.getElementById('dynamic-print-style');
        if (dynamicPrintStyle) {
            dynamicPrintStyle.innerHTML = `
                @media print {
                    /* 1. ELIMINATE ALL GPU-HEAVY CSS IMMEDIATELY */
                    * { 
                        box-shadow: none !important; 
                        text-shadow: none !important; 
                        transition: none !important; 
                        animation: none !important; 
                        backdrop-filter: none !important;
                        -webkit-backdrop-filter: none !important;
                    }

                    @page { size: portrait !important; margin: 0.4in !important; }

                    html, body { 
                        margin: 0 !important; 
                        padding: 0 !important; 
                        background: #fff !important; 
                        background-image: none !important;
                        height: auto !important;
                        width: 100% !important;
                        overflow: visible !important;
                        color: #000 !important;
                    }

                    /* 2. COMPLETELY STRIP APP LAYOUT */
                    .app-container, .main-content, .view-container, .card-preview-container {
                        display: block !important;
                        height: auto !important;
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        position: static !important;
                        overflow: visible !important;
                        border: none !important;
                    }

                    /* 3. HIDE NON-PRINT ELEMENTS */
                    .sidebar, .top-bar, .toolbar, .no-print, #back-to-grid, .btn, ion-icon { 
                        display: none !important; 
                    }

                    /* 4. SHOW PRINT VIEWS */
                    .only-print, #batch-print-view { 
                        display: block !important; 
                        width: 100% !important;
                    }

                    /* 5. FIX PARTIAL RENDERING (The 'Half Card' Fix) */
                    .result-card {
                        page-break-inside: avoid !important;
                        page-break-after: auto !important;
                        margin: 0 auto 0.5in auto !important;
                        border: 2px solid #000 !important;
                        background: #fff !important;
                        width: 7.2in !important;
                        display: block !important;
                        overflow: visible !important;
                        /* Prevent weird paint clipping */
                        transform: none !important;
                        contain: none !important;
                    }

                    .batch-page-container {
                        page-break-after: always !important;
                        display: block !important;
                        width: 100% !important;
                        height: auto !important;
                    }
                }
                
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `;
        }

        if (!window.printLayoutConfig) {
            window.printLayoutConfig = { headingSize: 1.9, infoTextSize: 1.0, tableFontSize: 0.95, obtainedSize: 1.0, tableWidth: 100, colWidthScale: 0.75, subjWidth: 200 };
        }

        const renderClassGrid = () => {
            console.log("Rendering class grid...");
            try {
                let gridHTML = '';
                _classes.forEach(cls => {
                    const sections = (cls.sections || '').split(',').map(s => s.trim());
                    sections.forEach(section => {
                        gridHTML += `
                            <div class="card class-card" data-class="${cls.name}" data-section="${section}" 
                                 style="cursor: pointer; background: white; border-radius: 16px; padding: 1.5rem; display: flex; align-items: center; gap: 1rem; border: 2px solid transparent; transition: all 0.3s;">
                                <div style="width: 50px; height: 50px; border-radius: 12px; background: var(--primary-gradient); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
                                    <ion-icon name="document-text-outline"></ion-icon>
                                </div>
                                <div style="flex: 1;">
                                    <h3 style="margin: 0; font-size: 1.1rem; font-weight: 700;">${cls.name}</h3>
                                    <p style="margin: 0; color: #64748b; font-size: 0.85rem;">Section: ${section || 'General'}</p>
                                </div>
                                <ion-icon name="chevron-forward-outline" style="opacity: 0.3;"></ion-icon>
                            </div>
                        `;
                    });
                });

                _container.innerHTML = `
                    <div class="class-selection-container" style="animation: fadeIn 0.4s ease-out; background: #f8fafc; padding: 2rem; border-radius: 20px;">
                        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem;">
                             <button id="back-to-hub" class="btn btn-secondary" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px;">
                                <ion-icon name="arrow-back-outline"></ion-icon>
                            </button>
                            <h1 style="font-family: var(--font-heading); font-size: 2rem; color: var(--text-primary); margin: 0;">Result Cards Selection</h1>
                        </div>

                        ${_classes.length > 0 ? `
                            <div class="class-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                                ${gridHTML}
                            </div>
                        ` : `<div style="text-align:center; padding: 4rem;">No classes configured.</div>`}
                    </div>
                    <style>
                        .class-card:hover { transform: translateY(-5px); border-color: var(--primary-color) !important; box-shadow: var(--shadow-lg); }
                    </style>
                `;

                _container.querySelector('#back-to-hub').addEventListener('click', () => {
                    if (window.App.Modules.initResults) window.App.Modules.initResults(_container);
                });

                _container.querySelectorAll('.class-card').forEach(card => {
                    card.addEventListener('click', () => initReportCardManagement(card.dataset.class, card.dataset.section));
                });
            } catch (error) {
                console.error("Render Class Grid Error:", error);
                _container.innerHTML = `<p style="color:red; padding: 2rem;">Error rendering grid: ${error.message}</p>`;
            }
        };

        renderClassGrid();
    };
})();
