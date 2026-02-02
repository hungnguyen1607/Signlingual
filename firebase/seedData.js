/**
 * Seed Data Script for SignLingo
 *
 * HOW TO USE:
 * 1. Open your app in browser (after Firebase is configured)
 * 2. Open browser console (F12)
 * 3. Copy and paste this entire file into console
 * 4. Call: await seedLessons()
 *
 * This will populate your Firestore with demo lessons and signs.
 */

import { db } from './firebaseConfig.js';
import { doc, setDoc, collection } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

const lessonsData = [
    {
        id: 'alphabet-basics-1',
        title: 'Alphabet Basics',
        description: 'A-M Letters',
        difficulty: 'easy',
        orderIndex: 1,
        signs: [
            { id: 'letter-a', keyword: 'A', hint: 'Make a fist with thumb beside index finger', demoUrl: '' },
            { id: 'letter-b', keyword: 'B', hint: 'Hold fingers straight up, thumb tucked in palm', demoUrl: '' },
            { id: 'letter-c', keyword: 'C', hint: 'Curve hand into a C shape', demoUrl: '' },
            { id: 'letter-d', keyword: 'D', hint: 'Touch thumb to middle, ring, pinky; index points up', demoUrl: '' },
            { id: 'letter-e', keyword: 'E', hint: 'Curl fingers down, thumb tucked under', demoUrl: '' }
        ]
    },
    {
        id: 'alphabet-basics-2',
        title: 'Alphabet Basics',
        description: 'N-Z Letters',
        difficulty: 'easy',
        orderIndex: 2,
        signs: [
            { id: 'letter-n', keyword: 'N', hint: 'Tuck thumb between index and middle finger', demoUrl: '' },
            { id: 'letter-o', keyword: 'O', hint: 'Touch all fingers to thumb forming an O', demoUrl: '' },
            { id: 'letter-p', keyword: 'P', hint: 'Like K but pointing down', demoUrl: '' },
            { id: 'letter-s', keyword: 'S', hint: 'Make a fist with thumb over fingers', demoUrl: '' },
            { id: 'letter-y', keyword: 'Y', hint: 'Extend thumb and pinky, other fingers down', demoUrl: '' }
        ]
    },
    {
        id: 'common-greetings',
        title: 'Common Greetings',
        description: 'Hello, Goodbye, Please',
        difficulty: 'easy',
        orderIndex: 3,
        signs: [
            { id: 'hello', keyword: 'Hello', hint: 'Wave your hand with palm facing forward', demoUrl: '' },
            { id: 'goodbye', keyword: 'Goodbye', hint: 'Wave your hand from side to side', demoUrl: '' },
            { id: 'please', keyword: 'Please', hint: 'Rub your chest in a circular motion', demoUrl: '' },
            { id: 'thank-you', keyword: 'Thank You', hint: 'Touch chin and move hand forward', demoUrl: '' },
            { id: 'sorry', keyword: 'Sorry', hint: 'Make a fist and rub it in circles on chest', demoUrl: '' }
        ]
    },
    {
        id: 'numbers-1-10',
        title: 'Numbers',
        description: '1-10',
        difficulty: 'medium',
        orderIndex: 4,
        signs: [
            { id: 'number-1', keyword: '1', hint: 'Hold up index finger', demoUrl: '' },
            { id: 'number-2', keyword: '2', hint: 'Hold up index and middle finger (peace sign)', demoUrl: '' },
            { id: 'number-3', keyword: '3', hint: 'Hold up thumb, index, and middle finger', demoUrl: '' },
            { id: 'number-4', keyword: '4', hint: 'Hold up four fingers, thumb tucked', demoUrl: '' },
            { id: 'number-5', keyword: '5', hint: 'Hold up all five fingers, spread apart', demoUrl: '' }
        ]
    },
    {
        id: 'family-signs',
        title: 'Family Signs',
        description: 'Mom, Dad, Sister, Brother',
        difficulty: 'medium',
        orderIndex: 5,
        signs: [
            { id: 'mom', keyword: 'Mom', hint: 'Tap thumb on chin with open hand', demoUrl: '' },
            { id: 'dad', keyword: 'Dad', hint: 'Tap thumb on forehead with open hand', demoUrl: '' },
            { id: 'sister', keyword: 'Sister', hint: 'Trace jaw with thumb, then sign girl', demoUrl: '' },
            { id: 'brother', keyword: 'Brother', hint: 'Touch forehead then bring hands together', demoUrl: '' },
            { id: 'family', keyword: 'Family', hint: 'Make F hands and circle them together', demoUrl: '' }
        ]
    },
    {
        id: 'emotions',
        title: 'Emotions',
        description: 'Happy, Sad, Angry',
        difficulty: 'hard',
        orderIndex: 6,
        signs: [
            { id: 'happy', keyword: 'Happy', hint: 'Brush chest upward with both hands repeatedly', demoUrl: '' },
            { id: 'sad', keyword: 'Sad', hint: 'Pull hands down face with drooping expression', demoUrl: '' },
            { id: 'angry', keyword: 'Angry', hint: 'Claw hand in front of face, pull down with tension', demoUrl: '' },
            { id: 'excited', keyword: 'Excited', hint: 'Alternate brushing chest upward with both hands', demoUrl: '' },
            { id: 'tired', keyword: 'Tired', hint: 'Bent hands on chest, let them drop/sag', demoUrl: '' }
        ]
    }
];

export async function seedLessons() {
    console.log('Starting to seed lessons...');

    for (const lesson of lessonsData) {
        const { signs, ...lessonData } = lesson;

        // Create lesson document
        await setDoc(doc(db, 'lessons', lesson.id), lessonData);
        console.log(`Created lesson: ${lesson.title} - ${lesson.description}`);

        // Create signs subcollection
        for (const sign of signs) {
            await setDoc(doc(db, 'lessons', lesson.id, 'signs', sign.id), sign);
            console.log(`  - Added sign: ${sign.keyword}`);
        }
    }

    console.log('Seeding complete! Created', lessonsData.length, 'lessons');
    return { success: true, lessonsCount: lessonsData.length };
}

// Make it available globally for console use
window.seedLessons = seedLessons;
