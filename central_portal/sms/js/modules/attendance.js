
(function () {
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};

    let _container = null;
    let _currentClass = null;
    let _currentSection = null;
    let _currentMonth = new Date().getMonth(); // 0-indexed
    let _currentYear = new Date().getFullYear();

    // Session logic: April 2025 to March 2026
    const SESSION_START = { month: 3, year: 2025 }; // April 2025
    const SESSION_END = { month: 2, year: 2026 };   // March 2026

    let _finePerAbsent = parseInt(localStorage.getItem('sms_attendance_fine_absent')) || 50;
    let _weeklyHolidays = JSON.parse(localStorage.getItem('sms_attendance_weekly_holidays')) || ['Sun'];
    let _absentTemplate = localStorage.getItem('sms_attendance_template') || "Dear Parent, [STUDENT] is ABSENT from [SCHOOL] on [DAY] ([DATE]). Too many absences from class affect student progress. Please make him punctual. Regards.";

    function abbreviateName(name) {
        if (!name) return "";
        let parts = name.trim().split(/\s+/);
        if (parts.length > 1 && (parts[0].toLowerCase() === 'muhammad' || parts[0].toLowerCase() === 'mohammad' || parts[0].toLowerCase() === 'm')) {
            return `M. ${parts.slice(1).join(' ')}`;
        }
        return name;
    }

    function sendAbsenteeMessage(student, date, silent = false) {
        const settings = window.Store.getSettings();
        const schoolName = settings.schoolName || 'the School';
        const contact = student.contactNumber || '';

        if (!contact) {
            if (!silent) alert(`No contact number found for ${student.name}`);
            return false;
        }

        // Get day name
        let dayName = "";
        try {
            const parts = date.split('-');
            const d = new Date(parts[2], parts[1] - 1, parts[0]);
            dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
        } catch (e) { dayName = "today"; }

        // Clean number (remove dashes, spaces)
        const cleanNo = contact.replace(/[^0-9]/g, '');
        // format message
        let message = _absentTemplate
            .replace("[STUDENT]", student.name)
            .replace("[SCHOOL]", schoolName)
            .replace("[DAY]", dayName)
            .replace("[DATE]", date);

        const encodedMsg = encodeURIComponent(message);

        // WhatsApp Link
        const url = `https://wa.me/${cleanNo.startsWith('0') ? '92' + cleanNo.substring(1) : (cleanNo.startsWith('92') ? cleanNo : '92' + cleanNo)}?text=${encodedMsg}`;
        window.open(url, '_blank');
        return true;
    }

    function getDaysInMonth(month, year) {
        return new Date(year, month + 1, 0).getDate();
    }

    function getDayName(date, month, year) {
        const d = new Date(year, month, date);
        return d.toLocaleDateString('en-US', { weekday: 'short' });
    }

    window.App.Modules.initAttendance = function (container) {
        _container = container;
        renderClassGrid();
    };

    function renderClassGrid() {
        const settings = window.Store.getSettings();
        const classes = (settings.classes || []).sort((a, b) => (parseFloat(a.priority) || 0) - (parseFloat(b.priority) || 0));

        _container.innerHTML = `
            <div class="attendance-container" style="animation: fadeIn 0.4s ease-out;">
                <div style="text-align: center; margin-bottom: 2.5rem;">
                    <h1 style="font-family: var(--font-heading); font-size: 2.2rem; color: var(--text-primary); margin-bottom: 0.5rem;">Student Attendance</h1>
                    <p style="color: var(--text-secondary); font-size: 1.1rem;">Select a class to manage monthly attendance</p>
                </div>

                <div class="class-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                    ${classes.map(cls => {
            const sections = (cls.sections || 'General').split(',').map(s => s.trim());
            return sections.map(section => `
                            <div class="card class-card" data-class="${cls.name}" data-section="${section}" 
                                 style="cursor: pointer; border-radius: var(--radius-lg); padding: 1.5rem; display: flex; align-items: center; gap: 1rem; transition: all 0.3s;">
                                <div style="width: 50px; height: 50px; border-radius: 12px; background: var(--primary-gradient); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
                                    <ion-icon name="calendar-outline"></ion-icon>
                                </div>
                                <div>
                                    <h3 style="margin: 0; font-size: 1.25rem;">${cls.name}</h3>
                                    <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">Section: ${section}</p>
                                </div>
                            </div>
                        `).join('');
        }).join('')}
                </div>
            </div>
            <style>
                .class-card:hover { transform: translateY(-5px); box-shadow: var(--shadow-lg); border-color: var(--primary-color); }
            </style>
        `;

        _container.querySelectorAll('.class-card').forEach(card => {
            card.addEventListener('click', () => {
                _currentClass = card.dataset.class;
                _currentSection = card.dataset.section;
                renderAttendanceView();
            });
        });
    }

    function renderAttendanceView() {
        const students = window.Store.getStudents().filter(s => s.className === _currentClass && (s.section === _currentSection || _currentSection === 'General'));
        const days = getDaysInMonth(_currentMonth, _currentYear);
        const allAttendance = window.Store.getAttendance();

        const months = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
        ];

        _container.innerHTML = `
            <div class="attendance-view" style="animation: fadeIn 0.3s ease-out;">
                <div class="toolbar" style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; background: white; padding: 1rem; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm);">
                    <button id="back-to-grid" class="btn btn-secondary" style="border-radius: 50%; width: 40px; height: 40px; padding: 0;">
                        <ion-icon name="arrow-back-outline"></ion-icon>
                    </button>
                    <h2 style="margin: 0; font-size: 1.4rem;">${_currentClass} (${_currentSection})</h2>
                    
                    <div style="margin-left: auto; display: flex; gap: 0.5rem;">
                        <select id="attendance-month" class="form-control" style="width: 140px;">
                            ${months.map((m, i) => `<option value="${i}" ${i === _currentMonth ? 'selected' : ''}>${m}</option>`).join('')}
                        </select>
                        <select id="attendance-year" class="form-control" style="width: 100px;">
                            <option value="2025" ${_currentYear === 2025 ? 'selected' : ''}>2025</option>
                            <option value="2026" ${_currentYear === 2026 ? 'selected' : ''}>2026</option>
                        </select>
                        <div style="display: flex; align-items: center; gap: 0.5rem; background: #fff5f5; padding: 0.2rem 0.6rem; border-radius: var(--radius-md); border: 1px solid #fed7d7;">
                            <label style="margin: 0; font-size: 0.75rem; font-weight: 700; color: #c53030;">A Fine:</label>
                            <input type="number" id="fine-absent" value="${_finePerAbsent}" class="form-control" style="width: 60px; height: 30px; padding: 0.2rem; font-size: 0.8rem;">
                        </div>
                        <button id="set-holidays-btn" class="btn btn-secondary" title="Set Weekly Holidays">
                            <ion-icon name="bed-outline"></ion-icon> Holidays
                        </button>
                        <button id="edit-template-btn" class="btn btn-secondary" title="Edit Message Template">
                            <ion-icon name="create-outline"></ion-icon> Template
                        </button>
                        <button id="add-attendance-btn" class="btn btn-primary">
                            <ion-icon name="add-circle-outline"></ion-icon> Add Attendance
                        </button>
                        <button id="notify-history-btn" class="btn btn-primary" style="background: #25d366; border-color: #128c7e;">
                            <ion-icon name="logo-whatsapp"></ion-icon> Notify Absent
                        </button>
                    </div>
                </div>

                <div class="table-container card" style="overflow-x: auto; padding: 0; border: none;">
                    <table style="width: 100%; border-collapse: collapse; min-width: 1200px; font-size: 0.85rem;">
                        <thead>
                            <tr style="background: #f8fafc;">
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; width: 40px;">Sr</th>
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; width: 150px; text-align: left;">Student Name</th>
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; width: 140px; text-align: left;">Father Name</th>
                                ${Array.from({ length: days }, (_, i) => `<th style="border: 1px solid #e2e8f0; padding: 0.2rem; text-align: center; width: 30px; background: #fff;">${String(i + 1).padStart(2, '0')}</th>`).join('')}
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; text-align: center; width: 60px; background: #ecfdf5; color: #059669;">Month P</th>
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; text-align: center; width: 60px;">Prev P</th>
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; text-align: center; width: 60px; background: #eff6ff; color: #2563eb;">Total P</th>
                                <th rowspan="2" style="border: 1px solid #e2e8f0; padding: 0.5rem; text-align: center; width: 60px; color: #dc2626;">Fine</th>
                            </tr>
                            <tr style="background: #f1f5f9;">
                                ${Array.from({ length: days }, (_, i) => {
            const dayName = getDayName(i + 1, _currentMonth, _currentYear);
            const isSun = dayName === 'Sun';
            return `<th style="border: 1px solid #e2e8f0; padding: 0.2rem; text-align: center; font-size: 0.7rem; color: ${isSun ? '#ef4444' : '#64748b'};">${dayName}</th>`;
        }).join('')}
                            </tr>
                        </thead>
                        <tbody>
            ${students.map((s, idx) => {
            let monthP = 0;
            let monthA = 0;
            let monthL = 0;
            const attendanceCols = Array.from({ length: days }, (_, i) => {
                const dateStr = `${_currentYear}-${String(_currentMonth + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
                const dayName = getDayName(i + 1, _currentMonth, _currentYear);
                const dayRecord = allAttendance.find(r => r.classKey === `${_currentClass}|${_currentSection}` && r.date === dateStr);
                const status = dayRecord ? (dayRecord.data[s.id] || '') : '';
                const isManualHoliday = dayRecord?.isHoliday;
                const isWeeklyHoliday = _weeklyHolidays.includes(dayName);
                const isHoliday = isManualHoliday || isWeeklyHoliday;

                if (!isHoliday) {
                    if (status === 'P') monthP++;
                    if (status === 'A') monthA++;
                    if (status === 'L') monthL++;
                }

                let style = "cursor: pointer;";
                let content = isHoliday ? 'H' : (status || '-');

                if (isHoliday) {
                    style += "background: #fef2f2; color: #ef4444; font-weight: bold; pointer-events: none;";
                } else if (status === 'A') {
                    style += "color: #ef4444; font-weight: bold;";
                    content = 'A';
                } else if (status === 'L') {
                    style += "color: #f59e0b; font-weight: bold;";
                }

                return `<td style="border: 1px solid #e2e8f0; text-align: center; ${style}" class="status-cell" data-student="${s.id}" data-date="${dateStr}">${content}</td>`;
            }).join('');

            // Calculate Previous Attendance (from session start: April 2025)
            let prevP = 0;
            const sessionStartDate = new Date(2025, 3, 1); // April 1, 2025
            const currentViewFirstDate = new Date(_currentYear, _currentMonth, 1);

            allAttendance.forEach(r => {
                if (r.classKey === `${_currentClass}|${_currentSection}`) {
                    const recordDate = new Date(r.date);
                    if (recordDate >= sessionStartDate && recordDate < currentViewFirstDate) {
                        if (r.data[s.id] === 'P') prevP++;
                    }
                }
            });

            const totalP = monthP + prevP;
            const fine = (monthA * _finePerAbsent);

            return `
                                    <tr>
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; text-align: center; border-right: 2px solid #cbd5e1;">${idx + 1}</td>
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; font-weight: 600; border-right: 2px solid #cbd5e1;">${abbreviateName(s.name)}</td>
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; color: #475569; border-right: 2px solid #cbd5e1;">${abbreviateName(s.fatherName)}</td>
                                        ${attendanceCols}
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; text-align: center; font-weight: 700; background: #ecfdf5; color: #059669; border-left: 2px solid #cbd5e1;">${monthP}</td>
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; text-align: center; font-weight: 600;">${prevP}</td>
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; text-align: center; font-weight: 700; background: #eff6ff; color: #2563eb;">${totalP}</td>
                                        <td style="border: 1px solid #e2e8f0; padding: 0.4rem; text-align: center; font-weight: 700; color: #dc2626;">${fine}</td>
                                    </tr>
                                `;
        }).join('')}
                        </tbody>
                        <tfoot>
                            <tr style="background: #f1f5f9; font-weight: 800;">
                                <td colspan="3" style="border: 1px solid #e2e8f0; padding: 0.6rem; text-align: right;">GRAND TOTAL CURRENT P:</td>
                                <td colspan="${days + 4}" style="border: 1px solid #e2e8f0; padding: 0.6rem; text-align: left; color: #059669; font-size: 1.1rem;">
                                    ${students.reduce((acc, s) => {
            let p = 0;
            const prefix = `${_currentClass}|${_currentSection}`;
            allAttendance.forEach(r => {
                if (r.classKey === prefix && r.date.startsWith(`${_currentYear}-${String(_currentMonth + 1).padStart(2, '0')}`)) {
                    if (r.data[s.id] === 'P') p++;
                }
            });
            return acc + p;
        }, 0)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        `;

        // One-time listeners (Delegate to container)
        _container.addEventListener('change', (e) => {
            if (e.target.id === 'attendance-month') {
                _currentMonth = parseInt(e.target.value);
                renderAttendanceView();
            }
            if (e.target.id === 'attendance-year') {
                _currentYear = parseInt(e.target.value);
                renderAttendanceView();
            }
            if (e.target.id === 'fine-absent') {
                _finePerAbsent = parseInt(e.target.value) || 0;
                localStorage.setItem('sms_attendance_fine_absent', _finePerAbsent);
                renderAttendanceView();
            }
        });

        _container.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            const icon = e.target.closest('ion-icon');
            const cell = e.target.closest('.status-cell');

            if (btn) {
                if (btn.id === 'back-to-grid') renderClassGrid();
                if (btn.id === 'set-holidays-btn') openHolidaySelector();
                if (btn.id === 'edit-template-btn') openTemplateEditor();
                if (btn.id === 'add-attendance-btn') openAttendanceModal();
                if (btn.id === 'notify-history-btn') runHistoryNotification();
            }

            if (icon && icon.classList.contains('sms-alert')) {
                e.stopPropagation();
                const studentId = icon.dataset.student;
                const date = icon.dataset.date;
                const allStudents = window.Store.getStudents();
                const student = allStudents.find(s => s.id === studentId);

                if (student) {
                    const dateParts = date.split('-');
                    const formattedDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
                    sendAbsenteeMessage(student, formattedDate);
                }
            } else if (cell) {
                const date = cell.dataset.date;
                const studentId = cell.dataset.student;
                toggleAttendanceStatus(date, studentId);
            }
        });
    }

    function toggleAttendanceStatus(date, studentId) {
        const classKey = `${_currentClass}|${_currentSection}`;
        const records = window.Store.getAttendance();
        let dayRecord = records.find(r => r.classKey === classKey && r.date === date);

        if (!dayRecord) {
            dayRecord = { classKey, date, data: {}, isHoliday: false };
        }

        const currentStatus = dayRecord.data[studentId] || 'P';
        const nextStatus = currentStatus === 'P' ? 'A' : (currentStatus === 'A' ? 'L' : 'P');
        dayRecord.data[studentId] = nextStatus;

        window.Store.saveAttendance(dayRecord);
        renderAttendanceView();
    }

    function openAttendanceModal() {
        const students = window.Store.getStudents().filter(s => s.className === _currentClass && (s.section === _currentSection || _currentSection === 'General'));
        const today = new Date().toISOString().split('T')[0];

        const modalContent = document.createElement('div');
        modalContent.innerHTML = `
            <div style="margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; background: #f8fafc; padding: 1rem; border-radius: var(--radius-md); border: 1px solid #e2e8f0;">
                <div class="form-group" style="margin: 0; display: flex; align-items: center; gap: 15px;">
                    <div style="display: flex; flex-direction: column;">
                        <label style="margin: 0; font-weight: 700; font-size: 0.85rem; color: #64748b;">Attendance Date:</label>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <input type="date" id="modal-attendance-date" class="form-control" value="${today}" style="width: 45px; padding: 0 5px; cursor: pointer; border: 1px solid #cbd5e1;">
                            <span id="modal-date-formatted" style="font-weight: 800; color: #1e293b; font-size: 1.1rem; min-width: 120px;"></span>
                            <span id="modal-day-display" style="font-weight: 700; color: #2563eb; background: #eff6ff; padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.85rem; border: 1px solid #dbeafe;"></span>
                        </div>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <label style="margin: 0; cursor: pointer; display: flex; align-items: center; gap: 8px; font-weight: 700; color: #dc2626; background: #fff5f5; padding: 0.5rem 1rem; border-radius: var(--radius-md); border: 1px solid #fed7d7;">
                        <input type="checkbox" id="modal-is-holiday" style="width: 18px; height: 18px;"> Mark as Holiday
                    </label>
                </div>
            </div>

            <div style="max-height: 450px; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: var(--radius-md);">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead style="position: sticky; top: 0; background: #f8fafc; z-index: 10;">
                        <tr>
                            <th style="padding: 0.75rem; border-bottom: 2px solid #e2e8f0; text-align: center; width: 50px;">Sr</th>
                            <th style="padding: 0.75rem; border-bottom: 2px solid #e2e8f0; text-align: left;">Student</th>
                        <th style="padding: 0.75rem; border-bottom: 2px solid #e2e8f0; text-align: center;">Status (P/A/L)</th>
                    </tr>
                </thead>
                <tbody id="modal-attendance-body">
                    ${students.map((s, idx) => `
                        <tr>
                            <td style="padding: 0.6rem; border-bottom: 1px solid #f1f5f9; text-align: center;">${idx + 1}</td>
                            <td style="padding: 0.6rem; border-bottom: 1px solid #f1f5f9;">
                                <div style="font-weight: 700;">${abbreviateName(s.name)}</div>
                                <div style="font-size: 0.75rem; color: #64748b;">${s.contactNumber || 'No Contact'}</div>
                            </td>
                            <td style="padding: 0.6rem; border-bottom: 1px solid #f1f5f9; text-align: center;">
                                <div class="status-toggle-group" data-student="${s.id}" style="display: inline-flex; background: #f1f5f9; padding: 3px; border-radius: 30px;">
                                    <button class="status-btn" data-status="P" style="width: 35px; height: 35px; border-radius: 50%; border: none; cursor: pointer; font-weight: 800; background: #059669; color: white;">P</button>
                                    <button class="status-btn" data-status="A" style="width: 35px; height: 35px; border-radius: 50%; border: none; cursor: pointer; font-weight: 800; background: transparent; color: #64748b;">A</button>
                                    <button class="status-btn" data-status="L" style="width: 35px; height: 35px; border-radius: 50%; border: none; cursor: pointer; font-weight: 800; background: transparent; color: #64748b;">L</button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        const modalFooter = document.createElement('div');
        modalFooter.style.display = 'flex';
        modalFooter.style.justifyContent = 'flex-end';
        modalFooter.style.gap = '10px';
        modalFooter.style.width = '100%';

        modalFooter.innerHTML = `
            <button class="btn btn-secondary" id="modal-cancel" style="margin-right: auto;">Cancel</button>
            <button class="btn btn-primary" id="modal-save-attendance">
                <ion-icon name="cloud-upload-outline"></ion-icon> Save Attendance
            </button>
        `;

        window.App.openModal('Mark Attendance', modalContent, modalFooter);

        // Modal status toggle listeners
        modalContent.querySelectorAll('.status-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const group = btn.closest('.status-toggle-group');
                group.querySelectorAll('.status-btn').forEach(b => {
                    b.style.background = 'transparent';
                    b.style.color = '#64748b';
                });
                const status = btn.dataset.status;
                if (status === 'P') { btn.style.background = '#059669'; btn.style.color = 'white'; }
                if (status === 'A') { btn.style.background = '#dc2626'; btn.style.color = 'white'; }
                if (status === 'L') { btn.style.background = '#f59e0b'; btn.style.color = 'white'; }
                group.dataset.selected = status;

                group.dataset.selected = status;
            });
            // Set default initial state
            if (btn.dataset.status === 'P') btn.closest('.status-toggle-group').dataset.selected = 'P';
        });

        // Day and Date update logic
        const dateInput = modalContent.querySelector('#modal-attendance-date');
        const dayDisplay = modalContent.querySelector('#modal-day-display');
        const formattedDisplay = modalContent.querySelector('#modal-date-formatted');

        const updateDay = () => {
            const val = dateInput.value;
            if (!val) {
                dayDisplay.textContent = '-';
                formattedDisplay.textContent = '-';
                return;
            }
            const dateParts = val.split('-');
            const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

            // Layout: DD-MM-YYYY
            const day = String(dateObj.getDate()).padStart(2, '0');
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const year = dateObj.getFullYear();
            formattedDisplay.textContent = `${day}-${month}-${year}`;

            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
            dayDisplay.textContent = dayName;
        };

        dateInput.addEventListener('change', updateDay);
        updateDay(); // Initial call

        modalFooter.querySelector('#modal-cancel').addEventListener('click', window.App.closeModal);

        modalFooter.querySelector('#modal-save-attendance').addEventListener('click', () => {
            const date = document.getElementById('modal-attendance-date').value;
            if (!date) { alert('Please select a date'); return; }

            const isHoliday = document.getElementById('modal-is-holiday').checked;
            const data = {};
            modalContent.querySelectorAll('.status-toggle-group').forEach(group => {
                data[group.dataset.student] = group.dataset.selected || 'P';
            });

            window.Store.saveAttendance({
                classKey: `${_currentClass}|${_currentSection}`,
                date,
                data,
                isHoliday
            });

            window.App.closeModal();
            renderAttendanceView();
        });
    }

    function openHolidaySelector() {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const modalContent = document.createElement('div');
        modalContent.innerHTML = `
            <p style="margin-bottom: 1rem; color: #64748b;">Select which days of the week should be marked as <strong>Holidays (H)</strong> automatically.</p>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 10px;">
                ${days.map(d => `
                    <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; padding: 0.8rem; border: 1px solid #e2e8f0; border-radius: var(--radius-md); background: white;">
                        <input type="checkbox" class="holiday-day-cb" value="${d}" ${_weeklyHolidays.includes(d) ? 'checked' : ''} style="width: 18px; height: 18px;">
                        <span style="font-weight: 700;">${d}</span>
                    </label>
                `).join('')}
            </div>
        `;

        const modalFooter = document.createElement('div');
        modalFooter.style.display = 'flex';
        modalFooter.style.justifyContent = 'flex-end';
        modalFooter.style.gap = '10px';
        modalFooter.innerHTML = `
            <button class="btn btn-secondary" id="holiday-cancel">Cancel</button>
            <button class="btn btn-primary" id="holiday-save">Save Holidays</button>
        `;

        window.App.openModal('Select Weekly Holidays', modalContent, modalFooter);

        modalFooter.querySelector('#holiday-cancel').addEventListener('click', window.App.closeModal);
        modalFooter.querySelector('#holiday-save').addEventListener('click', () => {
            const selected = Array.from(modalContent.querySelectorAll('.holiday-day-cb:checked')).map(cb => cb.value);
            _weeklyHolidays = selected;
            localStorage.setItem('sms_attendance_weekly_holidays', JSON.stringify(_weeklyHolidays));
            window.App.closeModal();
            renderAttendanceView();
        });
    }

    function runHistoryNotification() {
        const today = new Date().toISOString().split('T')[0];
        const modalContent = document.createElement('div');
        modalContent.innerHTML = `
            <div style="padding: 1rem; text-align: center;">
                <p style="margin-bottom: 1.5rem; color: #64748b;">Choose the date to notify parents of students who were <strong>Absent</strong>.</p>
                <div class="form-group" style="display: flex; flex-direction: column; align-items: center; gap: 10px;">
                    <label style="font-weight: 700; color: #64748b;">Notification Date:</label>
                    <div style="display: flex; align-items: center; gap: 15px; background: #f8fafc; padding: 1rem; border-radius: var(--radius-md); border: 1px solid #e2e8f0;">
                         <input type="date" id="history-notify-date" class="form-control" value="${today}" style="width: 45px; padding: 0 5px; cursor: pointer; border: 1px solid #cbd5e1;">
                         <span id="history-date-formatted" style="font-weight: 800; color: #1e293b; font-size: 1.2rem; min-width: 130px;"></span>
                         <span id="history-day-display" style="font-weight: 700; color: #2563eb; background: #eff6ff; padding: 0.3rem 1rem; border-radius: 20px; font-size: 0.9rem; border: 1px solid #dbeafe;"></span>
                    </div>
                </div>
                <div id="history-loading" style="margin-top: 1rem; color: #2563eb; display: none; font-weight: 700;">
                    <ion-icon name="sync-outline" style="animation: rotate 1s linear infinite;"></ion-icon> Processing...
                </div>
            </div>
            <style>
                @keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            </style>
        `;

        const modalFooter = document.createElement('div');
        modalFooter.style.display = 'flex';
        modalFooter.style.justifyContent = 'flex-end';
        modalFooter.style.gap = '10px';
        modalFooter.innerHTML = `
            <button class="btn btn-secondary" id="history-cancel">Cancel</button>
            <button class="btn btn-primary" id="history-send" style="background: #25d366; border-color: #128c7e;">
                <ion-icon name="logo-whatsapp"></ion-icon> Notify Parents Now
            </button>
        `;

        window.App.openModal('History Absent Notification', modalContent, modalFooter);

        const histDateInput = modalContent.querySelector('#history-notify-date');
        const histDayDisplay = modalContent.querySelector('#history-day-display');
        const histFormattedDisplay = modalContent.querySelector('#history-date-formatted');

        const updateHistDate = () => {
            const val = histDateInput.value;
            if (!val) return;
            const dateParts = val.split('-');
            const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

            const day = String(dateObj.getDate()).padStart(2, '0');
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const year = dateObj.getFullYear();
            histFormattedDisplay.textContent = `${day}-${month}-${year}`;

            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
            histDayDisplay.textContent = dayName;
        };

        histDateInput.addEventListener('change', updateHistDate);
        updateHistDate();

        modalFooter.querySelector('#history-cancel').addEventListener('click', window.App.closeModal);

        modalFooter.querySelector('#history-send').addEventListener('click', () => {
            const dateVal = document.getElementById('history-notify-date').value;
            if (!dateVal) return;

            const allAttendance = window.Store.getAttendance();
            const classKey = `${_currentClass}|${_currentSection}`;
            const record = allAttendance.find(r => r.classKey === classKey && r.date === dateVal);

            if (!record || !record.data) {
                alert("No attendance record found for this date.");
                return;
            }

            const absentees = [];
            const students = window.Store.getStudents().filter(s => s.className === _currentClass && (s.section === _currentSection || _currentSection === 'General'));

            for (const [sId, status] of Object.entries(record.data)) {
                if (status === 'A') {
                    const student = students.find(s => s.id === sId);
                    if (student) absentees.push(student);
                }
            }

            if (absentees.length === 0) {
                alert("No students were marked as Absent on this date.");
                return;
            }

            if (confirm(`Found ${absentees.length} absentees on ${dateVal}. Proceed to send WhatsApp messages?`)) {
                const dateParts = dateVal.split('-');
                const formattedDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;

                document.getElementById('history-loading').style.display = 'block';

                absentees.forEach((student, index) => {
                    setTimeout(() => {
                        sendAbsenteeMessage(student, formattedDate);
                        if (index === absentees.length - 1) {
                            document.getElementById('history-loading').style.display = 'none';
                            window.App.closeModal();
                        }
                    }, index * 900);
                });
            }
        });
    }

    function openTemplateEditor() {
        const modalContent = document.createElement('div');
        modalContent.innerHTML = `
            <div style="padding: 1rem;">
                <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; color: #475569;">Absent Message Template:</label>
                <textarea id="template-text" class="form-control" style="width: 100%; height: 150px; padding: 1rem; font-family: inherit; line-height: 1.5; resize: none; border: 2px solid #e2e8f0; border-radius: var(--radius-md);">${_absentTemplate}</textarea>
                
                <div style="margin-top: 1rem; padding: 1rem; background: #f8fafc; border-radius: var(--radius-sm); border: 1px solid #e2e8f0;">
                    <p style="font-size: 0.8rem; font-weight: 700; color: #64748b; margin-bottom: 0.5rem;">Available Placeholders:</p>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                        <span style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-family: monospace;">[STUDENT]</span>
                        <span style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-family: monospace;">[SCHOOL]</span>
                        <span style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-family: monospace;">[DATE]</span>
                        <span style="background: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; font-family: monospace;">[DAY]</span>
                    </div>
                </div>
            </div>
        `;

        const modalFooter = document.createElement('div');
        modalFooter.style.display = 'flex';
        modalFooter.style.justifyContent = 'flex-end';
        modalFooter.style.gap = '10px';
        modalFooter.innerHTML = `
            <button class="btn btn-secondary" id="template-cancel">Cancel</button>
            <button class="btn btn-primary" id="template-save">Save Template</button>
        `;

        window.App.openModal('Message Template Manager', modalContent, modalFooter);

        modalFooter.querySelector('#template-cancel').addEventListener('click', window.App.closeModal);
        modalFooter.querySelector('#template-save').addEventListener('click', () => {
            const newTemplate = document.getElementById('template-text').value;
            _absentTemplate = newTemplate;
            localStorage.setItem('sms_attendance_template', newTemplate);
            window.App.closeModal();
            alert("Template saved successfully!");
        });
    }

})();
