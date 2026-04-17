// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC8TFitMZgSTmxTTIaeCznwN2CpzWoQ6Bc",
  authDomain: "booksdev-3de79.firebaseapp.com",
  databaseURL: "https://booksdev-3de79-default-rtdb.firebaseio.com",
  projectId: "booksdev-3de79",
  storageBucket: "booksdev-3de79.firebasestorage.app",
  messagingSenderId: "39273829148",
  appId: "1:39273829148:web:cbb6d02d4597025e09a0d9",
  measurementId: "G-5Q3BCRZEBZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { app, analytics, db, auth, provider, signInWithPopup, signOut, onAuthStateChanged };
