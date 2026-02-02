// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCrqBwYz3whsntcxodh_2XSN9lT2m2Ying",
  authDomain: "signlingo-2a4a6.firebaseapp.com",
  projectId: "signlingo-2a4a6",
  storageBucket: "signlingo-2a4a6.firebasestorage.app",
  messagingSenderId: "197137457470",
  appId: "1:197137457470:web:1bb2646e3f0f96d22c8c6f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app); 
export const db = getFirestore(app);
export default app;