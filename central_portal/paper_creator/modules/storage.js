const STORAGE_KEYS = {
    SCHOOL_INFO: 'paper_creator_school_info',
    SUBJECTS: 'paper_creator_subjects',
    CLASSES: 'paper_creator_classes',
    QUESTIONS: 'paper_creator_questions'
};

export const getSchoolInfo = () => {
    const data = localStorage.getItem(STORAGE_KEYS.SCHOOL_INFO);
    return data ? JSON.parse(data) : { name: '' };
};

export const saveSchoolInfo = (info) => {
    localStorage.setItem(STORAGE_KEYS.SCHOOL_INFO, JSON.stringify(info));
};

export const getSubjects = () => {
    const data = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
    return data ? JSON.parse(data) : [];
};

export const saveSubjects = (subjects) => {
    localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
};

export const addSubject = (subject) => {
    const subjects = getSubjects();
    if (!subjects.includes(subject)) {
        subjects.push(subject);
        saveSubjects(subjects);
        return true;
    }
    return false;
};

export const getClasses = () => {
    const data = localStorage.getItem(STORAGE_KEYS.CLASSES);
    return data ? JSON.parse(data) : [];
};

export const saveClasses = (classes) => {
    localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
};

export const addClass = (className) => {
    const classes = getClasses();
    if (!classes.includes(className)) {
        classes.push(className);
        saveClasses(classes);
        return true;
    }
    return false;
};

export const getQuestions = () => {
    const data = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
    return data ? JSON.parse(data) : [];
};

export const saveQuestion = (question) => {
    let questions = getQuestions();
    if (question.id) {
        // Update existing
        const index = questions.findIndex(q => q.id === question.id);
        if (index !== -1) {
            questions[index] = question;
        } else {
            questions.push(question);
        }
    } else {
        // New
        question.id = Date.now().toString();
        questions.push(question);
    }
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
};

export const saveAllQuestions = (questions) => {
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
};

export const deleteQuestion = (id) => {
    let questions = getQuestions();
    questions = questions.filter(q => q.id !== id);
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
};
