import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, getDocs, collectionGroup, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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

const gridCompleto = document.getElementById('lista-completa-mas-escuchadas');
let listaTendenciasCompleta = [];

onAuthStateChanged(auth, async (usuario) => {
    if (usuario) {
        await cargarLikesUsuario(usuario.uid);
    } else {
        window.muboUsuarioLikes = [];
    }
    await compilarYRenderizarTodoElRank();
});

async function cargarLikesUsuario(uid) {
    try {
        const userSnap = await getDoc(doc(db, "usuarios", uid));
        if (userSnap.exists()) {
            window.muboUsuarioLikes = userSnap.data().canciones_guardadas || [];
            if (typeof window.actualizarBotonLikePlayer === 'function') window.actualizarBotonLikePlayer();
        }
    } catch (e) { console.error(e); }
}

async function compilarYRenderizarTodoElRank() {
    if(!gridCompleto) return;
    gridCompleto.innerHTML = "<p style='color:white;'>Compilando ranking completo...</p>";

    try {
        const [usuariosSnap, albumesSnap, cancionesSnap, musicaViejaSnap] = await Promise.all([
            getDocs(collection(db, "usuarios")),
            getDocs(collection(db, "albumes")),
            getDocs(collectionGroup(db, "canciones")),
            getDocs(collection(db, "musica"))
        ]);

        const mapaUsuarios = {};
        usuariosSnap.forEach(d => { mapaUsuarios[d.id] = d.data(); });

        const mapaAlbumes = {};
        albumesSnap.forEach(d => { mapaAlbumes[d.id] = d.data(); });

        listaTendenciasCompleta = [];

        cancionesSnap.forEach(docSnap => {
            const data = docSnap.data();
            const albumId = docSnap.ref.parent.parent ? docSnap.ref.parent.parent.id : null;
            const albumData = albumId ? mapaAlbumes[albumId] : null;

            const portadaReal = data.imagenUrl || (albumData ? albumData.imagenUrl || albumData.portadaUrl : "https://via.placeholder.com/150");
            const artistaId = data.usuarioId || (albumData ? albumData.usuarioId || albumData.artistaId : null);
            const artistaData = artistaId ? mapaUsuarios[artistaId] : null;

            listaTendenciasCompleta.push({
                titulo: data.titulo || "Pista sin título",
                audioUrl: data.audioUrl,
                portadaUrl: portadaReal,
                artista: artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo",
                reproducciones: data.reproducciones || 0
            });
        });

        musicaViejaSnap.forEach(docSnap => {
            const data = docSnap.data();
            const artistaId = data.artistaId || data.usuarioId || "";
            const artistaData = mapaUsuarios[artistaId];
            const nombreArtista = artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo";

            if (data.tipo !== 'album') {
                listaTendenciasCompleta.push({
                    titulo: data.titulo || "Pista sin título",
                    audioUrl: data.audioUrl,
                    portadaUrl: data.portadaUrl || data.imagenUrl || "https://via.placeholder.com/150",
                    artista: nombreArtista,
                    reproducciones: data.reproducciones || 0
                });
            } else if (data.canciones && Array.isArray(data.canciones)) {
                data.canciones.forEach(c => {
                    listaTendenciasCompleta.push({
                        titulo: c.titulo || "Pista sin título",
                        audioUrl: c.audioUrl,
                        portadaUrl: data.portadaUrl || "https://via.placeholder.com/150",
                        artista: nombreArtista,
                        reproducciones: c.reproducciones || data.reproducciones || 0
                    });
                });
            }
        });

        listaTendenciasCompleta.sort((a, b) => b.reproducciones - a.reproducciones);
        renderizarPaginaCompleta();

    } catch (error) {
        console.error(error);
        gridCompleto.innerHTML = "<p style='color:red;'>Error al procesar el listado.</p>";
    }
}

function renderizarPaginaCompleta() {
    if(!gridCompleto) return;
    gridCompleto.innerHTML = "";

    if(listaTendenciasCompleta.length === 0) {
        gridCompleto.innerHTML = "<p style='color:white;'>No hay canciones registradas.</p>";
        return;
    }

    listaTendenciasCompleta.forEach((cancion, index) => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta-musica';

        const guardada = window.muboUsuarioLikes.some(c => c.audioUrl === cancion.audioUrl);
        const iconoLike = guardada ? "check" : "add";

        tarjeta.innerHTML = `
            <div style="position: relative; overflow: hidden; border-radius: 6px;">
                <img src="${cancion.portadaUrl || 'https://via.placeholder.com/150'}" alt="${cancion.titulo}" style="width: 100%; aspect-ratio: 1/1; object-fit: cover; display: block;">
                <button class="btn-play-tarjeta" style="position: absolute; bottom: 10px; right: 10px; background: var(--mubo-magenta); border: none; border-radius: 50%; width: 42px; height: 42px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
                    <span class="material-icons" style="color: #000; font-size: 28px;">play_arrow</span>
                </button>
            </div>
            <h4 style="margin: 10px 0 2px 0; text-align: left; font-size: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${cancion.titulo}</h4>
            <p style="color: #888; font-size: 0.85rem; text-align: left; margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${cancion.artista || 'MuBo Artista'}</p>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="color: var(--mubo-magenta); font-size: 0.85rem; font-family: sans-serif; font-weight:bold;">
                    #${index + 1} (${cancion.reproducciones} oyentes)
                </span>
                <button class="btn-like-item" style="background: none; border: none; color: var(--mubo-cyan); cursor: pointer;">
                    <span class="material-icons">${iconoLike}</span>
                </button>
            </div>
        `;

        tarjeta.querySelector('.btn-play-tarjeta').addEventListener('click', (e) => {
            e.stopPropagation();
            if(window.reproducirLista) window.reproducirLista(listaTendenciasCompleta, index);
        });

        tarjeta.querySelector('.btn-like-item').addEventListener('click', (e) => {
            e.stopPropagation();
            if(window.toggleLikeCancion) window.toggleLikeCancion(cancion);
        });

        gridCompleto.appendChild(tarjeta);
    });
}

window.renderizarMasEscuchadasPaginaCompleta = renderizarPaginaCompleta;
// ==========================================================================
// FUNCIÓN PARA GUARDAR / QUITAR DE FAVORITOS EN LA PÁGINA "VER MÁS"
// ==========================================================================
window.toggleLikeCancion = async function(cancion) {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual) {
        alert("Debes tener una cuenta en MuBo para guardar canciones preferidas.");
        return;
    }

    const userRef = doc(db, "usuarios", usuarioActual.uid);
    if(!window.muboUsuarioLikes) window.muboUsuarioLikes = [];
    
    // Objeto limpio para subir a Firebase
    const cancionLimpia = {
        titulo: cancion.titulo || "Desconocido",
        artista: cancion.artista || "Artista MuBo",
        portadaUrl: cancion.portadaUrl || "https://via.placeholder.com/150",
        audioUrl: cancion.audioUrl
    };

    const existe = window.muboUsuarioLikes.some(c => c.audioUrl === cancionLimpia.audioUrl);

    try {
        if (existe) {
            // Si ya existe, la quitamos
            window.muboUsuarioLikes = window.muboUsuarioLikes.filter(c => c.audioUrl !== cancionLimpia.audioUrl);
        } else {
            // Si no existe, la agregamos
            window.muboUsuarioLikes.push(cancionLimpia);
        }
        
        // Actualizamos Firebase
        await updateDoc(userRef, { canciones_guardadas: window.muboUsuarioLikes });

        // Actualizamos los íconos visuales en tiempo real
        if(typeof window.actualizarBotonLikePlayer === 'function') window.actualizarBotonLikePlayer();
        if(typeof window.renderizarMasEscuchadasPaginaCompleta === 'function') window.renderizarMasEscuchadasPaginaCompleta();

    } catch (error) {
        console.error("Error al actualizar favoritos:", error);
    }
};