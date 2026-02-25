import * as Storage from './storage.js';

export const init = () => {
    document.getElementById('paper-config-form').addEventListener('submit', generatePaper);
};

const generatePaper = (e) => {
    e.preventDefault();
    const classVal = document.getElementById('paper-class-select').value;
    const subjectVal = document.getElementById('paper-subject-select').value;

    if (!classVal || !subjectVal) {
        alert('Please select Class and Subject');
        return;
    }

    const allQuestions = Storage.getQuestions();
    const relevantQuestions = allQuestions.filter(q => q.class === classVal && q.subject === subjectVal);

    if (relevantQuestions.length === 0) {
        alert('No questions found for this Class and Subject.');
        return;
    }

    // Separate by type
    const mcqs = relevantQuestions.filter(q => q.type === 'mcq');
    const shortQs = relevantQuestions.filter(q => q.type === 'short');
    const longQs = relevantQuestions.filter(q => q.type === 'long');

    renderPaperView(classVal, subjectVal, mcqs, shortQs, longQs);
};

const renderPaperView = (className, subjectName, mcqs, shortQs, longQs) => {
    const schoolInfo = Storage.getSchoolInfo();
    const paperTab = document.getElementById('paper-tab');

    // Hide config, show paper
    // For simplicity, we'll replace the content of paper-tab with the generated paper
    // A "Back" button would be needed to reset.

    let html = `
        <div class="paper-actions" style="margin-bottom: 20px;">
            <button onclick="window.print()" class="btn-primary">Print Paper</button>
            <button id="back-to-config" class="btn-secondary">Back to Config</button>
        </div>
        <div class="paper-output">
            <div class="paper-header">
                <h1 style="margin:0;">${schoolInfo.name || 'School Name'}</h1>
                <h3 style="margin:5px 0;">${subjectName} - Class ${className}</h3>
                <div style="display: flex; justify-content: space-between; margin-top: 10px; font-weight: bold;">
                    <span>Time: 3 Hours</span>
                    <span>Total Marks: 100</span>
                </div>
            </div>
    `;

    if (mcqs.length > 0) {
        html += `<div class="paper-section">
            <h3 style="border-bottom: 1px solid #000; padding-bottom: 5px;">Q1. Multiple Choice Questions</h3>`;
        mcqs.forEach((q, idx) => {
            html += `<div class="paper-question">
                <div style="display: flex; justify-content: space-between;">
                    <span style="font-weight: bold; margin-right: 10px;">${idx + 1}.</span>
                    <span style="flex: 1; text-align: left;">${q.textEn}</span>
                    <span class="urdu-text" style="flex: 1; text-align: right;">${q.textUr}</span>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; margin-top: 5px; padding-left: 20px;">
                    <div>A) ${q.options[0].en} / ${q.options[0].ur}</div>
                    <div>B) ${q.options[1].en} / ${q.options[1].ur}</div>
                    <div>C) ${q.options[2].en} / ${q.options[2].ur}</div>
                    <div>D) ${q.options[3].en} / ${q.options[3].ur}</div>
                </div>
            </div>`;
        });
        html += `</div>`;
    }

    if (shortQs.length > 0) {
        html += `<div class="paper-section">
            <h3 style="border-bottom: 1px solid #000; padding-bottom: 5px;">Q2. Short Questions</h3>`;
        shortQs.forEach((q, idx) => {
            html += `<div class="paper-question">
                 <div style="display: flex; justify-content: space-between;">
                    <span style="font-weight: bold; margin-right: 10px;">${idx + 1}.</span>
                    <span style="flex: 1; text-align: left;">${q.textEn}</span>
                    <span class="urdu-text" style="flex: 1; text-align: right;">${q.textUr}</span>
                </div>
            </div>`;
        });
        html += `</div>`;
    }

    if (longQs.length > 0) {
        html += `<div class="paper-section">
            <h3 style="border-bottom: 1px solid #000; padding-bottom: 5px;">Q3. Long Questions</h3>`;
        longQs.forEach((q, idx) => {
            html += `<div class="paper-question">
                 <div style="display: flex; justify-content: space-between;">
                    <span style="font-weight: bold; margin-right: 10px;">${idx + 1}.</span>
                    <span style="flex: 1; text-align: left;">${q.textEn}</span>
                    <span class="urdu-text" style="flex: 1; text-align: right;">${q.textUr}</span>
                </div>
            </div>`;
        });
        html += `</div>`;
    }

    html += `</div>`;

    paperTab.innerHTML = html;

    document.getElementById('back-to-config').addEventListener('click', () => {
        location.reload(); // Simple reload to get back to initial state for now
    });
};
