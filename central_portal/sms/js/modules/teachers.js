(function () {
    console.log('Teachers Module script loading...');
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};

    let lastActiveView = { name: '', section: '' };
    let lastWorkloadTeacherIds = [];
    let isClassTTEditing = false;
    let draggedItem = null;

    window.App.Modules.initTeachers = function (container) {
        // MIGRATION: Ensure all teacher load assignments have unique IDs
        const teachersForMigration = window.Store.getTeachers();
        let migrated = false;
        teachersForMigration.forEach(t => {
            (t.loadAssignments || []).forEach(l => {
                if (!l.lid) {
                    l.lid = 'lid_' + Math.random().toString(36).substr(2, 9);
                    migrated = true;
                }
            });
        });
        if (migrated) window.Store.saveTeachers(teachersForMigration);

        let preservedScrolls = {};
        let lastViewId = '';

        // VERSION HISTORY:
        // 2.3.1-REFINED-UI: Initial UI refinements
        // 2.4.1-REFINED-UI: Print logic and modal updates
        // 2.4.2-REFINED-UI: Extra TT styling
        // 2.4.3-REFINED-UI: Class-wise TT print fixes
        // 2.4.4-REFINED-UI: Auto-substitution logic
        // 2.4.5-REFINED-UI: Print cleanup (box removal)
        // 2.5.0-REFINED-UI: Class schedule merging
        // 2.5.1-REFINED-UI: Classwise TT display merge
        // 2.6.0-REFINED-UI: Added Assign Period tab
        // 2.6.2-REFINED-UI: Result card fixes
        // 2.6.3-REFINED-UI: Rename tab to TimeTable
        const TEACHER_MODULE_VERSION = "2.6.4-REFINED-UI";
        console.log(`Teacher Module ${TEACHER_MODULE_VERSION} initializing...`);

        const captureScrolls = (viewId) => {
            if (viewId !== lastViewId) {
                preservedScrolls = {};
                lastViewId = viewId;
                return;
            }
            const scrollEls = document.querySelectorAll('.scrollable-table-container, .main-content-area');
            scrollEls.forEach(el => {
                if (el.id) preservedScrolls[el.id] = { t: el.scrollTop, l: el.scrollLeft };
            });
        };

        const restoreScrolls = () => {
            Object.keys(preservedScrolls).forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.scrollTop = preservedScrolls[id].t;
                    el.scrollLeft = preservedScrolls[id].l;
                }
            });
        };

        const timeToMin = (t) => {
            if (!t) return 0;
            const [h, m] = t.split(':').map(Number);
            return h * 60 + m;
        };

        function renderTeacherCenterHeader(activeTab) {
            const btnBaseStyle = `border: none; padding: 10px 14px; border-radius: 10px; font-weight: 800; cursor: pointer; transition: all 0.3s; font-size: 0.8rem; display: flex; align-items: center; gap: 5px; color: #fff; background: #4f46e5; white-space: nowrap;`;
            const activeShadow = `0 4px 12px rgba(79, 70, 229, 0.4)`;

            return `
                <div style="margin-bottom: 2rem; width: 100%;">
                    <!-- Top Row Action Buttons (Left Aligned) -->
                    <div style="display: flex; gap: 10px; margin-bottom: 15px;" class="no-print">
                        <button onclick="window.prepareForPrint()" class="btn btn-secondary" style="height: 38px; padding: 0 15px; border-radius: 8px; font-weight: 800; background: #059669; color: white; display: flex; align-items: center; gap: 6px; font-size: 0.8rem; border: none;">
                            <ion-icon name="print-outline"></ion-icon> PRINT
                        </button>
                        <button onclick="window.exportTeacherToExcel()" class="btn btn-secondary" style="height: 38px; padding: 0 15px; border-radius: 8px; font-weight: 800; background: #d97706; color: white; display: flex; align-items: center; gap: 6px; font-size: 0.8rem; border: none;">
                            <ion-icon name="document-text-outline"></ion-icon> EXCEL
                        </button>
                    </div>

                    <!-- Navigation Buttons (Single Row) -->
                    <div style="display: flex; gap: 10px; justify-content: flex-start; overflow-x: auto; padding-bottom: 8px; width: 100%; flex-wrap: nowrap; scrollbar-width: thin;">
                        <button id="tab-teachers" class="tab-btn ${activeTab === 'teachers' ? 'active' : ''}" style="${btnBaseStyle} box-shadow: ${activeTab === 'teachers' ? activeShadow : 'none'}; opacity: ${activeTab === 'teachers' ? '1' : '0.5'}; border: 2px solid ${activeTab === 'teachers' ? '#000' : 'transparent'};">
                            <ion-icon name="people"></ion-icon>Teacher
                        </button>
                        <button id="tab-assign-period" class="tab-btn ${activeTab === 'workload' ? 'active' : ''}" style="${btnBaseStyle} box-shadow: ${activeTab === 'workload' ? activeShadow : 'none'}; opacity: ${activeTab === 'workload' ? '1' : '0.5'}; border: 2px solid ${activeTab === 'workload' ? '#000' : 'transparent'};">
                            <ion-icon name="calendar-outline"></ion-icon> Assign Period
                        </button>
                        <button id="tab-teacher-tt" class="tab-btn ${activeTab === 'teacher-tt' ? 'active' : ''}" style="${btnBaseStyle} box-shadow: ${activeTab === 'teacher-tt' ? activeShadow : 'none'}; opacity: ${activeTab === 'teacher-tt' ? '1' : '0.5'}; border: 2px solid ${activeTab === 'teacher-tt' ? '#000' : 'transparent'};">
                            <ion-icon name="person"></ion-icon> Teacher TT
                        </button>
                        <button id="tab-classwise-tt" class="tab-btn ${activeTab === 'classwise-tt' ? 'active' : ''}" style="${btnBaseStyle} box-shadow: ${activeTab === 'classwise-tt' ? activeShadow : 'none'}; opacity: ${activeTab === 'classwise-tt' ? '1' : '0.5'}; border: 2px solid ${activeTab === 'classwise-tt' ? '#000' : 'transparent'};">
                            <ion-icon name="grid"></ion-icon> Class wise TT
                        </button>
                        <button id="tab-master-tt" class="tab-btn ${activeTab === 'master-tt' ? 'active' : ''}" style="${btnBaseStyle} box-shadow: ${activeTab === 'master-tt' ? activeShadow : 'none'}; opacity: ${activeTab === 'master-tt' ? '1' : '0.5'}; border: 2px solid ${activeTab === 'master-tt' ? '#000' : 'transparent'};">
                            <ion-icon name="apps"></ion-icon> Extra TT
                        </button>
                        <button id="tab-class-schedule" class="tab-btn ${activeTab === 'class-schedule' ? 'active' : ''}" style="${btnBaseStyle} box-shadow: ${activeTab === 'class-schedule' ? activeShadow : 'none'}; opacity: ${activeTab === 'class-schedule' ? '1' : '0.5'}; border: 2px solid ${activeTab === 'class-schedule' ? '#000' : 'transparent'};">
                            <ion-icon name="list"></ion-icon> Class Schedule
                        </button>
                    </div>
                </div>
                <style>
                    .tab-btn:hover { opacity: 1 !important; transform: translateY(-3px); }
                    .scrollable-table-container::-webkit-scrollbar { width: 8px; height: 8px; }
                    .scrollable-table-container::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
                    .scrollable-table-container::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; border: 2px solid #f1f5f9; }
                    .scrollable-table-container::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
                    
                    @media print {
                        .no-print { display: none !important; }
                        .no-print-essential { display: none !important; }
                        body { background: white !important; }
                        .card { border: none !important; box-shadow: none !important; }
                    }
                </style>
            `;
        }

        function setupTabListeners() {
            container.querySelector('#tab-teachers')?.addEventListener('click', () => renderTeacherStaffManagement('teachers'));
            container.querySelector('#tab-assign-period')?.addEventListener('click', () => renderTeacherStaffManagement('workload'));
            container.querySelector('#tab-teacher-tt')?.addEventListener('click', () => renderIndividualTeacherTT());
            container.querySelector('#tab-classwise-tt')?.addEventListener('click', () => renderClasswiseTT());
            container.querySelector('#tab-master-tt')?.addEventListener('click', () => renderMasterTimetable());
            container.querySelector('#tab-class-schedule')?.addEventListener('click', () => renderClassSchedule());
        }

        renderTeacherStaffManagement('teachers');

        window.prepareForPrint = () => {
            const activeTab = container.querySelector('.tab-btn.active')?.id;
            let printArea = container;

            if (activeTab === 'tab-master-tt') printArea = document.getElementById('substitution-details-container');
            if (activeTab === 'tab-class-schedule') printArea = document.getElementById('printable-schedule-area');
            if (activeTab === 'tab-classwise-tt') printArea = document.getElementById('table-classwise-tt-main');

            if (!printArea) {
                alert("Nothing to print in this view.");
                return;
            }

            // Sync select values to text for printing
            printArea.querySelectorAll('select').forEach(sel => {
                const val = sel.options[sel.selectedIndex]?.text;
                const display = sel.nextElementSibling;
                if (display && display.classList.contains('print-only')) {
                    display.innerText = (val === 'SELECT...' || val === 'SUBSTITUTE...') ? '' : val;
                }
            });

            // Standardize all print actions to use the editable new window
            if (activeTab === 'tab-assign-period') {
                window.printTeacherModule('workload');
                return;
            }
            if (activeTab === 'tab-teachers') {
                window.printTeacherModule('workload'); // Or separate if needed, but usually workload covers teachers list in print
                return;
            }
            if (activeTab === 'tab-teacher-tt') return window.printTeacherModule('teacher-tt');
            if (activeTab === 'tab-master-tt') return window.printTeacherModule('extra-tt');
            if (activeTab === 'tab-class-schedule') return window.printTeacherModule('class-schedule');
            if (activeTab === 'tab-classwise-tt') return window.printTeacherModule('class-tt');

            printArea.setAttribute('contenteditable', 'true');
            printArea.style.border = "2px dashed #4f46e5";
            printArea.focus();

            // Notify user subtly via alert or just let them edit
            console.log("Print mode: Content is now editable.");
        };

        window.exportTeacherToExcel = () => {
            const activeTab = container.querySelector('.tab-btn.active')?.id;
            let targetArea = container;

            if (activeTab === 'tab-master-tt') targetArea = document.getElementById('substitution-details-container');
            if (activeTab === 'tab-class-schedule') targetArea = document.getElementById('printable-schedule-area');
            if (activeTab === 'tab-classwise-tt') targetArea = document.getElementById('table-classwise-tt-main');

            const table = targetArea.querySelector('table');
            if (!table) {
                alert("No table found to export.");
                return;
            }

            const html = table.outerHTML;
            const url = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            const link = document.createElement('a');
            link.download = "teacher_data.xls";
            link.href = url;
            link.click();
        };
        function renderTeacherStaffManagement(activeTab = 'teachers') {
            captureScrolls(activeTab);
            let teachers = window.Store.getTeachers();
            const settings = window.Store.getSettings();
            const classes = settings.classes || [];
            const subjectsByClass = settings.subjectsByClass || {};

            // Primary sort Class by Priority, then Name (Numeric aware)
            const sortedClasses = [...classes].sort((a, b) => {
                const pA = parseFloat(a.priority) || 0;
                const pB = parseFloat(b.priority) || 0;
                if (pA !== pB) return pA - pB;
                return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
            });

            // Sort Teachers: Class Incharges first (using class rank), then others alphabetically
            const classOrderMap = {};
            let globalRank = 0;

            sortedClasses.forEach(c => {
                // Also sort sections alphabetically
                const sections = (c.sections || '').split(',').map(s => s.trim()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                sections.forEach(s => {
                    classOrderMap[`${c.name}|${s}`] = globalRank++;
                });
            });

            teachers.sort((a, b) => {
                if (a.inchargeOfClass && !b.inchargeOfClass) return -1;
                if (!a.inchargeOfClass && b.inchargeOfClass) return 1;
                if (a.inchargeOfClass && b.inchargeOfClass) {
                    const rankA = classOrderMap[a.inchargeOfClass] ?? 9999;
                    const rankB = classOrderMap[b.inchargeOfClass] ?? 9999;
                    if (rankA !== rankB) return rankA - rankB;
                }
                return (a.name || '').localeCompare(b.name || '');
            });

            if (activeTab === 'teacher-tt') return renderIndividualTeacherTT();
            if (activeTab === 'master-tt') return renderMasterTimetable();

            const subjectAbbreviations = settings.subjectAbbreviations || {};

            container.innerHTML = `
                <div class="staff-management-container" style="animation: fadeIn 0.4s ease-out;">
                    ${renderTeacherCenterHeader(activeTab)}

                    ${activeTab === 'teachers' ? `
                        <div style="animation: slideIn 0.3s ease-out;">
                            <div class="card" style="margin-bottom: 2rem; background: #fff; border: 2.5px solid #e2e8f0; padding: 1rem; border-radius: 16px;">
                                <h4 style="margin-top: 0; margin-bottom: 1rem; color: #000; display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 0.85rem; text-transform: uppercase;">
                                    <ion-icon name="add-circle" style="color: #4f46e5; font-size: 1.4rem;"></ion-icon>
                                    Add New Teacher
                                </h4>
                                <div style="display: flex; gap: 15px; align-items: flex-end; flex-wrap: wrap;">
                                    <div class="form-group" style="flex: 1; min-width: 200px;">
                                        <label style="font-size: 1rem; font-weight: 950; color: #000; margin-bottom: 6px; display: block; text-transform: uppercase; text-align: center;">Full Name</label>
                                        <input type="text" id="add-teacher-name" class="form-control" placeholder="Name..." style="height: 52px; border-radius: 10px; font-weight: 700; color: #000; font-size: 1rem; border: 3px solid #000;">
                                    </div>
                                    <div class="form-group" style="flex: 1; min-width: 150px;">
                                        <label style="font-size: 1rem; font-weight: 950; color: #000; margin-bottom: 6px; display: block; text-transform: uppercase; text-align: center;">Designation</label>
                                        <input type="text" id="add-teacher-desig" class="form-control" placeholder="e.g. SST..." style="height: 52px; border-radius: 10px; font-weight: 700; color: #000; font-size: 1rem; border: 3px solid #000;">
                                    </div>
                                    <div class="form-group" style="flex: 1; min-width: 150px;">
                                        <label style="font-size: 1rem; font-weight: 950; color: #000; margin-bottom: 6px; display: block; text-transform: uppercase; text-align: center;">Class Incharge</label>
                                        <select id="add-teacher-incharge" class="form-control" style="height: 52px; border-radius: 10px; font-weight: 700; color: #000; font-size: 1rem; border: 3px solid #000;">
                                            <option value="">No Incharge</option>
                                            ${sortedClasses.flatMap(c => (c.sections || '').split(',').map(s => {
                const k = `${c.name}|${s.trim()}`;
                return `<option value="${k}">Incharge: ${c.name} ${s.trim()}</option>`;
            })).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group" style="flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 5px;">
                                        <label style="font-size: 0.75rem; font-weight: 950; color: #000; margin-bottom: 4px; text-transform: uppercase;">Avoid Extra</label>
                                        <input type="checkbox" id="add-teacher-avoid" style="width: 30px; height: 30px; cursor: pointer;">
                                    </div>
                                    <button id="save-new-teacher-hub-btn" class="btn btn-primary" style="height: 52px; padding: 0 2rem; border-radius: 10px; font-weight: 950; background: #000; font-size: 1rem; letter-spacing: 1px;">SAVE</button>
                                </div>
                            </div>

                            <div class="data-list">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                                    <h4 style="margin: 0; color: #000; font-weight: 800; display: flex; align-items: center; gap: 8px; text-transform: uppercase; font-size: 0.9rem;">
                                        <ion-icon name="list-outline" style="color: #4f46e5;"></ion-icon>
                                        Registered Staff List
                                    </h4>
                                    <button class="btn btn-primary" id="assign-period-btn" style="background: #4f46e5; border-radius: 8px; font-weight: 800; padding: 0.5rem 1rem; font-size: 0.85rem; display: flex; align-items: center; gap: 6px;">
                                        <ion-icon name="calendar-outline"></ion-icon> ASSIGN PERIOD
                                    </button>
                                </div>
                                <div class="card" style="padding: 0; border: 2.5px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                                    <table style="width: 100%; border-collapse: collapse;">
                                        <thead>
                                        <tr>
                                                <th style="padding: 0.75rem 1rem; text-align: left; width: 60px; color: #000;">No.</th>
                                                <th style="padding: 0.75rem 1rem; text-align: left; color: #000;">Teacher Name & Designation</th>
                                                <th style="padding: 0.75rem 1rem; text-align: center; width: 100px; color: #000;">Incharge</th>
                                                <th style="padding: 0.75rem 1rem; text-align: center; width: 100px; color: #000;">Avoid Extra</th>
                                                <th style="padding: 0.75rem 1rem; text-align: center; width: 100px; color: #000;">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${teachers.length > 0 ? teachers.map((teacher, index) => `
                                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                                    <td style="padding: 0.4rem 1rem; font-weight: 800; color: #000;">${index + 1}</td>
                                                    <td style="padding: 0.4rem 1rem;">
                                                        <div style="font-weight: 900; color: #000; font-size: 1.1rem;">${teacher.name}</div>
                                                        <div style="font-size: 0.8rem; color: #4f46e5; font-weight: 800; text-transform: uppercase;">
                                                            ${teacher.designation || '-'} 
                                                            ${teacher.subject ? `| ${subjectAbbreviations[teacher.subject] || teacher.subject}` : ''}
                                                        </div>
                                                    </td>
                                                    <td style="padding: 0.4rem 1rem; text-align: center;">
                                                        ${teacher.inchargeOfClass ? `<span title="Class Incharge" style="background: #fdf2f8; color: #db2777; font-size: 0.7rem; padding: 4px 8px; border-radius: 6px; border: 1px solid #fbcfe8; font-weight: 800;">${teacher.inchargeOfClass.replace('|', ' ')}</span>` : '-'}
                                                    </td>
                                                    <td style="padding: 0.4rem 1rem; text-align: center;">
                                                        ${teacher.avoidExtra ? `<ion-icon name="checkmark-circle" style="color: #ef4444; font-size: 1.5rem;"></ion-icon>` : '-'}
                                                    </td>
                                                    <td style="padding: 0.4rem 1rem; text-align: center;">
                                                        <div style="display: flex; gap: 8px; justify-content: center;">
                                                            <button class="icon-btn" onclick="window.openStaffEditModal(${teacher.id})" style="color: #4f46e5; background: #eef2ff; height: 35px; width: 35px;"><ion-icon name="pencil-outline"></ion-icon></button>
                                                            <button class="icon-btn" onclick="deleteTeacherConfirm(${teacher.id})" style="color: #ef4444; background: #fef2f2; height: 35px; width: 35px;"><ion-icon name="trash-outline"></ion-icon></button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            `).join('') : '<tr><td colspan="3" style="padding: 3rem; text-align: center;">No teachers yet.</td></tr>'}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    ` : activeTab === 'workload' ? `
                        <div style="animation: slideIn 0.3s ease-out;">
                            <div class="card" style="margin-bottom: 2rem; background: #f8fafc; border: 4px solid #4f46e5; padding: 1.5rem; border-radius: 20px;">
                                <!-- Configuration Row -->
                                <div style="display: flex; gap: 20px; align-items: flex-end; margin-bottom: 1.5rem; border-bottom: 2px dashed #cbd5e1; padding-bottom: 1.5rem;">
                                    <div class="form-group" style="width: 140px;">
                                        <label style="font-weight: 950; color: #000; font-size: 0.9rem; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">No. of Classes</label>
                                        <select id="global-load-class-count" class="form-control" style="height: 52px; border-radius: 10px; font-weight: 800; color: #000; border: 3px solid #000; font-size: 1rem; text-align: center;">
                                            <option value="1" selected>1 Class</option>
                                            <option value="2">2 Classes</option>
                                            <option value="3">3 Classes</option>
                                        </select>
                                    </div>
                                    <div id="class-selectors-container" style="display: flex; gap: 15px; flex: 1; align-items: flex-end;">
                                        <!-- Dynamic Class Dropdowns -->
                                    </div>
                                    <div class="form-group" style="width: 180px;">
                                        <label style="font-weight: 950; color: #000; font-size: 0.9rem; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">No. of Subjects</label>
                                        <select id="global-load-subject-count" class="form-control" style="height: 52px; border-radius: 10px; font-weight: 800; color: #000; border: 3px solid #000; font-size: 1rem; text-align: center;">
                                            <option value="1" selected>1 Subject</option>
                                            <option value="2">2 Elective</option>
                                            <option value="3">3 Elective</option>
                                        </select>
                                    </div>
                                </div>

                                <!-- Dynamic Assignment Details Container -->
                                <div id="assignment-details-container" style="display: flex; flex-direction: column; gap: 15px;">
                                    <!-- Rows for Teacher/Subject will be injected here -->
                                </div>

                                <!-- Common Settings (Days, Slot, Qty, Action) -->
                                <div style="display: flex; gap: 15px; align-items: flex-end; flex-wrap: wrap; margin-top: 20px; padding-top: 15px; border-top: 2px solid #e2e8f0;">
                                    <div class="form-group" style="width: 120px;">
                                        <label style="font-size: 0.9rem; font-weight: 950; color: #000; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">Days</label>
                                        <select id="global-load-days" class="form-control" style="height: 52px; font-weight: 700; font-size: 1rem; border-radius: 10px; color: #000; text-align-last: center; border: 3px solid #000;">
                                            <option value="5">5 Days</option><option value="4">4 Days</option><option value="3">3 Days</option><option value="2">2 Days</option><option value="1">1 Day</option><option value="6">6 Days</option>
                                        </select>
                                    </div>
                                    <div class="form-group" style="width: 140px;">
                                        <label style="font-weight: 950; color: #000; font-size: 0.9rem; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">Fixed Slot (Opt)</label>
                                        <select id="global-load-slot-fixed" class="form-control" style="height: 52px; border-radius: 10px; font-weight: 800; color: #000; border: 3px solid #4f46e5; font-size: 1rem;">
                                            <option value="" selected>Flexible</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}">P${n}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group" style="width: 100px;">
                                       <label style="font-size: 0.9rem; font-weight: 950; color: #000; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">Qty</label>
                                       <input type="number" step="0.5" id="global-load-qty" class="form-control" value="1.0" style="height: 52px; font-weight: 800; font-size: 1rem; border-radius: 10px; text-align: center; color: #000; border: 3px solid #000;">
                                   </div>
                                    <button id="add-global-load-btn" class="btn btn-primary" style="height: 52px; padding: 0 2rem; border-radius: 10px; font-weight: 950; background: #000; font-size: 1rem; letter-spacing: 1px; flex: 1;">ASSIGN PERIOD</button>
                                </div>
                            </div>
                            <div style="display: flex; justify-content: flex-end; margin-bottom: 1rem; gap: 10px;">
                                <button id="clear-all-workload" class="btn btn-secondary" style="background: #fee2e2; color: #dc2626; border: 1px solid #fecaca; font-weight: 800; font-size: 0.85rem;">
                                    <ion-icon name="trash-bin-outline" style="vertical-align: middle; margin-right: 5px;"></ion-icon>
                                    Clear All Assignments
                                </button>
                            </div>

                            <!-- UI Legend & Status Explanation -->
                            <div style="display: flex; gap: 2rem; margin-bottom: 1.5rem; background: #f8fafc; padding: 1rem; border-radius: 12px; border: 1px solid #e2e8f0; align-items: center;">
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 20px; height: 20px; background: #fff7ed; border: 1px solid #fdba74; border-radius: 4px; display: flex; align-items: center; justify-content: center;">
                                        <ion-icon name="options-outline" style="font-size: 0.8rem; color: #f97316;"></ion-icon>
                                    </div>
                                    <span style="font-size: 0.85rem; font-weight: 700; color: #1e293b;">ORANGE (AUTO):</span>
                                    <span style="font-size: 0.8rem; color: #64748b;">Flexible. The solver can move this to any free slot.</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <div style="width: 20px; height: 20px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; display: flex; align-items: center; justify-content: center;">
                                        <ion-icon name="lock-closed" style="font-size: 0.8rem; color: #2563eb;"></ion-icon>
                                    </div>
                                    <span style="font-size: 0.85rem; font-weight: 700; color: #1e293b;">BLUE (FIXED):</span>
                                    <span style="font-size: 0.8rem; color: #64748b;">Locked. This period is strictly assigned to this specific slot.</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 8px; margin-left: auto;">
                                    <div style="width: 20px; height: 20px; background: #f0fdf4; border: 1px solid #86efac; border-radius: 4px;"></div>
                                    <span style="font-size: 0.85rem; font-weight: 700; color: #166534;">GREEN (Teacher TT Only):</span>
                                    <span style="font-size: 0.8rem; color: #64748b;">Slot is busy (Mirrored from Class-TT).</span>
                                </div>
                            </div>

                            <div class="card scrollable-table-container" style="padding: 0; overflow: auto; border: 3px solid #e2e8f0; border-radius: 16px; max-height: 70vh; background: #fff; box-shadow: var(--shadow-md);">
                                <table style="width: 100%; border-collapse: separate; border-spacing: 0; min-width: 1200px;">
                                    <thead>
                                        <tr style="background: #f8fafc; position: sticky; top: 0; z-index: 20; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                                            <th style="padding: 1rem; text-align: left; width: 60px; color: #000; border-bottom: 3px solid #e2e8f0; border-right: 1px solid #e2e8f0; background: #f8fafc;">Sr.</th>
                                            <th style="padding: 1rem; text-align: left; width: auto; white-space: nowrap; min-width: 150px; background: #f8fafc; position: sticky; left: 0; z-index: 21; color: #000; border-bottom: 3px solid #e2e8f0; border-right: 3px solid #e2e8f0;">Teacher</th>
                                            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<th style="padding: 1rem; text-align: center; border-right: 1px solid #e2e8f0; border-bottom: 3px solid #e2e8f0; color: #000; background: #f8fafc;">${n}</th>`).join('')}
                                            <th style="padding: 1rem; text-align: center; width: 80px; color: #000; border-bottom: 3px solid #e2e8f0; background: #f8fafc;">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${teachers.map((teacher, index) => {
                const loads = teacher.loadAssignments || [];

                // Smarter Total: Count unique slots once (max of the loads in that slot) + flexible loads
                const slotMap = {};
                let flexTotal = 0;
                loads.forEach(l => {
                    const s = parseInt(l.periodSlot);
                    if (s && s >= 1 && s <= 9) {
                        slotMap[s] = Math.max(slotMap[s] || 0, parseFloat(l.count));
                    } else {
                        flexTotal += parseFloat(l.count);
                    }
                });
                const total = (Object.values(slotMap).reduce((a, b) => a + b, 0) + flexTotal).toFixed(1);

                const expanded = loads.flatMap((a, idx) => {
                    let rem = parseFloat(a.count);
                    const res = [];
                    while (rem > 0) { const take = rem >= 1 ? 1 : rem; res.push({ ...a, displayQty: take, originalIndex: idx }); rem -= take; }
                    return res;
                });
                return `
                                                <tr style="border-bottom: 1px solid #e2e8f0;">
                                                    <td style="padding: 0.4rem 1rem; background: #fff; position: sticky; left: 0; z-index: 5; border-right: 2px solid #e2e8f0;">
                                                        <div style="font-weight: 900; color: #000;">${teacher.name}</div>
                                                        <div style="font-size: 0.65rem; color: #4f46e5; font-weight: 800; text-transform: uppercase;">${subjectAbbreviations[teacher.subject] || teacher.subject || '-'}</div>
                                                    </td>
                                                    ${(() => {
                        const fixed = loads.filter(l => l.periodSlot && !isNaN(parseInt(l.periodSlot)));
                        const flex = loads.filter(l => !l.periodSlot || isNaN(parseInt(l.periodSlot)));
                        const grid = new Array(9).fill(null).map(() => []);

                        // Place fixed
                        fixed.forEach(l => {
                            const slot = parseInt(l.periodSlot);
                            if (slot >= 1 && slot <= 9) grid[slot - 1].push(l);
                        });

                        // Place flexible in available slots
                        flex.forEach(l => {
                            const firstEmpty = grid.findIndex(slot => slot.length === 0);
                            if (firstEmpty !== -1) grid[firstEmpty].push(l);
                            else grid[0].push(l); // Overflow to P1 if all full (unlikely)
                        });

                        return grid.map((slotLoads, pIdx) => {
                            const pNum = pIdx + 1;
                            if (slotLoads.length > 0) {
                                return `<td style="padding: 4px; border-right: 1px solid #e2e8f0; vertical-align: top;">
                                        <div style="display: flex; flex-direction: column; gap: 4px;">
                                            ${slotLoads.map(as => {
                                    const originalIndex = loads.indexOf(as);
                                    const d = parseFloat(as.count) >= 1 ? (as.teachingDays || 5) : Math.ceil((as.teachingDays || 5) / 2);
                                    const isFlex = !as.periodSlot || isNaN(parseInt(as.periodSlot));
                                    return `
                                                    <div style="background: ${isFlex ? '#fff7ed' : '#eff6ff'}; border: 1.5px solid ${isFlex ? '#fdba74' : '#3b82f6'}; border-radius: 6px; padding: 6px; font-size: 0.7rem; position: relative; box-shadow: 0 1px 3px rgba(0,0,0,0.05); min-height: 55px; transition: all 0.2s;">
                                                    <div style="font-weight: 800; padding-right: 12px; color: #1e293b;">${as.className.replace('|', ' ')}</div>
                                                    <div style="font-weight: 600; color: ${isFlex ? '#9a3412' : '#1d4ed8'};">${subjectAbbreviations[as.subject] || as.subject} (${d}d)</div>
                                                    ${as.combineWith ? `<div style="font-size: 0.55rem; color: #4f46e5; font-weight: 800; background: #e0e7ff; padding: 1px 4px; border-radius: 4px; display: inline-block; margin-top: 2px;">COMBINED</div>` : ''}
                                                    
                                                    <div style="position: absolute; top: 4px; right: 4px; display: flex; flex-direction: column; gap: 4px;">
                                                        <button onclick="window.removeLoadAssignment(${teacher.id}, ${originalIndex})" style="background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; width: 16px; height: 16px; font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center;" title="Delete">&times;</button>
                                                        <button onclick="window.toggleAssignmentLock(${teacher.id}, ${originalIndex}, ${pNum})" 
                                                            style="background: ${isFlex ? '#fff' : '#2563eb'}; color: ${isFlex ? '#f97316' : '#fff'}; border: 1.5px solid ${isFlex ? '#fdba74' : '#1d4ed8'}; border-radius: 4px; width: 16px; height: 16px; font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center;" 
                                                            title="${isFlex ? 'Fix to Slot ' + pNum : 'Make Flexible'}">
                                                            <ion-icon name="${isFlex ? 'options-outline' : 'lock-closed'}" style="font-size: 0.75rem;"></ion-icon>
                                                        </button>
                                                    </div>
                                                    
                                                    ${isFlex ? `<div style="font-size: 0.55rem; color: #f97316; font-weight: 950; margin-top: 2px; display: flex; align-items: center; gap: 2px;"><ion-icon name="flash-outline"></ion-icon> AUTO</div>` : ''}
                                                </div>`;
                                }).join('')}
                                        </div>
                                    </td>`;
                            }
                            return `<td style="border-right: 1px solid #e2e8f0;"></td>`;
                        }).join('');
                    })()}
                                                    <td style="padding: 1rem; text-align: center; font-weight: 800;">${total}</td>
                                                </tr>`;
            }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ` : activeTab === 'class-tt' ? `
                        <div style="animation: slideIn 0.3s ease-out;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 1rem; align-items: center;">
                                <div style="color: #64748b; font-size: 0.9rem; font-weight: 600;">
                                    ${isClassTTEditing ? '<span style="color: #059669; display: flex; align-items: center; gap: 5px;"><ion-icon name="lock-open-outline"></ion-icon> EDIT MODE ACTIVE: Drag boxes horizontally to move periods</span>' : '<span>View-only mode. Click the edit icon below to move assignments.</span>'}
                                </div>
                                <div style="display: flex; gap: 10px;">
                                    <button id="clear-all-timetable" class="btn btn-secondary" style="background: #fee2e2; color: #dc2626; border: 1px solid #fecaca; font-weight: 800; font-size: 0.85rem;">
                                        <ion-icon name="trash-bin-outline" style="vertical-align: middle; margin-right: 5px;"></ion-icon>
                                        Delete All Timetable Data
                                    </button>
                                </div>
                            </div>
                            <div class="card scrollable-table-container" style="padding: 0; overflow: auto; border: 3px solid #e2e8f0; border-radius: 16px; max-height: 70vh; background: #fff; box-shadow: var(--shadow-md);">
                                <table style="width: 100%; border-collapse: separate; border-spacing: 0; min-width: 1200px;">
                                    <thead>
                                        <tr style="background: #f8fafc; position: sticky; top: 0; z-index: 20; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                                            <th style="padding: 1rem; text-align: left; width: 50px; color: #000; border-bottom: 3px solid #e2e8f0; border-right: 1px solid #e2e8f0; background: #f8fafc;">Sr.</th>
                                            <th style="padding: 1rem; text-align: left; width: 180px; background: #f8fafc; position: sticky; left: 0; z-index: 21; color: #000; border-bottom: 3px solid #e2e8f0; border-right: 3px solid #e2e8f0;">Class & Section</th>
                                            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<th style="padding: 1rem; text-align: center; border-right: 1px solid #e2e8f0; border-bottom: 3px solid #e2e8f0; color: #000; background: #f8fafc;">P${n}</th>`).join('')}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${(() => {
                        const { solvedResults, classList } = getSolvedFullTimetable();

                        return classList.map((cls, idx) => {
                            const slots = solvedResults[cls.key] || Array.from({ length: 9 }, () => []);

                            return `<tr style="border-bottom: 1px solid #e2e8f0;">
                                                    <td style="padding: 0.4rem 1rem; color: #000; font-weight: 800;">${idx + 1}</td>
                                                    <td style="padding: 0.4rem 1rem; background: #fff; position: sticky; left: 0; z-index: 5; border-right: 2px solid #e2e8f0; font-weight: 900; color: #000; line-height: 1.2;">${cls.name} ${cls.section}</td>
                                                    ${slots.map((s, pIdx) => {
                                if (s.length > 0) {
                                    return `<td class="${isClassTTEditing ? 'classtt-drop-zone' : ''}" data-classkey="${cls.key}" data-pnum="${pIdx + 1}" style="padding: 4px; border-right: 1px solid #e2e8f0; vertical-align: top;">
                                                <div style="background: #fdf2f8; border: 1px solid #fbcfe8; border-radius: 4px; padding: 4px; font-size: 0.65rem; display: flex; flex-direction: column; gap: 4px;">
                                                    ${(() => {
                                            if (isClassTTEditing) {
                                                // When editing, show individual assignments as boxes for DnD
                                                return s.map(x => {
                                                    const d = x.dayCount || x.days || parseInt(x.teachingDays) || 5;
                                                    return `
                                                    <div class="classtt-draggable-item" draggable="true" data-lid="${x.lid}" data-classkey="${cls.key}"
                                                         style="background: white; border: 1.2px solid #be185d; border-radius: 4px; padding: 4px; cursor: move; box-shadow: 0 1px 2px rgba(0,0,0,0.1); position: relative; min-height: 45px;">
                                                        <div style="font-weight: 900; color: #9d174d; font-size: 0.7rem; line-height: 1.1; padding-right: 15px;">${x.teacherName || '—'}</div>
                                                        <div style="color: #be185d; font-weight: 700; font-size: 0.65rem; margin-top: 2px;">
                                                            ${subjectAbbreviations[x.subject || x.subjectName] || x.subject || x.subjectName || '—'} (${d}d)
                                                            ${x.combineWith ? `<span style="font-size: 0.5rem; background: #be185d; color: #fff; padding: 0 2px; border-radius: 2px;">COMB</span>` : ''}
                                                        </div>
                                                           <button onclick="window.App.openAssignmentModal(${JSON.stringify(x).replace(/"/g, '&quot;')}, '${cls.name}', '${cls.section}')" style="background: none; border: none; color: #4f46e5; cursor: pointer; padding: 0; display: flex;" title="Edit"><ion-icon name="create-outline" style="font-size: 0.8rem;"></ion-icon></button>
                                                           <button onclick="window.App.resetSingleAssignment('${x.lid}')" style="background: none; border: none; color: #64748b; cursor: pointer; padding: 0; display: flex;" title="Reset"><ion-icon name="refresh-circle-outline" style="font-size: 0.85rem;"></ion-icon></button>
                                                           <button onclick="window.App.deleteSolvedAssignment('${x.id}', '${cls.key}')" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 0; display: flex;" title="Delete"><ion-icon name="trash-outline" style="font-size: 0.8rem;"></ion-icon></button>
                                                    </div>`;
                                                }).join('');
                                            }

                                            const groupedSub = [];
                                            s.forEach(x => {
                                                const d = x.displayQty >= 1 ? (x.teachingDays || 5) : Math.ceil((x.teachingDays || 5) / 2);
                                                const key = `${x.subject}|${d}`;
                                                let group = groupedSub.find(g => g.key === key);
                                                if (!group) {
                                                    group = { key, subject: x.subject, days: d, teachers: [] };
                                                    groupedSub.push(group);
                                                }
                                                if (!group.teachers.includes(x.teacherName)) {
                                                    group.teachers.push(x.teacherName);
                                                }
                                            });
                                            return groupedSub.map(g => `
                                                            <div style="padding-bottom: 2px; border-bottom: ${groupedSub.length > 1 && groupedSub.indexOf(g) < groupedSub.length - 1 ? '1px dashed #fbcfe8' : 'none'};">
                                                                <div style="font-weight: 800; color: #9d174d;">${g.teachers.join(' ')}</div>
                                                                <div style="color: #be185d; display: flex; align-items: center; justify-content: space-between;">
                                                                    <span>${subjectAbbreviations[g.subject] || g.subject} (${g.days}d)</span>
                                                                    ${s.some(x => x.combineWith) ? `<span style="font-size: 0.55rem; background: #be185d; color: #fff; padding: 1px 3px; border-radius: 3px; margin-left: 4px; font-weight: 800;">COMBINED</span>` : ''}
                                                                </div>
                                                            </div>`).join('');
                                        })()}
                                                </div>
                                            </td>`;
                                }
                                return `<td class="${isClassTTEditing ? 'classtt-drop-zone' : ''}" data-classkey="${cls.key}" data-pnum="${pIdx + 1}" style="border-right: 1px solid #e2e8f0;"></td>`;
                            }).join('')}
                                                </tr>`;
                        }).join('');
                    })()}
                                    </tbody>
                                </table>
                            </div>
                            <!-- Interactive Edit Toggle -->
                            <div style="display: flex; justify-content: center; margin-top: 1.5rem;">
                                <button id="toggle-classtt-edit" class="btn" style="background: ${isClassTTEditing ? '#059669' : '#4f46e5'}; color: white; padding: 12px 30px; border-radius: 50px; font-weight: 800; display: flex; align-items: center; gap: 10px; box-shadow: 0 4px 15px ${isClassTTEditing ? 'rgba(5, 150, 105, 0.4)' : 'rgba(79, 70, 229, 0.4)'}; transition: all 0.3s;">
                                    <ion-icon name="${isClassTTEditing ? 'checkbox' : 'create-outline'}" style="font-size: 1.5rem;"></ion-icon>
                                    ${isClassTTEditing ? 'DONE EDITING' : 'EDIT TIMETABLE (DRAG & DROP)'}
                                </button>
                            </div>
                            <style>
                                .classtt-drop-zone.drag-over { background: #fee2e2 !important; outline: 2px dashed #be185d; z-index: 10; }
                                .classtt-draggable-item.dragging { opacity: 0.5; }
                            </style>
                        </div>
                    ` : ''}
                </div>
            `;

            // Tab Switching Listeners
            container.querySelector('#tab-teachers')?.addEventListener('click', () => renderTeacherStaffManagement('teachers'));
            container.querySelector('#tab-workload')?.addEventListener('click', () => renderTeacherStaffManagement('workload'));
            container.querySelector('#tab-class-tt')?.addEventListener('click', () => renderTeacherStaffManagement('class-tt'));

            if (activeTab === 'teachers') {
                container.querySelector('#save-new-teacher-hub-btn')?.addEventListener('click', () => {
                    const nameInput = container.querySelector('#add-teacher-name');
                    const desigInput = container.querySelector('#add-teacher-desig');
                    const inchargeSelect = container.querySelector('#add-teacher-incharge');
                    const avoidCheck = container.querySelector('#add-teacher-avoid');
                    const name = nameInput.value.trim();
                    const designation = desigInput.value.trim();
                    const inchargeOfClass = inchargeSelect.value;
                    const avoidExtra = avoidCheck?.checked || false;
                    if (!name) return alert('Enter name');
                    const current = window.Store.getTeachers();
                    window.Store.saveTeachers([...current, { id: Date.now(), name, designation, inchargeOfClass, avoidExtra, loadAssignments: [] }]);
                    renderTeacherStaffManagement('teachers');
                });

                container.querySelector('#assign-period-btn')?.addEventListener('click', () => renderTeacherStaffManagement('workload'));
            }
            else if (activeTab === 'workload') {
                const countClassSel = container.querySelector('#global-load-class-count');
                const countSubjectSel = container.querySelector('#global-load-subject-count');
                const classContainer = container.querySelector('#class-selectors-container');
                const detailsContainer = container.querySelector('#assignment-details-container');

                const slotSel = container.querySelector('#global-load-slot-fixed');
                const daysSel = container.querySelector('#global-load-days');

                const renderClassSelectors = (count) => {
                    classContainer.innerHTML = '';
                    const options = sortedClasses.flatMap(c => (c.sections || '').split(',').map(s => {
                        const k = `${c.name}|${s.trim()}`;
                        return `<option value="${k}">${c.name} ${s.trim()}</option>`;
                    })).join('');

                    for (let i = 0; i < count; i++) {
                        const div = document.createElement('div');
                        div.className = 'form-group';
                        div.style.flex = '1';
                        div.innerHTML = `
                            <label style="font-weight: 950; color: #000; font-size: 0.9rem; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">Class ${i + 1}</label>
                            <select class="form-control dynamic-class-select" style="height: 52px; border-radius: 10px; font-weight: 700; color: #000; font-size: 1rem; border: 3px solid #000; width: 100%;">
                                <option value="">Choose Class</option>
                                ${options}
                            </select>
                        `;
                        classContainer.appendChild(div);
                        div.querySelector('select').addEventListener('change', syncAllSubjects);
                    }
                };

                const renderSubjectRows = (count) => {
                    detailsContainer.innerHTML = '';
                    const teachers = window.Store.getTeachers(); // Get teachers once

                    // Get currently selected classes names for labels
                    const classSelects = Array.from(classContainer.querySelectorAll('.dynamic-class-select'));
                    const selectedClassOptions = classSelects.map((s, idx) => ({
                        val: s.value,
                        label: s.options[s.selectedIndex]?.text || `Class ${idx + 1}`,
                        idx: idx
                    })).filter(o => o.val);

                    for (let i = 0; i < count; i++) {
                        const row = document.createElement('div');
                        row.dataset.rowIdx = i;
                        row.style.cssText = `display: flex; gap: 15px; align-items: flex-start; flex-wrap: wrap; background: #f1f5f9; padding: 15px; border-radius: 12px; border: 1px solid #cbd5e1; margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);`;

                        // Generate Class Checkboxes if there are multiple classes
                        let classCheckboxesHTML = '';
                        if (selectedClassOptions.length > 0) {
                            classCheckboxesHTML = `
                                <div class="form-group" style="flex: 1; min-width: 180px;">
                                    <label style="font-weight: 800; color: #334155; font-size: 0.75rem; text-transform: uppercase; display: block; margin-bottom: 8px;">Participating Classes</label>
                                    <div style="display: flex; flex-direction: column; gap: 6px; background: #fff; padding: 8px; border-radius: 6px; border: 1px solid #e2e8f0;">
                                        ${selectedClassOptions.map(opt => `
                                            <label style="display: flex; align-items: center; gap: 8px; font-size: 0.85rem; cursor: pointer; color: #0f172a; font-weight: 600;">
                                                <input type="checkbox" class="row-class-check" value="${opt.val}" checked style="accent-color: #4f46e5; width: 16px; height: 16px;">
                                                ${opt.label}
                                            </label>
                                        `).join('')}
                                    </div>
                                </div>
                            `;
                        }

                        row.innerHTML = `
                            ${classCheckboxesHTML}
                            <div class="form-group" style="flex: 2; min-width: 250px;">
                                <label style="font-weight: 950; color: #000; font-size: 0.9rem; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">Teacher ${count > 1 ? i + 1 : ''}</label>
                                <select class="form-control dyn-teacher" style="height: 52px; font-weight: 800; font-size: 1.1rem; border-radius: 10px; color: #000; border: 3px solid #000; width: 100%;">
                                    <option value="">-- SELECT TEACHER --</option>
                                    ${teachers.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
                                </select>
                            </div>
                            <div class="form-group" style="flex: 2; min-width: 250px;">
                                <label style="font-weight: 950; color: #000; font-size: 0.9rem; text-transform: uppercase; text-align: center; display: block; margin-bottom: 6px;">Subject ${count > 1 ? i + 1 : ''}</label>
                                <select class="form-control dyn-subject" style="height: 52px; font-weight: 800; font-size: 1.1rem; border-radius: 10px; color: #000; border: 3px solid #000; width: 100%;">
                                    <option value="">-- SELECT SUBJECT --</option>
                                    <option value="">Select Subject</option>
                                </select>
                            </div>
                        `;
                        detailsContainer.appendChild(row);

                        // Intelligent Fetching: Auto-choose subject based on teacher history or profile
                        const tSel = row.querySelector('.dyn-teacher');
                        const sSel = row.querySelector('.dyn-subject');
                        tSel.addEventListener('change', () => {
                            const tid = parseInt(tSel.value);
                            if (!tid) return;
                            const tNode = teachers.find(t => t.id === tid);
                            if (!tNode) return;

                            // 1. Check if this teacher already has an assignment in THIS class (any section)
                            const firstClassSel = classContainer.querySelector('.dynamic-class-select');
                            const classKey = firstClassSel?.value;
                            if (classKey) {
                                const [cName] = classKey.split('|');
                                const existingLoad = (tNode.loadAssignments || []).find(l => (l.className || '').startsWith(cName));
                                if (existingLoad && existingLoad.subject) {
                                    sSel.value = existingLoad.subject;
                                } else if (tNode.subject) {
                                    // 2. Fallback to profile subject
                                    sSel.value = tNode.subject;
                                }
                            }
                        });
                    }
                    syncAllSubjects(); // Sync subjects for newly created rows
                };

                const syncAllSubjects = () => {
                    const firstClassSel = classContainer.querySelector('.dynamic-class-select');
                    let subOptions = '<option value="">Select Subject</option>';

                    if (firstClassSel && firstClassSel.value) {
                        const classKey = firstClassSel.value;
                        const subs = subjectsByClass[classKey] || [];
                        subOptions += subs.map(s => `<option value="${s}">${s}</option>`).join('');
                    }

                    detailsContainer.querySelectorAll('.dyn-subject').forEach(sel => {
                        const currentVal = sel.value;
                        sel.innerHTML = subOptions;
                        if (currentVal) sel.value = currentVal; // Restore if possible
                    });
                };

                // Re-render subject rows when class SELECTIONS change to update checkbox labels
                const onClassSelectionChange = () => {
                    renderSubjectRows(parseInt(countSubjectSel.value));
                    syncAllSubjects();
                };

                // Helper to attach listeners to dynamic class selects
                const attachClassListeners = () => {
                    classContainer.querySelectorAll('.dynamic-class-select').forEach(sel => {
                        sel.removeEventListener('change', onClassSelectionChange); // Avoid dupes if any
                        sel.addEventListener('change', onClassSelectionChange);
                    });
                };

                countClassSel?.addEventListener('change', () => {
                    renderClassSelectors(parseInt(countClassSel.value));
                    attachClassListeners();
                    onClassSelectionChange();
                });

                countSubjectSel?.addEventListener('change', () => renderSubjectRows(parseInt(countSubjectSel.value)));

                // Init
                renderClassSelectors(1);
                attachClassListeners();
                renderSubjectRows(1);

                container.querySelector('#add-global-load-btn')?.addEventListener('click', () => {
                    const classSelects = Array.from(classContainer.querySelectorAll('.dynamic-class-select'));
                    const selectedClasses = classSelects.map(s => s.value).filter(v => v);

                    if (selectedClasses.length !== classSelects.length) return alert('Please select all classes');
                    if (new Set(selectedClasses).size !== selectedClasses.length) return alert('Please select different classes');

                    const subjectRows = Array.from(detailsContainer.children);
                    // Validate all rows
                    for (let r of subjectRows) {
                        if (!r.querySelector('.dyn-teacher').value || !r.querySelector('.dyn-subject').value) {
                            return alert('Please fill in Assignment Details for all subjects');
                        }
                    }

                    const days = daysSel.value;
                    const slot = slotSel.value;
                    const qty = parseFloat(container.querySelector('#global-load-qty').value);
                    if (isNaN(qty)) return alert('Qty invalid');

                    const groupTag = (selectedClasses.length > 1 || subjectRows.length > 1) ? `joint_${Date.now()}` : null;
                    const currentAllTeachers = window.Store.getTeachers();
                    let updatedAll = [...currentAllTeachers];

                    // Save teacher IDs to persist selection for next entry
                    // Process each Subject Row (e.g. Bio, Comp)
                    subjectRows.forEach(row => {
                        const tid = parseInt(row.querySelector('.dyn-teacher').value);
                        const sub = row.querySelector('.dyn-subject').value;

                        // Get checked classes for THIS row specifically
                        const checkedInputs = Array.from(row.querySelectorAll('.row-class-check:checked'));
                        let targetClasses = selectedClasses; // Default to all if no checkboxes (e.g. 1 class case)

                        if (checkedInputs.length > 0) {
                            targetClasses = checkedInputs.map(i => i.value);
                        } else if (selectedClasses.length > 1) {
                            // If user unchecked ALL for a row, skip this row? Or strict validation?
                            // Let's assume skip.
                            return;
                        }

                        updatedAll = updatedAll.map(t => {
                            if (t.id === tid) {
                                const loads = [...(t.loadAssignments || [])];
                                // Process each TARGET Class for this subject
                                targetClasses.forEach(cKey => {
                                    // Combine With needs to reflect GLOBAL group structure to ensure locking?
                                    // Actually, just having the same groupTag is enough to lock them in the solver.
                                    // But for display "Combined With", we might want to list other classes in this group.
                                    // Let's just list all other selectedClasses in the global group to be safe, or just targetClasses?
                                    // User scenario: "10 Ali" (Bio) is linked to "10 Ali + 10 Hussain" (Comp).
                                    // They share groupTag.

                                    const others = selectedClasses.filter(k => k !== cKey);
                                    let combineWith = others.length > 0 ? others.join(',') : '';

                                    loads.push({
                                        lid: 'lid_' + Math.random().toString(36).substr(2, 9),
                                        className: cKey,
                                        subject: sub,
                                        count: qty,
                                        teachingDays: days,
                                        periodSlot: slot || null,
                                        groupTag: groupTag,
                                        combineWith: combineWith
                                    });
                                });
                                return { ...t, loadAssignments: loads };
                            }
                            return t;
                        });
                    });

                    window.Store.saveTeachers(updatedAll);

                    // Sync to Global Timetable if Locked Slot
                    if (slot) {
                        const globalTimetable = window.Store.getTimetable();
                        const pNode = (window.Store.getSettings().periods || []).find(pn => String(pn.periodNumber) === String(slot));
                        const pName = pNode ? pNode.name : `Period ${slot}`;

                        // We need to add detailed entries for EVERY class involved in EVERY subject row
                        subjectRows.forEach(row => {
                            const tid = parseInt(row.querySelector('.dyn-teacher').value);
                            const sub = row.querySelector('.dyn-subject').value;
                            const teacherNode = updatedAll.find(t => t.id === tid);

                            // Re-calculate target classes for this row
                            const checkedInputs = Array.from(row.querySelectorAll('.row-class-check:checked'));
                            let targetClasses = selectedClasses;
                            if (checkedInputs.length > 0) targetClasses = checkedInputs.map(i => i.value);
                            else if (selectedClasses.length > 1) return; // Skip if explicitly unchecked all

                            targetClasses.forEach(cKey => {
                                const [cName, cSec] = cKey.split('|');
                                ['Regular', 'Friday'].forEach(dtype => {
                                    // Remove existing entries for this slot/class/day to prevent duplicates/clashes?
                                    // ideally yes, but let's just push. Solver usually clears before regen, but this is "Manual Fixed"
                                    // logic. Actually, getSolvedFullTimetable RE-BUILDS from teacher loads.
                                    // So simply saving to 'timetable' store might be redundant IF getSolvedFullTimetable is fully dynamic?
                                    // WAIT. getSolvedFullTimetable derives EVERYTHING from teacher.loadAssignments.
                                    // The 'timetable' store is often just for *manual* overrides or cached results.
                                    // If the user says it's not showing, it means getSolvedFullTimetable isn't picking them up or the View isn't rendering them.
                                    // Let's ensure we push compatiable objects to globalTimetable just in case the view relies on it
                                    // OR (More likely) the 'lid' needs to match for them to be seen as the same?

                                    globalTimetable.push({
                                        id: Date.now() + Math.random(),
                                        lid: 'lid_' + Math.random().toString(36).substr(2, 9),
                                        className: cName,
                                        section: cSec,
                                        periodNumber: slot,
                                        name: pName,
                                        dayType: dtype,
                                        isLocked: true,
                                        teacherName: teacherNode.name,
                                        subjectName: sub,
                                        teachingDays: days,
                                        groupTag: groupTag,
                                        combineWith: targetClasses.filter(k => k !== cKey).join(',') // Metadata
                                    });
                                });
                            });
                        });
                        window.Store.saveTimetable(globalTimetable);
                    }

                    renderTeacherStaffManagement('workload');
                });
                container.querySelector('#clear-all-workload')?.addEventListener('click', clearAllData);
            } else if (activeTab === 'class-tt') {
                container.querySelector('#clear-all-timetable')?.addEventListener('click', clearAllData);
                container.querySelector('#toggle-classtt-edit')?.addEventListener('click', () => {
                    isClassTTEditing = !isClassTTEditing;
                    renderTeacherStaffManagement('class-tt');
                });

                if (isClassTTEditing) {
                    // DnD Listeners for Class-Wise TT
                    container.querySelectorAll('.classtt-draggable-item').forEach(item => {
                        item.addEventListener('dragstart', (e) => {
                            draggedItem = item;
                            item.classList.add('dragging');
                            e.dataTransfer.effectAllowed = 'move';
                        });

                        item.addEventListener('dragend', () => {
                            item.classList.remove('dragging');
                            draggedItem = null;
                            container.querySelectorAll('.classtt-drop-zone').forEach(z => z.classList.remove('drag-over'));
                        });
                    });

                    container.querySelectorAll('.classtt-drop-zone').forEach(zone => {
                        zone.addEventListener('dragover', (e) => {
                            if (!draggedItem) return;
                            // Only allow dropping in the SAME class's row
                            if (draggedItem.dataset.classkey !== zone.dataset.classkey) return;

                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            zone.classList.add('drag-over');
                        });

                        zone.addEventListener('dragleave', () => {
                            zone.classList.remove('drag-over');
                        });

                        zone.addEventListener('drop', (e) => {
                            e.preventDefault();
                            zone.classList.remove('drag-over');
                            if (!draggedItem) return;

                            const classKey = draggedItem.dataset.classkey;
                            if (classKey !== zone.dataset.classkey) return;

                            const lid = draggedItem.dataset.lid;
                            const targetPNum = parseInt(zone.dataset.pnum);

                            const allTimetable = window.Store.getTimetable();
                            const teachers = window.Store.getTeachers();

                            // 1. Update Teacher Store
                            let entry = null;
                            const uTeachers = teachers.map(t => {
                                const loads = (t.loadAssignments || []);
                                const lIdx = loads.findIndex(l => l.lid === lid);
                                if (lIdx !== -1) {
                                    loads[lIdx].periodSlot = targetPNum;
                                    // Capture entry info to update/create in timetable
                                    entry = {
                                        teacherName: t.name,
                                        className: (loads[lIdx].className || '').split('|')[0],
                                        section: (loads[lIdx].className || '').split('|')[1],
                                        subjectName: loads[lIdx].subject,
                                        teachingDays: loads[lIdx].teachingDays,
                                        count: loads[lIdx].count,
                                        combineWith: loads[lIdx].combineWith
                                    };
                                    return { ...t, loadAssignments: loads };
                                }
                                return t;
                            });
                            window.Store.saveTeachers(uTeachers);

                            if (!entry) return;

                            // 2. Update/Create entry in allTimetable
                            const tIdx = allTimetable.findIndex(x => x.lid === lid);
                            if (tIdx !== -1) {
                                allTimetable[tIdx].periodNumber = targetPNum;
                                allTimetable[tIdx].isLocked = true;
                            } else {
                                allTimetable.push({
                                    id: Date.now(),
                                    lid: lid,
                                    ...entry,
                                    periodNumber: targetPNum,
                                    dayType: 'Both',
                                    isLocked: true
                                });
                            }
                            window.Store.saveTimetable(allTimetable);

                            renderTeacherStaffManagement('class-tt');
                        });
                    });
                }
            }

            function clearAllData() {
                if (confirm('Are you sure you want to delete ALL assignments and clear the entire timetable? This cannot be undone.')) {
                    // 1. Clear Global Timetable
                    window.Store.saveTimetable([]);

                    // 2. Clear all teacher loads
                    const allT = window.Store.getTeachers();
                    const clearedT = allT.map(t => ({ ...t, loadAssignments: [] }));
                    window.Store.saveTeachers(clearedT);

                    alert('All data has been cleared.');
                    renderTeacherStaffManagement(activeTab);
                }
            }

            // Global Actions
            window.toggleAssignmentLock = (teacherId, index, targetSlot) => {
                const teachers = window.Store.getTeachers();
                const t = teachers.find(x => x.id === teacherId);
                if (!t || !t.loadAssignments[index]) return;

                const as = t.loadAssignments[index];
                const isFlex = !as.periodSlot || isNaN(parseInt(as.periodSlot));

                if (isFlex) {
                    as.periodSlot = targetSlot;
                    // Also ensure we don't have conflicting slots if we want strictness, but here we just lock it.
                } else {
                    as.periodSlot = null; // Unlock
                }

                window.Store.saveTeachers(teachers);
                // Refresh view - detect which tab we are in
                const activeTabBtn = container.querySelector('.tab-btn.active');
                const currentTab = activeTabBtn ? activeTabBtn.id.replace('tab-', '') : 'workload';
                renderTeacherStaffManagement(currentTab);
            };

            window.removeLoadAssignment = (teacherId, index) => {
                const current = window.Store.getTeachers();
                const globalTimetable = window.Store.getTimetable();
                let teacherName = '';
                let assignmentToRemove = null;

                const updated = current.map(t => {
                    if (t.id === teacherId) {
                        teacherName = t.name;
                        const loads = [...(t.loadAssignments || [])];
                        assignmentToRemove = loads.splice(index, 1)[0];
                        return { ...t, loadAssignments: loads };
                    }
                    return t;
                });

                if (assignmentToRemove && teacherName) {
                    // SYNC: Remove from global timetable too
                    const filteredTimetable = globalTimetable.filter(entry => {
                        // Use lid for more precise matching if available, otherwise fallback
                        if (assignmentToRemove.lid) {
                            return entry.lid !== assignmentToRemove.lid;
                        }
                        const isMatch = entry.teacherName === teacherName &&
                            entry.subjectName === assignmentToRemove.subject &&
                            `${entry.className}|${entry.section || ''}` === assignmentToRemove.className;
                        return !isMatch;
                    });
                    window.Store.saveTimetable(filteredTimetable);
                }

                window.Store.saveTeachers(updated);
                renderTeacherStaffManagement('workload');
            };

            window.deleteTeacherConfirm = (teacherId) => {
                if (confirm('Delete profile?')) {
                    const current = window.Store.getTeachers();
                    window.Store.saveTeachers(current.filter(t => t.id !== teacherId));
                    renderTeacherStaffManagement(activeTab);
                }
            };

            window.openStaffEditModal = (teacherId) => {
                const teachers = window.Store.getTeachers();
                const teacher = teachers.find(t => t.id === teacherId);
                if (!teacher) return;

                const settings = window.Store.getSettings();
                const allSettingsClasses = (settings.classes || []).sort((a, b) => {
                    const pA = parseFloat(a.priority) || 0;
                    const pB = parseFloat(b.priority) || 0;
                    if (pA !== pB) return pA - pB;
                    return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
                });

                const form = document.createElement('div');
                form.innerHTML = `
                <div style="display: grid; grid-template-columns: 1fr; gap: 1.5rem; padding: 10px;">
                    <div style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 1.2rem;">
                        <div class="form-group">
                            <label style="font-weight: 900; margin-bottom: 0.75rem; display: block; color: var(--primary-color); font-size: 0.95rem; text-transform: uppercase; text-align: center;">Teacher Name</label>
                            <input type="text" id="modal-staff-name" class="form-control" value="${teacher.name}" style="height: 52px; border-radius: 12px; font-weight: 700; border: 3px solid var(--primary-color); font-size: 1.1rem; padding: 0 15px; color: #000;">
                        </div>
                        <div class="form-group">
                            <label style="font-weight: 900; margin-bottom: 0.75rem; display: block; font-size: 0.95rem; text-transform: uppercase; text-align: center;">Designation</label>
                            <input type="text" id="modal-staff-desig" class="form-control" value="${teacher.designation || ''}" placeholder="e.g. SST" style="height: 52px; border-radius: 12px; font-weight: 700; border: 3px solid #000; font-size: 1.1rem; padding: 0 15px; color: #000;">
                        </div>
                    </div>
                    <div style="display: flex; gap: 1.2rem;">
                        <div class="form-group" style="flex: 1;">
                            <label style="font-weight: 900; margin-bottom: 0.75rem; display: block; font-size: 0.95rem; text-transform: uppercase; text-align: center;">Incharge of Class</label>
                            <select id="modal-staff-incharge" class="form-control" style="height: 52px; border-radius: 12px; font-weight: 800; border: 4px solid #db2777; background: #fff1f2; font-size: 1.1rem; color: #db2777;">
                                <option value="">No Incharge</option>
                                ${allSettingsClasses.flatMap(c => (c.sections || '').split(',').map(s => {
                    const k = `${c.name}|${s.trim()}`;
                    return `<option value="${k}" ${teacher.inchargeOfClass === k ? 'selected' : ''}>${c.name} ${s.trim()}</option>`;
                })).join('')}
                            </select>
                        </div>
                        <div class="form-group" style="flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding-bottom: 5px;">
                            <label style="font-size: 0.8rem; font-weight: 950; color: #000; margin-bottom: 4px; text-transform: uppercase;">Avoid Extra</label>
                            <input type="checkbox" id="modal-staff-avoid" ${teacher.avoidExtra ? 'checked' : ''} style="width: 32px; height: 32px; cursor: pointer;">
                        </div>
                    </div>
                </div>
                `;

                const footer = document.createElement('div');
                footer.style.display = 'flex';
                footer.style.gap = '1rem';
                footer.style.width = '100%';
                footer.innerHTML = `
                <button class="btn btn-secondary" style="flex: 1; height: 50px; font-weight: 800; border-radius: 10px;" onclick="window.App.closeModal()">Cancel</button>
                    <button id="modal-update-staff" class="btn btn-primary" style="flex: 1; height: 50px; font-weight: 950; border-radius: 10px; background: #4f46e5; font-size: 1rem;">UPDATE TEACHER INFO</button>
            `;

                window.App.openModal('Edit Teacher Profile', form, footer);

                document.getElementById('modal-update-staff')?.addEventListener('click', () => {
                    const name = document.getElementById('modal-staff-name').value.trim();
                    if (!name) { alert('Name is required'); return; }

                    const updatedTeachers = teachers.map(t => t.id === teacherId ? {
                        ...t,
                        name,
                        designation: document.getElementById('modal-staff-desig').value.trim(),
                        inchargeOfClass: document.getElementById('modal-staff-incharge').value,
                        avoidExtra: document.getElementById('modal-staff-avoid').checked
                    } : t);

                    window.Store.saveTeachers(updatedTeachers);
                    window.App.closeModal();
                });
            }

            setupTabListeners();
            restoreScrolls();
        }

        function getSolvedFullTimetable() {
            const settings = window.Store.getSettings();
            const teachers = window.Store.getTeachers();
            const sortedClasses = (settings.classes || []).sort((a, b) => {
                const pA = parseFloat(a.priority) || 0;
                const pB = parseFloat(b.priority) || 0;
                if (pA !== pB) return pA - pB;
                return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
            });

            const classList = sortedClasses.flatMap(c => {
                const sections = (c.sections || '').split(',').map(s => s.trim()).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                return sections.map(s => ({ name: c.name, section: s, key: `${c.name}|${s}` }));
            });

            const solvedResults = {}; // classKey -> [slots]
            classList.forEach(cls => { solvedResults[cls.key] = Array.from({ length: 9 }, () => []); });

            // Global Teacher Occupancy Tracking: teacherName -> periodIdx -> totalDaysUsed
            const teacherOccupancy = {};
            teachers.forEach(t => { teacherOccupancy[t.name] = Array.from({ length: 9 }, () => 0); });

            // Calculate total workload for each teacher for heuristic sorting
            const teacherWorkloads = {};
            teachers.forEach(t => {
                let total = 0;
                (t.loadAssignments || []).forEach(a => total += (parseFloat(a.count) * (parseInt(a.teachingDays) || 5)));
                teacherWorkloads[t.name] = total;
            });

            // Mapping for balanced search order (each class starts at a different period)
            const classSearchOffsets = {};
            classList.forEach((cls, idx) => { classSearchOffsets[cls.key] = idx % 9; });

            // Collect all assignments
            const rawAssigns = [];
            classList.forEach(cls => {
                teachers.forEach(t => (t.loadAssignments || []).forEach(a => {
                    // Robust Normalization: Remove all whitespace, lowercase, and ensure separators align
                    const normalizeKey = (k) => (k || '').toString().toLowerCase().replace(/\s+/g, '').replace(/[|]/g, '');
                    const dbClass = normalizeKey(a.className);
                    const targetClass = normalizeKey(cls.key);

                    if (dbClass === targetClass) {
                        let rem = parseFloat(a.count);
                        while (rem > 0) {
                            const take = rem >= 1 ? 1 : rem;
                            const days = Math.ceil((parseInt(a.teachingDays) || 5) * take);
                            rawAssigns.push({
                                ...a,
                                lid: a.lid || `legacy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, // Ensure all assignments have a lid
                                teacherName: t.name,
                                displayQty: take,
                                dayCount: days,
                                classKey: cls.key, // Use the CLEAN key from classList for the solver
                                teacherWeight: teacherWorkloads[t.name] || 0,
                                isIncharge: t.inchargeOfClass === cls.key,
                                combineWith: a.combineWith || ''
                            });
                            rem -= take;
                        }
                    }
                }));
            });

            // STRICT BUNDLING: Pair up partial assignments for the same teacher
            const allClassAssigns = [];
            const teacherGroups = {};
            const bundledIds = new Set();

            // Group by teacher
            rawAssigns.forEach((p, idx) => {
                p._originalIdx = idx;
                if (!teacherGroups[p.teacherName]) teacherGroups[p.teacherName] = [];
                teacherGroups[p.teacherName].push(p);
            });

            Object.values(teacherGroups).forEach(group => {
                // Filter specifically for lone split-day subjects (not combined secondary)
                // We exclude combineWith secondaries because they must follow their primary,
                // and the primary might get bundled.
                // CONSTRAINT: Only bundle subjects with <= 3 days (User: "Only 3 days can be one cell")
                const candidates = group.filter(p => p.dayCount <= 3.1 && !p.combineWith);

                // Sort by day count desc
                candidates.sort((a, b) => b.dayCount - a.dayCount);

                const used = new Set();

                for (let i = 0; i < candidates.length; i++) {
                    if (used.has(i)) continue;
                    const primary = candidates[i];

                    let bestPairIdx = -1;

                    // Priority 1: Find partner in SAME CLASS (to make full week for student)
                    for (let j = i + 1; j < candidates.length; j++) {
                        if (used.has(j)) continue;
                        const partner = candidates[j];
                        if (primary.classKey === partner.classKey) {
                            if (primary.dayCount + partner.dayCount <= 6.15) {
                                bestPairIdx = j;
                                break; // Found perfect same-class match
                            }
                        }
                    }

                    // Priority 2: If no same-class match, find ANY partner (to save teacher slot)
                    if (bestPairIdx === -1) {
                        for (let j = i + 1; j < candidates.length; j++) {
                            if (used.has(j)) continue;
                            const partner = candidates[j];
                            if (primary.dayCount + partner.dayCount <= 6.15) {
                                bestPairIdx = j;
                                break; // Greedy first fit
                            }
                        }
                    }

                    if (bestPairIdx !== -1) {
                        const partner = candidates[bestPairIdx];
                        // Create BUNDLE
                        const bundle = {
                            ...primary, // Copy props from primary
                            isBundle: true,
                            subs: [primary, partner],
                            dayCount: primary.dayCount + partner.dayCount, // Sum
                            displayQty: Math.max(primary.displayQty, partner.displayQty), // Simplified
                            // Combine keys for uniqueness if needed, or just use generic
                        };
                        allClassAssigns.push(bundle);
                        bundledIds.add(primary._originalIdx);
                        bundledIds.add(partner._originalIdx);
                        used.add(i);
                        used.add(bestPairIdx);
                    }
                }
            });

            // Add remaining unbundled assignments
            rawAssigns.forEach(p => {
                if (!bundledIds.has(p._originalIdx)) {
                    allClassAssigns.push(p);
                }
            });

            // Sort Priority:
            // 1. Incharge assignments (mandatory priority)
            // 2. Teacher Name (Grouping for Packing)
            // 3. Day Count (Descending - Anchor longer subjects first)
            allClassAssigns.sort((a, b) => {
                if (a.isIncharge && !b.isIncharge) return -1;
                if (!a.isIncharge && b.isIncharge) return 1;

                // Group by Teacher
                if (a.teacherName !== b.teacherName) {
                    return a.teacherName.localeCompare(b.teacherName);
                }

                // Within same teacher, place longer subjects FIRST (Requirement 5 isolation)
                return (b.dayCount || 0) - (a.dayCount || 0);
            });

            const lastPlacedSlotByLid = {}; // lid -> lastPeriodIdx

            function checkTeacherConflict(p, periodIdx) {
                const occ = teacherOccupancy[p.teacherName][periodIdx];

                // Case: oc is still 0 (initial state)
                if (typeof occ === 'number') {
                    return p.dayCount > 6.15;
                }

                // If it's a combined session (Paired Class)
                // We check if the teacher is already teaching a subject with matching 'combineWith' or 'groupTag'
                if (p.combineWith || p.groupTag) {
                    const subjects = occ.subjects || {};
                    for (const subName in subjects) {
                        const subEntries = subjects[subName];
                        // Check if any entry matches our pair criteria
                        const match = subEntries.find(e =>
                            (p.groupTag && e.groupTag === p.groupTag) ||
                            (p.combineWith && e.combineWith === p.combineWith) ||
                            (p.combineWith && e.classKey === p.combineWith) || // Reciprocal check: My target is existing class
                            (e.combineWith && e.combineWith === p.classKey) || // Reciprocal check: Existing target is my class
                            (p.subject === subName && p.combineWith) // Fallback: Same subject name and is combined
                        );

                        if (match) {
                            // It's a paired class/subject! Treat as parallel (MAX days, not SUM).
                            // We assume the teacher can handle both (e.g. combined class in one room).
                            // Check if the NEW max days exceeds limit
                            // Note: We need to know the 'current max' of this paired group.
                            // Simplified: If matched, we don't add full dayCount to usage.
                            // We only add the *difference* if new is longer.
                            const existingMax = Math.max(...subEntries.map(item => item.dayCount || 0), 0);
                            if (Math.max(existingMax, p.dayCount) > 6.15) return true;
                            return false;
                        }
                    }
                }

                // Split-Day or different subject: sum must be <= 6
                if ((occ.usage || 0) + p.dayCount > 6.15) return true;

                // --- NEW RULES ---
                const tSched = teacherOccupancy[p.teacherName]; // Array of 9 slots
                const isBusy = (idx) => {
                    if (idx < 0 || idx > 8) return false;
                    const o = tSched[idx];
                    return (typeof o === 'object' ? (o.usage || 0) > 0 : (o || 0) > 0) || idx === periodIdx; // Count self as busy
                };

                // 1. NO LAST 3 CONSECUTIVE: Block taking 7, 8, AND 9 (Indices 6, 7, 8)
                if (periodIdx >= 6) {
                    if (isBusy(6) && isBusy(7) && isBusy(8)) return true;
                }

                // 2. MAX 3 CONSECUTIVE: Block 4 in a row
                // Check if adding this period creates a run of 4
                // We test the range [periodIdx-3] to [periodIdx+3]
                let streak = 0;
                for (let k = Math.max(0, periodIdx - 3); k <= Math.min(8, periodIdx + 3); k++) {
                    if (isBusy(k)) {
                        streak++;
                        if (streak > 3) return true; // Constraint 6: Should not be more than 3 consecutive
                    } else {
                        streak = 0;
                    }
                }
                return false;
            }

            const recordTeacherUsage = (p, periodIdx) => {
                if (!teacherOccupancy[p.teacherName]) return; // Safety

                let occ = teacherOccupancy[p.teacherName][periodIdx];
                // Ensure object structure
                if (typeof occ !== 'object' || occ === null) {
                    teacherOccupancy[p.teacherName][periodIdx] = { usage: 0, subjects: {} };
                    occ = teacherOccupancy[p.teacherName][periodIdx];
                }

                if (!occ.subjects[p.subject]) occ.subjects[p.subject] = [];

                // Track Usage properly considering Bundles/Groups
                // If this groupTag is ALREADY in this slot, don't double count usage?
                // Or max it?
                // Simple logic: If groupTag exists, usage is max(existing, new).
                // If not, usage += new.

                let addedUsage = 0;
                if (p.groupTag) {
                    let maxExistingGroupUsage = 0;
                    let foundGroup = false;

                    for (const sKey in occ.subjects) {
                        occ.subjects[sKey].forEach(e => {
                            if (e.groupTag === p.groupTag) {
                                foundGroup = true;
                                if ((e.dayCount || 0) > maxExistingGroupUsage) maxExistingGroupUsage = (e.dayCount || 0);
                            }
                        });
                    }

                    if (foundGroup) {
                        addedUsage = Math.max(0, (p.dayCount || 5) - maxExistingGroupUsage);
                    } else {
                        addedUsage = (p.dayCount || 5);
                    }
                } else {
                    addedUsage = (p.dayCount || 5);
                }

                occ.usage += addedUsage;
                occ.subjects[p.subject].push({
                    classKey: p.classKey,
                    dayCount: p.dayCount,
                    combineWith: p.combineWith,
                    groupTag: p.groupTag
                });
            };

            // --- HELPERS (Moved up for global access) ---

            // Helper to record placement (updates solvedResults and teacherOccupancy)
            const doPlaceGlobal = (p, periodI) => {
                if (p.isBundle) {
                    p.subs.forEach(sub => {
                        solvedResults[sub.classKey][periodI].push(sub);
                        recordTeacherUsage(sub, periodI);
                    });
                } else {
                    solvedResults[p.classKey][periodI].push(p);
                    recordTeacherUsage(p, periodI);
                    lastPlacedSlotByLid[p.lid] = periodI;
                }
            };

            // Helper to check CLASS availability (Global)
            const checkClassFreeGlobal = (p, periodI) => {
                const existing = (p.isBundle) ? [] : solvedResults[p.classKey][periodI];

                const checkFitting = (newItem, existingItems) => {
                    // RULES:
                    // 1. If slot is empty, allowing fitting (subject to max load 6.15)
                    if (existingItems.length === 0) return true;

                    // 2. If GroupTag (or CombineWith) matches, allow merging regardless of days (Simultaneous)
                    if (newItem.groupTag && existingItems.some(x => x.groupTag === newItem.groupTag)) return true;
                    if (newItem.combineWith && existingItems.some(x => x.combineWith === newItem.combineWith)) return true;

                    // 3. 5-Day Subject Isolation (Requirement 5)
                    // If existing has a ~5d subject (>=4), it is FULL.
                    if (existingItems.some(x => (x.dayCount || 5) >= 4)) return false;
                    // If new item is ~5d, it cannot enter a non-empty slot (unless paired)
                    if ((newItem.dayCount || 5) >= 4) return false;

                    // 4. Shared Slot (3d + 3d) (Requirement 4)
                    // Both are small (<4). Check if sum allows it.
                    // We assume max capacity is approx 6.15 days (e.g. 3 + 3 = 6).
                    const currentSum = existingItems.reduce((s, x) => s + (x.dayCount || 5), 0);
                    if (currentSum + (newItem.dayCount || 5) > 6.15) return false;

                    return true;
                };

                if (p.isBundle) {
                    return p.subs.every(sub => {
                        const existing = solvedResults[sub.classKey][periodI];
                        return checkFitting(sub, existing);
                    });
                } else {
                    return checkFitting(p, existing);
                }
            };

            // --- PASS 1: Fixed Slots (With Conflict Check) ---
            const flexibleAssigns = [];

            allClassAssigns.forEach(p => {
                const fixedSlot = parseInt(p.periodSlot);
                if (fixedSlot >= 1 && fixedSlot <= 9) {
                    const pIdx = fixedSlot - 1;

                    // DECOMPOSE Bundle check for Fixed Slots (Rare but possible)
                    // If any part of bundle conflicts, fail the whole bundle

                    // Allow placement if Class Free AND (Teacher Free OR Shared Group)
                    // checkClassFreeGlobal checks class. We need to check Teacher too!
                    const teacherBusy = checkTeacherConflict(p, pIdx);

                    if (checkClassFreeGlobal(p, pIdx) && !teacherBusy) {
                        doPlaceGlobal(p, pIdx);
                    } else {
                        // Conflict! Demote to Flexible
                        console.warn("Fixed Slot Conflict ignored for:", p.teacherName, p.classKey, "Slot:", fixedSlot);
                        // Clear the fixed slot preference so it doesn't confuse Pass 2 logic?
                        // No, just treat as flexible.
                        flexibleAssigns.push(p);
                    }
                } else {
                    flexibleAssigns.push(p);
                }
            });

            // Pass 2: Handle FLEXIBLE slots
            flexibleAssigns.forEach(p => {
                let placed = false;

                // Helper to check CLASS availability for a bundle or single (Contextual)
                const checkClassFree = (periodI) => checkClassFreeGlobal(p, periodI);

                // Helper to record placement
                const doPlace = (periodI) => {
                    if (p.isBundle) {
                        p.subs.forEach(sub => {
                            solvedResults[sub.classKey][periodI].push(sub);
                            recordTeacherUsage(sub, periodI);
                        });
                    } else {
                        solvedResults[p.classKey][periodI].push(p);
                        recordTeacherUsage(p, periodI);
                        lastPlacedSlotByLid[p.lid] = periodI;
                    }
                };

                // Sub-pass 2.0: Incharge Priority (Requirement 1 & 2: First period must be incharge, up to P3)
                if (p.isIncharge && !placed) {
                    // Try Period 1, 2, 3 in strict order
                    for (let slot = 0; slot < 3; slot++) {
                        if (checkClassFree(slot) && !checkTeacherConflict(p, slot)) {
                            doPlace(slot);
                            placed = true;
                            break;
                        }
                    }
                }

                // Sub-pass 2.0b: Consecutive Twins Priority (Requirement 3: Qty 2.0 should be consecutive)
                // Only if NOT paired/grouped (paired subjects adhere to their group leader)
                if (!placed && lastPlacedSlotByLid[p.lid] !== undefined && !p.groupTag) {
                    const prevIdx = lastPlacedSlotByLid[p.lid];
                    // Try nice consecutive slots: Next Match OR Previous Match
                    const candidatesLines = [prevIdx + 1, prevIdx - 1];

                    for (const targetIdx of candidatesLines) {
                        if (targetIdx >= 0 && targetIdx < 9) {
                            if (checkClassFree(targetIdx) && !checkTeacherConflict(p, targetIdx)) {
                                doPlace(targetIdx);
                                placed = true;
                                break;
                            }
                        }
                    }
                }

                // Sub-pass 2.1: Group Tag consistency (Paired Subjects / Electives)
                let groupTagConflictFound = false;

                if (p.groupTag && !p.isBundle) {
                    // strict synchronization: scan if peer is already placed
                    let foundPeriod = -1;
                    for (const cKey in solvedResults) {
                        const sched = solvedResults[cKey];
                        for (let slot = 0; slot < 9; slot++) {
                            if (sched[slot].some(item => item.groupTag === p.groupTag)) {
                                foundPeriod = slot;
                                break;
                            }
                        }
                        if (foundPeriod !== -1) break;
                    }

                    if (foundPeriod !== -1) {
                        // Peer is placed. We MUST join or fail.
                        if (!checkTeacherConflict(p, foundPeriod) && checkClassFree(foundPeriod)) {
                            doPlace(foundPeriod);
                            placed = true;
                        } else {
                            // Slot blocked (teacher conflict or class full).
                            // We cannot place this paired subject correctly. Mark conflict.
                            groupTagConflictFound = true;
                        }
                    }
                }

                if (groupTagConflictFound) {
                    // Skip random placement. Leave unassigned to alert user.
                }
                else if (!placed && !groupTagConflictFound) {

                    // Sub-pass 2.2a: Partial Slot Fill (Requirement 4: 3d + 3d packing)
                    // If I am a small subject (<4d), look for slots that are ALREADY partially filled
                    if (!placed && (p.dayCount || 5) < 4) {
                        const offset = classSearchOffsets[p.classKey] || 0;
                        for (let step = 0; step < 9; step++) {
                            const i = (offset + step) % 9;
                            const existingItems = solvedResults[p.classKey][i];

                            // Target: Slot has items, but checkClassFree says we fit (implies valid 3d+3d mix)
                            if (existingItems.length > 0) {
                                if (checkClassFree(i) && !checkTeacherConflict(p, i)) {
                                    doPlace(i);
                                    placed = true;
                                    break;
                                }
                            }
                        }
                    }

                    // Sub-pass 2.2b: Empty Primary (Standard Fill)
                    // Find best empty slot using Density Avoidance (Min Streak)
                    if (!placed) {
                        let bestIdx = -1;
                        let minStreak = 100;
                        const offset = classSearchOffsets[p.classKey] || 0;

                        for (let step = 0; step < 9; step++) {
                            const i = (offset + step) % 9;

                            // Prefer finding a slot that is legally free (could be empty or valid mix if we missed 2.2a)
                            if (checkClassFree(i) && !checkTeacherConflict(p, i)) {
                                // Calculate teacher streak cost to minimize consecutive blocks
                                const tSched = teacherOccupancy[p.teacherName];
                                const testBusy = (idx) => {
                                    if (idx === i) return true;
                                    if (idx < 0 || idx > 8) return false;
                                    const o = tSched[idx];
                                    return (typeof o === 'object' ? (o.usage || 0) > 0 : (o || 0) > 0) || idx === i;
                                };
                                let currentMaxStreak = 0;
                                let streak = 0;
                                for (let k = 0; k < 9; k++) {
                                    if (testBusy(k)) { streak++; if (streak > currentMaxStreak) currentMaxStreak = streak; }
                                    else { streak = 0; }
                                }

                                // Heuristic: Minimizing max streak is good. 
                                // Also prefer lower period indices if streaks are equal? Or spread out?
                                if (currentMaxStreak < minStreak) {
                                    minStreak = currentMaxStreak;
                                    bestIdx = i;
                                }
                            }
                        }
                        if (bestIdx !== -1) {
                            doPlace(bestIdx);
                            placed = true;
                        }
                    }

                    // Sub-pass 2.3: Second Best (Teacher Free, Class space available)
                    if (!placed) {
                        let bestIdx = -1;
                        let minStreak = 100;
                        const offset = classSearchOffsets[p.classKey] || 0;

                        for (let step = 0; step < 9; step++) {
                            const i = (offset + step) % 9;
                            if (!checkTeacherConflict(p, i)) {
                                if (checkClassFree(i)) {
                                    // Calculate streak
                                    const tSched = teacherOccupancy[p.teacherName];
                                    const testBusy = (idx) => {
                                        if (idx === i) return true;
                                        if (idx < 0 || idx > 8) return false;
                                        const o = tSched[idx];
                                        return (typeof o === 'object' ? (o.usage || 0) > 0 : (o || 0) > 0) || idx === i;
                                    };
                                    let currentMaxStreak = 0;
                                    let streak = 0;
                                    for (let k = 0; k < 9; k++) {
                                        if (testBusy(k)) { streak++; if (streak > currentMaxStreak) currentMaxStreak = streak; }
                                        else { streak = 0; }
                                    }

                                    if (currentMaxStreak < minStreak) {
                                        minStreak = currentMaxStreak;
                                        bestIdx = i;
                                    }
                                }
                            }
                        }
                        if (bestIdx !== -1) {
                            doPlace(bestIdx);
                            placed = true;
                        }
                    }

                    // Sub-pass 2.4: Smart Fallback - Prioritize Rule Compliance
                    if (!placed) {
                        let bestIdx = -1;
                        let minUsage = 999;
                        const offset = classSearchOffsets[p.classKey] || 0;

                        // Phase 1: Try to find a slot that is VALID for both Class and Teacher (No Streaks)
                        // (This effectively retries Sub-pass 2.3 but scans ALL slots instead of just offset-based break)
                        for (let step = 0; step < 9; step++) {
                            const i = (offset + step) % 9;
                            if (checkClassFree(i) && !checkTeacherConflict(p, i)) {
                                const occ = teacherOccupancy[p.teacherName][i];
                                const usage = (typeof occ === 'object') ? (occ.usage || 0) : (occ || 0);
                                if (usage < minUsage) {
                                    minUsage = usage;
                                    bestIdx = i;
                                }
                            }
                        }

                        if (bestIdx !== -1) {
                            doPlace(bestIdx);
                            placed = true;
                        }
                    }

                    // Sub-pass 2.5: Desperate Fallback - Streak Minimization
                    if (!placed) {
                        let bestIdx = -1;
                        let minStreak = 100;
                        let minUsage = 999;
                        const offset = classSearchOffsets[p.classKey] || 0;

                        for (let step = 0; step < 9; step++) {
                            const i = (offset + step) % 9;
                            if (checkClassFree(i)) {
                                // Calculate hypothetical streak if we place here
                                const tSched = teacherOccupancy[p.teacherName];
                                const testBusy = (idx) => {
                                    if (idx === i) return true;
                                    if (idx < 0 || idx > 8) return false;
                                    const o = tSched[idx];
                                    return (typeof o === 'object' ? (o.usage || 0) > 0 : (o || 0) > 0) || idx === i;
                                };

                                let currentMaxStreak = 0;
                                let streak = 0;
                                for (let k = 0; k < 9; k++) {
                                    if (testBusy(k)) { streak++; if (streak > currentMaxStreak) currentMaxStreak = streak; }
                                    else { streak = 0; }
                                }

                                const occ = teacherOccupancy[p.teacherName][i];
                                const usage = (typeof occ === 'object') ? (occ.usage || 0) : (occ || 0);

                                if (currentMaxStreak < minStreak) {
                                    minStreak = currentMaxStreak;
                                    minUsage = usage;
                                    bestIdx = i;
                                } else if (currentMaxStreak === minStreak) {
                                    if (usage < minUsage) {
                                        minUsage = usage;
                                        bestIdx = i;
                                    }
                                }
                            }
                        }

                        if (bestIdx !== -1) {
                            // We are forced to create a streak, but we picked the smallest possible one
                            doPlace(bestIdx);
                            placed = true;
                        }
                    }

                    // Sub-pass 2.6: Nuclear Option - Ignore Teacher, Respect Class
                    // (Force place even if it creates a streak or goes over 6 days slightly, but NEVER double book class)
                    if (!placed) {
                        let bestIdx = -1;
                        let minStreak = 100;
                        const offset = classSearchOffsets[p.classKey] || 0;

                        for (let step = 0; step < 9; step++) {
                            const i = (offset + step) % 9;
                            if (checkClassFree(i)) {
                                // We are forced to ignore checkTeacherConflict
                                // Just pick the one with least streak damage
                                const tSched = teacherOccupancy[p.teacherName];
                                const testBusy = (idx) => {
                                    if (idx === i) return true;
                                    if (idx < 0 || idx > 8) return false;
                                    const o = tSched[idx];
                                    return (typeof o === 'object' ? (o.usage || 0) > 0 : (o || 0) > 0) || idx === i;
                                };
                                let currentMaxStreak = 0;
                                let streak = 0;
                                for (let k = 0; k < 9; k++) {
                                    if (testBusy(k)) { streak++; if (streak > currentMaxStreak) currentMaxStreak = streak; }
                                    else { streak = 0; }
                                }

                                if (currentMaxStreak < minStreak) {
                                    minStreak = currentMaxStreak;
                                    bestIdx = i;
                                }
                            }
                        }

                        if (bestIdx !== -1) {
                            // Force place: This might cause a streak > 3 or teacher conflict, but Class is free.
                            doPlace(bestIdx);
                            placed = true;
                        }
                    }

                    // Sub-pass 2.7: Apocalypse Option (Double Book Class)
                    // This should mathematically never happen unless class has > 9 periods of work
                    if (!placed) {
                        let bestIdx = 0;
                        let minUsage = 999;
                        for (let i = 0; i < 9; i++) {
                            const occ = teacherOccupancy[p.teacherName][i];
                            const usage = (typeof occ === 'object') ? (occ.usage || 0) : (occ || 0);
                            if (usage < minUsage) {
                                minUsage = usage;
                                bestIdx = i;
                            }
                        }
                        console.warn("SOLVER CRITICAL: Forced double booking for", p.classKey, p.subject);
                        doPlace(bestIdx);
                    }
                }
            });

            return { solvedResults, classList };
        }
        window.App.Modules.getSolvedFullTimetable = getSolvedFullTimetable;

        function renderIndividualTeacherTT() {
            captureScrolls('individual-teacher-tt');
            const teachers = window.Store.getTeachers();
            const { solvedResults, classList } = getSolvedFullTimetable();

            if (teachers.length === 0) {
                container.innerHTML = `<div style="text-align: center; padding: 5rem;"><ion-icon name="alert-circle-outline" style="font-size: 4rem; color: #f59e0b;"></ion-icon><h2>No Teachers Registered</h2><button onclick="window.App.Modules.initTeachers(document.getElementById('app-view'))" class="btn btn-secondary">Go to Teacher List</button></div>`;
                return;
            }

            const settings = window.Store.getSettings();
            const subjectAbbreviations = settings.subjectAbbreviations || {};

            const teacherMasterTT = {};
            teachers.forEach(t => { teacherMasterTT[t.name] = Array.from({ length: 9 }, () => []); });

            classList.forEach(cls => {
                const slots = solvedResults[cls.key] || [];
                slots.forEach((sItems, pIdx) => {
                    sItems.forEach(item => {
                        if (teacherMasterTT[item.teacherName]) {
                            const d = item.displayQty >= 1 ? (item.teachingDays || 5) : Math.ceil((item.teachingDays || 5) / 2);
                            // Avoid exact same-class same-subject duplication in same slot
                            const exists = teacherMasterTT[item.teacherName][pIdx].some(m =>
                                m.className === cls.name && m.section === cls.section && m.subject === item.subject
                            );
                            if (!exists) {
                                teacherMasterTT[item.teacherName][pIdx].push({
                                    id: item.id,
                                    lid: item.lid, // Pass lid to draggable item
                                    className: cls.name, section: cls.section,
                                    subject: item.subject, days: d,
                                    combineWith: item.combineWith
                                });
                            }
                        }
                    });
                });
            });

            const solvedSchedule = teacherMasterTT;
            const periodNums = [1, 2, 3, 4, 5, 6, 7, 8, 9];

            container.innerHTML = `
                <div class="teacher-tt-container" style="animation: fadeIn 0.4s ease-out;">
                    ${renderTeacherCenterHeader('teacher-tt')}
                    <div style="margin-bottom: 1.5rem;">
                        <h2 style="margin: 0; font-family: var(--font-heading); color: #000; text-transform: uppercase; letter-spacing: 1px; font-weight: 800; font-size: 1.2rem;">Teacher-wise Master Schedule</h2>
                        <p style="margin: 0; color: #64748b; font-size: 0.9rem; font-weight: 600;">Alphabetical list of all staff and their period-wise class assignments (Mirrored from Class-TT)</p>
                    </div>

                    <div class="card scrollable-table-container" style="padding: 0; overflow: auto; border: 3px solid #e2e8f0; border-radius: 16px; max-height: 75vh; background: #fff; box-shadow: var(--shadow-md);">
                        <table style="width: 100%; border-collapse: separate; border-spacing: 0; min-width: 1000px;">
                            <thead>
                                <tr style="background: #f8fafc; position: sticky; top: 0; z-index: 20; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                                    <th style="padding: 1rem; text-align: left; background: #f8fafc; position: sticky; left: 0; z-index: 21; color: #000; border-bottom: 3px solid #e2e8f0; border-right: 3px solid #e2e8f0; width: 220px;">Staff Member</th>
                                    ${periodNums.map(n => `<th style="padding: 1rem; text-align: center; border-right: 1px solid #e2e8f0; border-bottom: 3px solid #e2e8f0; color: #000; background: #f8fafc; width: 110px;">P${n}</th>`).join('')}
                                </tr>
                            </thead>
                            <tbody>
                                ${teachers.sort((a, b) => (a.name || '').localeCompare(b.name || '')).map(teacher => {
                return `
                                        <tr style="border-bottom: 1px solid #e2e8f0;">
                                            <td style="padding: 0.75rem 1rem; font-weight: 900; color: #000; background: #fff; position: sticky; left: 0; z-index: 5; border-right: 2px solid #e2e8f0; position: relative;">
                                                ${teacher.name}
                                                <div style="font-size: 0.65rem; color: #4f46e5; font-weight: 800; text-transform: uppercase;">${teacher.designation || '-'}</div>
                                                <button class="reset-teacher-tt-btn" data-id="${teacher.id}" title="Reset to Original (Unlock All Slots)" 
                                                    style="position: absolute; top: 12px; right: 8px; background: none; border: none; color: #94a3b8; cursor: pointer; padding: 2px; transition: all 0.2s;"
                                                    onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#94a3b8'">
                                                    <ion-icon name="refresh-circle-outline" style="font-size: 1.3rem;"></ion-icon>
                                                </button>
                                            </td>
                                            ${periodNums.map((pNum, pIdx) => {
                    const matches = solvedSchedule[teacher.name] ? solvedSchedule[teacher.name][pIdx] : [];
                    let content = '-';
                    let style = '';
                    if (matches.length > 0) {
                        style = 'background: #f0fdf4;';
                        content = matches.map(m => `
                                            <div class="teacher-draggable-item" draggable="true" data-id="${m.id}" data-lid="${m.lid}" data-teacher="${teacher.name}" data-classkey="${m.className}|${m.section}"
                                                 style="background: white; border: 1.5px solid #059669; border-radius: 6px; padding: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); cursor: pointer;">
                                                <div style="font-weight: 900; color: #1e293b; font-size: 0.75rem; line-height: 1.1;">${m.className} ${m.section}</div>
                                                <div style="font-size: 0.6rem; color: #059669; font-weight: 800; margin-top: 2px; display: flex; align-items: center; justify-content: center; gap: 4px;">
                                                    <span>${subjectAbbreviations[m.subject] || m.subject} (${m.days}d)</span>
                                                    ${m.combineWith ? `<span style="font-size: 0.5rem; background: #059669; color: #fff; padding: 0px 3px; border-radius: 2px;">COMB</span>` : ''}
                                                </div>
                                            </div>
                                        `).join('<div style="margin: 4px 0;"></div>');
                    }
                    return `<td class="teacher-drop-zone" data-teacher="${teacher.name}" data-pnum="${pNum}" style="padding: 0.4rem; text-align: center; border-right: 1px solid #e2e8f0; vertical-align: middle; min-height: 60px; ${style}">${content}</td>`;
                }).join('')}
                                        </tr>
                                    `;
            }).join('')}
                            </tbody>
                        </table>
                    </div>
                    <style>
                        .teacher-drop-zone.drag-over { background: #dcfce7 !important; outline: 2px dashed #059669; z-index: 10; }
                        .teacher-draggable-item.dragging { opacity: 0.5; }
                    </style>
                </div>
            `;

            // DnD Listeners for Teacher TT
            container.querySelectorAll('.teacher-draggable-item').forEach(item => {
                // Clicking is now ignored or used for other purposes
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    // No modal on click as per user request
                });

                item.addEventListener('dragstart', (e) => {
                    draggedItem = item;
                    item.classList.add('dragging');
                    e.dataTransfer.effectAllowed = 'move';
                });

                item.addEventListener('dragend', () => {
                    item.classList.remove('dragging');
                    draggedItem = null;
                    container.querySelectorAll('.teacher-drop-zone').forEach(z => z.classList.remove('drag-over'));
                });
            });

            container.querySelectorAll('.teacher-drop-zone').forEach(zone => {
                zone.addEventListener('dragover', (e) => {
                    if (!draggedItem) return;
                    // Only allow dropping in the SAME teacher's row
                    if (draggedItem.dataset.teacher !== zone.dataset.teacher) return;

                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    zone.classList.add('drag-over');
                });

                zone.addEventListener('dragleave', () => {
                    zone.classList.remove('drag-over');
                });

                zone.addEventListener('drop', (e) => {
                    e.preventDefault();
                    zone.classList.remove('drag-over');
                    if (!draggedItem) return;

                    const teacherName = draggedItem.dataset.teacher;
                    const targetTeacher = zone.dataset.teacher;
                    if (teacherName !== targetTeacher) return;

                    const targetPNum = parseInt(zone.dataset.pnum);
                    const assignId = draggedItem.dataset.id;
                    const lid = draggedItem.dataset.lid; // Get lid from draggable item

                    const allTimetable = window.Store.getTimetable();
                    const teachers = window.Store.getTeachers();

                    // 1. Update Teacher Store
                    // Check if groupTag exists
                    let activeGroupTag = null;
                    teachers.some(t => {
                        const match = (t.loadAssignments || []).find(l => l.lid === lid);
                        if (match) {
                            activeGroupTag = match.groupTag;
                            return true;
                        }
                        return false;
                    });

                    // 1. Update Teacher Store
                    let entryInfo = null;
                    const uTeachers = teachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        let changed = false;

                        loads.forEach((l, idx) => {
                            if (l.lid === lid || (activeGroupTag && l.groupTag === activeGroupTag)) {
                                if (l.periodSlot !== targetPNum) {
                                    l.periodSlot = targetPNum;
                                    changed = true;

                                    if (l.lid === lid) {
                                        entryInfo = {
                                            teacherName: t.name,
                                            className: (l.className || '').split('|')[0],
                                            section: (l.className || '').split('|')[1],
                                            subjectName: l.subject,
                                            teachingDays: l.teachingDays,
                                            count: l.count,
                                            combineWith: l.combineWith,
                                            groupTag: l.groupTag
                                        };
                                    }
                                }
                            }
                        });
                        return changed ? { ...t, loadAssignments: loads } : t;
                    });
                    window.Store.saveTeachers(uTeachers);

                    if (!entryInfo) return; // If no matching load assignment found, exit

                    // 2. Update Timetable
                    const tIdx = allTimetable.findIndex(x => x.lid === lid); // Find by lid
                    if (tIdx !== -1) {
                        // Update primary and peers
                        allTimetable.forEach(e => {
                            if (e.lid === lid || (activeGroupTag && e.groupTag === activeGroupTag)) {
                                e.periodNumber = targetPNum;
                                e.isLocked = true;
                            }
                        });
                    } else {
                        // If for some reason it's not in timetable, add it
                        allTimetable.push({
                            id: Date.now(),
                            lid: lid,
                            ...entryInfo,
                            periodNumber: targetPNum,
                            dayType: 'Both', // Default to both if not specified
                            isLocked: true
                        });
                    }
                    window.Store.saveTimetable(allTimetable);

                    renderIndividualTeacherTT();
                });
            });

            container.querySelectorAll('.reset-teacher-tt-btn').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    const tid = btn.dataset.id;
                    if (!confirm('Unlock all periods for this teacher? This will clear manual locks/moves and allow the auto-solver to find the best spots again.')) return;

                    const currentTeachers = window.Store.getTeachers();
                    const target = currentTeachers.find(t => String(t.id) === String(tid));
                    if (!target) return;

                    // 1. Clear constraints in teacher load
                    target.loadAssignments = (target.loadAssignments || []).map(l => ({ ...l, periodSlot: null }));
                    window.Store.saveTeachers(currentTeachers);

                    // 2. Clear locks in global timetable
                    const timetable = window.Store.getTimetable();
                    const updatedTimetable = timetable.map(entry => {
                        if (entry.teacherName === target.name) return { ...entry, isLocked: false };
                        return entry;
                    });
                    window.Store.saveTimetable(updatedTimetable);

                    renderIndividualTeacherTT();
                };
            });

            setupTabListeners();
            restoreScrolls();
        }

        function renderClasswiseTT() {
            captureScrolls('classwise-tt');
            const { solvedResults, classList } = getSolvedFullTimetable();
            const teachers = window.Store.getTeachers();
            const settings = window.Store.getSettings();
            const subjectAbbreviations = settings.subjectAbbreviations || {};
            const periodNums = [1, 2, 3, 4, 5, 6, 7, 8, 9];

            container.innerHTML = `
                <div class="class-tt-container" style="animation: fadeIn 0.4s ease-out;">
                    ${renderTeacherCenterHeader('classwise-tt')}
                    <div style="margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: flex-end;">
                        <div>
                            <h2 style="margin: 0; font-family: var(--font-heading); color: #000; text-transform: uppercase; letter-spacing: 1px; font-weight: 800; font-size: 1.2rem;">Class-wise Timetable</h2>
                            <p style="margin: 0; color: #64748b; font-size: 0.9rem; font-weight: 600;">Full school schedule organized by class and section</p>
                        </div>
                    </div>

                    <div class="card scrollable-table-container" style="padding: 0; overflow: auto; border: 3px solid #e2e8f0; border-radius: 16px; max-height: 75vh; background: #fff; box-shadow: var(--shadow-md);">
                        <table id="table-classwise-tt-main" style="width: 100%; border-collapse: separate; border-spacing: 0;">
                            <thead>
                                <tr style="background: #f8fafc; position: sticky; top: 0; z-index: 20; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
                                    <th style="padding: 0.75rem; text-align: left; background: #f8fafc; position: sticky; left: 0; z-index: 21; color: #000; border-bottom: 3px solid #e2e8f0; border-right: 3px solid #e2e8f0; width: 100px; font-size: 0.9rem;">Class</th>
                                    ${periodNums.map(n => `<th style="padding: 0.75rem; text-align: center; border-right: 1px solid #e2e8f0; border-bottom: 3px solid #e2e8f0; color: #000; background: #f8fafc; width: auto; min-width: 100px; font-size: 0.8rem;">P${n}</th>`).join('')}
                                </tr>
                            </thead>
                            <tbody>
                                ${classList.map(cls => {
                const slots = solvedResults[cls.key] || [];
                return `
                                        <tr style="border-bottom: 1px solid #e2e8f0;">
                                            <td style="padding: 0.5rem; font-weight: 950; color: #000; background: #f8fafc; position: sticky; left: 0; z-index: 5; border-right: 2px solid #e2e8f0; width: 100px; font-size: 1.1rem; text-align: center; vertical-align: middle;">
                                                <div style="font-weight: 950;">${cls.name} ${cls.section || ''}</div>
                                            </td>
                                            ${periodNums.map((pNum, pIdx) => {
                    const items = slots[pIdx] || [];
                    let content = '-';
                    if (items.length > 0) {
                        content = items.map(item => `
                                                            <div style="background: white; border: 1.5px solid #000; border-radius: 4px; padding: 2px; margin-bottom: 2px; box-shadow: 1px 1px 0 rgba(0,0,0,1); word-wrap: break-word; overflow-wrap: break-word; white-space: normal;">
                                                                <div style="font-weight: 950; font-size: 0.7rem; color: #1e293b; line-height: 1.1;">${item.teacherName}</div>
                                                                <div style="font-size: 0.65rem; color: #4f46e5; font-weight: 800;">${subjectAbbreviations[item.subject] || item.subject}</div>
                                                            </div>
                                                        `).join('');
                    }
                    return `<td style="padding: 0.35rem; text-align: center; border-right: 1px solid #e2e8f0; font-size: 0.7rem;">${content}</td>`;
                }).join('')}
                                        </tr>
                                    `;
            }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

            setupTabListeners();
            restoreScrolls();
        }

        function renderMasterTimetable() {
            captureScrolls('master-tt');
            const teachers = window.Store.getTeachers();
            const settings = window.Store.getSettings();
            const subjectAbbreviations = settings.subjectAbbreviations || {};
            const periods_config = settings.periods || [];
            const timetable = window.Store.getTimetable() || [];
            const periodNames = periods_config.map(p => p.name);

            container.innerHTML = `
                <div class="master-tt-container" id="printable-master-area" style="animation: fadeIn 0.4s ease-out;">
                    ${renderTeacherCenterHeader('master-tt')}

                    <div class="no-print" style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 2rem; background: #f8fafc; padding: 1.5rem; border-radius: 16px; border: 2px solid #e2e8f0;">
                        <div>
                            <h2 style="margin: 0; font-family: var(--font-heading); color: #000; text-transform: uppercase; letter-spacing: 1px; font-weight: 800; font-size: 1.1rem;">Extra Duty & Substitution</h2>
                            <p style="margin: 0; color: #64748b; font-size: 0.9rem; font-weight: 600;">Manage teacher absences and assign replacements</p>
                        </div>
                        
                        <div id="substitution-control" style="display: flex; gap: 15px; align-items: center;">
                            <div class="form-group" style="margin: 0;">
                                <label style="font-size: 0.7rem; font-weight: 900; color: #475569; text-transform: uppercase; display: block; margin-bottom: 4px;">Teachers on Leave</label>
                                <select id="absent-count-sel" class="form-control" style="height: 60px; font-weight: 950; border: 3px solid #000; border-radius: 12px; font-size: 0.9rem; min-width: 180px;">
                                    <option value="0">None</option>
                                    ${Array.from({ length: 15 }, (_, i) => `<option value="${i + 1}">${i + 1} Teacher${i > 0 ? 's' : ''}</option>`).join('')}
                                </select>
                            </div>
                            <button id="clear-substitution-btn" class="btn btn-secondary" style="height: 60px; background: #fff; color: #be123c; border: 3px solid #be123c; font-weight: 950; border-radius: 12px; font-size: 0.65rem; display: flex; align-items: center; gap: 8px; padding: 0 15px;">
                                <ion-icon name="trash-outline"></ion-icon> CLEAR ALL
                            </button>
                        </div>
                    </div>

                    <!-- Absent Selection Area -->
                    <div id="absent-selection-area" style="display: none; background: #fff1f2; border-radius: 16px; padding: 1.5rem; margin-bottom: 2rem; border: 2px solid #fecaca; animation: slideDown 0.3s ease-out;" class="no-print">
                        <h4 style="margin: 0 0 1rem 0; color: #be123c; font-weight: 950; font-size: 0.9rem; text-transform: uppercase; display: flex; align-items: center; gap: 8px;">
                            <ion-icon name="alert-circle"></ion-icon> SELECT ABSENT TEACHERS
                        </h4>
                        <div id="absent-teachers-dropdowns" style="display: flex; flex-wrap: wrap; gap: 15px;">
                            <!-- Teacher Selects go here -->
                        </div>
                    </div>

                    <div id="substitution-details-container" style="display: flex; flex-direction: column; gap: 2rem;">
                        <div id="empty-state" style="text-align: center; padding: 5rem; background: rgba(255,255,255,0.5); border: 2px dashed #cbd5e1; border-radius: 16px;">
                            <ion-icon name="happy-outline" style="font-size: 4rem; color: #94a3b8;"></ion-icon>
                            <h3 style="color: #64748b; margin-bottom: 0.5rem; font-weight: 700;">Everyone is Present!</h3>
                            <p style="color: #94a3b8; font-weight: 600;">Select the number of teachers on leave above to start assignments.</p>
                        </div>
                    </div>
                </div>
                `;

            setupTabListeners();

            // Substitution Logic Handlers
            const absentCountSel = container.querySelector('#absent-count-sel');
            const selectionArea = container.querySelector('#absent-selection-area');
            const teachersDropdowns = container.querySelector('#absent-teachers-dropdowns');
            const detailsContainer = container.querySelector('#substitution-details-container');

            if (absentCountSel) {
                absentCountSel.onchange = () => {
                    const count = parseInt(absentCountSel.value);
                    if (count > 0) {
                        selectionArea.style.display = 'block';
                        document.getElementById('empty-state').style.display = 'none';
                        renderAbsentDropdowns(count);
                    } else {
                        selectionArea.style.display = 'none';
                        document.getElementById('empty-state').style.display = 'block';
                        teachersDropdowns.innerHTML = '';
                        detailsContainer.innerHTML = '';
                    }
                };
            }

            const renderAbsentDropdowns = (count) => {
                teachersDropdowns.innerHTML = '';
                for (let i = 0; i < count; i++) {
                    const div = document.createElement('div');
                    div.style.flex = "1";
                    div.style.minWidth = "250px";
                    div.innerHTML = `
                        <select class="form-control absent-teacher-sel" data-idx="${i}" style="width: 100%; height: 60px; font-weight: 800; border: 3px solid #be123c; border-radius: 10px; font-size: 1.2rem;">
                            <option value="">Select Absent Teacher ${i + 1}</option>
                            ${teachers.map(t => `<option value="${t.name}">${t.name}</option>`).join('')}
                        </select>
                    `;
                    teachersDropdowns.appendChild(div);
                    div.querySelector('select').onchange = updateSubstitutionList;
                }
            };

            container.querySelector('#clear-substitution-btn').onclick = () => {
                absentCountSel.value = "0";
                absentCountSel.dispatchEvent(new Event('change'));
            };

            const updateSubstitutionList = () => {
                detailsContainer.innerHTML = '';
                const absentNames = Array.from(container.querySelectorAll('.absent-teacher-sel')).map(s => s.value).filter(v => v);
                const allTeachersList = window.Store.getTeachers();
                const { solvedResults, classList } = getSolvedFullTimetable();
                const periodNums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
                const autoAssignedTracker = {}; // periodIdx -> List of names already used in auto-assignment

                // Build a mapped schedule for easy lookup (Teacher -> Periods)
                const teacherStaffMap = {};
                allTeachersList.forEach(t => { teacherStaffMap[t.name] = Array.from({ length: 9 }, () => null); });
                classList.forEach(cls => {
                    const slots = solvedResults[cls.key] || [];
                    slots.forEach((items, pIdx) => {
                        items.forEach(it => {
                            if (teacherStaffMap[it.teacherName]) {
                                teacherStaffMap[it.teacherName][pIdx] = {
                                    className: cls.name,
                                    section: cls.section,
                                    subject: it.subject
                                };
                            }
                        });
                    });
                });

                if (absentNames.length === 0) return;

                const tableWrapper = document.createElement('div');
                tableWrapper.className = "substitution-table-wrapper";
                tableWrapper.style.cssText = "background: white; border: 3px solid #000; padding: 0.5rem; page-break-inside: avoid; margin-bottom: 2rem;";

                let rowsHTML = '';
                absentNames.forEach(name => {
                    const tData = allTeachersList.find(t => t.name === name);
                    if (!tData) return;

                    // Absent Teacher Information Row
                    rowsHTML += `
                        <tr style="background: #fff;">
                            <td style="border: 2px solid #000; padding: 10px; font-weight: 950; font-size: 0.85rem; color: #be123c;">${name}</td>
                            ${periodNums.map((pNum, pIdx) => {
                        const pAssignment = teacherStaffMap[name] ? teacherStaffMap[name][pIdx] : null;
                        if (!pAssignment) return `<td style="border: 2px solid #000; padding: 10px; background: #f8fafc; text-align: center; color: #94a3b8; font-weight: 600;">FREE</td>`;
                        return `
                                    <td style="border: 2px solid #000; padding: 10px; font-weight: 800; text-align: center; font-size: 0.75rem; line-height: 1.2;">
                                        ${pAssignment.className} ${pAssignment.section || ''}<br>
                                        <span style="color: #4f46e5;">${subjectAbbreviations[pAssignment.subject] || pAssignment.subject}</span>
                                    </td>
                                `;
                    }).join('')}
                        </tr>
                        <tr>
                            <td style="border: 2px solid #000; padding: 10px; font-weight: 950; font-size: 0.75rem; background: #fff1f2; color: #000;">Substitute teacher name</td>
                            ${periodNums.map((pNum, pIdx) => {
                        const pAssignment = teacherStaffMap[name] ? teacherStaffMap[name][pIdx] : null;
                        if (!pAssignment) return `<td style="border: 2px solid #000; padding: 10px; background: #f8fafc;"></td>`;

                        const availableSubstitute = allTeachersList.filter(at => {
                            // Check if substitute is teaching in their own schedule at this period
                            const subSched = teacherStaffMap[at.name] ? teacherStaffMap[at.name][pIdx] : null;
                            const isAlreadyTeachingThisPeriod = !!subSched;
                            const isAbsent = absentNames.includes(at.name);
                            return at.name !== name && !isAbsent && !isAlreadyTeachingThisPeriod && !at.avoidExtra;
                        }).sort((a, b) => (a.loadAssignments || []).length - (b.loadAssignments || []).length);

                        // Logic to pick an auto-substitute that isn't already used for ANOTHER absent teacher in this SAME period
                        if (!autoAssignedTracker[pIdx]) autoAssignedTracker[pIdx] = [];
                        const bestAutoSub = availableSubstitute.find(at => !autoAssignedTracker[pIdx].includes(at.name));
                        if (bestAutoSub) autoAssignedTracker[pIdx].push(bestAutoSub.name);

                        return `
                                    <td style="border: 2px solid #000; padding: 5px;">
                                        <select class="no-print substitute-sel" data-period="${pIdx}" data-absent="${name}" style="width: 100%; height: 85px; font-size: 0.85rem; font-weight: 950; border: 2px solid #000; border-radius: 8px; background: #fffbeb;">
                                            <option value="">SUBSTITUTE...</option>
                                            ${availableSubstitute.map(at => `<option value="${at.name}" ${bestAutoSub && at.name === bestAutoSub.name ? 'selected' : ''}>${at.name}</option>`).join('')}
                                        </select>
                                        <div class="print-only" style="font-weight: 950; text-align: center; font-size: 0.9rem; color: #000; min-height: 45px; display: flex; align-items: center; justify-content: center;">
                                            ${bestAutoSub ? bestAutoSub.name : ''}
                                        </div>
                                    </td>
                                `;
                    }).join('')}
                        </tr>
                        <tr style="height: 50px;">
                            <td style="border: 2px solid #000; padding: 10px; font-weight: 950; font-size: 0.75rem;">Assignee Signature</td>
                            ${periodNums.map(() => `<td style="border: 2px solid #000; padding: 10px;"></td>`).join('')}
                        </tr>
                    `;
                });

                tableWrapper.innerHTML = `
                    <table style="width: 100%; border-collapse: collapse; border: 3px solid #000;">
                        <thead>
                            <tr style="background: #f1f5f9;">
                                <th style="border: 2px solid #000; padding: 12px; font-weight: 950; text-align: left; width: 220px; font-size: 0.85rem; color: #000;">Absent teacher task</th>
                                ${periodNums.map(n => `<th style="border: 2px solid #000; padding: 12px; font-weight: 950; text-align: center; font-size: 0.85rem;">P ${n}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>${rowsHTML}</tbody>
                    </table>
                `;
                detailsContainer.appendChild(tableWrapper);

                // Inline listeners for conflicts
                tableWrapper.querySelectorAll('.substitute-sel').forEach(sel => {
                    sel.onchange = (e) => {
                        const val = e.target.value;
                        const period = e.target.dataset.period;
                        const display = e.target.nextElementSibling;
                        if (display) display.innerText = val;

                        if (val) {
                            let conflict = false;
                            tableWrapper.querySelectorAll(`.substitute-sel[data-period="${period}"]`).forEach(other => {
                                if (other !== e.target && other.value === val) conflict = true;
                            });
                            if (conflict) {
                                alert(`${val} is already assigned in Period ${period}!`);
                                e.target.value = '';
                                if (display) display.innerText = '';
                            }
                        }
                    };
                });
            };

            setupTabListeners();
            restoreScrolls();
        }

        function renderClassSchedule() {
            captureScrolls('class-schedule');
            const settings = window.Store.getSettings();
            const { solvedResults, classList } = getSolvedFullTimetable();
            const subjectAbbreviations = settings.subjectAbbreviations || {};

            const sortedClasses = (settings.classes || []).sort((a, b) => {
                const pA = parseFloat(a.priority) || 0;
                const pB = parseFloat(b.priority) || 0;
                if (pA !== pB) return pA - pB;
                return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
            });

            container.innerHTML = `
                <div class="class-schedule-container" style="animation: fadeIn 0.4s ease-out;">
                    ${renderTeacherCenterHeader('class-schedule')}
                    
                    <div class="no-print" style="margin-bottom: 2rem; background: #f8fafc; padding: 1.5rem; border-radius: 16px; border: 2px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-end;">
                        <div style="flex: 1; max-width: 400px;">
                            <label style="font-weight: 900; color: #000; font-size: 0.9rem; text-transform: uppercase; margin-bottom: 8px; display: block;">Select Class</label>
                            <select id="schedule-class-sel" class="form-control" style="height: 52px; border-radius: 10px; font-weight: 800; border: 3px solid #000;">
                                <option value="">-- SELECT CLASS --</option>
                                ${classList.map(c => `<option value="${c.key}">${c.name} ${c.section || ''}</option>`).join('')}
                            </select>
                        </div>
                        <button onclick="window.print()" class="btn btn-primary" style="height: 52px; padding: 0 2rem; border-radius: 10px; font-weight: 900; background: #000;">
                            <ion-icon name="download-outline" style="margin-right: 8px;"></ion-icon> DOWNLOAD / PRINT
                        </button>
                    </div>

                    <div id="schedule-display-area">
                        <div style="text-align: center; padding: 5rem; color: #94a3b8; font-weight: 700;">
                            Select a class from the dropdown to view its full schedule.
                        </div>
                    </div>
                </div>
            `;

            container.querySelector('#schedule-class-sel').onchange = (e) => {
                const classKey = e.target.value;
                if (!classKey) {
                    container.querySelector('#schedule-display-area').innerHTML = `<div style="text-align: center; padding: 5rem; color: #94a3b8; font-weight: 700;">Select a class from the dropdown to view its full schedule.</div>`;
                    return;
                }
                const [cName, cSec] = classKey.split('|');
                renderSingleClassSchedule(cName, cSec, solvedResults[classKey] || []);
            };

            const renderSingleClassSchedule = (className, section, slots) => {
                const settings = window.Store.getSettings();
                const schoolName = settings.schoolName || 'School Name';
                const regularPeriods = settings.periods || [];
                const fridayPeriods = settings.fridayPeriods || settings.periods || [];

                const generateTable = (title, periods) => {
                    let pCounter = 1;
                    // User requested 9 periods + 2 (Assembly/Break) = 11 rows approx.
                    // Let's ensure we only show relevant rows.
                    const relevantPeriods = periods.filter(p => {
                        const isMeta = p.name.includes('Break') || p.name.includes('Assembly') || p.name.includes('Prayer');
                        const isPeriod = !isMeta;
                        if (isPeriod) return pCounter++ <= 9;
                        return true; // Keep metadata rows
                    });

                    return `
                        <div class="print-section" style="background: white; padding: 1.5rem; border-radius: 16px; border: 3px solid #000; flex: 1; min-width: 0;">
                            <div style="text-align: center; border-bottom: 4px double #000; padding-bottom: 0.5rem; margin-bottom: 1rem;">
                                <h1 style="margin: 0; font-size: 1.3rem; font-weight: 900; color: #000;">${schoolName}</h1>
                                <p style="margin: 2px 0 0 0; font-size: 0.9rem; color: #4f46e5; text-transform: uppercase; font-weight: 800;">Class: ${className} ${section || ''} <br> ${title}</p>
                            </div>
                            <table style="width: 100%; border-collapse: collapse; border: 2px solid #000;">
                                <thead>
                                    <tr style="background: #f1f5f9; font-size: 0.75rem;">
                                        <th style="border: 2px solid #000; padding: 6px; font-weight: 950; width: 50px;">P.No</th>
                                        <th style="border: 2px solid #000; padding: 6px; font-weight: 950; text-align: left;">Teacher</th>
                                        <th style="border: 2px solid #000; padding: 6px; font-weight: 950; text-align: left;">Subject</th>
                                        <th style="border: 2px solid #000; padding: 6px; font-weight: 950; width: 100px;">Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${relevantPeriods.slice(0, -2).map((p, idx) => { // User wants last row removed, usually Assembly duplicate and maybe one more.
                        const isMeta = p.name.includes('Break') || p.name.includes('Assembly') || p.name.includes('Prayer');
                        const actualPIdx = isMeta ? -1 : (relevantPeriods.slice(0, idx).filter(x => !x.name.includes('Break') && !x.name.includes('Assembly') && !x.name.includes('Prayer')).length);
                        const items = actualPIdx !== -1 ? (slots[actualPIdx] || []) : [];
                        const teacherNames = items.map(i => i.teacherName).join(' / ') || '-';
                        const subjectDisplay = !isMeta ? (items.map(i => subjectAbbreviations[i.subject] || i.subject).join(' / ') || '-') : p.name;

                        if (isMeta) {
                            return `
                                <tr style="background: #f8fafc; font-weight: 800; font-size: 0.85rem;">
                                    <td colspan="3" style="border: 2px solid #000; padding: 10px; text-align: center; font-weight: 950; color: #000; letter-spacing: 2px; text-transform: uppercase;">
                                        *** ${subjectDisplay} ***
                                    </td>
                                    <td style="border: 2px solid #000; padding: 10px; text-align: center; font-weight: 800; background: #fffbeb;">${p.startTime}</td>
                                </tr>
                            `;
                        }

                        return `
                                            <tr style="font-size: 0.75rem;">
                                                <td style="border: 2px solid #000; padding: 6px; text-align: center; font-weight: 800;">P${actualPIdx + 1}</td>
                                                <td style="border: 2px solid #000; padding: 6px; font-weight: 800; color: #000;">${teacherNames}</td>
                                                <td style="border: 2px solid #000; padding: 6px; font-weight: 800; color: #4f46e5;">${subjectDisplay}</td>
                                                <td style="border: 2px solid #000; padding: 6px; text-align: center; font-weight: 800; background: #fffbeb;">${p.startTime}</td>
                                            </tr>
                                        `;
                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    `;
                };

                container.querySelector('#schedule-display-area').innerHTML = `
                    <div id="printable-schedule-area" style="display: flex; gap: 1rem; flex-wrap: wrap;">
                        ${generateTable('Regular Timetable', regularPeriods)}
                        ${generateTable('Friday Timetable', fridayPeriods)}
                    </div>
                `;
            };

            setupTabListeners();
            restoreScrolls();
        }

        function renderClassGrid() {
            captureScrolls('class-grid');
            const settings = window.Store.getSettings();
            const sortedClassesList = (settings.classes || []).sort((a, b) => {
                const pA = parseFloat(a.priority) || 0;
                const pB = parseFloat(b.priority) || 0;
                if (pA !== pB) return pA - pB;
                return (a.name || '').localeCompare(b.name || '', undefined, { numeric: true, sensitivity: 'base' });
            });

            container.innerHTML = `
                <div class="class-selection-container" style="animation: fadeIn 0.4s ease-out;" >
                    <div style="display: flex; align-items: flex-start; margin-bottom: 2.5rem; gap: 1.5rem;">
                        <button id="back-to-list" class="btn btn-secondary" style="padding: 0.5rem; border-radius: 50%; width: 45px; height: 45px; flex-shrink: 0; background: white; box-shadow: var(--shadow-sm);">
                            <ion-icon name="people-outline" style="font-size: 1.5rem;"></ion-icon>
                        </button>
                        <div style="flex: 1; text-align: center;">
                            <h1 style="font-family: var(--font-heading); font-size: 2.2rem; color: var(--text-primary); margin-bottom: 0.5rem; font-weight: 800;">Class Selection</h1>
                            <p style="color: var(--text-secondary); font-size: 1.1rem;">Select a class to view or edit the routine</p>
                        </div>
                    </div>

                    ${sortedClassesList.length > 0 ? `
                        <div class="class-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                            ${sortedClassesList.map(cls => {
                const sections = cls.sections ? cls.sections.split(',').map(s => s.trim()) : [''];
                return sections.map(section => `
                                    <div class="card class-card" data-class="${cls.name}" data-section="${section}"
                                         style="cursor: pointer; position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border: 2px solid transparent; border-radius: var(--radius-lg); padding: 1.5rem; display: flex; align-items: center; gap: 1rem; background: rgba(255, 255, 255, 0.7); backdrop-filter: blur(10px);">
                                        <div style="width: 50px; height: 50px; border-radius: 12px; background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%); color: white; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;">
                                            <ion-icon name="id-card-outline"></ion-icon>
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
                    background: #fff !important;
                    }
                </style>
            `;

            container.querySelector('#back-to-list')?.addEventListener('click', () => renderTeacherStaffManagement('teachers'));

            container.querySelectorAll('.class-card').forEach(card => {
                card.addEventListener('click', () => {
                    const className = card.dataset.class;
                    const section = card.dataset.section;
                    renderTeacherList(className, section);
                });
            });
            restoreScrolls();
        }

        function renderTeacherList(className, section) {
            captureScrolls('class-tt-detailed-' + className + '-' + section);
            lastActiveView = { name: className, section: section };
            const settings = window.Store.getSettings();
            const periods = settings.periods || [];
            const { solvedResults, classList } = getSolvedFullTimetable();
            const classKey = `${className}|${section}`;
            const classSlots = solvedResults[classKey] || Array.from({ length: 9 }, () => []);
            const fullClassName = section ? `${className} - Section ${section}` : className;
            const periodOverrides = settings.classPeriodOverrides || {}; // Load overrides
            const subjectAbbreviations = settings.subjectAbbreviations || {};

            container.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2rem; animation: fadeIn 0.4s ease-out;" >
                     <div style="display: flex; align-items: center; gap: 1rem;">
                         <button id="back-to-grid" class="btn btn-secondary" style="padding: 0.5rem; border-radius: 50%; width: 40px; height: 40px;">
                            <ion-icon name="arrow-back-outline"></ion-icon>
                         </button>
                         <div>
                            <h2 style="margin: 0; font-family: var(--font-heading); color: var(--text-primary); text-transform: uppercase; letter-spacing: 1px;">${fullClassName}</h2>
                            <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">Class Routine & Teaching Assignments</p>
                         </div>
                     </div>
                       <div style="display: flex; gap: 10px; align-items: center;">
                        <button id="reset-class-routine-btn" class="btn btn-secondary" style="background: #94a3b8; color: white; border: none; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <ion-icon name="refresh-outline" style="font-size: 1.2rem;"></ion-icon> Reset Routine
                        </button>
                        <button id="randomize-rest-btn" class="btn btn-secondary" style="background: #fb923c; color: white; border: none;">
                            <ion-icon name="shuffle-outline"></ion-icon> Randomize Rest
                        </button>
                        <button id="fix-sequence-btn" class="btn btn-secondary" style="background: #8b5cf6; color: white; border: none; font-weight: 800; display: flex; align-items: center; gap: 8px;">
                            <ion-icon name="hammer-outline"></ion-icon> Fix Sequence
                        </button>
                        <button id="print-full-routine" class="btn btn-secondary" style="background: #1e293b; color: white;">
                            <ion-icon name="print-outline"></ion-icon> Print
                        </button>
                        <button id="add-assignment-btn" class="btn btn-primary">
                            <ion-icon name="add-circle-outline"></ion-icon> Add
                        </button>
                      </div>
                </div>

                <div class="interactive-grid-container" style="display: flex; gap: 20px; height: 65vh; overflow-x: auto; padding-bottom: 10px;">
                    ${['Regular', 'Friday'].map(type => {
                const typePeriods = periods.filter(p => p.dayType === type || (!p.dayType && type === 'Regular'));
                typePeriods.sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));

                return `
                        <div style="flex: 0 0 auto; min-width: 320px; max-width: 450px; display: flex; flex-direction: column; background: #f8fafc; border-radius: 12px; padding: 1rem; border: 1px solid #e2e8f0;">
                            <h3 style="text-align: center; margin-bottom: 1rem; color: #334155; border-bottom: 2px solid #cbd5e1; padding-bottom: 0.5rem;">${type} Schedule</h3>
                            <div style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-right: 5px;">
                                ${typePeriods.map(p => {
                    const overrideKey = `${className}|${section}|${type}|${p.periodNumber}`;
                    const override = periodOverrides[overrideKey];
                    const periodName = override ? override.name : p.name;
                    const periodStartTime = override ? override.startTime : p.startTime;
                    const periodEndTime = override ? override.endTime : p.endTime;

                    const isBreak = (periodName || '').toLowerCase().includes('break') || (periodName || '').toLowerCase().includes('assembly');
                    const assignments = classSlots[p.periodNumber] || [];
                    const relevantAssigns = assignments.filter(a =>
                        a.dayType === type || a.dayType === 'Both' || (!a.dayType && type === 'Regular')
                    );

                    return `
                                    <div class="period-drop-zone" data-period="${p.periodNumber}" data-daytype="${type}"
                                         style="background: ${isBreak ? '#fffbeb' : 'white'}; border: 2px dashed #cbd5e1; border-radius: 8px; padding: 10px; min-height: 80px; transition: all 0.2s;">
                                        <div style="font-size: 0.75rem; font-weight: 800; color: #64748b; margin-bottom: 5px; display: flex; justify-content: space-between; align-items: center;">
                                            <span>${periodName}</span>
                                            <div style="display: flex; align-items: center; gap: 5px;">
                                                <span>${periodStartTime} - ${periodEndTime}</span>
                                                <button class="icon-btn" style="color: #64748b; padding: 2px;" onclick="window.App.openPeriodOverrideModal('${className}', '${section}', '${type}', ${p.periodNumber}, '${periodName}', '${periodStartTime}', '${periodEndTime}')">
                                                    <ion-icon name="create-outline"></ion-icon>
                                                </button>
                                            </div>
                                        </div>
                                        ${isBreak ? '<div style="text-align: center; color: #d97706; font-weight: 700; font-size: 0.8rem;">BREAK / ASSEMBLY</div>' :
                            relevantAssigns.map(a => `
                                            <div class="draggable-item" draggable="true" data-id="${a.id}" data-lid="${a.lid}" data-classkey="${classKey}" data-pnum="${p.periodNumber}"
                                                 style="background: ${a.isLocked ? '#e0e7ff' : '#fff7ed'}; border: 1px solid ${a.isLocked ? '#6366f1' : '#fdba74'}; border-left: 4px solid ${a.isLocked ? '#4338ca' : '#ea580c'}; padding: 6px; border-radius: 6px; cursor: grab; margin-bottom: 5px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); position: relative; padding-right: 25px;">
                                                
                                                 <button class="toggle-lock-btn" data-lid="${a.lid}" data-locked="${a.isLocked}" title="${a.isLocked ? 'Unlock Period' : 'Lock Period'}" 
                                                    style="position: absolute; top: 2px; right: 2px; background: none; border: none; cursor: pointer; padding: 2px; z-index: 10;">
                                                    <ion-icon name="${a.isLocked ? 'lock-closed' : 'lock-open-outline'}" style="font-size: 1.2rem; color: ${a.isLocked ? '#4338ca' : '#94a3b8'}; transition: color 0.2s;"></ion-icon>
                                                </button>

                                                <div style="font-weight: 800; color: #1e293b; font-size: 0.85rem;">${subjectAbbreviations[a.subjectName] || a.subjectName}</div>
                                                <div style="font-size: 0.75rem; color: #475569;">${a.teacherName}</div>
                                                <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px; display: flex; align-items: center; justify-content: space-between;">
                                                    <span>${a.teachingDays} | ${a.isLocked ? '<span style="color: #4338ca; font-weight: 700;">Locked</span>' : 'Auto'}</span>
                                                    <div style="display: flex; gap: 4px;">
                                                        <button class="edit-assignment-btn" data-id="${a.id}" style="border: none; background: none; color: #64748b; cursor: pointer; padding: 0;" title="Edit">
                                                            <ion-icon name="create-outline"></ion-icon>
                                                        </button>
                                                         <button class="delete-assignment-btn" data-id="${a.id}" style="border: none; background: none; color: #ef4444; cursor: pointer; padding: 0;" title="Delete">
                                                            <ion-icon name="trash-outline"></ion-icon>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            `).join('')
                        }
                                    </div>
                                    `;
                }).join('')}
                            </div>
                        </div>
                        `;
            }).join('')}
                </div>

                <style>
                    .period-drop-zone.drag-over { background: #f0f9ff !important; border-color: #0ea5e9 !important; transform: scale(1.01); }
                    .draggable-item.dragging { opacity: 0.5; }
                </style>
            `;

            container.querySelector('#reset-class-routine-btn')?.addEventListener('click', () => {
                if (confirm('Unlock all periods for this class routine? All manual moves will be cleared for this class.')) {
                    const allTimetable = window.Store.getTimetable();
                    const updatedTimetable = allTimetable.map(entry => {
                        if (entry.className === className && String(entry.section) === String(section)) {
                            return { ...entry, isLocked: false };
                        }
                        return entry;
                    });
                    window.Store.saveTimetable(updatedTimetable);

                    const currentTeachers = window.Store.getTeachers();
                    const uTeachers = currentTeachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        let changed = false;
                        loads.forEach(l => {
                            if (l.className === `${className}|${section}`) {
                                l.periodSlot = null;
                                changed = true;
                            }
                        });
                        return changed ? { ...t, loadAssignments: loads } : t;
                    });
                    window.Store.saveTeachers(uTeachers);

                    renderTeacherList(className, section);
                }
            });

            container.querySelector('#back-to-grid').addEventListener('click', renderClassGrid);
            container.querySelector('#add-assignment-btn').addEventListener('click', () => openAssignmentModal(null, className, section));
            container.querySelector('#randomize-rest-btn').addEventListener('click', () => {
                if (confirm('Randomize all unlocked slots? This will reshuffle teachers and subjects for periods that are not "Locked".')) {
                    randomizeUnlocked(className, section);
                }
            });

            container.querySelector('#fix-sequence-btn').addEventListener('click', () => {
                if (confirm('Run "Fix Sequence"? This will re-solver the entire class routine based on all constraints (Incharge P1-P3, Max 3 Consecutive, etc.), preserving only "Locked" slots.')) {
                    // Re-run the main solver for this class only (or full solve if architecture demands)
                    // Since getSolvedFullTimetable runs on ALL data, we can just trigger a re-render which calls it?
                    // No, getSolvedFullTimetable generates from 'loadAssignments', but 'fixed' slots come from 'isLocked' in globalTT?
                    // Actually, 'getSolvedFullTimetable' respects the 'periodSlot' in teacher.loadAssignments if set.
                    // But our Drag-Drop updates `periodSlot` in teacher load? Yes.

                    // To "Fix Sequence", we effectively want to CLEAR unlocked periodSlots and let the algorithm place them again.
                    // This is similar to 'Reset Routine' but immediately followed by a smart solve (which happened automatically on render).
                    // So: 1. Clear unlocked slots in Teacher Load for this Class. 2. Render (which runs solver).

                    const currentTeachers = window.Store.getTeachers();
                    const allTimetable = window.Store.getTimetable();

                    // Identify LOCKED periods for this class
                    const lockedPeriods = new Set();
                    allTimetable.forEach(e => {
                        if (e.className === className && String(e.section) === String(section) && e.isLocked) {
                            lockedPeriods.add(e.periodNumber); // These slots are forbidden to change
                        }
                    });

                    // Update Teacher Loads: Clear periodSlot for assignments of this class that are NOT locked or fixed?
                    // Actually, if we just clear periodSlot, the solver runs freely.
                    // BUT, we must ensure LOCKED assignments appear as fixed constraints to the solver.
                    // The solver (Pass 1) looks at `p.periodSlot`.
                    // So we must ensure LOCKED items HAVE a valid `periodSlot` and UNLOCKED items have `null`.

                    const uTeachers = currentTeachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        let changed = false;
                        loads.forEach(l => {
                            // Check if this assignment belongs to current class
                            if (l.className === `${className}|${section}`) {
                                // Find the corresponding entry in global timetable to check lock status
                                // Using LID matching if possible, or fuzzy match
                                const ttEntry = allTimetable.find(e => e.lid === l.lid);

                                if (ttEntry && ttEntry.isLocked) {
                                    // Ensure periodSlot matches the locked placement
                                    if (l.periodSlot !== ttEntry.periodNumber) {
                                        l.periodSlot = ttEntry.periodNumber;
                                        changed = true;
                                    }
                                } else {
                                    // Unlock: Let solver decide
                                    if (l.periodSlot !== null && l.periodSlot !== undefined) {
                                        l.periodSlot = null;
                                        changed = true;
                                    }
                                }
                            }
                        });
                        return changed ? { ...t, loadAssignments: loads } : t;
                    });

                    window.Store.saveTeachers(uTeachers);
                    renderTeacherList(className, section);
                }
            });

            const fullPrintBtn = container.querySelector('#print-full-routine');
            if (fullPrintBtn) {
                fullPrintBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openPrintOptionsModal();
                });
            }

            container.querySelectorAll('.print-specific-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    printRoutine(btn.dataset.type);
                });
            });


            container.querySelectorAll('.edit-assignment-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation(); // Prevent drag start if clicking button
                    const id = btn.dataset.id;
                    const allTimetable = window.Store.getTimetable();
                    const entry = allTimetable.find(e => e.id == id);
                    if (entry) openAssignmentModal(entry, className, section);
                });
            });

            container.querySelectorAll('.delete-assignment-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm('Are you sure you want to delete this assignment?')) {
                        const allTimetable = window.Store.getTimetable();
                        const id = btn.dataset.id;
                        const entryToDelete = allTimetable.find(e => e.id == id);

                        // SYNC: Also remove from teacher workload
                        if (entryToDelete && entryToDelete.teacherName !== '—') {
                            const teachers = window.Store.getTeachers();
                            const updatedTeachers = teachers.map(t => {
                                if (t.name === entryToDelete.teacherName) {
                                    const filteredLoads = (t.loadAssignments || []).filter(l => {
                                        // Use lid for more precise matching if available, otherwise fallback
                                        if (entryToDelete.lid) {
                                            return l.lid !== entryToDelete.lid;
                                        }
                                        const normalizedLClass = (l.className || '').replace(/\s/g, '');
                                        const normalizedEntryClass = `${entryToDelete.className}|${entryToDelete.section || ''}`.replace(/\s/g, '');
                                        return !(normalizedLClass === normalizedEntryClass &&
                                            l.subject === entryToDelete.subjectName &&
                                            String(l.periodSlot) === String(entryToDelete.periodNumber));
                                    });
                                    return { ...t, loadAssignments: filteredLoads };
                                }
                                return t;
                            });
                            window.Store.saveTeachers(updatedTeachers);
                        }

                        const allEntries = allTimetable.filter(e => e.id != id);
                        window.Store.saveTimetable(allEntries);
                        renderTeacherList(className, section);
                    }
                });
            });

            container.querySelectorAll('.toggle-lock-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const lid = btn.dataset.lid;
                    const isLocked = btn.dataset.locked === 'true';
                    const newLockedState = !isLocked;

                    const allTimetable = window.Store.getTimetable();
                    const currentTeachers = window.Store.getTeachers();

                    // 1. Identify the Group Tag for this assignment (if any)
                    let activeGroupTag = null;
                    let targetPeriod = null;

                    // Find in global timetable first to get groupTag and current period
                    const triggerEntry = allTimetable.find(e => e.lid === lid);
                    if (triggerEntry) {
                        activeGroupTag = triggerEntry.groupTag;
                        targetPeriod = parseInt(triggerEntry.periodNumber);
                    } else {
                        // Fallback to teachers
                        currentTeachers.some(t => {
                            const l = (t.loadAssignments || []).find(x => x.lid === lid);
                            if (l) { activeGroupTag = l.groupTag; return true; }
                            return false;
                        });
                        targetPeriod = parseInt(btn.closest('.period-drop-zone').dataset.period);
                    }

                    // 2. Update Global Timetable (Sync all with same Group Tag)
                    const updatedTimetable = allTimetable.map(entry => {
                        if (entry.lid === lid || (activeGroupTag && entry.groupTag === activeGroupTag)) {
                            // Ensure strict sync of lock state
                            return { ...entry, isLocked: newLockedState, periodNumber: targetPeriod || entry.periodNumber };
                        }
                        return entry;
                    });
                    window.Store.saveTimetable(updatedTimetable);

                    // 3. Update Teacher Loads
                    const uTeachers = currentTeachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        let changed = false;
                        loads.forEach(l => {
                            if (l.lid === lid || (activeGroupTag && l.groupTag === activeGroupTag)) {
                                if (newLockedState) {
                                    l.periodSlot = targetPeriod || parseInt(btn.closest('.period-drop-zone').dataset.period);
                                } else {
                                    l.periodSlot = null;
                                }
                                changed = true;
                            }
                        });
                        return changed ? { ...t, loadAssignments: loads } : t;
                    });
                    window.Store.saveTeachers(uTeachers);

                    renderTeacherList(className, section);
                });
            });

            // DnD Logic

            container.querySelectorAll('.draggable-item').forEach(item => {
                item.addEventListener('dragstart', (e) => {
                    draggedItem = item;
                    item.classList.add('dragging');
                    e.dataTransfer.effectAllowed = 'move';
                });

                item.addEventListener('dragend', () => {
                    draggedItem = null;
                    item.classList.remove('dragging');
                    document.querySelectorAll('.period-drop-zone').forEach(z => z.classList.remove('drag-over'));
                });
            });

            container.querySelectorAll('.period-drop-zone').forEach(zone => {
                zone.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    zone.classList.add('drag-over');
                });

                zone.addEventListener('dragleave', () => {
                    zone.classList.remove('drag-over');
                });

                zone.addEventListener('drop', (e) => {
                    e.preventDefault();
                    zone.classList.remove('drag-over');
                    if (!draggedItem) return;

                    const lid = draggedItem.dataset.lid;
                    const targetPeriod = parseInt(zone.dataset.period);
                    const targetDayType = zone.dataset.daytype;

                    const allTimetable = window.Store.getTimetable();
                    const teachers = window.Store.getTeachers();

                    // 1. Update Teacher Store
                    let entryInfo = null;

                    // Check groupTag
                    let activeGroupTag = null;
                    teachers.some(t => {
                        const match = (t.loadAssignments || []).find(l => l.lid === lid);
                        if (match) {
                            activeGroupTag = match.groupTag;
                            return true;
                        }
                        return false;
                    });

                    const uTeachers = teachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        let changed = false;

                        loads.forEach(l => {
                            if (l.lid === lid || (activeGroupTag && l.groupTag === activeGroupTag)) {
                                if (l.periodSlot !== targetPeriod) {
                                    l.periodSlot = targetPeriod;
                                    changed = true;

                                    if (l.lid === lid) {
                                        entryInfo = {
                                            teacherName: t.name,
                                            className: (l.className || '').split('|')[0],
                                            section: (l.className || '').split('|')[1],
                                            subjectName: l.subject,
                                            teachingDays: l.teachingDays,
                                            count: l.count,
                                            combineWith: l.combineWith,
                                            groupTag: l.groupTag
                                        };
                                    }
                                }
                            }
                        });
                        return changed ? { ...t, loadAssignments: loads } : t;
                    });
                    window.Store.saveTeachers(uTeachers);

                    if (!entryInfo) return;

                    // 2. Update Timetable
                    const tIdx = allTimetable.findIndex(x => x.lid === lid);
                    if (tIdx !== -1) {
                        allTimetable.forEach(e => {
                            if (e.lid === lid || (activeGroupTag && e.groupTag === activeGroupTag)) {
                                e.periodNumber = targetPeriod;
                                if (e.dayType !== 'Both' && targetDayType && targetDayType !== 'Both') {
                                    e.dayType = targetDayType;
                                }
                                e.isLocked = true;
                            }
                        });
                    } else {
                        allTimetable.push({
                            id: Date.now(),
                            lid: lid,
                            ...entryInfo,
                            periodNumber: targetPeriod,
                            dayType: targetDayType === 'Both' ? 'Both' : targetDayType,
                            isLocked: true
                        });
                    }
                    window.Store.saveTimetable(allTimetable);

                    renderTeacherList(className, section);
                });
            });

            restoreScrolls();

            function randomizeUnlocked(activeClass, activeSection) {
                const settings = window.Store.getSettings();
                const allPeriods = settings.periods || [];
                const allTimetable = window.Store.getTimetable();
                const teachers = window.Store.getTeachers();

                const classKey = `${activeClass}| ${activeSection} `;
                const incharge = teachers.find(t => t.inchargeOfClass === classKey);

                const classAssignments = allTimetable.filter(t => t.className === activeClass && t.section === activeSection);
                const fixedAssignments = classAssignments.filter(a => a.isLocked);
                const autoAssignments = classAssignments.filter(a => !a.isLocked && a.teacherName !== '—');

                if (autoAssignments.length === 0) {
                    alert('No "Auto" teaching slots found to randomize.');
                    return;
                }

                const originalAutoAssignments = autoAssignments.map(a => ({ ...a }));

                const randomizeForDayType = (dayType) => {
                    const dayAutoAssignments = autoAssignments.filter(a => a.dayType === dayType || (dayType === 'Regular' && a.dayType === 'Both'));
                    if (dayAutoAssignments.length === 0) return;

                    const dayFixedAssignments = fixedAssignments.filter(a => a.dayType === dayType || (dayType === 'Regular' && a.dayType === 'Both'));
                    const possiblePeriods = allPeriods.filter(p => {
                        const isCorrectDay = (dayType === 'Friday' ? p.dayType === 'Friday' : (p.dayType === 'Regular' || !p.dayType));
                        const isBreak = (p.name || '').toLowerCase().includes('break') || (p.name || '').toLowerCase().includes('assembly');
                        return isCorrectDay && !isBreak;
                    });

                    let availablePeriodNums = possiblePeriods
                        .map(p => p.periodNumber)
                        .filter(num => !dayFixedAssignments.some(fixed => fixed.periodNumber == num));

                    let remainingAuto = [...dayAutoAssignments];
                    if (incharge) {
                        // Priority: P1, P2 ONLY if they are actually available (not fixed/locked by user)
                        [1, 2].forEach(pNum => {
                            const pIdx = availablePeriodNums.indexOf(pNum);
                            const aIdx = remainingAuto.findIndex(a => a.teacherName === incharge.name);
                            if (pIdx !== -1 && aIdx !== -1) {
                                const assignment = remainingAuto.splice(aIdx, 1)[0];
                                assignment.periodNumber = availablePeriodNums.splice(pIdx, 1)[0];
                            }
                        });
                    }

                    for (let i = availablePeriodNums.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [availablePeriodNums[i], availablePeriodNums[j]] = [availablePeriodNums[j], availablePeriodNums[i]];
                    }

                    remainingAuto.forEach((assignment, index) => {
                        if (index < availablePeriodNums.length) {
                            assignment.periodNumber = availablePeriodNums[index];
                        }
                    });
                };

                randomizeForDayType('Regular');
                randomizeForDayType('Friday');

                // SYNC: Update teacher workloads based on new period numbers
                const currentTeachers = window.Store.getTeachers();
                const updatedTeachers = currentTeachers.map(teacher => {
                    const teacherLoads = [...(teacher.loadAssignments || [])];
                    let changed = false;

                    originalAutoAssignments.forEach(orig => {
                        if (orig.teacherName === teacher.name) {
                            const current = autoAssignments.find(a => a.id === orig.id);
                            if (current && String(current.periodNumber) !== String(orig.periodNumber)) {
                                const idx = teacherLoads.findIndex(l => {
                                    const normalizedLClass = (l.className || '').replace(/\s/g, '');
                                    const normalizedOrigClass = `${orig.className}|${orig.section || ''}`.replace(/\s/g, '');
                                    return normalizedLClass === normalizedOrigClass &&
                                        l.subject === orig.subjectName &&
                                        String(l.periodSlot) === String(orig.periodNumber);
                                });
                                if (idx !== -1) {
                                    teacherLoads[idx] = { ...teacherLoads[idx], periodSlot: current.periodNumber };
                                    changed = true;
                                }
                            }
                        }
                    });
                    return changed ? { ...teacher, loadAssignments: teacherLoads } : teacher;
                });
                window.Store.saveTeachers(updatedTeachers);

                window.Store.saveTimetable(allTimetable);
                renderTeacherList(activeClass, activeSection);
                alert('Routine randomized successfully!');
            }

            function openPrintOptionsModal() {
                const modalBody = document.createElement('div');
                modalBody.style.padding = '1.5rem';
                modalBody.innerHTML = `
                    <div style="display: flex; flex-direction: column; gap: 15px;">
                        <p style="margin-bottom: 20px; font-weight: 700; color: #1e293b; text-align: center; font-size: 1.1rem;">Choose Print Layout for ${fullClassName}</p>
                        
                        <button id="print-full-opt" class="print-opt-btn" style="height: 60px; font-weight: 800; font-size: 1rem; background: #1e293b; color: white; border: none; display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 12px; cursor: pointer; transition: transform 0.2s;">
                            <ion-icon name="documents-outline" style="font-size: 1.5rem;"></ion-icon>
                            PRINT FULL ROUTINE (REGULAR + FRIDAY)
                        </button>
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                            <button id="print-regular-opt" class="print-opt-btn" style="height: 60px; font-weight: 800; font-size: 0.9rem; background: #4f46e5; border: none; color: white; border-radius: 12px; cursor: pointer; transition: transform 0.2s;">
                                REGULAR ONLY
                            </button>
                            <button id="print-friday-opt" class="print-opt-btn" style="height: 60px; font-weight: 800; font-size: 0.9rem; background: #db2777; border: none; color: white; border-radius: 12px; cursor: pointer; transition: transform 0.2s;">
                                FRIDAY ONLY
                            </button>
                        </div>
                    </div>
                    <style>
                        .print-opt-btn:hover { transform: translateY(-3px); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
                        .print-opt-btn:active { transform: translateY(0); }
                    </style>
                `;

                window.App.openModal('Print Routine', modalBody, null);

                modalBody.querySelector('#print-full-opt').onclick = () => {
                    printFullRoutine();
                    window.App.closeModal();
                };
                modalBody.querySelector('#print-regular-opt').onclick = () => {
                    printRoutine('Regular');
                    window.App.closeModal();
                };
                modalBody.querySelector('#print-friday-opt').onclick = () => {
                    printRoutine('Friday');
                    window.App.closeModal();
                };
            }

            function printRoutine(dayType) {
                const schoolInfo = window.Store.getSettings();
                const title = dayType === 'Regular' ? 'REGULAR CLASS ROUTINE (Mon-Thu)' : 'FRIDAY CLASS ROUTINE';
                generatePrintWindow(schoolInfo, [{ type: dayType, title: `${fullClassName} ${title} ` }]);
            }

            function printFullRoutine() {
                const schoolInfo = window.Store.getSettings();
                const schedules = [
                    { type: 'Regular', title: 'Regular Schedule (Monday to Thursday)' },
                    { type: 'Friday', title: 'Friday Schedule' }
                ];
                generatePrintWindow(schoolInfo, schedules);
            }

            function generatePrintWindow(schoolInfo, schedules) {
                let printFrame = document.getElementById('routine-print-frame');
                if (printFrame) printFrame.remove();

                printFrame = document.createElement('iframe');
                printFrame.id = 'routine-print-frame';
                printFrame.style.position = 'fixed';
                printFrame.style.right = '0';
                printFrame.style.bottom = '0';
                printFrame.style.width = '0';
                printFrame.style.height = '0';
                printFrame.style.border = 'none';
                document.body.appendChild(printFrame);

                const periodsList = schoolInfo.periods || [];
                const tablesHtml = schedules.map(sched => {
                    const pList = periodsList.filter(p => p.dayType === sched.type || (!p.dayType && sched.type === 'Regular'))
                        .sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));

                    const rowsHtml = pList.map(p => {
                        const isBreak = (p.name || '').toLowerCase().includes('break') || (p.name || '').toLowerCase().includes('assembly');
                        const assignments = classSlots[p.periodNumber] || [];
                        const relevant = assignments.filter(a => a.dayType === sched.type || a.dayType === 'Both' || (!a.dayType && sched.type === 'Regular'));

                        return `
                            <tr>
                                <td>${p.name}</td>
                                <td>${isBreak ? '—' : relevant.map(r => r.teacherName).join(', ') || '—'}</td>
                                <td>${isBreak ? '—' : relevant.map(r => r.subjectName).join(', ') || '—'}</td>
                                <td>${p.startTime} - ${p.endTime}</td>
                                <td>${isBreak ? '—' : relevant.map(r => r.teachingDays).join(', ') || '—'}</td>
                            </tr>
                         `;
                    }).join('');

                    return `<div class="schedule-section"><h3 class="schedule-title">${sched.title}</h3><table><thead><tr><th>Period</th><th>Teacher</th><th>Subject</th><th>Timing</th><th>Days</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
                }).join('');

                const printDoc = printFrame.contentWindow.document;
                printDoc.write(`
                <html><head><title>Routine - ${fullClassName}</title><style>@page { size: legal portrait; margin: 6mm; } body { font-family: 'Segoe UI', Arial, sans-serif; padding: 2px; color: #333; margin: 0; } .header { text-align: center; margin-bottom: 5px; border-bottom: 2px solid #333; padding-bottom: 2px; } .header h1 { margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 1px; } .schedule-section { margin-bottom: 10px; text-align: center; } .schedule-title { margin: 3px auto; font-size: 13px; color: #000; text-transform: uppercase; border-bottom: 2px solid #000; display: inline-block; font-weight: 800; } table { width: 95%; margin: 5px auto; border-collapse: collapse; } th, td { border: 1.5px solid #000; padding: 4px; text-align: center; white-space: nowrap; font-size: 11px; } th { background: #eeeeee; font-weight: 800; text-transform: uppercase; } .footer { margin-top: 50px; display: flex; justify-content: space-between; padding: 0 40px; } .sig-box { display: inline-block; width: auto; border-top: 2px solid #000; text-align: center; padding: 5px 10px 0 10px; font-size: 10px; font-weight: 800; text-transform: uppercase; }</style></head>
                    <body><div class="header"><h1>${schoolInfo.schoolName}</h1><div style="font-size: 15px; font-weight: 700; margin-top: 2px; color: #000;">Class: ${className} &nbsp;&nbsp;&nbsp;&nbsp; Section: ${section || 'N/A'}</div></div>${tablesHtml}<div class="footer"><div class="sig-box">Class Incharge</div><div class="sig-box">Principal Signature</div></div></body></html>
                `);
                printDoc.close();
                setTimeout(() => { printFrame.contentWindow.focus(); printFrame.contentWindow.print(); setTimeout(() => printFrame.remove(), 1000); }, 500);
            }
            restoreScrolls();
        }
        function openAssignmentModal(entry = null, activeClass = '', activeSection = '') {
            const isEdit = !!entry;
            const settings = window.Store.getSettings();
            const periods = settings.periods || [];
            const teachers = window.Store.getTeachers();
            const { classList } = getSolvedFullTimetable();
            const subjectsMap = settings.subjectsByClass || {};
            const classKeyForSubjects = `${activeClass}|${activeSection}`;
            const classSubjects = subjectsMap[classKeyForSubjects] || [];
            const activeClassKey = `${activeClass}|${activeSection}`;

            const formContainer = document.createElement('div');
            formContainer.innerHTML = `
                <div style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem;" >
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                        <div class="form-group">
                            <label style="font-weight: 700; margin-bottom: 0.5rem; display: block;">Select Day Type</label>
                            <select id="modal-day-type" class="form-control" style="font-weight: 700; border: 2px solid #e2e8f0;">
                                <option value="Regular" ${entry && (entry.dayType === 'Regular' || !entry.dayType) ? 'selected' : ''}>Regular (Mon-Thu)</option>
                                <option value="Friday" ${entry && entry.dayType === 'Friday' ? 'selected' : ''}>Friday</option>
                                <option value="Both" ${entry && entry.dayType === 'Both' ? 'selected' : ''}>Both</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label style="font-weight: 700; margin-bottom: 0.5rem; display: block;">Period Name</label>
                            <select id="modal-period-select" class="form-control" required style="font-weight: 700; border: 2px solid #e2e8f0;">
                                <option value="">Select Period</option>
                            </select>
                        </div>
                    </div>
                    
                    <datalist id="grouptag-list">
                        ${[...new Set(teachers.flatMap(t => (t.loadAssignments || []).map(l => l.groupTag).filter(g => g)))].map(g => `<option value="${g}">`).join('')}
                    </datalist>

            <div id="modal-global-selection" style="padding: 1rem; background: #eef2ff; border: 2.5px solid #4f46e5; border-radius: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group" style="margin: 0;">
                    <label style="font-weight: 800; color: #4338ca; margin-bottom: 0.5rem; display: block; font-size: 0.9rem;">SELECT TEACHER</label>
                    <input list="teacher-list" id="modal-global-teacher" class="form-control" required style="font-weight: 700; border: 2px solid #4f46e5; height: 45px;" placeholder="Select or Type Name" value="${entry && entry.teacherName !== '—' ? entry.teacherName : ''}">
                    <datalist id="teacher-list">
                        ${teachers.map(t => `<option value="${t.name}">`).join('')}
                    </datalist>
                </div>
                <div class="form-group" style="margin: 0;">
                    <label style="font-weight: 800; color: #4338ca; margin-bottom: 0.5rem; display: block; font-size: 0.9rem;">NO. OF SUBJECTS</label>
                    <select id="multi-subject-count" class="form-control" style="font-weight: 700; border: 2px solid #4f46e5; height: 45px;">
                        <option value="1">1 Subject</option>
                        <option value="2">2 Subjects</option>
                        <option value="3">3 Subjects</option>
                        <option value="4">4 Subjects</option>
                    </select>
                </div>
            </div>

                    <div id="subject-rows-container"></div>

                    <div id="lock-container" style="padding: 1rem; background: ${entry && entry.isLocked ? '#fef2f2' : '#f0fdf4'}; border: 2px solid ${entry && entry.isLocked ? '#ef4444' : '#22c55e'}; border-radius: 12px; display: flex; align-items: center; justify-content: space-between; transition: all 0.3s;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div id="lock-icon-box" style="width: 40px; height: 40px; border-radius: 10px; background: ${entry && entry.isLocked ? '#ef4444' : '#22c55e'}; color: white; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; transition: background 0.3s;">
                                <ion-icon name="${entry && entry.isLocked ? 'lock-closed-outline' : 'lock-open-outline'}"></ion-icon>
                            </div>
                            <div>
                                <label for="modal-lock-slot" style="margin: 0; font-weight: 800; color: ${entry && entry.isLocked ? '#991b1b' : '#166534'}; cursor: pointer; display: block;">${entry && entry.isLocked ? 'Slot is LOCKED' : 'Slot is UNLOCKED'}</label>
                                <span style="font-size: 0.7rem; color: ${entry && entry.isLocked ? '#b91c1c' : '#15803d'}; font-weight: 700;">${entry && entry.isLocked ? 'Prevent randomization for this specific period' : 'Auto-solver can move this slot'}</span>
                            </div>
                        </div>
                        <label class="switch" style="position: relative; display: inline-block; width: 50px; height: 26px;">
                            <input type="checkbox" id="modal-lock-slot" ${entry && entry.isLocked ? 'checked' : ''} style="opacity: 0; width: 0; height: 0;">
                            <span class="slider round" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #cbd5e1; transition: .4s; border-radius: 34px;"></span>
                        </label>
                    </div>
                </div>

                <style>
                    .switch input:checked + .slider {background-color: #ef4444; } /* Red when locked */
                    .switch input:focus + .slider {box-shadow: 0 0 1px #ef4444; }
                    .switch input:checked + .slider:before {transform: translateX(24px); }
                    .slider:before {position: absolute; content: ""; height: 18px; width: 18px; left: 4px; bottom: 4px; background-color: white; transition: .4s; border-radius: 50%; }
                </style>
            `;

            const footer = document.createElement('div');
            footer.style.display = 'flex';
            footer.style.gap = '10px';
            footer.style.width = '100%';
            footer.innerHTML = `
                <button class="btn btn-secondary" style="flex: 1;" onclick="window.App.closeModal()" > Cancel</button>
                    <button class="btn btn-primary" id="save-assignment" style="flex: 1; font-weight: 700;">${isEdit ? 'Update Assignment' : 'Save Assignments'}</button>
            `;

            window.App.openInteractiveModal(isEdit ? 'Modify Teaching Assignment' : 'Add New Class Assignment', formContainer, footer);

            const teacherInput = document.getElementById('modal-global-teacher');
            const rowsContainer = document.getElementById('subject-rows-container');

            teacherInput.addEventListener('change', () => {
                const name = (teacherInput.value || '').trim();
                const tNode = teachers.find(t => (t.name || '').trim() === name);
                if (!tNode) return;

                // Intelligent Fetching for Modal
                const firstRowSub = rowsContainer.querySelector('.subject-select');
                if (firstRowSub && !firstRowSub.value) {
                    const existingLoad = (tNode.loadAssignments || []).find(l => (l.className || '').startsWith(activeClass));
                    if (existingLoad && existingLoad.subject) {
                        firstRowSub.value = existingLoad.subject;
                    } else if (tNode.subject) {
                        firstRowSub.value = tNode.subject;
                    }
                }
            });

            const periodSelect = document.getElementById('modal-period-select');
            const dayTypeSelect = document.getElementById('modal-day-type');

            // Toggle Lock UI
            const lockCheck = document.getElementById('modal-lock-slot');
            const lockContainer = document.getElementById('lock-container');
            const lockIconBox = document.getElementById('lock-icon-box');
            const lockLabel = lockContainer.querySelector('label');
            const lockSpan = lockContainer.querySelector('span');
            const lockIcon = lockIconBox.querySelector('ion-icon');

            lockCheck.addEventListener('change', () => {
                if (lockCheck.checked) {
                    lockContainer.style.background = '#fef2f2';
                    lockContainer.style.borderColor = '#ef4444';
                    lockIconBox.style.background = '#ef4444';
                    lockLabel.style.color = '#991b1b';
                    lockLabel.textContent = 'Slot is LOCKED';
                    lockSpan.style.color = '#b91c1c';
                    lockSpan.textContent = 'Prevent randomization for this specific period';
                    lockIcon.setAttribute('name', 'lock-closed-outline');
                } else {
                    lockContainer.style.background = '#f0fdf4';
                    lockContainer.style.borderColor = '#22c55e';
                    lockIconBox.style.background = '#22c55e';
                    lockLabel.style.color = '#166534';
                    lockLabel.textContent = 'Slot is UNLOCKED';
                    lockSpan.style.color = '#15803d';
                    lockSpan.textContent = 'Auto-solver can move this slot';
                    lockIcon.setAttribute('name', 'lock-open-outline');
                }
            });

            const refreshPeriodOptions = () => {
                const selectedDay = dayTypeSelect.value;
                const currentVal = entry ? entry.periodNumber : periodSelect.value;

                const filteredPeriods = periods.filter(p =>
                    selectedDay === 'Both' ? (p.dayType === 'Regular' || !p.dayType) :
                        selectedDay === 'Regular' ? (p.dayType === 'Regular' || !p.dayType) :
                            p.dayType === 'Friday'
                );

                filteredPeriods.sort((a, b) => {
                    const tA = (a.startTime || '00:00');
                    const tB = (b.startTime || '00:00');
                    return tA.localeCompare(tB);
                });

                periodSelect.innerHTML = '<option value="">Select Period</option>' +
                    filteredPeriods.map(p => {
                        return `<option value="${p.periodNumber}" ${currentVal == p.periodNumber ? 'selected' : ''}> ${p.name || 'Period ' + p.periodNumber} (${p.startTime} - ${p.endTime})</option> `;
                    }).join('');
            };

            const renderRows = (count) => {
                rowsContainer.innerHTML = '';
                for (let i = 0; i < count; i++) {
                    const row = document.createElement('div');
                    row.className = 'subject-row';
                    row.style.cssText = `padding: 1rem; background: #f1f5f9; border-radius: 8px; margin-bottom: 1rem; border: 1px solid #cbd5e1; display: grid; grid-template-columns: 1.5fr 1fr 80px 1.2fr; gap: 1rem; align-items: flex-end;`;
                    row.innerHTML = `
                        <div class="form-group" style="margin: 0;">
                            <label style="font-size: 0.8rem; font-weight: 700; color: #475569;">Subject ${count > 1 ? i + 1 : ''}</label>
                            <input list="subject-list-${i}" class="form-control subject-select" required style="height: 40px; font-weight: 600;" placeholder="Select/Type Subject" value="${entry && i === 0 ? (entry.subjectName || '') : ''}">
                            <datalist id="subject-list-${i}">
                                ${classSubjects.map(sub => `<option value="${sub}">`).join('')}
                            </datalist>
                        </div>
                        <div class="form-group" style="margin: 0;">
                            <label style="font-size: 0.8rem; font-weight: 700; color: #475569;">Days</label>
                            <select class="form-control days-select" required style="height: 40px; font-weight: 600;">
                                <option value="5 days" ${entry && entry.teachingDays == '5 days' && i === 0 ? 'selected' : ''}>5 Days</option>
                                <option value="6 days" ${entry && entry.teachingDays == '6 days' && i === 0 ? 'selected' : ''}>6 Days</option>
                                <option value="4 days" ${entry && entry.teachingDays == '4 days' && i === 0 ? 'selected' : ''}>4 Days</option>
                                <option value="3 days" ${entry && entry.teachingDays == '3 days' && i === 0 ? 'selected' : ''}>3 Days</option>
                                <option value="2 days" ${entry && entry.teachingDays == '2 days' && i === 0 ? 'selected' : ''}>2 Days</option>
                                <option value="1 day" ${entry && entry.teachingDays == '1 day' && i === 0 ? 'selected' : ''}>1 Day</option>
                            </select>
                        </div>
                        <div class="form-group" style="margin: 0;">
                            <label style="font-size: 0.8rem; font-weight: 700; color: #475569;">Qty</label>
                            <input type="number" class="form-control qty-input" step="0.1" value="${entry && i === 0 ? (entry.count || 1.0) : 1.0}" style="height: 40px; font-weight: 700; text-align: center; border: 2px solid #cbd5e1;">
                        </div>
                        <div class="form-group" style="margin: 0;">
                            <label style="font-size: 0.8rem; font-weight: 700; color: #475569;">Combined With Class</label>
                            <select class="form-control combine-select" style="font-size: 0.75rem; height: 40px;">
                                <option value="">None</option>
                                ${classList.filter(c => c.key !== activeClassKey).map(c => `<option value="${c.key}" ${entry && entry.combineWith === c.key && i === 0 ? 'selected' : ''}>${c.name} ${c.section}</option>`).join('')}
                            </select>
                        </div>
                         <div class="form-group" style="margin: 0;">
                            <label style="font-size: 0.8rem; font-weight: 700; color: #475569;">Sync / Pair ID</label>
                            <input list="grouptag-list" class="form-control grouptag-input" placeholder="e.g. bio-comp" value="${entry && entry.groupTag && i === 0 ? entry.groupTag : ''}" style="font-size: 0.75rem; height: 40px; border: 2px dashed #6366f1;">
                        </div>
            `;
                    rowsContainer.appendChild(row);
                }
            };

            const toggleBreakView = () => {
                const periodNum = periodSelect.value;
                const selectedDay = dayTypeSelect.value;
                const pNode = periods.find(p => p.periodNumber == periodNum && (selectedDay === 'Friday' ? p.dayType === 'Friday' : (p.dayType === 'Regular' || !p.dayType)));
                const isBreak = pNode && ((pNode.name || '').toLowerCase().includes('break') || (pNode.name || '').toLowerCase().includes('assembly'));
                const globalSelection = document.getElementById('modal-global-selection');
                if (isBreak) {
                    rowsContainer.style.display = 'none';
                    if (globalSelection) globalSelection.style.display = 'none';
                } else {
                    rowsContainer.style.display = 'block';
                    if (globalSelection) globalSelection.style.display = 'grid';
                }
            };

            dayTypeSelect.addEventListener('change', () => { refreshPeriodOptions(); toggleBreakView(); });
            periodSelect.addEventListener('change', toggleBreakView);
            refreshPeriodOptions();
            toggleBreakView();

            if (!isEdit) {
                const countSelect = document.getElementById('multi-subject-count');
                countSelect.addEventListener('change', () => renderRows(parseInt(countSelect.value)));
                renderRows(1);
            } else {
                renderRows(1);
            }

            document.getElementById('save-assignment').addEventListener('click', () => {
                const dayTypeSelected = dayTypeSelect.value;
                const periodNum = periodSelect.value;
                if (!periodNum) return alert('Please select a Period');

                const pNode = periods.find(p => p.periodNumber == periodNum && (dayTypeSelected === 'Friday' ? p.dayType === 'Friday' : (dayTypeSelected === 'Regular' || !p.dayType)));
                const isBreak = pNode && ((pNode.name || '').toLowerCase().includes('break') || (pNode.name || '').toLowerCase().includes('assembly'));

                const rows = document.querySelectorAll('.subject-row');
                const tName = document.getElementById('modal-global-teacher').value;
                if (!tName && !isBreak) return alert('Please select a Teacher');

                const newEntries = [];
                let currentTeachers = window.Store.getTeachers();

                // Clear old workload for THIS class/period/subject if editing
                if (isEdit && entry && entry.teacherName !== '—') {
                    currentTeachers = currentTeachers.map(t => {
                        if ((t.name || '').trim() === (entry.teacherName || '').trim()) {
                            const filtered = (t.loadAssignments || []).filter(l =>
                                !(l.className === `${activeClass}|${activeSection}` &&
                                    l.periodName === pNode.name &&
                                    l.subject === entry.subject
                                )
                            );
                            return { ...t, loadAssignments: filtered };
                        }
                        return t;
                    });
                }

                if (isBreak) {
                    newEntries.push({ id: isEdit ? entry.id : Date.now(), className: activeClass, section: activeSection, periodNumber: periodNum, dayType: dayTypeSelected, isLocked: document.getElementById('modal-lock-slot').checked, teacherName: '—', subjectName: '—', teachingDays: '—' });
                } else {
                    const isMulti = rows.length > 1;
                    const generatedGroupTag = isMulti ? `joint_${Date.now()}` : null;

                    rows.forEach((row, i) => {
                        const sName = row.querySelector('.subject-select').value;
                        const days = row.querySelector('.days-select').value;
                        const qty = parseFloat(row.querySelector('.qty-input').value) || 1.0;
                        const combineWith = row.querySelector('.combine-select').value;
                        const manualGroupTag = row.querySelector('.grouptag-input').value;
                        if (!sName) return;

                        const thisLid = (isEdit && i === 0 && entry && entry.lid) ? entry.lid : ('lid_' + Date.now() + '_' + i + '_' + Math.random().toString(36).substr(2, 6));

                        const groupTagToUse = manualGroupTag || ((isEdit && entry && entry.groupTag) ? entry.groupTag : generatedGroupTag);

                        newEntries.push({
                            id: (isEdit && i === 0) ? entry.id : Date.now() + i,
                            lid: thisLid,
                            className: activeClass,
                            section: activeSection,
                            periodNumber: periodNum,
                            dayType: dayTypeSelected,
                            isLocked: document.getElementById('modal-lock-slot').checked,
                            teacherName: tName,
                            subjectName: sName,
                            teachingDays: days,
                            count: qty,
                            combineWith: combineWith,
                            groupTag: groupTagToUse
                        });

                        currentTeachers = currentTeachers.map(t => {
                            if ((t.name || '').trim() === (tName || '').trim()) {
                                const loads = [...(t.loadAssignments || [])];
                                // Match by class AND slot AND subject for specific updates
                                const existingIdx = loads.findIndex(l => {
                                    const normalizedLClass = (l.className || '').replace(/\s/g, '');
                                    const normalizedActive = `${activeClass}|${activeSection}`.replace(/\s/g, '');
                                    return normalizedLClass === normalizedActive &&
                                        String(l.periodSlot) === String(periodNum) &&
                                        l.subject === sName;
                                });
                                const currentLid = (isEdit && entry && entry.lid) ? entry.lid : ('lid_' + Math.random().toString(36).substr(2, 9));
                                const newLoad = {
                                    lid: currentLid,
                                    className: `${activeClass}|${activeSection}`,
                                    subject: sName,
                                    count: qty,
                                    teachingDays: days,
                                    periodSlot: periodNum,
                                    combineWith: combineWith,
                                    groupTag: groupTagToUse
                                };
                                if (existingIdx !== -1) loads[existingIdx] = newLoad;
                                else loads.push(newLoad);
                                return { ...t, loadAssignments: loads };
                            }
                            return t;
                        });
                    });
                }

                // SYNC PEERS SHARING GROUPTAG (Paired Subjects)
                const activeGroupTag = (newEntries.length > 0) ? newEntries[0].groupTag : null;
                if (activeGroupTag) {
                    const targetPeriod = parseInt(periodNum);
                    const isLocked = document.getElementById('modal-lock-slot').checked;

                    // 1. Update Teacher Loads
                    currentTeachers = currentTeachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        let changed = false;
                        loads.forEach(l => {
                            if (l.groupTag === activeGroupTag && l.periodSlot !== targetPeriod) {
                                l.periodSlot = targetPeriod;
                                changed = true;
                            }
                        });
                        return changed ? { ...t, loadAssignments: loads } : t;
                    });
                }

                window.Store.saveTeachers(currentTeachers);
                const allTimetable = window.Store.getTimetable();

                if (activeGroupTag) {
                    const targetPeriod = parseInt(periodNum);
                    const isLocked = document.getElementById('modal-lock-slot').checked;
                    allTimetable.forEach(e => {
                        if (e.groupTag === activeGroupTag) {
                            e.periodNumber = targetPeriod;
                            e.isLocked = isLocked;
                            if (dayTypeSelected !== 'Both' && e.dayType !== 'Both') e.dayType = dayTypeSelected;
                        }
                    });
                }

                if (isEdit) {
                    const idx = allTimetable.findIndex(e => e.id === entry.id);
                    if (idx !== -1) allTimetable[idx] = newEntries[0];
                } else {
                    allTimetable.push(...newEntries);
                }
                window.Store.saveTimetable(allTimetable);
                window.App.closeModal();

                renderTeacherList(activeClass, activeSection);
            });
        }
        window.App.openAssignmentModal = openAssignmentModal;

        window.App.resetSingleAssignment = (lid) => {
            if (!confirm('Reset this assignment to "Auto"? It will be unlocked and moved by the randomizer.')) return;

            const currentTeachers = window.Store.getTeachers();
            const uTeachers = currentTeachers.map(t => {
                const loads = [...(t.loadAssignments || [])];
                const lIdx = loads.findIndex(l => l.lid === lid);
                if (lIdx !== -1) {
                    loads[lIdx].periodSlot = null; // Unlock
                    return { ...t, loadAssignments: loads };
                }
                return t;
            });
            window.Store.saveTeachers(uTeachers);

            const allTimetable = window.Store.getTimetable();
            const updatedTimetable = allTimetable.filter(entry => entry.lid !== lid);
            window.Store.saveTimetable(updatedTimetable);

            // Re-render whichever view is active
            if (lastActiveView.name) {
                renderTeacherList(lastActiveView.name, lastActiveView.section);
            } else {
                renderTeacherStaffManagement('class-tt');
            }
        };
        window.App.deleteSolvedAssignment = (id, classKey) => {
            if (!confirm('Delete this assignment?')) return;
            const allTimetable = window.Store.getTimetable();
            const filtered = allTimetable.filter(e => String(e.id) !== String(id));
            window.Store.saveTimetable(filtered);

            // Refresh views
            if (lastActiveView.name) renderTeacherList(lastActiveView.name, lastActiveView.section);
        };
        window.printTeacherModule = function (type) {
            const activeTab = container.querySelector('.tab-btn.active')?.id;
            let sourceArea = document.querySelector('.scrollable-table-container');

            if (type === 'extra-tt') sourceArea = document.getElementById('substitution-details-container');
            if (type === 'class-schedule') sourceArea = document.getElementById('printable-schedule-area');
            if (type === 'class-tt') sourceArea = document.getElementById('table-classwise-tt-main')?.parentElement;
            if (type === 'teacher-tt') sourceArea = document.querySelector('.teacher-tt-container')?.querySelector('.scrollable-table-container');

            if (!sourceArea) return alert("Print source area not found.");

            const clonedContainer = sourceArea.cloneNode(true);

            // Cleanup for print
            clonedContainer.style.maxHeight = 'none';
            clonedContainer.style.overflow = 'visible';
            clonedContainer.style.boxShadow = 'none';
            clonedContainer.style.border = 'none';
            if (clonedContainer.classList.contains('scrollable-table-container')) {
                clonedContainer.classList.remove('scrollable-table-container');
            }

            const table = clonedContainer.querySelector('table');
            if (table) {
                table.style.minWidth = '100%';
                table.style.border = '2px solid #000';
            }

            // Force borders for black and white printing and REMOVE sticky/fixed dimensions
            clonedContainer.querySelectorAll('th, td, div, tr').forEach(el => {
                el.style.position = 'static'; // Remove sticky!
                el.style.left = 'auto';
                el.style.zIndex = 'auto';
                el.style.height = 'auto'; // AUTO FIT HEIGHT
                el.style.minHeight = '0';
                if (el.tagName === 'TH' || el.tagName === 'TD') {
                    el.style.border = '1px solid #000';
                    el.style.color = '#000';
                    el.style.backgroundColor = '#fff';
                    el.style.width = 'auto'; // Let it flow
                    el.style.minWidth = '0';
                }
                // REMOVE BOXES AROUND ITEMS FOR PRINT
                if (el.tagName === 'DIV' && el.style.border) {
                    el.style.border = 'none';
                    el.style.boxShadow = 'none';
                    el.style.background = 'transparent';
                    el.style.padding = '0';
                    el.style.margin = '2px 0';
                }
            });

            // CRITICAL: Remove all buttons and no-print elements
            clonedContainer.querySelectorAll('button, .no-print').forEach(b => b.remove());

            const printContents = clonedContainer.innerHTML;
            const schoolInfo = window.Store.getSettings().schoolInfo || {};
            let title = '';
            if (type === 'workload') title = 'STAFF WORKLOAD & PERIOD ASSIGNMENTS';
            else if (type === 'class-tt') title = 'CLASS WISE COMPREHENSIVE TIMETABLE';
            else if (type === 'teacher-tt') title = 'TEACHER-WISE MASTER CLASS ROUTINE';
            else if (type === 'extra-tt') title = 'DAILY SUBSTITUTION & EXTRA DUTY CHART';
            else if (type === 'class-schedule') title = 'CLASS-WISE WEEKLY SCHEDULE';

            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                    <head>
                        <title>Print - ${title}</title>
                        <style>
                            @page { size: 13in 8.5in; margin: 0.3in; }
                            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 10px; color: #000; }
                            .print-header { text-align: center; margin-bottom: 1.5rem; border-bottom: 3px solid #000; padding-bottom: 0.5rem; }
                            .school-name { font-size: 1.8rem; font-weight: 800; text-transform: uppercase; margin: 0; }
                            .doc-title { font-size: 1.1rem; font-weight: 700; background: #000; color: #fff; display: inline-block; padding: 4px 15px; border-radius: 4px; margin-top: 5px; }
                            table { width: 100%; border-collapse: collapse; table-layout: auto; }
                            th, td { border: 1px solid #000 !important; padding: 6px 4px; font-size: 0.75rem; text-align: center; }
                            th { background-color: #f2f2f2 !important; font-weight: 950; }
                            th:nth-child(1), td:nth-child(1) { width: 1% !important; white-space: nowrap !important; }
                            th:nth-child(2), td:nth-child(2) { width: auto !important; white-space: nowrap !important; text-align: left !important; padding-left: 10px !important; }
                            @media print {
                                .no-print { display: none; }
                                * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                            }
                            .edit-banner { background: #fee2e2; color: #991b1b; padding: 10px; text-align: center; font-weight: 800; margin-bottom: 10px; border-radius: 8px; border: 2px solid #ef4444; }
                        </style>
                    </head>
                    <body contenteditable="true">
                        <div class="no-print edit-banner">
                            EDITABLE PRINT PREVIEW ACTIVE: You can modify any text below. <br>
                            Click "PRINT NOW" button or press Ctrl+P to print.
                            <button onclick="window.print()" style="margin-left: 20px; background: #000; color: #fff; border: none; padding: 5px 15px; border-radius: 4px; cursor: pointer; font-weight: 900;">PRINT NOW</button>
                        </div>
                        <div class="print-header">
                            <h1 class="school-name">${schoolInfo.name || 'SCHOOL MANAGEMENT SYSTEM'}</h1>
                            <div class="doc-title">${title}</div>
                        </div>
                        ${printContents}
                        <div style="margin-top: 30px; display: flex; justify-content: space-between; font-weight: 800; font-size: 0.9rem;">
                            <span>Printed on: ${new Date().toLocaleDateString()}</span>
                            <span>Principal Signature: ___________________</span>
                        </div>
                    </body>
                </html>
                `);
            printWindow.document.close();
            // Removed automatic print/close for manual editing
        };

        function openInteractiveTimetable(className, section) {
            const settings = window.Store.getSettings();
            const allPeriods = settings.periods || [];
            const classPeriodOverrides = settings.classPeriodOverrides || {};
            const { solvedResults, classList } = getSolvedFullTimetable();
            const classKey = `${className}|${section}`;
            const classSlots = solvedResults[classKey] || Array.from({ length: 9 }, () => []);

            const modalContent = document.createElement('div');
            modalContent.innerHTML = `
                <div style="display: flex; gap: 20px; height: 75vh;">
                    ${['Regular', 'Friday'].map(type => {
                const typePeriods = allPeriods.filter(p => p.dayType === type || (!p.dayType && type === 'Regular'));
                typePeriods.sort((a, b) => timeToMin(a.startTime) - timeToMin(b.startTime));

                return `
                        <div style="flex: 1; display: flex; flex-direction: column; background: #f8fafc; border-radius: 12px; padding: 1rem; border: 1px solid #e2e8f0;">
                            <h3 style="text-align: center; margin-bottom: 1rem; color: #334155; border-bottom: 2px solid #cbd5e1; padding-bottom: 0.5rem;">${type} Schedule</h3>
                            <div style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px;">
                                ${typePeriods.map(p => {
                    const overrideKey = `${className}|${section}|${type}|${p.periodNumber}`;
                    const override = classPeriodOverrides[overrideKey];
                    const periodName = override ? override.name : p.name;
                    const periodStartTime = override ? override.startTime : p.startTime;
                    const periodEndTime = override ? override.endTime : p.endTime;

                    const isBreak = (periodName || '').toLowerCase().includes('break') || (periodName || '').toLowerCase().includes('assembly');
                    const assignments = classSlots[p.periodNumber] || [];
                    const relevantAssigns = assignments.filter(a =>
                        a.dayType === type || a.dayType === 'Both' || (!a.dayType && type === 'Regular')
                    );

                    return `
                                    <div class="period-drop-zone" data-period="${p.periodNumber}" data-daytype="${type}" data-classkey="${classKey}"
                                         style="background: ${isBreak ? '#fffbeb' : 'white'}; border: 2px dashed #cbd5e1; border-radius: 8px; padding: 10px; min-height: 80px; transition: all 0.2s;">
                                        <div style="font-size: 0.75rem; font-weight: 800; color: #64748b; margin-bottom: 5px; display: flex; justify-content: space-between; align-items: center;">
                                            <span>${periodName}</span>
                                            <div style="display: flex; align-items: center; gap: 5px;">
                                                <span>${periodStartTime} - ${periodEndTime}</span>
                                                <button class="icon-btn" style="color: #64748b; padding: 2px;" onclick="window.App.openPeriodOverrideModal('${className}', '${section}', '${type}', ${p.periodNumber}, '${periodName}', '${periodStartTime}', '${periodEndTime}')">
                                                    <ion-icon name="create-outline"></ion-icon>
                                                </button>
                                            </div>
                                        </div>
                                        ${isBreak ? '<div style="text-align: center; color: #d97706; font-weight: 700; font-size: 0.8rem;">BREAK / ASSEMBLY</div>' :
                            relevantAssigns.map(a => `
                                            <div class="draggable-item" draggable="true" data-id="${a.id}" data-lid="${a.lid}" data-classkey="${classKey}" data-pnum="${p.periodNumber}"
                                                 style="background: ${a.isLocked ? '#e0e7ff' : '#fff7ed'}; border: 1px solid ${a.isLocked ? '#6366f1' : '#fdba74'}; border-left: 4px solid ${a.isLocked ? '#4338ca' : '#ea580c'}; padding: 6px; border-radius: 6px; cursor: grab; margin-bottom: 5px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); position: relative; padding-right: 25px;">
                                                
                                                 <button class="reset-assignment-btn" data-lid="${a.lid}" title="Unlock / Reset to Auto" 
                                                    style="position: absolute; top: 2px; right: 2px; background: none; border: none; color: #94a3b8; cursor: pointer; padding: 2px; z-index: 10;">
                                                    <ion-icon name="refresh-circle-outline" style="font-size: 1.1rem;"></ion-icon>
                                                </button>

                                                <div style="font-weight: 800; color: #1e293b; font-size: 0.85rem;">${a.subjectName}</div>
                                                <div style="font-size: 0.75rem; color: #475569;">${a.teacherName}</div>
                                                <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px; display: flex; align-items: center; justify-content: space-between;">
                                                    <span>${a.teachingDays} | ${a.isLocked ? '<span style="color: #4338ca; font-weight: 700;">Locked</span>' : 'Auto'}</span>
                                                    <div style="display: flex; gap: 4px;">
                                                         <button class="delete-assignment-btn" data-id="${a.id}" style="border: none; background: none; color: #ef4444; cursor: pointer; padding: 0;">
                                                            <ion-icon name="trash-outline"></ion-icon>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            `).join('')
                        }
                                    </div>
                                    `;
                }).join('')}
                            </div>
                        </div>
                        `;
            }).join('')}
                </div>
                <style>
                    .period-drop-zone.drag-over { background: #f0f9ff !important; border-color: #0ea5e9 !important; transform: scale(1.01); }
                    .draggable-item.dragging { opacity: 0.5; }
                </style>
            `;

            const footer = document.createElement('div');
            footer.innerHTML = '<button class="btn btn-secondary" onclick="window.App.closeModal()">Close & Refresh</button>';

            window.App.openModal('Interactive Timetable (Drag & Drop)', modalContent, footer);

            // DnD Logic
            draggedItem = null;

            modalContent.querySelectorAll('.draggable-item').forEach(item => {
                item.addEventListener('dragstart', (e) => {
                    draggedItem = item;
                    item.classList.add('dragging');
                    e.dataTransfer.effectAllowed = 'move';
                });

                item.addEventListener('dragend', () => {
                    draggedItem = null;
                    item.classList.remove('dragging');
                    document.querySelectorAll('.period-drop-zone').forEach(z => z.classList.remove('drag-over'));
                });

                item.querySelector('.reset-assignment-btn')?.addEventListener('click', (e) => {
                    e.stopPropagation();
                    window.App.resetSingleAssignment(item.dataset.lid);
                    window.App.closeModal();
                    openInteractiveTimetable(className, section);
                });
            });

            modalContent.querySelectorAll('.period-drop-zone').forEach(zone => {
                zone.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    zone.classList.add('drag-over');
                });

                zone.addEventListener('dragleave', () => {
                    zone.classList.remove('drag-over');
                });

                zone.addEventListener('drop', (e) => {
                    e.preventDefault();
                    zone.classList.remove('drag-over');
                    if (!draggedItem) return;

                    const targetPeriod = parseInt(zone.dataset.period);
                    const targetDayType = zone.dataset.daytype;
                    const assignLid = draggedItem.dataset.lid;

                    if (zone.innerText.includes('BREAK') || zone.innerText.includes('ASSEMBLY')) {
                        alert('Cannot assign to Break/Assembly.');
                        return;
                    }

                    const teachers = window.Store.getTeachers();
                    const allTimetable = window.Store.getTimetable();

                    let updatedEntryInfo = null;
                    const uTeachers = teachers.map(t => {
                        const loads = [...(t.loadAssignments || [])];
                        const lIdx = loads.findIndex(l => l.lid === assignLid);
                        if (lIdx !== -1) {
                            loads[lIdx].periodSlot = targetPeriod;
                            updatedEntryInfo = { ...loads[lIdx], teacherName: t.name };
                            return { ...t, loadAssignments: loads };
                        }
                        return t;
                    });

                    if (!updatedEntryInfo) {
                        console.error("Could not find assignment with lid:", assignLid);
                        return;
                    }

                    window.Store.saveTeachers(uTeachers);

                    const entryIndex = allTimetable.findIndex(x => x.lid === assignLid);
                    if (entryIndex !== -1) {
                        allTimetable[entryIndex].periodNumber = targetPeriod;
                        if (allTimetable[entryIndex].dayType !== 'Both') {
                            allTimetable[entryIndex].dayType = targetDayType;
                        }
                        allTimetable[entryIndex].isLocked = true;
                    } else {
                        allTimetable.push({
                            id: Date.now(),
                            lid: assignLid,
                            className: className,
                            section: section,
                            periodNumber: targetPeriod,
                            dayType: targetDayType,
                            isLocked: true,
                            teacherName: updatedEntryInfo.teacherName,
                            subjectName: updatedEntryInfo.subject,
                            teachingDays: updatedEntryInfo.teachingDays || '5 days',
                            count: updatedEntryInfo.count || 1.0,
                            combineWith: updatedEntryInfo.combineWith || ''
                        });
                    }

                    window.Store.saveTimetable(allTimetable);
                    window.App.closeModal();
                    openInteractiveTimetable(className, section);
                });
            });
        }

        function openPeriodOverrideModal(className, section, dayType, periodNumber, currentName, startTime, endTime) {
            const overrideKey = `${className}|${section}|${dayType}|${periodNumber}`;
            const formContainer = document.createElement('div');
            formContainer.innerHTML = `
                <div style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem;">
                    <div class="form-group">
                        <label style="font-weight: 700; margin-bottom: 0.5rem; display: block;">Period Name (Override)</label>
                        <input type="text" id="override-name" class="form-control" value="${currentName}" style="font-weight: 700;">
                    </div>
                    <div style="display: flex; gap: 1rem;">
                        <div class="form-group" style="flex: 1;">
                            <label style="font-weight: 700; margin-bottom: 0.5rem; display: block;">Start Time</label>
                            <input type="text" id="override-start" class="form-control" value="${startTime}" style="font-weight: 700;">
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label style="font-weight: 700; margin-bottom: 0.5rem; display: block;">End Time</label>
                            <input type="text" id="override-end" class="form-control" value="${endTime}" style="font-weight: 700;">
                        </div>
                    </div>
                </div>
            `;

            const footer = document.createElement('div');
            footer.style.display = 'flex';
            footer.style.gap = '10px';
            footer.style.width = '100%';
            footer.innerHTML = `
                <button class="btn btn-secondary" id="reset-override" style="color: #ef4444; border-color: #fee2e2; background: #fef2f2;">Reset</button>
                <div style="flex: 1;"></div>
                <button class="btn btn-secondary" onclick="window.App.closeModal()">Cancel</button>
                <button class="btn btn-primary" id="save-override">Save</button>
            `;

            window.App.openModal('Edit Period Details', formContainer, footer);

            document.getElementById('save-override').addEventListener('click', () => {
                const settings = window.Store.getSettings();
                const overrides = settings.classPeriodOverrides || {};
                overrides[overrideKey] = {
                    name: document.getElementById('override-name').value,
                    startTime: document.getElementById('override-start').value,
                    endTime: document.getElementById('override-end').value
                };
                window.Store.saveSettings({ ...settings, classPeriodOverrides: overrides });
                window.App.closeModal();
                renderTeacherList(className, section);
            });

            document.getElementById('reset-override').addEventListener('click', () => {
                const settings = window.Store.getSettings();
                const overrides = settings.classPeriodOverrides || {};
                if (overrides[overrideKey]) {
                    delete overrides[overrideKey];
                    window.Store.saveSettings({ ...settings, classPeriodOverrides: overrides });
                }
                window.App.closeModal();
                renderTeacherList(className, section);
            });
        }

        window.App.openInteractiveTimetable = openInteractiveTimetable;
        window.App.openPeriodOverrideModal = openPeriodOverrideModal;
        window.openInteractiveTimetable = openInteractiveTimetable; // For legacy inline onclicks
    };
})();
