import { initializeApp } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBpsGMW2CiUka7Qfc_9BrIN8QavMM_052s",
  authDomain: "chatapp-24182.firebaseapp.com",
  projectId: "chatapp-24182",
  storageBucket: "chatapp-24182.firebasestorage.app",
  messagingSenderId: "496342423164",
  appId: "1:496342423164:web:1a667801545f314e175bf9"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export const messagesCollection = collection(db, "messages");
export const usersCollection = collection(db, "users");
