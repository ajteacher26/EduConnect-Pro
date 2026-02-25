/**
 * School Info Module - Manage school identity and contact details
 */

(function () {
    'use strict';

    // Initialize the School Info View
    const initSchoolInfo = (container) => {
        renderSchoolInfo(container);
    };

    // ===== SCHOOL INFO =====
    const renderSchoolInfo = (container) => {
        const settings = window.Store.getSettings();

        container.innerHTML = `
            <div class="settings-section">
                <h3>School Information</h3>
                <form id="school-info-form" class="settings-form">
                    <div class="form-group horizontal-group">
                        <label for="school-name">School Name</label>
                        <input type="text" id="school-name" class="form-control" 
                               value="${settings.schoolName || ''}" placeholder="Enter school name">
                    </div>
                    
                    <div class="form-group horizontal-group">
                        <label for="school-address">School Address</label>
                        <textarea id="school-address" class="form-control" rows="2" 
                                  placeholder="Enter complete school address">${settings.schoolAddress || ''}</textarea>
                    </div>

                    <div class="form-group horizontal-group">
                        <label for="school-contact">School Contact</label>
                        <input type="tel" id="school-contact" class="form-control" 
                               value="${settings.schoolContact || ''}" placeholder="Enter contact number">
                    </div>

                    <!-- School Logo Upload Area -->
                    <div class="form-group horizontal-group">
                        <label>School Logo</label>
                        <div class="logo-upload-container" style="flex: 1; justify-content: space-between;">
                            <div class="logo-upload-actions">
                                <input type="file" id="school-logo-input" accept="image/*" style="display: none;">
                                <button type="button" class="btn btn-secondary" onclick="document.getElementById('school-logo-input').click()">
                                    <ion-icon name="cloud-upload-outline"></ion-icon>
                                    Choose Image
                                </button>
                                ${settings.schoolLogo ? `
                                    <button type="button" class="btn btn-danger" id="remove-logo-btn" style="padding: 0.5rem 0.8rem;">
                                        <ion-icon name="trash-outline"></ion-icon>
                                    </button>
                                ` : ''}
                            </div>
                            <div class="logo-preview" id="logo-preview">
                                ${settings.schoolLogo ?
                `<img src="${settings.schoolLogo}" alt="School Logo">` :
                '<ion-icon name="image-outline"></ion-icon>'
            }
                            </div>
                        </div>
                    </div>
                    
                    <div style="margin-top: 1.5rem; text-align: right;">
                        <button type="submit" class="btn btn-primary" style="padding: 0.8rem 2rem;">
                            <ion-icon name="save-outline"></ion-icon>
                            Save School Information
                        </button>
                    </div>
                </form>
            </div>
        `;

        // Keyboard Navigation
        const form = document.getElementById('school-info-form');
        const inputs = Array.from(form.querySelectorAll('input, textarea'));
        form.addEventListener('keydown', (e) => {
            const index = inputs.indexOf(e.target);
            if (index === -1) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = (index + 1) % inputs.length;
                inputs[next].focus();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prev = (index - 1 + inputs.length) % inputs.length;
                inputs[prev].focus();
            }
        });

        // Handle logo upload
        const logoInput = document.getElementById('school-logo-input');
        const logoPreview = document.getElementById('logo-preview');
        let uploadedLogo = settings.schoolLogo || null;

        logoInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    uploadedLogo = event.target.result;
                    logoPreview.innerHTML = `<img src="${uploadedLogo}" alt="School Logo">`;
                };
                reader.readAsDataURL(file);
            }
        });

        // Handle logo removal
        const removeLogoBtn = document.getElementById('remove-logo-btn');
        if (removeLogoBtn) {
            removeLogoBtn.addEventListener('click', () => {
                uploadedLogo = null;
                logoPreview.innerHTML = '<ion-icon name="image-outline"></ion-icon>';
                logoInput.value = '';
                // Update settings immediately
                const updatedSettings = {
                    ...settings,
                    schoolLogo: null
                };
                window.Store.saveSettings(updatedSettings);
                renderSchoolInfo(container);
            });
        }

        // Handle form submission
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const updatedSettings = {
                ...settings,
                schoolName: document.getElementById('school-name').value,
                schoolAddress: document.getElementById('school-address').value,
                schoolContact: document.getElementById('school-contact').value,
                schoolLogo: uploadedLogo
            };
            window.Store.saveSettings(updatedSettings);
            alert('School information saved successfully!');
        });
    };

    // Export to Window
    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};
    window.App.Modules.initSchoolInfo = initSchoolInfo;

})();
