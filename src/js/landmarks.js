
const LANDMARKS = {
    WRIST: 0,
    THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
    INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
    MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
    RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
    PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20
};

export function normalizeLandmarks(landmarks) {
    if (!landmarks || landmarks.length < 21) return null;

    const wrist = landmarks[LANDMARKS.WRIST];
    const middleMcp = landmarks[LANDMARKS.MIDDLE_MCP];

    const scale = Math.sqrt(
        Math.pow(middleMcp.x - wrist.x, 2) +
        Math.pow(middleMcp.y - wrist.y, 2)
    );

    if (scale === 0) return null;

    const normalized = landmarks.map(point => ({
        x: (point.x - wrist.x) / scale,
        y: (point.y - wrist.y) / scale
    }));

    return normalized;
}

export function computeSimilarity(userLandmarks, referenceLandmarks) {
    if (!userLandmarks || !referenceLandmarks) return 0;
    if (userLandmarks.length !== referenceLandmarks.length) return 0;

    let totalDistance = 0;
    const numPoints = userLandmarks.length;

    for (let i = 0; i < numPoints; i++) {
        const dx = userLandmarks[i].x - referenceLandmarks[i].x;
        const dy = userLandmarks[i].y - referenceLandmarks[i].y;
        totalDistance += Math.sqrt(dx * dx + dy * dy);
    }

    const avgDistance = totalDistance / numPoints;

    const similarity = Math.exp(-avgDistance * 2) * 100;

    return Math.min(100, Math.max(0, similarity));
}

export function computeWeightedSimilarity(userLandmarks, referenceLandmarks) {
    if (!userLandmarks || !referenceLandmarks) return 0;

    const weights = {
        [LANDMARKS.WRIST]: 0.5,
        [LANDMARKS.THUMB_TIP]: 2.0,
        [LANDMARKS.INDEX_TIP]: 2.0,
        [LANDMARKS.MIDDLE_TIP]: 2.0,
        [LANDMARKS.RING_TIP]: 2.0,
        [LANDMARKS.PINKY_TIP]: 2.0,
        [LANDMARKS.THUMB_MCP]: 1.5,
        [LANDMARKS.INDEX_MCP]: 1.5,
        [LANDMARKS.MIDDLE_MCP]: 1.5,
        [LANDMARKS.RING_MCP]: 1.5,
        [LANDMARKS.PINKY_MCP]: 1.5,
    };

    let weightedDistance = 0;
    let totalWeight = 0;

    for (let i = 0; i < userLandmarks.length; i++) {
        const weight = weights[i] || 1.0;
        const dx = userLandmarks[i].x - referenceLandmarks[i].x;
        const dy = userLandmarks[i].y - referenceLandmarks[i].y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        weightedDistance += distance * weight;
        totalWeight += weight;
    }

    const avgWeightedDistance = weightedDistance / totalWeight;

    let similarity = Math.max(0, 100 - (avgWeightedDistance * 45));

    if (similarity >= 85) {
        similarity = 100;
    }

    return Math.min(100, Math.max(0, similarity));
}


function createFingerPattern(thumb, index, middle, ring, pinky) {
    const base = [
        {x: 0, y: 0},
        {x: -0.2, y: -0.3},
        {x: -0.3, y: -0.5},
    ];

    if (thumb) {
        base.push({x: -0.5, y: -0.6});
        base.push({x: -0.65, y: -0.65});
    } else {
        base.push({x: -0.2, y: -0.55});
        base.push({x: -0.1, y: -0.5});
    }

    base.push({x: -0.05, y: -0.7});
    if (index) {
        base.push({x: -0.05, y: -1.0});
        base.push({x: -0.05, y: -1.25});
        base.push({x: -0.05, y: -1.45});
    } else {
        base.push({x: -0.02, y: -0.85});
        base.push({x: 0.02, y: -0.75});
        base.push({x: 0.05, y: -0.65});
    }

    base.push({x: 0.05, y: -0.72});
    if (middle) {
        base.push({x: 0.05, y: -1.05});
        base.push({x: 0.05, y: -1.3});
        base.push({x: 0.05, y: -1.5});
    } else {
        base.push({x: 0.08, y: -0.88});
        base.push({x: 0.1, y: -0.78});
        base.push({x: 0.1, y: -0.68});
    }

    base.push({x: 0.15, y: -0.68});
    if (ring) {
        base.push({x: 0.15, y: -0.98});
        base.push({x: 0.15, y: -1.2});
        base.push({x: 0.15, y: -1.38});
    } else {
        base.push({x: 0.18, y: -0.82});
        base.push({x: 0.18, y: -0.72});
        base.push({x: 0.15, y: -0.62});
    }

    base.push({x: 0.28, y: -0.6});
    if (pinky) {
        base.push({x: 0.28, y: -0.85});
        base.push({x: 0.28, y: -1.05});
        base.push({x: 0.28, y: -1.2});
    } else {
        base.push({x: 0.28, y: -0.72});
        base.push({x: 0.25, y: -0.65});
        base.push({x: 0.22, y: -0.55});
    }

    return base;
}

export const REFERENCE_LANDMARKS = {
    'A': createFingerPattern(0, 0, 0, 0, 0),

    'B': createFingerPattern(0, 1, 1, 1, 1),

    'C': createFingerPattern(1, 1, 1, 1, 1),

    'D': createFingerPattern(0, 1, 0, 0, 0),

    'E': createFingerPattern(0, 0, 0, 0, 0),

    'F': createFingerPattern(0, 0, 1, 1, 1),

    'G': createFingerPattern(1, 1, 0, 0, 0),

    'H': createFingerPattern(0, 1, 1, 0, 0),

    'I': createFingerPattern(0, 0, 0, 0, 1),

    'J': createFingerPattern(0, 0, 0, 0, 1),

    'K': createFingerPattern(1, 1, 1, 0, 0),

    'L': createFingerPattern(1, 1, 0, 0, 0),

    'M': createFingerPattern(0, 0, 0, 0, 0),

    'N': createFingerPattern(0, 0, 0, 0, 0),

    'O': createFingerPattern(1, 1, 1, 1, 1),

    'P': createFingerPattern(1, 1, 1, 0, 0),

    'Q': createFingerPattern(1, 1, 0, 0, 0),

    'R': createFingerPattern(0, 1, 1, 0, 0),

    'S': createFingerPattern(0, 0, 0, 0, 0),

    'T': createFingerPattern(0, 0, 0, 0, 0),

    'U': createFingerPattern(0, 1, 1, 0, 0),

    'V': createFingerPattern(0, 1, 1, 0, 0),

    'W': createFingerPattern(0, 1, 1, 1, 0),

    'X': createFingerPattern(0, 1, 0, 0, 0),

    'Y': createFingerPattern(1, 0, 0, 0, 1),

    'Z': createFingerPattern(0, 1, 0, 0, 0),
};

export { LANDMARKS };
