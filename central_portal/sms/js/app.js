/**
 * School Management System - Main App Controller
 */

// We no longer use imports because we are in a non-module environment to support file://
// The modules (students.js, etc.) attach themselves to window.App.Modules

const AppController = (() => {
    // State
    const state = {
        currentView: 'students'
    };

    // DOM Elements - Selected during init
    let dom = {};

    // Initialize the App
    const init = () => {
        console.log('App Initializing...');

        // Select DOM Elements fresh to ensure they exist
        dom = {
            navItems: document.querySelectorAll('.nav-item'),
            appView: document.getElementById('app-view'),
            pageTitle: document.getElementById('page-title'),
            modalOverlay: document.getElementById('modal-container'),
            modalTitle: document.getElementById('modal-title'),
            modalBody: document.getElementById('modal-body'),
            modalFooter: document.getElementById('modal-footer'),
            closeModalBtns: document.querySelectorAll('.close-modal')
        };

        if (!dom.appView) {
            console.error('CRITICAL: #app-view element not found in DOM.');
            return;
        }

        setupNavigation();
        setupModalListeners();

        // Load default view (Setup)
        const defaultView = 'setup';
        loadView(defaultView);

        // Update active class for default view
        if (dom.navItems) {
            dom.navItems.forEach(nav => {
                if (nav.dataset.view === defaultView) nav.classList.add('active');
                else nav.classList.remove('active');
            });
        }
    };

    // Navigation Logic
    const setupNavigation = () => {
        if (!dom.navItems || dom.navItems.length === 0) {
            console.warn('No .nav-item elements found to attach listeners.');
            return;
        }

        dom.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const viewName = item.dataset.view;
                if (!viewName) return;

                console.log(`Navigating to ${viewName}...`);
                e.preventDefault();

                // Update Active State
                dom.navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');

                // Load View
                loadView(viewName);
            });
        });
    };

    const loadView = (viewName) => {
        console.log(`Loading view: ${viewName}`);
        state.currentView = viewName;
        document.body.dataset.view = viewName; // For CSS targeting

        if (!dom.appView) return;
        dom.appView.innerHTML = '<div style="padding: 2rem; text-align: center;"><ion-icon name="sync-outline" class="spin" style="font-size: 2rem;"></ion-icon><p>Loading...</p></div>';

        // Use global Modules namespace
        const Modules = (window.App && window.App.Modules) ? window.App.Modules : {};

        const dynamicPrintStyle = document.getElementById('dynamic-print-style');

        try {
            switch (viewName) {
                case 'setup':
                    dom.pageTitle.textContent = 'School Setup';
                    if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';
                    if (Modules.initSetup) {
                        dom.appView.innerHTML = ''; // Clear loading
                        Modules.initSetup(dom.appView);
                    } else throw new Error("Setup Module not found.");
                    break;
                case 'students':
                    dom.pageTitle.textContent = 'Student Records';
                    if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';
                    if (Modules.initStudents) {
                        dom.appView.innerHTML = '';
                        Modules.initStudents(dom.appView);
                    } else throw new Error("Student Module not found.");
                    break;
                case 'teachers':
                    dom.pageTitle.textContent = 'Teacher Information';
                    if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';
                    if (Modules.initTeachers) {
                        dom.appView.innerHTML = '';
                        Modules.initTeachers(dom.appView);
                    } else throw new Error("Teacher Module not found.");
                    break;
                case 'results':
                    dom.pageTitle.textContent = 'Results Management';
                    if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';
                    if (Modules.initResults) {
                        dom.appView.innerHTML = '';
                        Modules.initResults(dom.appView);
                    } else throw new Error("Results Module not found.");
                    break;
                case 'attendance':
                    dom.pageTitle.textContent = 'Student Attendance';
                    if (dynamicPrintStyle) dynamicPrintStyle.innerHTML = '@page { size: legal landscape; margin: 0.25in; }';
                    if (Modules.initAttendance) {
                        dom.appView.innerHTML = '';
                        Modules.initAttendance(dom.appView);
                    } else throw new Error("Attendance Module not found.");
                    break;
                default:
                    dom.appView.innerHTML = '<p style="padding: 2rem;">View not found.</p>';
            }
        } catch (error) {
            console.error('Error loading view:', error);
            dom.appView.innerHTML = `<div style="color:red; padding: 2rem; background: #fee2e2; border: 2px solid #ef4444; border-radius: 12px; margin: 2rem;">
                <h3 style="margin-bottom: 0.5rem;">Error Loading Module</h3>
                <p>${error.message}</p>
                <button onclick="location.reload()" class="btn btn-primary" style="margin-top: 1rem;">Refresh Page</button>
            </div>`;
        }
    };

    // Global Modal System
    const setupModalListeners = () => {
        if (dom.closeModalBtns) {
            dom.closeModalBtns.forEach(btn => btn.addEventListener('click', closeModal));
        }

        if (dom.modalOverlay) {
            dom.modalOverlay.addEventListener('click', (e) => {
                if (e.target === dom.modalOverlay) {
                    if (dom.modalOverlay.dataset.preventOutsideClose === 'true') return;
                    closeModal();
                }
            });
        }
    };

    const openModal = (title, bodyContent, footerContent, options = {}) => {
        if (!dom.modalTitle) return;
        dom.modalTitle.textContent = title;
        dom.modalBody.innerHTML = '';
        dom.modalBody.appendChild(bodyContent);

        dom.modalFooter.innerHTML = '';
        if (footerContent) {
            dom.modalFooter.appendChild(footerContent);
            dom.modalFooter.style.display = 'flex';
        } else {
            dom.modalFooter.style.display = 'none';
        }

        const content = dom.modalOverlay.querySelector('.modal-content');
        if (options.wide) content.classList.add('wide');
        else content.classList.remove('wide');

        dom.modalOverlay.dataset.preventOutsideClose = options.preventOutsideClose ? 'true' : 'false';
        dom.modalOverlay.classList.remove('hidden');
    };

    const openInteractiveModal = (title, bodyContent, footerContent, options = {}) => {
        openModal(title, bodyContent, footerContent, { ...options, wide: true });
        const content = dom.modalOverlay.querySelector('.modal-content');
        content.classList.add('full-screen');
    };

    const closeModal = () => {
        if (dom.modalOverlay) dom.modalOverlay.classList.add('hidden');
        const content = dom.modalOverlay ? dom.modalOverlay.querySelector('.modal-content') : null;
        if (content) content.classList.remove('full-screen');
    };

    const formatDate = (dateStr) => {
        if (!dateStr || dateStr === '-') return '-';
        if (/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return dateStr;
        try {
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return dateStr;
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            return `${day}-${month}-${year}`;
        } catch (e) { return dateStr; }
    };

    const fastPrint = (htmlContent) => {
        const printDiv = document.getElementById('global-print-view');
        if (!printDiv) return;

        // Populate
        printDiv.innerHTML = htmlContent;

        // Print
        window.print();

        // Cleanup after a short delay (so browsers have time to process the print queue)
        setTimeout(() => {
            printDiv.innerHTML = '';
        }, 500);
    };

    return {
        init,
        openModal,
        openInteractiveModal,
        closeModal,
        formatDate,
        fastPrint
    };

})();

// Initialize when DOM is ready
const startApp = () => {
    window.App = window.App || {};
    Object.assign(window.App, AppController);
    window.App.init();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}
