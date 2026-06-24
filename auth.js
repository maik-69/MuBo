// 1. IMPORTAMOS LAS LIBRERÍAS MODERNAS DESDE EL CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, setDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 2. TU CONFIGURACIÓN EXACTA
const firebaseConfig = {
    apiKey: "AIzaSyBZ83Bfq_7IYkNwCcy0eWIm-pnagTkn694", 
    authDomain: "mubo-8f720.firebaseapp.com",
    projectId: "mubo-8f720",
    storageBucket: "mubo-8f720.firebasestorage.app",
    messagingSenderId: "208606506504",
    appId: "1:208606506504:web:f0d7dff26e7269c9007bbd",
    measurementId: "G-ZQ05G4E3TD"
};

// 3. INICIALIZAMOS LOS SERVICIOS
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ==========================================================================
// CONTROLADOR DE INTERFAZ (Cambiar entre Login y Registro)
// ==========================================================================
const tabLogin = document.getElementById('tab-login');
const tabRegistro = document.getElementById('tab-registro');
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');

tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegistro.classList.remove('active');
    formLogin.classList.remove('oculto');
    formRegistro.classList.add('oculto');
});

tabRegistro.addEventListener('click', () => {
    tabRegistro.classList.add('active');
    tabLogin.classList.remove('active');
    formRegistro.classList.remove('oculto');
    formLogin.classList.add('oculto');
});

// ==========================================================================
// LÓGICA DE REGISTRO DE USUARIOS
// ==========================================================================
formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('reg-username').value.trim().toLowerCase();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    try {
        // 1. Validar si el nombre de usuario ya existe en Firestore
        const usuariosRef = collection(db, "usuarios");
        const q = query(usuariosRef, where("username", "==", username));
        const usernameCheck = await getDocs(q);
        
        if (!usernameCheck.empty) {
            alert("❌ Este nombre de usuario ya está registrado.");
            return;
        }

        // 2. Crear usuario en Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 4. Guardar perfil extendido en Firestore (Campos integrados para tu perfil.html)
        await setDoc(doc(db, "usuarios", user.uid), {
            uid: user.uid,
            username: username,
            email: email,
            descripcion: "Sin descripción todavía.",
            foto_perfil: "https://via.placeholder.com/150",
            canciones_guardadas: [],
            albumes_guardadas: [],
            artistas_seguidos: []
        });

        // 3. Mostramos el éxito justo después de asegurar que se guardó en la base de datos
        alert("🎉 ¡Cuenta creada con éxito!");

        // 5. Redirigir a inicio
        window.location.href = "inicio.html";

    } catch (error) {
        console.error(error);
        if (error.code === "auth/email-already-in-use") {
            alert("❌ Este correo electrónico ya está asociado a otra cuenta.");
        } else {
            alert("❌ Error al registrarse: " + error.message);
        }
    }
});

// ==========================================================================
// LÓGICA DE INICIO DE SESIÓN
// ==========================================================================
formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-identificador').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        await signInWithEmailAndPassword(auth, email, password);
        window.location.href = "inicio.html";

    } catch (error) {
        console.error(error);
        alert("❌ Correo o contraseña incorrectos. Verifica tus datos.");
    }
});