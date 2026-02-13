import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-database.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCzHMDyPWFq5D9kK8nxKez98dnZHruYyeg",
  authDomain: "rtd9207.firebaseapp.com",
  databaseURL: "https://rtd9207-default-rtdb.firebaseio.com",
  projectId: "rtd9207",
  storageBucket: "rtd9207.firebasestorage.app",
  messagingSenderId: "960504963536",
  appId: "1:960504963536:web:57c4b83c77ad3a8e7d19d5",
  measurementId: "G-ECNGVHNGLD"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const analytics = getAnalytics(app);
export const db = getFirestore(app);     // for user profiles if needed
export const rtdb = getDatabase(app);    // realtime data for dashboards

