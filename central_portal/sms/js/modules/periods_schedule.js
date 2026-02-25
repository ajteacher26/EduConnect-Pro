/**
 * School & Class Schedule Module - Manage school timing and routine
 */

(function () {
    'use strict';

    let activeSubTab = 'school'; // 'school' or 'class'
    let selectedClassKey = '';

    const addMinutesToTime = (timeStr, minutes) => {
        const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)$/i);
        if (!match) return timeStr;
        let hours = parseInt(match[1]);
        const mins = parseInt(match[2]);
        const period = match[3].toUpperCase();
        if (period === 'PM' && hours < 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;
        const date = new Date();
        date.setHours(hours, mins + parseInt(minutes), 0, 0);
        let newHours = date.getHours();
        const newMins = String(date.getMinutes()).padStart(2, '0');
        const newPeriod = newHours >= 12 ? 'PM' : 'AM';
        newHours = newHours % 12;
        if (newHours === 0) newHours = 12;
        return `${String(newHours).padStart(2, '0')}:${newMins} ${newPeriod}`;
    };

    const initPeriodsSchedule = (container) => {
        renderSchoolScheduleView(container);
    };

    const renderSchoolScheduleView = (container) => {
        const settings = window.Store.getSettings();
        const periods = settings.periods || [];

        container.innerHTML = `
            <div class="settings-section" style="animation: fadeIn 0.4s ease-out;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; border-bottom: 2px solid #f1f5f9; padding-bottom: 1rem;">
                    <div>
                        <h3 style="margin: 0; display: flex; align-items: center; gap: 10px; color: #1e293b; font-weight: 800;">
                            <ion-icon name="color-wand-outline" style="color: #6366f1;"></ion-icon>
                            Routine Wizard
                        </h3>
                        <p style="margin: 0; color: #64748b; font-size: 0.9rem; font-weight: 600;">Generate or modify your school timing structure.</p>
                    </div>
                    <button id="clear-periods-btn" class="btn" style="background: #fee2e2; color: #ef4444; border: 2px solid #fecaca; font-weight: 800; padding: 0.5rem 1rem; border-radius: 10px;">
                         <ion-icon name="trash-outline"></ion-icon> CLEAR ALL
                    </button>
                </div>

                <div style="background: white; border: 3px solid #e2e8f0; border-radius: 20px; padding: 1.5rem; margin-bottom: 2rem;">
                    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-end;">
                         <div style="flex: 1; min-width: 150px;">
                            <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: block; margin-bottom: 8px;">Day Type</label>
                            <select id="wiz-day-type" class="form-control" style="height: 48px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 12px;">
                                <option value="Regular">Regular</option>
                                <option value="Friday">Friday</option>
                            </select>
                         </div>
                         <div style="flex: 1; min-width: 130px;">
                            <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: block; margin-bottom: 8px;">Start Time</label>
                            <input type="text" id="wiz-start-time" class="form-control" value="07:30 AM" style="height: 48px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 12px; text-align: center;">
                         </div>
                         <div style="flex: 0.6; min-width: 80px;">
                            <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: block; margin-bottom: 8px;">Periods</label>
                            <input type="number" id="wiz-period-count" class="form-control" value="8" style="height: 48px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 12px; text-align: center;">
                         </div>
                         <div style="flex: 0.7; min-width: 90px;">
                            <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: block; margin-bottom: 8px;">Mins/Per</label>
                            <input type="number" id="wiz-period-mins" class="form-control" value="35" style="height: 48px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 12px; text-align: center;">
                         </div>
                         <div style="flex: 1.5; min-width: 140px; display: flex; flex-direction: column; gap: 4px;">
                            <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: flex; align-items: center; gap: 8px;">
                                <input type="checkbox" id="wiz-include-breaks" checked style="transform: scale(1.2);"> Break After Per?
                            </label>
                            <div style="display: flex; gap: 5px;">
                                <input type="text" id="wiz-break-after" class="form-control" value="2, 4" placeholder="e.g. 2, 4" style="flex: 1; height: 40px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 10px; text-align: center; font-size: 0.8rem;">
                                <input type="number" id="wiz-break-mins" class="form-control" value="15" placeholder="Mins" style="width: 60px; height: 40px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 10px; text-align: center;">
                            </div>
                         </div>
                         <div style="flex: 1; min-width: 140px; display: flex; flex-direction: column; gap: 4px;">
                            <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: flex; align-items: center; gap: 8px;">
                                <input type="checkbox" id="wiz-include-assembly" checked style="transform: scale(1.2);"> Assembly?
                            </label>
                            <input type="number" id="wiz-assembly-mins" class="form-control" value="15" placeholder="Mins" style="height: 40px; font-weight: 800; border: 2px solid #e2e8f0; border-radius: 10px; text-align: center;">
                         </div>
                         <div style="flex: 1.2; min-width: 150px;">
                             <button id="wiz-generate-btn" class="btn btn-primary" style="height: 48px; width: 100%; border-radius: 12px; font-weight: 800; background: #1e293b; border: none; color: white;">
                                 GENERATE GRID
                             </button>
                         </div>
                    </div>
                </div>

                <div id="wizard-draft-area" style="display: none; background: #f8fafc; padding: 1.5rem; border-radius: 20px; border: 2px dashed #cbd5e1; margin-bottom: 3rem;">
                    <div style="margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 15px;">
                            <h4 id="draft-title" style="margin: 0; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 1px;"></h4>
                            <span style="background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 800;">LIVE EDITING</span>
                        </div>
                        <div style="color: #64748b; font-size: 0.8rem; font-weight: 700;">
                            Change any values below to update times instantly.
                        </div>
                    </div>
                    <div id="draft-rows-container" style="margin-bottom: 1.5rem;"></div>
                    <div style="display: flex; justify-content: flex-end; gap: 15px; margin-top: 2rem;">
                        <button id="wiz-cancel" class="btn btn-secondary" style="border-radius: 12px; font-weight: 800;">CANCEL</button>
                        <button id="wiz-save-final" class="btn btn-primary" style="background: #10b981; border: none; font-weight: 800; padding: 1rem 3rem; border-radius: 15px;">SAVE SCHEDULE</button>
                    </div>
                </div>

                <div id="school-preview-area"></div>
            </div>
        `;

        // Logic for clear, generate, etc.
        container.querySelector('#clear-periods-btn').onclick = () => {
            if (confirm('Delete all schedules?')) {
                window.Store.saveSettings({ ...settings, periods: [] });
                renderSchoolScheduleView(container);
            }
        };

        let draftData = [];

        const recalculateDraft = () => {
            const startStr = container.querySelector('#wiz-start-time').value;
            let current = startStr;
            draftData.forEach(d => {
                d.startTime = current;
                d.endTime = addMinutesToTime(current, d.duration);
                current = d.endTime;
                if (d.hasBreak) {
                    current = addMinutesToTime(current, d.breakDuration);
                }
            });
            renderDraft();
        };

        const renderDraft = () => {
            const dayType = container.querySelector('#wiz-day-type').value;
            const containerRows = container.querySelector('#draft-rows-container');

            // To prevent focus loss, we can keep track of which input was focused
            const activeElementId = document.activeElement ? document.activeElement.dataset.inputId : null;

            containerRows.innerHTML = `
                <table class="table" style="width: 100%; border-collapse: collapse; background: white; border-radius: 12px; overflow: hidden; border: 1.5px solid #e2e8f0;">
                    <thead style="background: #f1f5f9;">
                        <tr>
                            <th style="padding: 0.8rem; text-align: center; border: 1px solid #e2e8f0 !important; width: 100px; color: #475569; font-weight: 900; font-size: 0.7rem;">DURATION (MIN)</th>
                            <th style="padding: 0.8rem; text-align: left; border: 1px solid #e2e8f0 !important; color: #475569; font-weight: 900; font-size: 0.7rem;">PERIOD / ACTIVITY NAME</th>
                            <th style="padding: 0.8rem; text-align: center; border: 1px solid #e2e8f0 !important; color: #475569; font-weight: 900; font-size: 0.7rem;">TIME SLOT</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${draftData.map((d, i) => `
                            <tr style="border-bottom: 1px solid #f1f5f9; background: ${d.name === 'Assembly' ? '#fffbeb' : 'white'}">
                                <td style="padding: 0.4rem; text-align: center; border: 1px solid #f1f5f9 !important;">
                                    <input type="number" class="draft-duration" data-index="${i}" data-input-id="dur-${i}" value="${d.duration}" style="width: 75px; text-align: center; border: 2.5px solid #6366f1; border-radius: 10px; height: 42px; font-weight: 900; background: #fff; color: #1e293b;">
                                </td>
                                <td style="padding: 0.4rem; border: 1px solid #f1f5f9 !important;">
                                    <input type="text" class="draft-name" data-index="${i}" data-input-id="name-${i}" value="${d.name}" style="width: 100%; border: 2px solid #e2e8f0; border-radius: 10px; height: 42px; padding: 0 15px; font-weight: 700; background: #fff; color: #1e293b;">
                                </td>
                                <td style="padding: 0.8rem; text-align: center; font-weight: 900; font-family: 'JetBrains Mono', monospace; color: #4f46e5; border: 1px solid #f1f5f9 !important; font-size: 0.9rem; background: #f5f3ff;">
                                    ${d.startTime} - ${d.endTime}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div style="margin-top: 1rem;">
                    <button id="add-draft-row" class="btn" style="background: #f1f5f9; color: #475569; font-weight: 800; border: 2px dashed #cbd5e1; width: 100%; border-radius: 12px; padding: 10px;">
                        <ion-icon name="add-circle-outline"></ion-icon> ADD PERIOD
                    </button>
                </div>
            `;

            container.querySelector('#draft-title').innerText = `${dayType} Day Configuration`;

            // Restore focus
            if (activeElementId) {
                const el = container.querySelector(`[data-input-id="${activeElementId}"]`);
                if (el) {
                    el.focus();
                    // Set cursor to end for text inputs
                    if (el.type === 'text') {
                        const val = el.value;
                        el.value = '';
                        el.value = val;
                    }
                }
            }

            // Add input listeners
            container.querySelectorAll('.draft-duration, .draft-name').forEach(input => {
                input.oninput = (e) => {
                    const idx = e.target.dataset.index;
                    let val = e.target.value;

                    if (e.target.classList.contains('draft-duration')) draftData[idx].duration = parseInt(val) || 0;
                    if (e.target.classList.contains('draft-name')) draftData[idx].name = val;

                    recalculateDraft();
                };
            });

            container.querySelector('#add-draft-row').onclick = () => {
                const last = draftData[draftData.length - 1];
                const nextStart = last ? (last.hasBreak ? addMinutesToTime(last.endTime, last.breakDuration) : last.endTime) : (container.querySelector('#wiz-start-time').value || '08:00 AM');
                const pCount = draftData.filter(d => d.name.toLowerCase().includes('period')).length + 1;

                draftData.push({
                    name: `Period ${pCount}`,
                    duration: parseInt(container.querySelector('#wiz-period-mins').value) || 35,
                    startTime: nextStart,
                    endTime: addMinutesToTime(nextStart, 35),
                    type: dayType,
                    hasBreak: false,
                    breakDuration: 15
                });
                renderDraft();
            };
        };

        container.querySelector('#wiz-generate-btn').onclick = () => {
            const count = parseInt(container.querySelector('#wiz-period-count').value);
            const start = container.querySelector('#wiz-start-time').value;
            const type = container.querySelector('#wiz-day-type').value;
            const includeAssembly = container.querySelector('#wiz-include-assembly').checked;
            const assemblyMins = parseInt(container.querySelector('#wiz-assembly-mins').value) || 15;
            const periodMins = parseInt(container.querySelector('#wiz-period-mins').value) || 35;
            const includeBreaks = container.querySelector('#wiz-include-breaks').checked;
            const breakAfterStr = container.querySelector('#wiz-break-after').value || '';
            const breakAfterNums = breakAfterStr.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
            const breakMins = parseInt(container.querySelector('#wiz-break-mins').value) || 15;

            draftData = [];
            let current = start;

            if (includeAssembly) {
                let end = addMinutesToTime(current, assemblyMins);
                draftData.push({
                    name: `Assembly`, duration: assemblyMins, startTime: current, endTime: end, type, hasBreak: false, breakDuration: 0
                });
                current = end;
            }

            for (let i = 1; i <= count; i++) {
                let duration = periodMins;
                let end = addMinutesToTime(current, duration);
                const hasBreakAtThisPeriod = includeBreaks && breakAfterNums.includes(i);

                draftData.push({
                    name: `Period ${i}`,
                    duration,
                    startTime: current,
                    endTime: end,
                    type,
                    hasBreak: hasBreakAtThisPeriod,
                    breakDuration: breakMins
                });

                current = end;
                if (hasBreakAtThisPeriod) {
                    current = addMinutesToTime(current, breakMins);
                }
            }
            container.querySelector('#wizard-draft-area').style.display = 'block';
            renderDraft();
            window.scrollTo({ top: container.querySelector('#wizard-draft-area').offsetTop - 100, behavior: 'smooth' });
        };


        container.querySelector('#wiz-cancel').onclick = () => {
            container.querySelector('#wizard-draft-area').style.display = 'none';
        };

        container.querySelector('#wiz-save-final').onclick = () => {
            if (draftData.length === 0) return;
            const dayType = draftData[0].type;
            const currentOtherPeriods = (settings.periods || []).filter(p => p.dayType !== dayType);
            const finalPeriods = [];
            let pNum = 1;

            draftData.forEach(d => {
                finalPeriods.push({
                    dayType, periodNumber: pNum++, name: d.name, startTime: d.startTime, duration: d.duration, endTime: d.endTime
                });
                if (d.hasBreak) {
                    const bStart = d.endTime;
                    const bEnd = addMinutesToTime(bStart, d.breakDuration);
                    finalPeriods.push({
                        dayType, periodNumber: pNum++, name: 'Break', startTime: bStart, duration: d.breakDuration, endTime: bEnd
                    });
                }
            });

            window.Store.saveSettings({ ...settings, periods: [...currentOtherPeriods, ...finalPeriods] });
            alert('Schedule saved successfully!');
            renderSchoolScheduleView(container);
        };

        // Render Preview Area with Modify functionality
        const renderPreview = () => {
            const currentPeriods = window.Store.getSettings().periods || [];
            if (currentPeriods.length === 0) {
                container.querySelector('#school-preview-area').innerHTML = '';
                return;
            }

            container.querySelector('#school-preview-area').innerHTML = `
                <div style="margin-top: 4rem;">
                    <h4 style="font-weight: 800; color: #1e293b; margin-bottom: 1.5rem; text-transform: uppercase; letter-spacing: 1px;">Current School Structure</h4>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 2rem;">
                        ${['Regular', 'Friday'].map(t => {
                const list = currentPeriods.filter(p => p.dayType === t);
                if (list.length === 0) return '';
                return `
                                <div style="background: white; border: 2.5px solid #e2e8f0; border-radius: 20px; padding: 1.5rem; position: relative; overflow: hidden; box-shadow: var(--shadow-sm);">
                                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 15px;">
                                        <div style="font-weight: 900; font-size: 1.1rem; color: #4f46e5;">${t.toUpperCase()}</div>
                                        <button class="btn-modify-type" data-type="${t}" style="background: #f5f3ff; color: #6366f1; border: 1.5px solid #ddd6fe; border-radius: 8px; padding: 4px 10px; font-size: 0.75rem; font-weight: 800; cursor: pointer; transition: all 0.2s;">
                                            <ion-icon name="create-outline"></ion-icon> MODIFY
                                        </button>
                                    </div>
                                    <table style="width: 100%; border-collapse: collapse;">
                                        ${list.map(p => `
                                            <tr style="border-bottom: 1px solid #f8fafc;">
                                                <td style="padding: 10px 0; font-weight: 800; color: #1e293b; font-size: 0.85rem;">
                                                    <span style="${p.name.toLowerCase().includes('break') ? 'color: #94a3b8; font-style: italic;' : ''}">${p.name}</span>
                                                </td>
                                                <td style="padding: 10px 0; font-weight: 900; color: #475569; font-size: 0.85rem; text-align: right; font-family: monospace;">${p.startTime} - ${p.endTime}</td>
                                            </tr>
                                        `).join('')}
                                    </table>
                                </div>
                            `;
            }).join('')}
                    </div>
                </div>
            `;

            container.querySelectorAll('.btn-modify-type').forEach(btn => {
                btn.onclick = () => {
                    const type = btn.dataset.type;
                    const list = currentPeriods.filter(p => p.dayType === type);

                    // Convert current periods back to draft data format
                    draftData = [];
                    for (let i = 0; i < list.length; i++) {
                        const p = list[i];
                        if (p.name.toLowerCase().includes('break')) continue; // Breaks are handled via hasBreak

                        const nextP = list[i + 1];
                        const hasBreak = nextP && nextP.name.toLowerCase().includes('break');

                        draftData.push({
                            name: p.name,
                            duration: p.duration,
                            startTime: p.startTime,
                            endTime: p.endTime,
                            type: p.dayType,
                            hasBreak: hasBreak,
                            breakDuration: hasBreak ? nextP.duration : 15
                        });
                    }

                    container.querySelector('#wiz-day-type').value = type;
                    container.querySelector('#wiz-start-time').value = list[0].startTime;
                    container.querySelector('#wiz-period-count').value = draftData.length;

                    container.querySelector('#wizard-draft-area').style.display = 'block';
                    renderDraft();
                    window.scrollTo({ top: container.querySelector('#wizard-draft-area').offsetTop - 100, behavior: 'smooth' });
                };
            });
        };

        renderPreview();
    };


    const renderClassScheduleView = (container) => {
        const settings = window.Store.getSettings();
        const classes = (settings.classes || []).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        const teachers = window.Store.getTeachers();

        let classOptions = '';
        classes.forEach(c => {
            const sections = (c.sections || '').split(',').map(s => s.trim()).filter(s => s);
            if (sections.length === 0) {
                classOptions += `<option value="${c.name}|" ${selectedClassKey === c.name + '|' ? 'selected' : ''}>${c.name}</option>`;
            } else {
                sections.forEach(s => {
                    const key = `${c.name}|${s}`;
                    classOptions += `<option value="${key}" ${selectedClassKey === key ? 'selected' : ''}>${c.name} - ${s}</option>`;
                });
            }
        });

        container.innerHTML = `
            <div class="settings-section" style="animation: fadeIn 0.4s ease-out;">
                <div style="display: flex; gap: 20px; align-items: flex-end; margin-bottom: 2rem; background: white; padding: 1.5rem; border-radius: 20px; border: 3px solid #e2e8f0;">
                    <div style="flex: 1;">
                        <label style="font-weight: 800; font-size: 0.75rem; color: #475569; text-transform: uppercase; display: block; margin-bottom: 8px;">Select Class & Section</label>
                        <select id="class-schedule-selector" class="form-control" style="height: 52px; font-weight: 800; border: 2px solid #4f46e5; border-radius: 12px; font-size: 1.1rem; color: #1e293b;">
                            <option value="">-- Choose Class --</option>
                            ${classOptions}
                        </select>
                    </div>
                </div>

                <div id="class-tt-display"></div>
            </div>
        `;

        const display = container.querySelector('#class-tt-display');
        const selector = container.querySelector('#class-schedule-selector');

        selector.onchange = (e) => {
            selectedClassKey = e.target.value;
            renderClassTable();
        };

        const renderClassTable = () => {
            if (!selectedClassKey) {
                display.innerHTML = '<div style="text-align: center; padding: 4rem; color: #64748b; font-weight: 600;">Please select a class to view its schedule.</div>';
                return;
            }

            const [className, section] = selectedClassKey.split('|');
            const classTeacher = teachers.find(t => t.inchargeOfClass === className || t.inchargeOfClass === `${className} ${section}`);

            // Get data from both Store (locked) and Solver (automated)
            const timetableStore = window.Store.getTimetable() || [];
            const solvedTT = (window.App && window.App.Modules && window.App.Modules.getSolvedFullTimetable) ? window.App.Modules.getSolvedFullTimetable() : null;
            const solvedResults = solvedTT ? (solvedTT.solvedResults || {}) : {};
            const solvedForClass = solvedResults[selectedClassKey] || [];

            display.innerHTML = `
                <div style="background: white; border: 3px solid #e2e8f0; border-radius: 24px; padding: 2rem; box-shadow: var(--shadow-lg);">
                    <div class="no-print" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; border-bottom: 3px solid #f1f5f9; padding-bottom: 1rem; flex-wrap: wrap; gap: 20px;">
                        <div>
                            <h2 style="margin: 0; color: #1e293b; font-weight: 900; font-size: 1.8rem;">${className} ${section ? '<span style="color: #6366f1;">- Section ' + section + '</span>' : ''}</h2>
                            <div style="display: flex; align-items: center; gap: 8px; margin-top: 5px;">
                                <div style="font-size: 0.75rem; font-weight: 800; color: #64748b; text-transform: uppercase;">Class Teacher:</div>
                                <div style="font-weight: 900; color: #1e293b; font-size: 0.95rem;">${classTeacher ? classTeacher.name : 'Not Assigned'}</div>
                            </div>
                        </div>
                        <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <button id="go-to-classwise-tt" class="btn btn-secondary" style="height: 42px; border-radius: 10px; font-weight: 800; padding: 0 1rem; display: flex; align-items: center; gap: 8px; border: 2px solid #6366f1; color: #6366f1; background: #f5f3ff; font-size: 0.8rem; cursor: pointer;">
                                <ion-icon name="grid-outline"></ion-icon>
                                VIEW ALL
                            </button>
                            <button class="btn-print-specific" data-type="Regular" style="padding: 0 18px; border-radius: 10px; background: #fff; border: 2px solid #1e293b; color: #1e293b; font-weight: 800; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.2s; height: 42px;">
                                 <ion-icon name="print-outline"></ion-icon> PRINT REGULAR ONLY
                            </button>
                            <button class="btn-print-specific" data-type="Friday" style="padding: 0 18px; border-radius: 10px; background: #fff; border: 2px solid #1e293b; color: #1e293b; font-weight: 800; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.2s; height: 42px;">
                                 <ion-icon name="print-outline"></ion-icon> PRINT FRIDAY ONLY
                            </button>
                            <button id="btn-print-both" class="btn btn-primary" style="height: 42px; border-radius: 10px; font-weight: 800; padding: 0 1.2rem; background: #000; border: none; color: white; display: flex; align-items: center; gap: 8px; font-size: 0.8rem; cursor: pointer;">
                                <ion-icon name="print-outline"></ion-icon>
                                PRINT BOTH
                            </button>
                        </div>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(450px, 1fr)); gap: 2rem;">
                        ${['Regular', 'Friday'].map(dayType => {
                const typePeriods = (settings.periods || []).filter(p => p.dayType === dayType);
                if (typePeriods.length === 0) return '';

                return `
                                <div class="printable-tt-box" data-day-type="${dayType}" style="border: 2px solid #000; padding: 1.5rem; background: #fff; margin-bottom: 20px;">
                                    <div style="font-weight: 950; font-size: 1.2rem; color: #000; margin-bottom: 1rem; text-transform: uppercase; letter-spacing: 2px; text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px;">
                                        ${dayType} TIMETABLE - ${className} ${section}
                                    </div>
                                    <table style="width: 100%; border-collapse: collapse; border: 2px solid #000; color: #000;">
                                        <thead>
                                            <tr style="background: #f1f5f9;">
                                                <th style="padding: 0.7rem 0.5rem; text-align: left; color: #000; font-size: 0.75rem; text-transform: uppercase; font-weight: 900; width: 12%; border: 1.5px solid #000;">Period</th>
                                                <th style="padding: 0.7rem 0.5rem; text-align: left; color: #000; font-size: 0.75rem; text-transform: uppercase; font-weight: 900; width: 28%; border: 1.5px solid #000;">Teacher</th>
                                                <th style="padding: 0.7rem 0.5rem; text-align: left; color: #000; font-size: 0.75rem; text-transform: uppercase; font-weight: 900; width: 30%; border: 1.5px solid #000;">Subject</th>
                                                <th style="padding: 0.7rem 0.5rem; text-align: center; color: #000; font-size: 0.75rem; text-transform: uppercase; font-weight: 900; width: 30%; border: 1.5px solid #000;">Time</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${typePeriods.map(p => {
                    const isBreak = (p.name || '').toLowerCase().includes('break') || (p.name || '').toLowerCase().includes('assembly');
                    let teachersStr = '—';
                    let subjectsStr = '—';

                    if (!isBreak) {
                        // Calculate the correct index in solvedForClass (which only contains teaching periods)
                        const teachingPeriodsRegular = (settings.periods || []).filter(peri =>
                            (!peri.dayType || peri.dayType === 'Regular') &&
                            !(peri.name || '').toLowerCase().includes('break') &&
                            !(peri.name || '').toLowerCase().includes('assembly')
                        );
                        const teachingIdx = teachingPeriodsRegular.findIndex(peri => peri.periodNumber === p.periodNumber);

                        // Priority 1: Check Solver Result (Calculated from Assign Periods)
                        // Use teachingIdx if found, fallback to Regular results even for Friday if Friday has no specific load
                        const solvedList = (teachingIdx !== -1) ? (solvedForClass[teachingIdx] || []) : [];

                        if (solvedList.length > 0) {
                            teachersStr = [...new Set(solvedList.map(a => a.teacherName))].join(' / ');
                            subjectsStr = [...new Set(solvedList.map(a => a.subject))].join(' & ');
                        } else {
                            // Priority 2: Fallback to static stored timetable
                            const storeList = timetableStore.filter(t =>
                                t.className === className &&
                                (t.section === section || (!t.section && !section)) &&
                                String(t.periodNumber) === String(p.periodNumber) &&
                                t.dayType === dayType
                            );
                            if (storeList.length > 0) {
                                teachersStr = [...new Set(storeList.map(a => a.teacherName))].join(' / ');
                                subjectsStr = [...new Set(storeList.map(a => a.subjectName || a.subject))].join(' & ');
                            }
                        }
                    }

                    return `
                                                    <tr style="background: #fff; color: #000;">
                                                        ${isBreak ? `
                                                            <td colspan="3" style="padding: 0.8rem 0.5rem; text-align: center; font-weight: 900; color: #000; border: 1.5px solid #000; font-size: 0.95rem; letter-spacing: 3px; text-transform: uppercase; background: #f8fafc;">
                                                                --- ${p.name.toUpperCase()} ---
                                                            </td>
                                                        ` : `
                                                            <td style="padding: 0.8rem 0.5rem; font-weight: 900; color: #000; border: 1.5px solid #000; font-size: 0.85rem; white-space: nowrap;">
                                                                ${p.name.toUpperCase()}
                                                            </td>
                                                            <td style="padding: 0.8rem 0.5rem; font-weight: 800; color: #000; border: 1.5px solid #000; font-size: 0.85rem;">
                                                                ${teachersStr}
                                                            </td>
                                                            <td style="padding: 0.8rem 0.5rem; font-weight: 900; color: #000; border: 1.5px solid #000; font-size: 0.85rem;">
                                                                ${subjectsStr}
                                                            </td>
                                                        `}
                                                        <td style="padding: 0.8rem 0.5rem; text-align: center; font-weight: 800; color: #000; border: 1.5px solid #000; font-size: 1rem; font-family: monospace;">
                                                            ${p.startTime} - ${p.endTime}
                                                        </td>
                                                    </tr>
                                                `;
                }).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            `;
            }).join('')}
                    </div>
                </div>
                <style>
                    @media print {
                        body * { visibility: hidden; }
                        #class-tt-display, #class-tt-display * { visibility: visible; }
                        #class-tt-display { position: absolute; left: 0; top: 0; width: 100%; }
                        .btn, .btn-print-specific, #go-to-classwise-tt, select { display: none !important; }
                        
                        .printable-tt-box { border: 2px solid #000 !important; page-break-inside: avoid; margin-bottom: 20px !important; }
                        .print-hide { display: none !important; }
                    }
                    .btn-print-specific:hover { background: #f8fafc !important; transform: translateY(-2px); box-shadow: var(--shadow-sm); }
                </style>
            `;

            const triggerEnhancedPrint = (type) => {
                const boxes = Array.from(display.querySelectorAll('.printable-tt-box'));
                let html = '';
                let title = `${className} ${section}`;

                if (type === 'Both') {
                    html = boxes.map(b => b.outerHTML).join('<div style="page-break-after: always;"></div>');
                    title += ' - Full Timetable';
                } else {
                    const box = boxes.find(b => b.dataset.dayType === type);
                    if (box) html = box.outerHTML;
                    title += ` - ${type} Timetable`;
                }

                const printWin = window.open('', '_blank');
                printWin.document.write(`
                    <html>
                        <head>
                            <title>${title}</title>
                            <style>
                                @page { size: 8.5in 13in; margin: 10mm; }
                                body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background: #f8fafc; color: #000; }
                                .no-print-header { 
                                    background: #1e293b; color: #fff; padding: 12px 25px; 
                                    display: flex; justify-content: space-between; align-items: center; 
                                    position: sticky; top: 0; z-index: 1000; font-family: sans-serif;
                                    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
                                }
                                .btn-group { display: flex; gap: 12px; }
                                .p-btn { 
                                    padding: 8px 18px; border-radius: 6px; font-weight: 800; 
                                    cursor: pointer; border: none; font-size: 0.85rem;
                                    display: flex; align-items: center; gap: 6px;
                                }
                                .btn-print { background: #fff; color: #1e293b; }
                                .btn-excel { background: #107c41; color: #fff; }
                                .btn-word { background: #2b579a; color: #fff; }
                                
                                .editable-container { 
                                    padding: 40px; max-width: 8.5in; margin: 0 auto; 
                                    background: #fff; min-height: 100vh; outline: none;
                                    box-shadow: 0 0 20px rgba(0,0,0,0.1);
                                }
                                
                                table { width: 100%; border-collapse: collapse !important; border: 2px solid #000 !important; color: #000 !important; margin-bottom: 30px; }
                                th, td { border: 1.5px solid #000 !important; padding: 10px 8px !important; text-align: left; color: #000 !important; }
                                th { background: #f1f5f9 !important; font-weight: 900 !important; text-transform: uppercase !important; font-size: 0.8rem !important; }
                                .printable-tt-box { border: none !important; padding: 0 !important; margin: 0 !important; }
                                
                                @media print { 
                                    .no-print-header { display: none !important; } 
                                    body { background: #fff; }
                                    .editable-container { padding: 0; margin: 0; box-shadow: none; max-width: none; }
                                }
                            </style>
                        </head>
                        <body>
                            <div class="no-print-header">
                                <div style="display: flex; align-items: center; gap: 15px;">
                                    <span style="font-size: 1.1rem; font-weight: 900; letter-spacing: 1px;">📅 EXPORT MODE</span>
                                    <span style="opacity: 0.7; font-size: 0.8rem;">Click any text to EDIT before printing</span>
                                </div>
                                <div class="btn-group">
                                    <button class="p-btn btn-print" onclick="window.print()">PRINT / PDF</button>
                                    <button class="p-btn btn-excel" onclick="exportToExcel()">EXCEL</button>
                                    <button class="p-btn btn-word" onclick="exportToWord()">WORD</button>
                                </div>
                            </div>
                            <div id="print-area" class="editable-container" contenteditable="true">
                                ${html}
                            </div>
                            <script>
                                function exportToExcel() {
                                    const content = document.getElementById('print-area').innerHTML;
                                    const blob = new Blob(['\\ufeff', content], { type: 'application/vnd.ms-excel' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = '${title.replace(/\s+/g, '_')}.xls';
                                    a.click();
                                }
                                function exportToWord() {
                                    const content = document.getElementById('print-area').innerHTML;
                                    const blob = new Blob(['\\ufeff', content], { type: 'application/msword' });
                                    const url = URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = '${title.replace(/\s+/g, '_')}.doc';
                                    a.click();
                                }
                            </script>
                        </body>
                    </html>
                `);
                printWin.document.close();
            };

            display.querySelector('#btn-print-both').onclick = () => triggerEnhancedPrint('Both');

            display.querySelectorAll('.btn-print-specific').forEach(btn => {
                btn.onclick = () => triggerEnhancedPrint(btn.dataset.type);
            });

            display.querySelector('#go-to-classwise-tt').onclick = () => {
                const navBtn = document.querySelector('[data-view="teachers"]');
                if (navBtn) {
                    navBtn.click();
                    setTimeout(() => {
                        const classWiseSubTab = document.querySelector('[data-tab="class-tt"]');
                        if (classWiseSubTab) classWiseSubTab.click();
                    }, 100);
                }
            };
        };
        renderClassTable();
    };

    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};
    window.App.Modules.initPeriodsSchedule = initPeriodsSchedule;
    window.App.Modules.renderClassSchedule = renderClassScheduleView;

})();
