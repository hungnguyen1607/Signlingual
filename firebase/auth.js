/**
 * Firebase Authentication Helper Functions
 */

import { auth, db } from './firebaseConfig.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    deleteUser,
    updatePassword,
    reauthenticateWithCredential,
    EmailAuthProvider
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { doc, setDoc, deleteDoc, getDocs, collection, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

/**
 * Register a new user with email and password
 * Creates user doc + stats doc in Firestore
 */
export async function registerUser(email, password, username) {
    try {
        // Create auth user
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Create user document in Firestore
        await setDoc(doc(db, 'users', user.uid), {
            username: username,
            email: email,
            createdAt: serverTimestamp(),
            dailyGoal: 5
        });

        // Create stats subdocument
        await setDoc(doc(db, 'users', user.uid, 'stats', 'main'), {
            xpTotal: 0,
            streakCount: 0,
            lastActiveDate: null,
            lessonsCompleted: 0,
            signsLearned: 0
        });

        return { success: true, user };
    } catch (error) {
        console.error('Registration error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Force refresh
 */
export async function refreshAuthUser() {
    const user = auth.currentUser;
    if (!user) return null;

    await user.reload();        // refresh user data
    await user.getIdToken(true); // force token refresh
    return auth.currentUser;
}

/**
 * Login user with email and password
 */
export async function loginUser(email, password) {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        return { success: true, user: userCredential.user };
    } catch (error) {
        console.error('Login error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Logout current user
 */
export async function logoutUser() {
    try {
        await signOut(auth);
        return { success: true };
    } catch (error) {
        console.error('Logout error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get current user (synchronous check)
 */
export function getCurrentUser() {
    return auth.currentUser;
}

/**
 * Listen for auth state changes
 * @param {Function} callback - Called with user object or null
 */
export function onAuthChange(callback) {
    return onAuthStateChanged(auth, callback);
}

/**
 * Check if user is logged in
 */
export function isLoggedIn() {
    return !!auth.currentUser;
}

/**
 * Change user's password
 * Requires reauthentication with current password first
 */
export async function changePassword(currentPassword, newPassword) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { success: false, error: 'No user logged in' };
        }

        // Reauthenticate user before changing password
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);

        // Update password
        await updatePassword(user, newPassword);
        return { success: true };
    } catch (error) {
        console.error('Change password error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete user account and all associated data
 * Requires reauthentication with current password first
 */
export async function deleteAccount(currentPassword) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { success: false, error: 'No user logged in' };
        }

        // Reauthenticate user before deleting
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);

        const uid = user.uid;

        // Delete Firebase Auth user FIRST (most important)
        await deleteUser(user);

        // Then clean up Firestore data
        try {
            const statsSnapshot = await getDocs(collection(db, 'users', uid, 'stats'));
            for (const docSnap of statsSnapshot.docs) {
                await deleteDoc(docSnap.ref);
            }

            const progressSnapshot = await getDocs(collection(db, 'users', uid, 'progress'));
            for (const docSnap of progressSnapshot.docs) {
                await deleteDoc(docSnap.ref);
            }

            const attemptsSnapshot = await getDocs(collection(db, 'users', uid, 'attempts'));
            for (const docSnap of attemptsSnapshot.docs) {
                await deleteDoc(docSnap.ref);
            }

            await deleteDoc(doc(db, 'users', uid));
        } catch (firestoreError) {
            console.warn('Firestore cleanup failed:', firestoreError);
        }

        return { success: true };
    } catch (error) {
        console.error('Delete account error:', error);
        return { success: false, error: error.message };
    }
}
