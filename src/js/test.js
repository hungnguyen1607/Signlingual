
const quizData = [
    { sign: 'A', options: ['A', 'B', 'C', 'D'], correct: 'A' },
    { sign: 'B', options: ['A', 'B', 'F', 'E'], correct: 'B' },
    { sign: 'C', options: ['O', 'C', 'G', 'Q'], correct: 'C' },
    { sign: 'D', options: ['D', 'P', 'R', 'K'], correct: 'D' },
    { sign: 'E', options: ['S', 'M', 'E', 'A'], correct: 'E' },
    { sign: 'F', options: ['F', 'T', 'W', 'K'], correct: 'F' },
    { sign: 'G', options: ['H', 'G', 'P', 'Q'], correct: 'G' },
    { sign: 'H', options: ['G', 'U', 'H', 'N'], correct: 'H' },
    { sign: 'I', options: ['J', 'L', 'Y', 'I'], correct: 'I' },
    { sign: 'L', options: ['L', 'K', 'V', 'J'], correct: 'L' }
];

let currentQuestion = 0;
let score = 0;
let selectedAnswer = null;

const signLetter = document.querySelector('.sign-letter');
const answerOptions = document.getElementById('answer-options');
const currentQuestionSpan = document.getElementById('current-question');
const totalQuestionsSpan = document.getElementById('total-questions');
const scoreCount = document.getElementById('score');
const nextBtn = document.getElementById('next-btn');
const skipBtn = document.getElementById('skip-btn');
const quizSection = document.getElementById('quiz-section');
const resultsSection = document.getElementById('results-section');
const finalScore = document.getElementById('final-score');
const resultsMessage = document.getElementById('results-message');

function init() {
    totalQuestionsSpan.textContent = quizData.length;
    loadQuestion();
    setupEventListeners();
}

function loadQuestion() {
    const question = quizData[currentQuestion];
    signLetter.textContent = question.sign;
    currentQuestionSpan.textContent = currentQuestion + 1;
    selectedAnswer = null;
    nextBtn.disabled = true;

    answerOptions.innerHTML = question.options.map(option =>
        `<button class="answer-btn" data-answer="${option}">${option}</button>`
    ).join('');

    document.querySelectorAll('.answer-btn').forEach(btn => {
        btn.addEventListener('click', handleAnswerClick);
    });
}

function handleAnswerClick(e) {
    if (selectedAnswer !== null) return;

    selectedAnswer = e.target.dataset.answer;
    const correct = quizData[currentQuestion].correct;

    document.querySelectorAll('.answer-btn').forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.answer === correct) {
            btn.classList.add('correct');
        } else if (btn.dataset.answer === selectedAnswer && selectedAnswer !== correct) {
            btn.classList.add('incorrect');
        }
    });

    if (selectedAnswer === correct) {
        score++;
        scoreCount.textContent = score;
    }

    nextBtn.disabled = false;
}

function nextQuestion() {
    currentQuestion++;
    if (currentQuestion >= quizData.length) {
        showResults();
    } else {
        loadQuestion();
    }
}

function skipQuestion() {
    currentQuestion++;
    if (currentQuestion >= quizData.length) {
        showResults();
    } else {
        loadQuestion();
    }
}

function showResults() {
    quizSection.hidden = true;
    resultsSection.hidden = false;
    finalScore.textContent = score;

    const percentage = (score / quizData.length) * 100;
    if (percentage >= 80) {
        resultsMessage.textContent = 'Excellent! You really know your signs!';
    } else if (percentage >= 60) {
        resultsMessage.textContent = 'Good job! Keep practicing to improve!';
    } else {
        resultsMessage.textContent = 'Keep learning! Practice makes perfect!';
    }
}

function setupEventListeners() {
    nextBtn.addEventListener('click', nextQuestion);
    skipBtn.addEventListener('click', skipQuestion);
}

document.addEventListener('DOMContentLoaded', init);
