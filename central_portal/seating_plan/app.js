document.addEventListener('DOMContentLoaded', () => {
    // --- Authentication & Session Check ---
    const session = typeof AuthManager !== 'undefined' ? AuthManager.getSession() : null;
    if (!session) {
        if (window.location.pathname.includes('central_portal')) {
            window.location.href = '../index.html';
            return;
        }
    }

    // --- State Management ---
    const state = {
        config: {
            centerName: '',
            subject: '',
            date: '',
            day: '',
            session: 'Morning',
            time: ''
        },
        invigilators: [], // Array of { name: string, duties: number }
        rooms: [],
        students: [],
        inventory: {
            stock: [], // Array of { id, name, from, to }
            journal: [] // { id, date, session, count, from, to, torn: "", missed: "" }
        }
    };

    // --- DOM Elements ---
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.content-section');

    // Config Elements
    const centerInput = document.getElementById('center-name');
    const subjectInput = document.getElementById('subject-name');
    const dateInput = document.getElementById('exam-date');
    const dayInput = document.getElementById('exam-day');
    const sessionInput = document.getElementById('exam-session');
    const timeInput = document.getElementById('exam-time');
    const saveConfigBtn = document.getElementById('save-config-btn');
    const exportConfigBtn = document.getElementById('export-config-btn');
    const importConfigBtn = document.getElementById('import-config-btn');
    const importConfigInput = document.getElementById('import-config-input');

    // Invigilator Elements
    const invigilatorInput = document.getElementById('new-invigilator-name');
    const addInvigilatorBtn = document.getElementById('add-invigilator-btn');
    const invigilatorList = document.getElementById('invigilator-list');

    // Room Elements
    const addRoomBtn = document.getElementById('add-room-btn');
    const clearRoomsBtn = document.getElementById('clear-rooms-btn');
    const roomsContainer = document.getElementById('rooms-container');
    const dutySummaryContainer = document.getElementById('duty-summary-table-container');

    // Student Elements
    const pasteArea = document.getElementById('paste-area');
    const processPasteBtn = document.getElementById('process-paste-btn');
    const fileUpload = document.getElementById('file-upload');
    const browseBtn = document.getElementById('browse-btn');
    const dropZone = document.getElementById('drop-zone');
    const fileInfo = document.getElementById('file-info');
    const studentCount = document.getElementById('student-count');
    const studentPreview = document.getElementById('student-preview-list');

    // Generate Elements
    const generateBtn = document.getElementById('generate-btn');
    const printBtn = document.getElementById('print-btn');
    const outputContainer = document.getElementById('seating-plan-output');
    const startingRoomSelect = document.getElementById('starting-room-select');

    // Inventory Elements (V5.2)
    const invTotalStock = document.getElementById('inv-total-stock');
    const statTotalUsed = document.getElementById('stat-total-used');
    const statTotalLost = document.getElementById('stat-total-lost');
    const statBalance = document.getElementById('stat-balance');
    const bundleListBody = document.getElementById('bundle-list-body');
    const addBundleBtn = document.getElementById('add-bundle-btn');
    const journalBody = document.getElementById('inventory-journal-body');
    const addManualRecordBtn = document.getElementById('add-manual-record-btn');

    // --- V5.6 Helper Functions (Fixed: Defined before Initialization) ---
    window.autoResize = (el) => {
        if (!el) return;
        el.style.height = '32px'; // Reset to min
        el.style.height = el.scrollHeight + 'px';
    };

    window.confirmSave = (index) => {
        const btn = document.querySelectorAll('.icon-btn.save')[index];
        if (btn) {
            const original = btn.innerText;
            btn.innerText = '✅';
            setTimeout(() => { if (btn) btn.innerText = original; }, 1500);
        }
    };

    window.focusRow = (index) => {
        const row = journalBody.children[index];
        if (row) {
            const inputs = row.querySelectorAll('input, select, textarea');
            if (inputs.length > 0) inputs[0].focus();
        }
    };

    window.resetInvigilatorDuties = () => {
        if (confirm("Reset duty counts for all invigilators?")) {
            state.invigilators.forEach(inv => inv.duties = 0);
            saveData();
            renderInvigilators();
        }
    };

    // --- Initialization ---
    loadData();
    renderInvigilators();
    renderRooms();
    renderInventory();
    updateDateDay(); // Set initial day if date exists

    // --- Navigation ---
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update UI
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Show Section
            const targetId = btn.dataset.target;
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');
        });
    });

    // --- Configuration Logic ---
    function updateDateDay() {
        const dateVal = dateInput.value;
        if (dateVal) {
            const date = new Date(dateVal);
            const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            dayInput.value = days[date.getDay()];
        } else {
            dayInput.value = '';
        }
    }

    dateInput.addEventListener('change', updateDateDay);

    saveConfigBtn.addEventListener('click', () => {
        state.config = {
            centerName: centerInput.value,
            subject: subjectInput.value,
            date: dateInput.value,
            day: dayInput.value,
            session: sessionInput.value,
            time: timeInput.value
        };
        saveData();
        renderInventory(); // Refresh statistics if session changed
        alert('Configuration Saved!');
    });

    // --- Inventory Logic (V5.0) ---
    // --- Inventory Logic (V5.2) ---
    function countSerials(str) {
        if (!str || typeof str !== 'string') return 0;
        return str.split(/[\n,]+/).map(s => s.trim()).filter(s => s).length;
    }

    function updateInventoryStats() {
        let totalStock = 0;
        state.inventory.stock.forEach(bundle => {
            const f = parseInt(bundle.from) || 0;
            const t = parseInt(bundle.to) || 0;
            if (f && t) totalStock += (t - f + 1);
        });
        invTotalStock.textContent = totalStock;

        let totalUsed = 0;
        let totalLost = 0;
        state.inventory.journal.forEach(rec => {
            totalUsed += (parseInt(rec.count) || 0);
            totalLost += countSerials(rec.torn);
            totalLost += countSerials(rec.missed);
        });

        statTotalUsed.textContent = totalUsed;
        statTotalLost.textContent = totalLost;
        statBalance.textContent = totalStock - totalUsed - totalLost;
    }

    function renderInventory() {
        // Render Stock Bundles
        bundleListBody.innerHTML = '';
        let totalStock = 0;
        state.inventory.stock.forEach((bundle, index) => {
            const f = parseInt(bundle.from) || 0;
            const t = parseInt(bundle.to) || 0;
            const count = (f && t) ? (t - f + 1) : 0;
            totalStock += count;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="padding:10px;"><input type="text" class="mini-input" value="${bundle.name || ''}" onchange="updateBundle(${index}, 'name', this.value)" placeholder="Bundle ${index + 1}" style="width: 120px;"></td>
                <td style="padding:10px;"><input type="number" class="mini-input" value="${bundle.from || ''}" onchange="updateBundle(${index}, 'from', this.value)" style="width: 100px;"></td>
                <td style="padding:10px;"><input type="number" class="mini-input" value="${bundle.to || ''}" onchange="updateBundle(${index}, 'to', this.value)" style="width: 100px;"></td>
                <td style="padding:10px; font-weight:bold;">${count}</td>
                <td style="padding:10px; display: flex; gap: 4px; align-items: center;">
                    <button class="action-btn save-row" onclick="saveData(); this.classList.add('saved'); setTimeout(() => this.classList.remove('saved'), 1000);" title="Save Changes">
                        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M17,3H5C3.89,3 3,3.9 3,5V19C3,20.1 3.89,21 5,21H19C20.1,21 21,20.1 21,19V7L17,3M12,19A3,3 0 0,1 9,16A3,3 0 0,1 12,13A3,3 0 0,1 15,16A3,3 0 0,1 12,19M15,9H5V5H15V9Z"/></svg>
                    </button>
                    <button class="action-btn edit-row" onclick="this.closest('tr').querySelector('input').focus()" title="Edit Bundle">
                        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"/></svg>
                    </button>
                    <button class="action-btn delete-row" onclick="deleteBundle(${index})" title="Delete Bundle">
                        <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19V4M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"/></svg>
                    </button>
                </td>
            `;
            bundleListBody.appendChild(tr);
        });

        // Render Journal Table with Running Balance
        journalBody.innerHTML = '';
        let runningBalance = totalStock;
        state.inventory.journal.forEach((rec, index) => {
            const tr = document.createElement('tr');

            // Calculate deductions
            const used = (parseInt(rec.count) || 0);
            const lost = countSerials(rec.torn) + countSerials(rec.missed);
            runningBalance -= (used + lost);

            tr.innerHTML = `
                <td style="padding:8px;"><input type="date" class="mini-input" value="${rec.date || ''}" onchange="updateJournal(${index}, 'date', this.value)" style="width:115px;"></td>
                <td style="padding:8px;">
                    <select class="mini-input" onchange="updateJournal(${index}, 'session', this.value)" style="width:90px;">
                        <option value="Morning" ${rec.session === 'Morning' ? 'selected' : ''}>Morning</option>
                        <option value="Evening" ${rec.session === 'Evening' ? 'selected' : ''}>Evening</option>
                    </select>
                </td>
                <td style="padding:8px;"><input type="number" class="mini-input" value="${rec.count || 0}" onchange="updateJournal(${index}, 'count', this.value)" style="width:55px;"></td>
                <td style="padding:8px;"><input type="number" class="mini-input" value="${rec.from || ''}" onchange="updateJournal(${index}, 'from', this.value)" style="width:95px;"></td>
                <td style="padding:8px;"><input type="number" class="mini-input" value="${rec.to || ''}" readonly style="width:95px; background:#f1f5f9;"></td>
                <td style="padding:8px;"><textarea class="mini-input journal-textarea" oninput="autoResize(this)" onchange="updateJournal(${index}, 'torn', this.value)" placeholder="Serials..." style="width:120px;">${rec.torn || ''}</textarea></td>
                <td style="padding:8px;"><textarea class="mini-input journal-textarea" oninput="autoResize(this)" onchange="updateJournal(${index}, 'missed', this.value)" placeholder="Serials..." style="width:120px;">${rec.missed || ''}</textarea></td>
                <td class="balance-cell">${runningBalance}</td>
                <td style="padding:8px;">
                    <div style="display: flex; gap: 4px; align-items: center;">
                        <button class="action-btn save-row" onclick="saveData(); this.classList.add('saved'); setTimeout(() => this.classList.remove('saved'), 1000);" title="Save Changes">
                            <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M17,3H5C3.89,3 3,3.9 3,5V19C3,20.1 3.89,21 5,21H19C20.1,21 21,20.1 21,19V7L17,3M12,19A3,3 0 0,1 9,16A3,3 0 0,1 12,13A3,3 0 0,1 15,16A3,3 0 0,1 12,19M15,9H5V5H15V9Z"/></svg>
                        </button>
                        <button class="action-btn edit-row" onclick="this.closest('tr').querySelector('input').focus()" title="Edit Record">
                            <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"/></svg>
                        </button>
                        <button class="action-btn delete-row" onclick="deleteJournalRecord(${index})" title="Delete Record">
                            <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19V4M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z"/></svg>
                        </button>
                    </div>
                </td>
            `;
            journalBody.appendChild(tr);

            // Trigger resize after injection to show existing multi-line data
            const textareas = tr.querySelectorAll('textarea');
            textareas.forEach(ta => autoResize(ta));
        });

        updateInventoryStats();
    }

    addBundleBtn.addEventListener('click', () => {
        state.inventory.stock.push({ name: `Bundle ${state.inventory.stock.length + 1}`, from: '', to: '' });
        saveData();
        renderInventory();
    });

    window.updateBundle = (index, field, value) => {
        state.inventory.stock[index][field] = value;
        saveData();
        updateInventoryStats();
        // Update count column without full re-render if possible, or just re-render
        if (field === 'from' || field === 'to') renderInventory();
    };

    window.deleteBundle = (index) => {
        if (confirm("Delete this bundle?")) {
            state.inventory.stock.splice(index, 1);
            saveData();
            renderInventory();
        }
    };

    window.updateJournal = (index, field, value) => {
        const rec = state.inventory.journal[index];
        rec[field] = value;
        if (field === 'count' || field === 'from' || field === 'torn' || field === 'missed') {
            const c = parseInt(rec.count) || 0;
            const f = parseInt(rec.from) || 0;
            const t = countSerials(rec.torn);
            const m = countSerials(rec.missed);
            rec.to = (f && c) ? (f + c + t + m - 1) : (f || '');
        }
        saveData();
        updateInventoryStats();
        renderInventory();
    };

    window.deleteJournalRecord = (index) => {
        if (confirm("Delete this record?")) {
            state.inventory.journal.splice(index, 1);
            saveData();
            renderInventory();
        }
    };

    window.confirmSave = (index) => {
        // Since it autosaves on blur/change, this just provides visual feedback
        const btn = document.querySelectorAll('.icon-btn.save')[index];
        const original = btn.innerText;
        btn.innerText = '✅';
        setTimeout(() => { btn.innerText = original; }, 1500);
    };

    window.focusRow = (index) => {
        const row = journalBody.children[index];
        const firstInput = row.querySelector('input, select, textarea');
        if (firstInput) firstInput.focus();
    };

    addManualRecordBtn.addEventListener('click', () => {
        let lastTo = 0;
        if (state.inventory.journal.length > 0) {
            lastTo = parseInt(state.inventory.journal[state.inventory.journal.length - 1].to) || 0;
        } else if (state.inventory.stock.length > 0) {
            lastTo = (parseInt(state.inventory.stock[0].from) - 1) || 0;
        }

        const today = new Date().toISOString().split('T')[0];
        state.inventory.journal.push({
            date: state.config.date || today,
            session: state.config.session || 'Morning',
            count: 0,
            from: lastTo + 1,
            to: lastTo + 1,
            torn: "",
            missed: ""
        });
        saveData();
        renderInventory();
    });

    // --- Data Portability (V4.1) ---
    exportConfigBtn.addEventListener('click', () => {
        const dataStr = JSON.stringify(state, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        const exportFileDefaultName = `Exam_Seating_Setup_${state.config.date || 'Backup'}.json`;

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    });

    importConfigBtn.addEventListener('click', () => {
        importConfigInput.click();
    });

    importConfigInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);

                // Simple validation
                if (!importedData.config || !importedData.rooms || !importedData.students) {
                    throw new Error("Invalid setup file format.");
                }

                if (confirm("This will overwrite your current setup (rooms, invigilators, and settings). Continue?")) {
                    state = importedData;
                    saveData();
                    // Refresh all UI components
                    renderSetup();
                    renderInvigilators();
                    renderRooms();
                    renderStudents();
                    alert("Setup imported successfully!");
                }
            } catch (error) {
                alert("Error importing setup: " + error.message);
            }
        };
        reader.readAsText(file);
    });

    // --- Invigilator Logic ---
    function renderInvigilators() {
        invigilatorList.innerHTML = '';
        state.invigilators.forEach((inv, index) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div style="display: flex; align-items: center; width: 100%;">
                    <span>${inv.name}</span>
                    <span class="duty-badge" title="Historical Duties">
                        <span class="duty-count-label">Duties:</span> ${inv.duties || 0}
                    </span>
                    <button class="delete-btn" style="margin-left: 8px;" onclick="removeInvigilator(${index})">&times;</button>
                </div>
            `;
            invigilatorList.appendChild(li);
        });
    }

    addInvigilatorBtn.addEventListener('click', () => {
        const name = invigilatorInput.value.trim();
        if (name) {
            state.invigilators.push({ name, duties: 0 });
            invigilatorInput.value = '';
            saveData();
            renderInvigilators();
            renderRooms(); // Update dashboard
        }
    });

    window.resetInvigilatorDuties = () => {
        if (confirm('Are you sure you want to reset ALL duty counts? This cannot be undone.')) {
            state.invigilators.forEach(inv => inv.duties = 0);
            saveData();
            renderInvigilators();
            renderRooms();
            alert('All duty counts have been reset to zero.');
        }
    };

    window.removeInvigilator = (index) => {
        state.invigilators.splice(index, 1);
        saveData();
        renderInvigilators();
        renderRooms(); // Update dashboards
    };

    function renderDutySummary() {
        if (!dutySummaryContainer) return;
        dutySummaryContainer.innerHTML = '';

        if (state.invigilators.length === 0) {
            dutySummaryContainer.innerHTML = '<p class="hint-text">No invigilators added.</p>';
            return;
        }

        // Sort by duties (descending)
        const sortedInvs = [...state.invigilators].sort((a, b) => b.duties - a.duties);

        const table = document.createElement('table');
        table.className = 'usage-table compact-table';
        table.style.width = '100%';
        table.innerHTML = `
            <thead>
                <tr style="background: #f8fafc; text-align: left;">
                    <th style="padding: 10px;">👤 Invigilator Name</th>
                    <th style="padding: 10px; text-align: center;">📅 Total Duties</th>
                    <th style="padding: 10px; text-align: right;">Status</th>
                </tr>
            </thead>
            <tbody>
                ${sortedInvs.map(inv => {
            const statusColor = inv.duties > 5 ? '#ef4444' : (inv.duties > 0 ? '#3b82f6' : '#64748b');
            return `
                    <tr>
                        <td style="padding: 8px; font-weight: 500;">${inv.name}</td>
                        <td style="padding: 8px; text-align: center; font-weight: bold; font-size: 1.1rem; color: var(--primary-color);">${inv.duties}</td>
                        <td style="padding: 8px; text-align: right;">
                            <span style="font-size: 0.75rem; padding: 2px 8px; border-radius: 10px; background: ${statusColor}15; color: ${statusColor}; border: 1px solid ${statusColor}30;">
                                ${inv.duties === 0 ? 'Available' : 'Assigned'}
                            </span>
                        </td>
                    </tr>
                    `;
        }).join('')}
            </tbody>
        `;
        dutySummaryContainer.appendChild(table);
    }



    // --- Rooms Logic ---
    function renderRooms() {
        roomsContainer.innerHTML = '';

        // Pre-calculate assigned invigilators: { "Invigilator Name": [roomIndex1, roomIndex2, ...] }
        const assignedMap = {};
        state.rooms.forEach((r, rIdx) => {
            const invs = Array.isArray(r.invigilators) ? r.invigilators : (r.invigilator ? [r.invigilator] : []);
            invs.forEach(inv => {
                if (!assignedMap[inv]) assignedMap[inv] = [];
                assignedMap[inv].push(rIdx);
            });
        });

        state.rooms.forEach((room, index) => {
            const div = document.createElement('div');
            div.className = 'room-card';

            // Generate Checkbox List
            let invigilatorListHTML = '<div class="invigilator-checkbox-list">';
            state.invigilators.forEach(inv => {
                const invName = typeof inv === 'string' ? inv : inv.name;
                const duties = typeof inv === 'object' ? (inv.duties || 0) : 0;

                // Check if current room has this invigilator
                let isSelected = false;
                if (Array.isArray(room.invigilators)) {
                    isSelected = room.invigilators.includes(invName);
                } else if (typeof room.invigilator === 'string') {
                    isSelected = room.invigilator === invName;
                }

                // Check conflict: assigned to another room
                let isDisabled = false;
                let labelText = invName;
                let labelClass = 'invigilator-checkbox-item';

                // Conflict exists if assigned elsewhere AND NOT CURRENT ROOM
                if (assignedMap[invName] && assignedMap[invName].some(rIdx => rIdx !== index)) {
                    isDisabled = true;
                    // Find which room(s)
                    const otherRooms = assignedMap[invName].filter(rIdx => rIdx !== index).map(rIdx => `Room ${rIdx + 1}`).join(', ');
                    labelText += ` <span style="font-size:0.75em; color:#ef4444; margin-left:4px;">[In ${otherRooms}]</span>`;
                    labelClass += ' disabled-label';
                }

                invigilatorListHTML += `
                    <label class="${labelClass}">
                        <input type="checkbox" 
                               value="${invName}" 
                               ${isSelected ? 'checked' : ''} 
                               ${isDisabled ? 'disabled' : ''}
                               onchange="toggleRoomInvigilator(${index}, '${invName}', this.checked)">
                        ${labelText}
                    </label>
                `;
            });
            invigilatorListHTML += '</div>';

            const numCols = room.rows || 4;
            const seatsPerCol = room.cols || 8;
            const capacity = numCols * seatsPerCol;
            const roomName = room.name || `Room ${index + 1}`;

            div.innerHTML = `
                <div class="room-header-edit">
                    <input type="text" value="${roomName}" class="room-mini-input" onchange="updateRoom(${index}, 'name', this.value)" style="font-weight:bold; font-size:1.1em; text-align: left; border:none; background:transparent; width: 70%;">
                    <button class="delete-room-btn" onclick="removeRoom(${index})" title="Delete Room">&times;</button>
                </div>
                
                <div class="room-config-grid">
                    <div class="config-item">
                        <label>Rows</label>
                        <input type="number" class="room-mini-input" value="${numCols}" min="1" onchange="updateRoom(${index}, 'rows', this.value)">
                    </div>
                    <div class="config-item">
                        <label>Seats</label>
                        <input type="number" class="room-mini-input" value="${seatsPerCol}" min="1" onchange="updateRoom(${index}, 'cols', this.value)">
                    </div>
                </div>

                <div style="display: flex; justify-content: flex-start; align-items: center; gap: 15px; background: #f1f5f9; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1;">
                    <span style="font-size: 0.85rem; font-weight: 800; color: #000;">TOTAL CAPACITY:</span>
                    <strong style="color: #000; font-size: 1.1rem; font-weight: 900;">${capacity}</strong>
                </div>

                <div class="config-item">
                    <label style="color: #000; font-weight: 800;">Assigned Invigilators</label>
                    ${invigilatorListHTML}
                </div>
            `;
            roomsContainer.appendChild(div);
        });

        renderDutySummary();

        // Update Starting Room Dropdown
        const currentVal = startingRoomSelect.value;
        startingRoomSelect.innerHTML = '<option value="0">Default (Room 1)</option>';
        state.rooms.forEach((room, idx) => {
            if (idx === 0) return; // Skip first room as it's default
            const option = document.createElement('option');
            option.value = idx;
            option.textContent = `Start from ${room.name || 'Room ' + (idx + 1)}`;
            startingRoomSelect.appendChild(option);
        });
        if (parseInt(currentVal) < state.rooms.length) {
            startingRoomSelect.value = currentVal;
        }
    }

    addRoomBtn.addEventListener('click', () => {
        const roomCount = state.rooms.length + 1;
        // Default: 4 "Rows" (Columns), 8 Seats per Row, invigilators array
        state.rooms.push({ name: `Room ${roomCount}`, rows: 4, cols: 8, invigilators: [] });
        saveData();
        renderRooms();
    });

    clearRoomsBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all rooms?')) {
            state.rooms = [];
            saveData();
            renderRooms();
        }
    });

    window.toggleRoomInvigilator = (roomIndex, invName, isChecked) => {
        const room = state.rooms[roomIndex];
        // Ensure invigilators array exists
        if (!Array.isArray(room.invigilators)) {
            room.invigilators = room.invigilator ? [room.invigilator] : [];
        }

        if (isChecked) {
            if (!room.invigilators.includes(invName)) {
                room.invigilators.push(invName);
            }
        } else {
            room.invigilators = room.invigilators.filter(name => name !== invName);
        }

        // Remove old single invigilator property for cleanup
        delete room.invigilator;

        saveData();
        renderRooms(); // Re-render to update conflict states of other checkboxes
    };

    window.removeRoom = (index) => {
        state.rooms.splice(index, 1);
        saveData();
        renderRooms();
    };

    window.updateRoom = (index, field, value) => {
        state.rooms[index][field] = value;
        state.rooms[index].capacity = (state.rooms[index].rows || 1) * (state.rooms[index].cols || 1);
        saveData();
        renderRooms();
    };

    // --- Data Persistence ---
    function saveData() {
        localStorage.setItem('examApp_config', JSON.stringify(state.config));
        localStorage.setItem('examApp_invigilators', JSON.stringify(state.invigilators));
        localStorage.setItem('examApp_rooms', JSON.stringify(state.rooms));
        localStorage.setItem('examApp_inventory', JSON.stringify(state.inventory));
    }

    function loadData() {
        const storedConfig = localStorage.getItem('examApp_config');
        const storedInvigilators = localStorage.getItem('examApp_invigilators');
        const storedRooms = localStorage.getItem('examApp_rooms');

        if (storedConfig) {
            state.config = JSON.parse(storedConfig);
            centerInput.value = state.config.centerName || '';
            subjectInput.value = state.config.subject || '';
            dateInput.value = state.config.date || '';
            dayInput.value = state.config.day || '';
            sessionInput.value = state.config.session || 'Morning';
            timeInput.value = state.config.time || '';
        }

        if (storedInvigilators) {
            const parsed = JSON.parse(storedInvigilators);
            // Migration for V5.6: Convert strings to objects { name, duties }
            state.invigilators = parsed.map(inv => {
                if (typeof inv === 'string') return { name: inv, duties: 0 };
                return inv;
            });
        }
        if (storedRooms) state.rooms = JSON.parse(storedRooms);

        const storedInventory = localStorage.getItem('examApp_inventory');
        if (storedInventory) {
            const parsed = JSON.parse(storedInventory);

            // Migration/Validation for V5.2 (Multi-Bundle)
            if (parsed.stock && !Array.isArray(parsed.stock)) {
                // Migrate old object-based stock to new array-based bundle
                const oldStock = parsed.stock;
                parsed.stock = [{
                    name: "Initial Bundle",
                    from: oldStock.from || '',
                    to: oldStock.to || ''
                }];
            }

            state.inventory = {
                stock: Array.isArray(parsed.stock) ? parsed.stock : [],
                journal: Array.isArray(parsed.journal) ? parsed.journal : []
            };
        }
    }

    // --- Students Logic ---
    function updateStudentUI() {
        studentCount.textContent = state.students.length;
        studentPreview.innerHTML = state.students.slice(0, 50).map(s => `<span>${s}</span>`).join(', ') + (state.students.length > 50 ? '...' : '');
    }

    processPasteBtn.addEventListener('click', () => {
        const text = pasteArea.value;
        const lines = text.split(/[\n,]+/).map(s => s.trim()).filter(s => s);
        if (lines.length > 0) {
            state.students = lines;
            updateStudentUI();
            alert(`Loaded ${lines.length} students from paste.`);
        }
    });

    browseBtn.addEventListener('click', () => fileUpload.click());
    fileUpload.addEventListener('change', (e) => handleFile(e.target.files[0]));

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    function handleFile(file) {
        if (!file) return;
        fileInfo.textContent = `Selected: ${file.name}`;

        const reader = new FileReader();
        reader.onload = (e) => {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            const rollNumbers = jsonData.flat().map(x => String(x).trim()).filter(x => x);

            if (rollNumbers.length > 0) {
                state.students = rollNumbers;
                updateStudentUI();
                alert(`Loaded ${rollNumbers.length} students from ${file.name}`);
            } else {
                alert('No valid data found in file.');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    // --- Generation Logic (V3) ---
    generateBtn.addEventListener('click', () => {
        if (state.students.length === 0) {
            alert('Please load student data first.');
            return;
        }
        if (state.rooms.length === 0) {
            alert('Please configure rooms first.');
            return;
        }

        // --- V5.6 Invigilator Duty Tracking ---
        let studentsLeft = state.students.length;
        const startRoomIdx = parseInt(startingRoomSelect.value) || 0;
        for (let i = 0; i < state.rooms.length; i++) {
            const roomIdx = (startRoomIdx + i) % state.rooms.length;
            const room = state.rooms[roomIdx];
            const capacity = (room.rows || 1) * (room.cols || 1);
            if (studentsLeft > 0) {
                if (room.invigilators) {
                    room.invigilators.forEach(name => {
                        const inv = state.invigilators.find(invObj => invObj.name === name);
                        if (inv) inv.duties++;
                    });
                }
                studentsLeft -= capacity;
            }
        }
        saveData();
        renderInvigilators();
        renderRooms(); // Update Duty Dashboard with new counts

        // --- V5.4 Inventory Record Automation ---
        const studentCountVal = state.students.length;
        if (studentCountVal > 0) {
            let lastTo = 0;
            if (state.inventory.journal.length > 0) {
                lastTo = parseInt(state.inventory.journal[state.inventory.journal.length - 1].to) || 0;
            } else if (state.inventory.stock.length > 0) {
                lastTo = (parseInt(state.inventory.stock[0].from) - 1) || 0;
            }

            const newFrom = lastTo + 1;
            const today = new Date().toISOString().split('T')[0];
            state.inventory.journal.push({
                date: state.config.date || today,
                session: state.config.session || 'Morning',
                count: studentCountVal,
                from: newFrom,
                to: newFrom + studentCountVal - 1,
                torn: "",
                missed: ""
            });
            saveData();
            renderInventory();
        }

        renderSeatingPlanV3();
        printBtn.disabled = false;
        document.querySelector('[data-section="section-generate"]').click();
    });

    function renderSeatingPlanV3() {
        try {
            outputContainer.innerHTML = '';

            // 1. GLOBAL HEADER
            // Center Name on top (Prominent H1)
            // Subject, Date, Day, Session, Time on second line

            // Format Date to DD-MM-YYYY
            let formattedDate = state.config.date;
            if (formattedDate) {
                const dateObj = new Date(formattedDate);
                if (!isNaN(dateObj)) {
                    const day = String(dateObj.getDate()).padStart(2, '0');
                    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
                    const year = dateObj.getFullYear();
                    formattedDate = `${day}-${month}-${year}`;
                }
            }

            const globalHeader = document.createElement('div');
            globalHeader.className = 'exam-header-global';
            globalHeader.innerHTML = `
                <div style="text-align: center; margin-bottom: 20px;">
                    <h1 style="margin: 0; padding: 0; font-size: 24px; text-transform: uppercase;">${state.config.centerName}</h1>
                    <div style="font-size: 1.1em; font-weight: bold; border-top: 2px solid black; border-bottom: 2px solid black; padding: 5px 0; margin-top: 5px;">
                        Subject: ${state.config.subject}, Date: ${formattedDate}, Day: ${state.config.day}, Session: ${state.config.session}, Time: ${state.config.time}
                    </div>
                    <div style="font-size: 1.1em; font-weight: bold; margin-top: 5px;">
                        Total Students to be Appeared: ${state.students.length}
                    </div>
                </div>
            `;
            outputContainer.appendChild(globalHeader);

            // 2. GRID CONTAINER
            const gridContainer = document.createElement('div');
            gridContainer.className = 'print-grid-container';

            let studentIndex = 0;

            // V3.8 Assignment Displacement Logic
            // 1. Pre-calculate capacities and prepare assignment map
            const roomAssignments = new Array(state.rooms.length).fill(null).map(() => []);
            const startIdx = parseInt(startingRoomSelect.value) || 0;

            let currentStudentIdx = 0;
            // Iterate rooms in assignment order (starting from startIdx)
            for (let i = 0; i < state.rooms.length; i++) {
                const roomIdx = (startIdx + i) % state.rooms.length;
                const room = state.rooms[roomIdx];

                const numCols = parseInt(room.rows || 4);
                const seatsPerCol = parseInt(room.cols || 8);
                const roomCapacity = numCols * seatsPerCol;

                if (currentStudentIdx < state.students.length) {
                    roomAssignments[roomIdx] = state.students.slice(currentStudentIdx, currentStudentIdx + roomCapacity);
                    currentStudentIdx += roomCapacity;
                }
            }

            // 2. Render Rooms in fixed visual order (Room 1, 2, 3...)
            state.rooms.forEach((room, index) => {
                const assignedStudents = roomAssignments[index];

                // Calculate Range for this room
                const startSerial = assignedStudents.length > 0 ? assignedStudents[0] : '-';
                const endSerial = assignedStudents.length > 0 ? assignedStudents[assignedStudents.length - 1] : '-';

                // Handle Invigilators Display
                let invigilatorText = 'Invigilator Name';
                if (Array.isArray(room.invigilators) && room.invigilators.length > 0) {
                    invigilatorText = room.invigilators.join(', ');
                } else if (room.invigilator) {
                    invigilatorText = room.invigilator; // Legacy support
                }

                const roomBox = document.createElement('div');
                roomBox.className = 'room-print-box';

                // Room Header: Compact 2-Line Format
                roomBox.innerHTML = `
                    <div class="room-header-section">
                        <div class="header-line-1">
                            <span class="editable-field room-name" contenteditable="true">${room.name || 'Room ' + (index + 1)}</span>
                            <span class="separator">|</span>
                            <span class="editable-field invigilator-name" contenteditable="true">${invigilatorText}</span>
                        </div>
                        <div class="header-line-2">
                            <span class="serial-info"><strong>Serial:</strong> ${startSerial} — ${endSerial}, <strong>Candidate:</strong> ${assignedStudents.length}</span>
                        </div>
                    </div>
                    <div class="room-students-flex">
                        ${generateVerticalColumns(assignedStudents, parseInt(room.rows || 4), parseInt(room.cols || 8))}
                    </div>
                `;

                gridContainer.appendChild(roomBox);
            });

            outputContainer.appendChild(gridContainer);

            // V3.9 Add Signature Line
            const signatureBlock = document.createElement('div');
            signatureBlock.className = 'print-signature-block';
            signatureBlock.innerHTML = `
                <div class="signature-line">Signature of Superintendent</div>
            `;
            outputContainer.appendChild(signatureBlock);
        } catch (error) {
            console.error("Error generating seating plan:", error);
            alert("Error generating seating plan: " + error.message);
        }
    }

    function generateVerticalColumns(students, numCols, seatsPerCol) {
        let html = '';
        let currentStudentIdx = 0;

        for (let c = 0; c < numCols; c++) {
            // "Row 1" label for column 1, "Row 2" for column 2...
            html += `<div class="student-column">
                        <div class="column-header">Row ${c + 1}</div>`;

            for (let s = 0; s < seatsPerCol; s++) {
                // Fill top to bottom, then next column
                const student = students[currentStudentIdx] || '';
                currentStudentIdx++;
                html += `<div class="student-seat">
                            <span class="roll-number">${student}</span>
                         </div>`;
            }
            html += `</div>`;
        }
        return html;
    }

    printBtn.addEventListener('click', () => {
        window.print();
    });
});
