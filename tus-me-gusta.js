import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBZ83Bfq_7IYkNwCcy0eWIm-pnagTkn694", 
    authDomain: "mubo-8f720.firebaseapp.com",
    projectId: "mubo-8f720",
    storageBucket: "mubo-8f720.firebasestorage.app",
    messagingSenderId: "208606506504",
    appId: "1:208606506504:web:f0d7dff26e7269c9007bbd"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const tbody = document.getElementById('lista-completa-likes');
const totalCounter = document.getElementById('total-likes-count');

onAuthStateChanged(auth, async (usuario) => {
    if (usuario) {
        await cargarPaginaCompletaLikes(usuario.uid);
    } else {
        window.location.href = "index.html"; // Redirigir si no está logueado
    }
});

async function cargarPaginaCompletaLikes(uid) {
    try {
        const userRef = doc(db, "usuarios", uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
            window.muboUsuarioLikes = userSnap.data().canciones_guardadas || [];
            renderizarLikesPaginaCompleta();
            if (typeof window.actualizarBotonLikePlayer === 'function') {
                window.actualizarBotonLikePlayer();
            }
        }
    } catch (error) {
        console.error("Error al obtener lista completa:", error);
    }
}

function renderizarLikesPaginaCompleta() {
    if (!tbody) return;
    tbody.innerHTML = "";
    
    // Actualizar contador del banner superior
    if (totalCounter) {
        totalCounter.textContent = `${window.muboUsuarioLikes.length} ${window.muboUsuarioLikes.length === 1 ? 'canción guardada' : 'canciones guardadas'}`;
    }

    if (window.muboUsuarioLikes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="color:#666; text-align:center; padding:30px;">No tienes canciones guardadas en tu perfil musical.</td></tr>`;
        return;
    }

    window.muboUsuarioLikes.forEach((cancion, index) => {
        const tr = document.createElement('tr');
        tr.className = "fila-cancion";
        
        // CORRECCIÓN: Agregamos el cursor pointer para indicar que es clickeable
        tr.style.cursor = "pointer";
        
        // CORRECCIÓN: Eliminamos el botón Play y dejamos solo el Check
        tr.innerHTML = `
            <td style="text-align: center; color: #b3b3b3;">${index + 1}</td>
            <td><img src="${cancion.portadaUrl || 'https://via.placeholder.com/60'}" alt="Cover"></td>
            <td style="font-weight: bold; color: white;">${cancion.titulo}</td>
            <td style="color: #b3b3b3;">${cancion.artista || 'Artista MuBo'}</td>
            <td style="text-align: center;">
                <button class="btn-tabla btn-remove-row" style="color: var(--mubo-cyan);" title="Quitar de Me Gusta">
                    <span class="material-icons">check</span>
                </button>
            </td>
        `;

        // CORRECCIÓN: Evento de clic EN TODA LA FILA para reproducir
        tr.addEventListener('click', (e) => {
            // Si el clic fue exactamente en el botón de check, no reproducimos la canción
            if (e.target.closest('.btn-remove-row')) return;
            
            // Si fue en cualquier otro lado de la fila, reproducimos
            window.reproducirLista(window.muboUsuarioLikes, index);
        });

        // Alternar el estado (Eliminar de la lista)
        tr.querySelector('.btn-remove-row').addEventListener('click', (e) => {
            e.stopPropagation(); // Evita que el clic se pase a la fila y reproduzca la canción
            window.toggleLikeCancion(cancion);
        });

        tbody.appendChild(tr);
    });
}

// Vinculamos la función de actualización global del Me Gusta para que refresque esta vista
window.toggleLikeCancion = async function(cancion) {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual) return;

    const userRef = doc(db, "usuarios", usuarioActual.uid);
    const existe = window.muboUsuarioLikes.some(c => c.audioUrl === cancion.audioUrl);

    try {
        if (existe) {
            window.muboUsuarioLikes = window.muboUsuarioLikes.filter(c => c.audioUrl !== cancion.audioUrl);
            await updateDoc(userRef, {
                canciones_guardadas: arrayRemove(cancion)
            });
        } else {
            window.muboUsuarioLikes.push(cancion);
            await updateDoc(userRef, {
                canciones_guardadas: arrayUnion(cancion)
            });
        }

        window.actualizarBotonLikePlayer();
        renderizarLikesPaginaCompleta();
        
        if (typeof window.renderizarLikesHome === 'function') {
            window.renderizarLikesHome();
        }
    } catch (e) {
        console.error("Error al mutar favoritos:", e);
    }
};

window.renderizarLikesPaginaCompleta = renderizarLikesPaginaCompleta;