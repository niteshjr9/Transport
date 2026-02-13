import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.4/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCzHMDyPWFq5D9kK8nxKez98dnZHruYyeg",
  authDomain: "rtd9207.firebaseapp.com",
  databaseURL: "https://rtd9207-default-rtdb.firebaseio.com",
  projectId: "rtd9207",
  storageBucket: "rtd9207.firebasestorage.app",
  messagingSenderId: "960504963536",
  appId: "1:960504963536:web:57c4b83c77ad3a8e7d19d5"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

