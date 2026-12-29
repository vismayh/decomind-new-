import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBjqXuF0hgMUUoesR-NSEWSQvNW_IREmrk",
  authDomain: "decomind-2f757.firebaseapp.com",
  projectId: "decomind-2f757",
  storageBucket: "decomind-2f757.firebasestorage.app",
  messagingSenderId: "799684936936",
  appId: "1:799684936936:web:b8acf94c3157e49540755d",
  measurementId: "G-1NEXT6YDZB"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;