/**
 * Setup Hub Module - Selection Grid for core configuration
 */

(function () {
    'use strict';

    const initSetup = (container) => {
        renderSetupHub(container);
    };

    const renderSetupHub = (container) => {
        // Reset dynamic print style for this view
        const dynamicPrintStyle = document.getElementById('dynamic-print-style');
        if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';

        container.innerHTML = `
            <div class="setup-hub-container" style="animation: fadeIn 0.4s ease-out; padding: 1rem;">
                <div style="text-align: center; margin-bottom: 3.5rem; margin-top: 1rem;">
                    <h1 style="font-family: var(--font-heading); font-size: 2.8rem; font-weight: 800; color: var(--text-primary); margin-bottom: 0.75rem; letter-spacing: -1px;">Core Setup Hub</h1>
                    <p style="color: var(--text-secondary); font-size: 1.25rem; font-weight: 500; max-width: 600px; margin: 0 auto;">Configure your school's foundation settings and academic structure in one place.</p>
                </div>

                <div class="setup-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; max-width: 1200px; margin: 0 auto;">
                    

                    <!-- Periods Schedule Card -->
                    <div class="setup-card" data-subview="periods-schedule" style="cursor: pointer; background: white; border-radius: 24px; padding: 2.5rem 2rem; border: 3px solid transparent; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); display: flex; flex-direction: column; align-items: center; text-align: center; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);">
                        <div style="width: 85px; height: 85px; border-radius: 22px; background: linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%); color: white; display: flex; align-items: center; justify-content: center; font-size: 3rem; margin-bottom: 2rem; box-shadow: 0 15px 20px -5px rgba(245, 158, 11, 0.35);">
                            <ion-icon name="time-outline"></ion-icon>
                        </div>
                        <h3 style="margin-bottom: 0.75rem; font-size: 1.6rem; font-weight: 800; color: #1e293b;">School Schedule</h3>
                        <p style="color: var(--text-secondary); font-size: 1rem; line-height: 1.6;">Define school timing, period durations, breaks and weekly routine.</p>
                        <div class="setup-card-footer" style="margin-top: 1.5rem; color: #f59e0b; font-weight: 700; display: flex; align-items: center; gap: 5px;">
                            Open Dashboard <ion-icon name="arrow-forward-outline"></ion-icon>
                        </div>
                    </div>

                    <!-- Classes & Subjects Card -->
                    <div class="setup-card" data-subview="classes-subjects" style="cursor: pointer; background: white; border-radius: 24px; padding: 2.5rem 2rem; border: 3px solid transparent; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); display: flex; flex-direction: column; align-items: center; text-align: center; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);">
                        <div style="width: 85px; height: 85px; border-radius: 22px; background: linear-gradient(135deg, #10b981 0%, #34d399 100%); color: white; display: flex; align-items: center; justify-content: center; font-size: 3rem; margin-bottom: 2rem; box-shadow: 0 15px 20px -5px rgba(16, 185, 129, 0.35);">
                            <ion-icon name="layers-outline"></ion-icon>
                        </div>
                        <h3 style="margin-bottom: 0.75rem; font-size: 1.6rem; font-weight: 800; color: #1e293b;">Classes & Subjects</h3>
                        <p style="color: var(--text-secondary); font-size: 1rem; line-height: 1.6;">Organize academic levels, sections and subjects with priority tags.</p>
                        <div class="setup-card-footer" style="margin-top: 1.5rem; color: #10b981; font-weight: 700; display: flex; align-items: center; gap: 5px;">
                            Open Dashboard <ion-icon name="arrow-forward-outline"></ion-icon>
                        </div>
                    </div>

                </div>

                <style>
                    .setup-card:hover {
                        transform: scale(1.05) translateY(-5px);
                        border-color: rgba(99, 102, 241, 0.2);
                        box-shadow: 0 20px 35px -5px rgba(0,0,0,0.1);
                    }
                    .setup-card:active {
                        transform: scale(0.98);
                    }
                </style>
            </div>
        `;

        // Add Listeners
        container.querySelectorAll('.setup-card').forEach(card => {
            card.addEventListener('click', () => {
                const subview = card.dataset.subview;
                loadSubview(subview, container);
            });
        });
    };

    const loadSubview = (subview, container) => {
        const Modules = window.App.Modules || {};

        // Clear container first
        container.innerHTML = '';

        // Add a premium back button header
        const header = document.createElement('div');
        header.style.cssText = `
            display: flex; 
            align-items: center; 
            justify-content: space-between;
            gap: 1.5rem; 
            margin-bottom: 2.5rem; 
            animation: slideDown 0.4s ease-out;
            background: white;
            padding: 1rem 1.5rem;
            border-radius: 18px;
            box-shadow: var(--shadow-sm);
        `;

        const titleText = subview === 'periods-schedule' ? 'School Schedule' : subview.replace(/-/g, ' ');

        header.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <button id="setup-back-btn" class="btn btn-secondary" style="padding: 0; border-radius: 12px; width: 42px; height: 42px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: #f1f5f9; border: none; color: #475569;">
                    <ion-icon name="chevron-back-outline" style="font-size: 1.5rem;"></ion-icon>
                </button>
                <div>
                    <h2 style="margin: 0; font-family: var(--font-heading); color: var(--text-primary); text-transform: uppercase; font-size: 1.25rem; font-weight: 800; letter-spacing: 0.5px;">${titleText}</h2>
                    <p style="margin: 0; font-size: 0.8rem; color: var(--text-secondary); font-weight: 600;">Core Setup > ${titleText}</p>
                </div>
            </div>
            <div style="opacity: 0.4; font-size: 1.5rem;">
                <ion-icon name="cog-outline"></ion-icon>
            </div>
        `;

        const subviewContent = document.createElement('div');
        subviewContent.id = 'setup-subview-content';

        container.appendChild(header);
        container.appendChild(subviewContent);

        document.getElementById('setup-back-btn').addEventListener('click', () => renderSetupHub(container));

        switch (subview) {
            case 'school-info':
                if (Modules.initSchoolInfo) Modules.initSchoolInfo(subviewContent);
                break;
            case 'periods-schedule':
                if (Modules.initPeriodsSchedule) Modules.initPeriodsSchedule(subviewContent);
                break;
            case 'classes-subjects':
                if (Modules.initClassesSubjects) Modules.initClassesSubjects(subviewContent);
                break;
        }
    };

    window.App = window.App || {};
    window.App.Modules = window.App.Modules || {};
    window.App.Modules.initSetup = initSetup;

})();
