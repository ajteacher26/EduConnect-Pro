import * as Storage from './storage.js';

export const init = () => {
    setupEventListeners();
    renderQuestions();
};

const setupEventListeners = () => {
    // Modal Open/Close
    const modal = document.getElementById('modal-overlay');
    const openBtn = document.getElementById('show-add-question-modal');
    const closeBtn = document.getElementById('close-modal-btn');

    openBtn.addEventListener('click', () => modal.style.display = 'flex');
    closeBtn.addEventListener('click', () => modal.style.display = 'none');

    // Close on click outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.style.display = 'none';
    });

    // Toggle MCQ Options in Modal
    document.getElementById('modal-q-type').addEventListener('change', (e) => {
        const mcqOptions = document.getElementById('modal-mcq-options');
        if (e.target.value === 'mcq') {
            mcqOptions.style.display = 'block';
        } else {
            mcqOptions.style.display = 'none';
        }
    });

    // Save Question
    document.getElementById('save-question-btn').addEventListener('click', saveNewQuestion);

    // Filters
    document.getElementById('filter-class').addEventListener('change', renderQuestions);
    document.getElementById('filter-subject').addEventListener('change', renderQuestions);
};

const saveNewQuestion = () => {
    const type = document.getElementById('modal-q-type').value;
    const classVal = document.getElementById('modal-q-class').value;
    const subjectVal = document.getElementById('modal-q-subject').value;
    const textEn = document.getElementById('modal-q-text-en').value;
    const textUr = document.getElementById('modal-q-text-ur').value;

    if (!classVal || !subjectVal || (!textEn && !textUr)) {
        alert('Please fill in valid Class, Subject, and Question Text.');
        return;
    }

    const question = {
        type,
        class: classVal,
        subject: subjectVal,
        textEn,
        textUr,
        options: []
    };

    if (type === 'mcq') {
        question.options = [
            { en: document.getElementById('opt-a-en').value, ur: document.getElementById('opt-a-ur').value },
            { en: document.getElementById('opt-b-en').value, ur: document.getElementById('opt-b-ur').value },
            { en: document.getElementById('opt-c-en').value, ur: document.getElementById('opt-c-ur').value },
            { en: document.getElementById('opt-d-en').value, ur: document.getElementById('opt-d-ur').value },
        ];
    }

    Storage.saveQuestion(question);

    // Reset Form
    document.getElementById('modal-q-text-en').value = '';
    document.getElementById('modal-q-text-ur').value = '';
    document.querySelectorAll('#modal-mcq-options input').forEach(inp => inp.value = '');

    // Close Modal and Render
    document.getElementById('modal-overlay').style.display = 'none';
    renderQuestions();
};

const renderQuestions = () => {
    const questions = Storage.getQuestions();
    const filterClass = document.getElementById('filter-class').value;
    const filterSubject = document.getElementById('filter-subject').value;
    const list = document.getElementById('questions-list');

    list.innerHTML = '';

    const filtered = questions.filter(q => {
        return (!filterClass || q.class === filterClass) &&
            (!filterSubject || q.subject === filterSubject);
    });

    if (filtered.length === 0) {
        list.innerHTML = '<p style="color: #666;">No questions found.</p>';
        return;
    }

    filtered.forEach(q => {
        const item = document.createElement('div');
        item.className = 'question-item';

        let typeLabel = q.type === 'mcq' ? 'MCQ' : (q.type === 'short' ? 'Short' : 'Long');

        item.innerHTML = `
            <div class="question-content">
                <h4>[${q.class} - ${q.subject}] ${typeLabel}</h4>
                <div class="question-text-en">${q.textEn || ''}</div>
                <div class="question-text-ur urdu-text">${q.textUr || ''}</div>
            </div>
            <button class="btn-delete" data-id="${q.id}" style="color: red; background: none; border: 1px solid red; padding: 5px 10px; border-radius: 4px; cursor: pointer;">Delete</button>
        `;
        list.appendChild(item);
    });

    // Delete Buttons
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (confirm('Delete this question?')) {
                Storage.deleteQuestion(e.target.dataset.id);
                renderQuestions();
            }
        });
    });
};
