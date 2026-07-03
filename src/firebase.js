// conecta la app con mi proyecto de Firebase (sequeirachavarriatours2026).
// de acá salen "db" (Firestore, la base de datos) y "auth" (inicio de
// sesión), que se importan en todo el proyecto en vez de repetir esto
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDs6DNoUazENbn9HdzvFQXOKhr0IFdak6k",
  authDomain: "sequeirachavarriatours2026.firebaseapp.com",
  projectId: "sequeirachavarriatours2026",
  storageBucket: "sequeirachavarriatours2026.firebasestorage.app",
  messagingSenderId: "236184136650",
  appId: "1:236184136650:web:22e8aef803713ce0adfd33"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth, firebaseConfig };
