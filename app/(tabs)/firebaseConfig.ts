import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCbJOHHarrEJQ44I4L9tV1ZgvPcPPTrWns",
  authDomain: "bd-coffee-a6afd.firebaseapp.com",
  projectId: "bd-coffee-a6afd",
  storageBucket: "bd-coffee-a6afd.firebasestorage.app",
  messagingSenderId: "1097653717254",
  appId: "1:1097653717254:web:667e5b7011879c9232b687",
  measurementId: "G-YHNNPQCPRL"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);