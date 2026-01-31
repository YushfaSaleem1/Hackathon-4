// Firebase Configuration with your credentials
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-analytics.js';

// Your Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyC6Di7cPDj56Y_PFSoEF9Z7hThnrIRiFzA",
    authDomain: "resume-builder-app-d70f5.firebaseapp.com",
    projectId: "resume-builder-app-d70f5",
    storageBucket: "resume-builder-app-d70f5.firebasestorage.app",
    messagingSenderId: "683793746836",
    appId: "1:683793746836:web:80813e004eb97d89879d81",
    measurementId: "G-HJWEFFNCMV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = getAnalytics(app);

console.log('Firebase initialized successfully!');