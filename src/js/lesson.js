// lesson page js - motion detection & lesson flow

import { Auth, DB, UI } from './common.js';

let currentStep = 0;
let hearts = 3;
let stream = null;
let lessonData = null;
let scores = [];
let currentUser = null;



let ws = null;
let lastPrediction = null;
let hands = null;
let camera = null;
let autoAdvanceTimeout = null;
let isAdvancing = false;
const WS_URL = 'ws://localhost:8765';

document.addEventListener('DOMContentLoaded', async () => {
    // wait for auth to initialize
    const user = await Auth.waitForAuth();

    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = user;

    // get lesson id from url
    const urlParams = new URLSearchParams(window.location.search);
    const lessonId = urlParams.get('id') || 'common-greetings';

    await loadLesson(lessonId);
});

// fallback lesson data when db is empty
// demo images: /assets/images/<letter>.png (e.g. n.png, c.png) - same layout for all lessons
const LOCAL_LESSONS = {
    '1': {
        id: '1',
        title: 'Alphabet A-M',
        signs: [
            { id: 'a', keyword: 'A', hint: 'Make a fist with thumb on the side' },
            { id: 'b', keyword: 'B', hint: 'Flat hand with thumb tucked' },
            { id: 'c', keyword: 'C', hint: 'Curved hand like holding a ball' },
            { id: 'd', keyword: 'D', hint: 'Index up, others touch thumb' },
            { id: 'e', keyword: 'E', hint: 'Fingers curled, thumb tucked' },
            { id: 'f', keyword: 'F', hint: 'Index and thumb form circle, others up' },
            { id: 'g', keyword: 'G', hint: 'Index and thumb point sideways' },
            { id: 'h', keyword: 'H', hint: 'Index and middle fingers point sideways' },
            { id: 'i', keyword: 'I', hint: 'Pinky up, rest in fist' },
            { id: 'j', keyword: 'J', hint: 'Pinky up and draw a J' },
            { id: 'k', keyword: 'K', hint: 'Index and middle up in V, thumb between' },
            { id: 'l', keyword: 'L', hint: 'L shape with index and thumb' },
            { id: 'm', keyword: 'M', hint: 'Three fingers over thumb' }
        ]
    },
    '2': {
        id: '2',
        title: 'Alphabet N-Z',
        signs: [
            { id: 'n', keyword: 'N', hint: 'Two fingers over thumb' },
            { id: 'o', keyword: 'O', hint: 'Fingers and thumb form O' },
            { id: 'p', keyword: 'P', hint: 'Index and thumb down, others tucked' },
            { id: 'q', keyword: 'Q', hint: 'Thumb and index out, like a gun' },
            { id: 'r', keyword: 'R', hint: 'Index and middle cross, thumb through' },
            { id: 's', keyword: 'S', hint: 'Fist with thumb in front' },
            { id: 't', keyword: 'T', hint: 'Thumb between index and middle' },
            { id: 'u', keyword: 'U', hint: 'Index and middle up together' },
            { id: 'v', keyword: 'V', hint: 'Index and middle up in V shape' },
            { id: 'w', keyword: 'W', hint: 'Three fingers up, thumb and pinky touch' },
            { id: 'x', keyword: 'X', hint: 'Index bent or crossed' },
            { id: 'y', keyword: 'Y', hint: 'Thumb and pinky out' },
            { id: 'z', keyword: 'Z', hint: 'Index draws a Z in the air' }
        ]
    },
    '3': {
        id: '3',
        title: 'Conuhack',
        signs: [
            { id: 'c1', keyword: 'C', hint: 'Curved hand like holding a ball' },
            { id: 'o', keyword: 'O', hint: 'Fingers and thumb form O' },
            { id: 'n', keyword: 'N', hint: 'Two fingers over thumb' },
            { id: 'u', keyword: 'U', hint: 'Index and middle up together' },
            { id: 'h', keyword: 'H', hint: 'Index and middle fingers point sideways' },
            { id: 'a', keyword: 'A', hint: 'Make a fist with thumb on the side' },
            { id: 'c2', keyword: 'C', hint: 'Curved hand like holding a ball' },
            { id: 'k', keyword: 'K', hint: 'Index and middle up in V, thumb between' }
        ]
    }
};

async function loadLesson(lessonId) {
    try {
        lessonData = await DB.getLessonWithSigns(lessonId);

        // fallback to local data if not found
        if (!lessonData || !lessonData.signs || lessonData.signs.length === 0) {
            lessonData = LOCAL_LESSONS[lessonId];
        }

        if (!lessonData || !lessonData.signs || lessonData.signs.length === 0) {
            UI.showNotification('Lesson not found', 'error');
            setTimeout(() => window.location.href = 'dashboard.html', 1500);
            return;
        }

        initCamera();
        initLessonUI();
        initButtons();
    } catch (error) {
        console.error('Error loading lesson:', error);
        // try fallback on error too
        lessonData = LOCAL_LESSONS[lessonId];
        if (lessonData && lessonData.signs && lessonData.signs.length > 0) {
            initCamera();
            initLessonUI();
            initButtons();
        } else {
            UI.showNotification('Error loading lesson', 'error');
        }
    }
}

async function initCamera() {
    const video = document.getElementById('camera-feed');
    const cameraStatus = document.getElementById('camera-status');
    const canvasElement = document.getElementById('hand-overlay');
    const canvasCtx = canvasElement.getContext('2d');

    cameraStatus.innerHTML = '<span>Loading hand detection...</span>';

    // initialize mediapipe hands
    hands = new window.Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    hands.onResults((results) => onHandResults(results, canvasElement, canvasCtx));

    // initialize camera
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
        });
        video.srcObject = stream;

        // wait for video to be ready
        video.onloadedmetadata = () => {
            canvasElement.width = video.videoWidth;
            canvasElement.height = video.videoHeight;

            // start mediapipe camera
            camera = new window.Camera(video, {
                onFrame: async () => {
                    await hands.send({ image: video });
                },
                width: 640,
                height: 480
            });
            camera.start();

            cameraStatus.innerHTML = '<span>Connecting to recognition server...</span>';
            document.querySelector('.camera-container').classList.add('detecting');

            // initialize websocket
            initWebSocket(cameraStatus);
        };
    } catch (error) {
        cameraStatus.innerHTML = '<span style="color: var(--error-color)">Camera access denied</span>';
    }
}

function initWebSocket(cameraStatus) {
    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
        console.log('WebSocket connected');
        cameraStatus.innerHTML = '<span>Camera ready - Show your sign!</span>';
    };

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handlePrediction(data);
    };

    ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        cameraStatus.innerHTML = '<span style="color: var(--warning-color)">Start the recognition server to detect signs</span>';
    };

    ws.onclose = () => {
        console.log('WebSocket disconnected');
        // try to reconnect after 5 seconds
        setTimeout(() => {
            if (stream) initWebSocket(cameraStatus);
        }, 5000);
    };
}

function onHandResults(results, canvasElement, canvasCtx) {
    // clear canvas
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        // draw hand landmarks (css handles mirroring via transform: scaleX(-1))
        for (const landmarks of results.multiHandLandmarks) {
            window.drawConnectors(canvasCtx, landmarks, window.HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 2 });
            window.drawLandmarks(canvasCtx, landmarks, { color: '#FF0000', lineWidth: 1, radius: 3 });
        }

        // extract landmarks and send to python for classification
        if (ws && ws.readyState === WebSocket.OPEN) {
            const landmarks = results.multiHandLandmarks[0];
            const landmarkData = [];

            for (const point of landmarks) {
                landmarkData.push(point.x);
                landmarkData.push(point.y);
            }

            ws.send(JSON.stringify({
                type: 'landmarks',
                data: landmarkData
            }));
        } else {
            // server not connected - show waiting message
            const feedbackPanel = document.getElementById('feedback-panel');
            feedbackPanel.className = 'feedback-panel';
            feedbackPanel.querySelector('.feedback-icon').textContent = '👋';
            feedbackPanel.querySelector('.feedback-text').textContent = 'Hand detected - waiting for recognition server...';
        }
    } else {
        // no hand detected
        handlePrediction({ letter: null });
    }
}

function stopCamera() {
    if (camera) {
        camera.stop();
        camera = null;
    }
    if (hands) {
        hands.close();
        hands = null;
    }
}

function handlePrediction(data) {
    const feedbackPanel = document.getElementById('feedback-panel');
    const sign = lessonData?.signs[currentStep];

    if (data.error) {
        console.error('Prediction error:', data.error);
        return;
    }

    // don't process if we're already advancing to next step
    if (isAdvancing) return;

    if (data.letter === null) {
        // no hand detected - cancel any pending auto-advance
        if (autoAdvanceTimeout) {
            clearTimeout(autoAdvanceTimeout);
            autoAdvanceTimeout = null;
        }
        feedbackPanel.className = 'feedback-panel';
        feedbackPanel.querySelector('.feedback-icon').textContent = '🎯';
        feedbackPanel.querySelector('.feedback-text').textContent = 'Position your hand in the frame';
        document.querySelector('.camera-container').className = 'camera-container detecting';
        return;
    }

    lastPrediction = data.letter;

    // check if prediction matches the expected sign
    const expectedLetter = sign?.keyword?.toUpperCase();
    const predictedLetter = data.letter?.toUpperCase();

    if (predictedLetter === expectedLetter) {
        // correct sign detected
        feedbackPanel.className = 'feedback-panel success';
        feedbackPanel.querySelector('.feedback-icon').textContent = '✓';
        feedbackPanel.querySelector('.feedback-text').textContent = `Detected: ${data.letter} - Correct!`;
        document.querySelector('.camera-container').classList.replace('detecting', 'correct');

        // auto-advance after a short delay (if not already scheduled)
        if (!autoAdvanceTimeout) {
            autoAdvanceTimeout = setTimeout(() => {
                autoAdvanceToNext();
            }, 1000);
        }
    } else {
        // different sign detected - cancel any pending auto-advance
        if (autoAdvanceTimeout) {
            clearTimeout(autoAdvanceTimeout);
            autoAdvanceTimeout = null;
        }
        feedbackPanel.className = 'feedback-panel';
        feedbackPanel.querySelector('.feedback-icon').textContent = '👋';
        feedbackPanel.querySelector('.feedback-text').textContent = `Detected: ${data.letter} - Try signing "${sign?.keyword}"`;
        document.querySelector('.camera-container').className = 'camera-container detecting';
    }
}

async function autoAdvanceToNext() {
    if (isAdvancing) return;
    isAdvancing = true;
    autoAdvanceTimeout = null;

    const sign = lessonData.signs[currentStep];
    scores.push(100);

    // track last active date for streak
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem('lastActiveDate', today);

    // record attempt
    try {
        await DB.recordAttempt(currentUser.uid, lessonData.id, sign.id, 100);
    } catch (e) {
        console.error('Error recording attempt:', e);
    }

    currentStep++;

    if (currentStep >= lessonData.signs.length) {
        completeLesson();
    } else {
        updateProgress();
        loadStep(currentStep);
        isAdvancing = false;
    }
}

function initLessonUI() {
    updateProgress();
    loadStep(currentStep);
}

function updateProgress() {
    const totalSteps = lessonData.signs.length;
    const progressFill = document.getElementById('lesson-progress');
    progressFill.style.width = `${(currentStep / totalSteps) * 100}%`;
}

function loadStep(stepIndex) {
    if (stepIndex >= lessonData.signs.length) {
        completeLesson();
        return;
    }

    // clear any pending timeout
    if (autoAdvanceTimeout) {
        clearTimeout(autoAdvanceTimeout);
        autoAdvanceTimeout = null;
    }

    const sign = lessonData.signs[stepIndex];
    document.querySelector('.lesson-instruction h2').textContent = `Sign "${sign.keyword}"`;
    document.querySelector('.lesson-instruction p').textContent = sign.hint || 'Watch the demo, then try it yourself!';

    // update demo image: always use the letter from keyword (e.g. n → n.png, a → a.png)
    const demoImage = document.getElementById('demo-image');
    const demoPlaceholder = document.getElementById('demo-placeholder');
    const letter = (sign.keyword || String(sign.id || '')).toString().toLowerCase().replace(/^([a-z]).*/, '$1');
    const imagePath = new URL(`../assets/images/${letter}.png`, window.location.href).href;

    const img = new Image();
    img.onload = () => {
        demoImage.src = imagePath;
        demoImage.style.display = 'block';
        if (demoPlaceholder) demoPlaceholder.style.display = 'none';
    };
    img.onerror = () => {
        demoImage.style.display = 'none';
        if (demoPlaceholder) demoPlaceholder.style.display = 'flex';
    };
    img.src = imagePath;

    const feedbackPanel = document.getElementById('feedback-panel');
    feedbackPanel.className = 'feedback-panel';
    feedbackPanel.querySelector('.feedback-icon').textContent = '🎯';
    feedbackPanel.querySelector('.feedback-text').textContent = 'Position your hand in the frame';

    document.querySelector('.camera-container').className = 'camera-container detecting';
}

function initButtons() {
    document.getElementById('skip-btn').addEventListener('click', handleSkip);
    document.getElementById('continue-btn').addEventListener('click', handleContinue);
}

function handleSkip() {
    hearts--;
    scores.push(0);
    updateHearts();

    if (hearts <= 0) {
        showResult(false, 0, true);
    } else {
        currentStep++;
        updateProgress();
        loadStep(currentStep);
    }
}

function updateHearts() {
    document.querySelectorAll('.heart').forEach((heart, i) => {
        if (i >= hearts) heart.classList.add('lost');
    });
}

function showResult(isCorrect, score = 0, outOfHearts = false) {
    const modal = document.getElementById('result-modal');
    const content = modal.querySelector('.modal-content');

    modal.hidden = false;

    if (outOfHearts) {
        content.className = 'modal-content incorrect';
        document.getElementById('result-icon').textContent = '💔';
        document.getElementById('result-title').textContent = 'Out of Hearts!';
        document.getElementById('result-message').textContent = 'Try again!';
    } else {
        content.className = 'modal-content correct';
        document.getElementById('result-icon').textContent = '✓';
        document.getElementById('result-title').textContent = 'Correct!';
        document.getElementById('result-message').textContent = `Great job! Score: ${score}%`;
    }
}

function handleContinue() {
    document.getElementById('result-modal').hidden = true;

    if (hearts <= 0) {
        // reset lesson
        hearts = 3;
        currentStep = 0;
        scores = [];
        document.querySelectorAll('.heart').forEach(h => h.classList.remove('lost'));
        updateProgress();
        loadStep(currentStep);
    } else {
        currentStep++;

        if (currentStep >= lessonData.signs.length) {
            completeLesson();
        } else {
            updateProgress();
            loadStep(currentStep);
        }
    }
}

async function completeLesson() {
    // stop camera and websocket
    stopCamera();
    if (ws) ws.close();

    // stop camera
    if (stream) stream.getTracks().forEach(track => track.stop());

    // calculate average score
    const avgScore = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;

    // complete lesson
    const result = await DB.completeLesson(
        currentUser.uid,
        lessonData.id,
        avgScore,
        lessonData.signs.length
    );

    if (result.success) {
        UI.showNotification(`Lesson completed! +${result.xpGain} XP`, 'success');
    } else {
        UI.showNotification('Lesson completed!', 'success');
    }

    // mark lesson as just completed for dashboard animation
    localStorage.setItem('justCompletedLesson', lessonData.id);

    // return to dashboard to show completion animation
    setTimeout(() => window.location.href = 'dashboard.html', 1500);
}

// cleanup on page leave
window.addEventListener('beforeunload', () => {
    stopCamera();
    if (ws) ws.close();
    if (stream) stream.getTracks().forEach(track => track.stop());
});
