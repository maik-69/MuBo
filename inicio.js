import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, getDocs, collectionGroup, doc, getDoc, updateDoc, arrayUnion, arrayRemove, query, where, increment } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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

// MAPEO DE CONTENEDORES
const contenedorLikes = document.getElementById('canciones-guardadas-container');
const headerTusLikes = document.getElementById('header-tus-likes');
const contenedorMasEscuchadas = document.getElementById('mas-escuchadas-container');
const headerMasEscuchadas = document.getElementById('header-mas-escuchadas');

window.muboUsuarioLikes = [];
window.muboMasEscuchadasLista = []; 

// Redirecciones a páginas completas
if (headerTusLikes) {
    headerTusLikes.addEventListener('click', () => { window.location.href = "tus-me-gusta.html"; });
}
if (headerMasEscuchadas) {
    headerMasEscuchadas.addEventListener('click', () => { window.location.href = "mas-escuchadas.html"; });
}

// CONTROL DE SESIÓN
onAuthStateChanged(auth, async (usuario) => {
    if (usuario) {
        await cargarLikesDelUsuario(usuario.uid);
        await cargarCancionesMasEscuchadas();
        await cargarArtistasMasSeguidos();
    } else {
        if (contenedorLikes) {
            contenedorLikes.innerHTML = '<p style="color: var(--mubo-blanco); opacity: 0.7; padding: 15px 5px; font-size: 1rem;">Inicia sesión para ver tus canciones guardadas.</p>';
        }
        window.muboUsuarioLikes = [];
        await cargarCancionesMasEscuchadas();
        await cargarArtistasMasSeguidos();
    }
});

async function cargarLikesDelUsuario(uid) {
    try {
        const userRef = doc(db, "usuarios", uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            window.muboUsuarioLikes = userSnap.data().canciones_guardadas || [];
            renderizarLikesHome();
            if (typeof window.actualizarBotonLikePlayer === 'function') {
                window.actualizarBotonLikePlayer();
            }
        }
    } catch (error) {
        console.error("Error cargando canciones guardadas:", error);
    }
}

function renderizarLikesHome() {
    if (!contenedorLikes) return;
    contenedorLikes.innerHTML = "";

    if (!window.muboUsuarioLikes || window.muboUsuarioLikes.length === 0) {
        contenedorLikes.innerHTML = '<p style="color: var(--mubo-blanco); opacity: 0.7; padding: 15px 5px; font-size: 1rem;">Aún no tienes canciones guardadas. ¡Presiona el "+" en cualquier pista!</p>';
        return;
    }

    const cancionesMostradas = window.muboUsuarioLikes.slice(0, 8);

    cancionesMostradas.forEach((cancion, index) => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'tarjeta-musica';
        
        tarjeta.innerHTML = `
            <div style="position: relative; overflow: hidden; border-radius: 6px;">
                <img src="${cancion.portadaUrl || 'https://via.placeholder.com/150'}" alt="${cancion.titulo}" style="width: 100%; aspect-ratio: 1/1; object-fit: cover; display: block;">
                <button class="btn-play-tarjeta" style="position: absolute; bottom: 10px; right: 10px; background: var(--mubo-cyan); border: none; border-radius: 50%; width: 42px; height: 42px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.4);">
                    <span class="material-icons" style="color: #000; font-size: 28px;">play_arrow</span>
                </button>
            </div>
            <h4 style="margin: 10px 0 2px 0; text-align: left; font-size: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${cancion.titulo}</h4>
            <p style="color: #888; font-size: 0.85rem; text-align: left; margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${cancion.artista || 'MuBo Artista'}</p>
            <div style="text-align: right;">
                <button class="btn-like-item" style="background: none; border: none; color: var(--mubo-cyan); cursor: pointer;">
                    <span class="material-icons">check</span>
                </button>
            </div>
        `;

        tarjeta.querySelector('.btn-play-tarjeta').addEventListener('click', (e) => {
            e.stopPropagation();
            if(window.reproducirLista) window.reproducirLista(window.muboUsuarioLikes, index);
        });

        tarjeta.querySelector('.btn-like-item').addEventListener('click', (e) => {
            e.stopPropagation();
            window.toggleLikeCancion(cancion);
        });

        contenedorLikes.appendChild(tarjeta);
    });
}

// ==========================================================================
// CONTADOR DE REPRODUCCIONES EN TIEMPO REAL
// ==========================================================================
window.muboRegistrarReproduccion = async function(audioUrl) {
    try {
        const qCanciones = query(collectionGroup(db, "canciones"), where("audioUrl", "==", audioUrl));
        const snapCanciones = await getDocs(qCanciones);
        snapCanciones.forEach(async (docSnap) => {
            await updateDoc(docSnap.ref, { reproducciones: increment(1) });
        });

        const qMusica = query(collection(db, "musica"), where("audioUrl", "==", audioUrl));
        const snapMusica = await getDocs(qMusica);
        snapMusica.forEach(async (docSnap) => {
            await updateDoc(docSnap.ref, { reproducciones: increment(1) });
        });
    } catch (error) {
        console.error("Error al registrar reproduccion en DB:", error);
    }
};

// ==========================================================================
// SISTEMA DE CANCIONES MÁS ESCUCHADAS
// ==========================================================================
async function cargarCancionesMasEscuchadas() {
    if (!contenedorMasEscuchadas) return;
    contenedorMasEscuchadas.innerHTML = '<p style="color:var(--mubo-blanco); font-size:1rem;">Analizando tendencias...</p>';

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

        let todasLasCanciones = [];

        cancionesSnap.forEach(docSnap => {
            const data = docSnap.data();
            const albumId = docSnap.ref.parent.parent ? docSnap.ref.parent.parent.id : null;
            const albumData = albumId ? mapaAlbumes[albumId] : null;

            const portadaReal = data.imagenUrl || (albumData ? albumData.imagenUrl || albumData.portadaUrl : "https://via.placeholder.com/150");
            const artistaId = data.usuarioId || (albumData ? albumData.usuarioId || albumData.artistaId : null);
            const artistaData = artistaId ? mapaUsuarios[artistaId] : null;
            const nombreArtista = artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo";

            todasLasCanciones.push({
                titulo: data.titulo || "Pista sin título",
                audioUrl: data.audioUrl,
                portadaUrl: portadaReal,
                artista: nombreArtista,
                reproducciones: data.reproducciones || 0
            });
        });

        musicaViejaSnap.forEach(docSnap => {
            const data = docSnap.data();
            const artistaId = data.artistaId || data.usuarioId || "";
            const artistaData = mapaUsuarios[artistaId];
            const nombreArtista = artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo";

            if (data.tipo !== 'album') {
                todasLasCanciones.push({
                    titulo: data.titulo || "Pista sin título",
                    audioUrl: data.audioUrl,
                    portadaUrl: data.portadaUrl || data.imagenUrl || "https://via.placeholder.com/150",
                    artista: nombreArtista,
                    reproducciones: data.reproducciones || 0
                });
            } else if (data.canciones && Array.isArray(data.canciones)) {
                data.canciones.forEach(c => {
                    todasLasCanciones.push({
                        titulo: c.titulo || "Pista sin título",
                        audioUrl: c.audioUrl,
                        portadaUrl: data.portadaUrl || "https://via.placeholder.com/150",
                        artista: nombreArtista,
                        reproducciones: c.reproducciones || data.reproducciones || 0
                    });
                });
            }
        });

        todasLasCanciones.sort((a, b) => b.reproducciones - a.reproducciones);
        window.muboMasEscuchadasLista = todasLasCanciones;

        renderizarMasEscuchadasHome();

    } catch (error) {
        console.error("Error compilando tendencias musicales:", error);
        contenedorMasEscuchadas.innerHTML = '<p style="color:var(--mubo-magenta);">Error al cargar las tendencias.</p>';
    }
}

function renderizarMasEscuchadasHome() {
    if (!contenedorMasEscuchadas) return;
    contenedorMasEscuchadas.innerHTML = "";

    if (window.muboMasEscuchadasLista.length === 0) {
        contenedorMasEscuchadas.innerHTML = '<p style="color:var(--mubo-blanco); opacity:0.7;">No hay registros de reproducciones todavía.</p>';
        return;
    }

    const top8 = window.muboMasEscuchadasLista.slice(0, 8);

    top8.forEach((cancion, index) => {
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
                <span style="color: #555; font-size: 0.8rem; font-family: sans-serif; display:flex; align-items:center; gap:2px;">
                    <span class="material-icons" style="font-size:12px;">play_arrow</span>${cancion.reproducciones}
                </span>
                <button class="btn-like-item" style="background: none; border: none; color: var(--mubo-cyan); cursor: pointer;">
                    <span class="material-icons">${iconoLike}</span>
                </button>
            </div>
        `;

        tarjeta.querySelector('.btn-play-tarjeta').addEventListener('click', (e) => {
            e.stopPropagation();
            if(window.reproducirLista) window.reproducirLista(top8, index);
        });

        tarjeta.querySelector('.btn-like-item').addEventListener('click', (e) => {
            e.stopPropagation();
            window.toggleLikeCancion(cancion);
        });

        contenedorMasEscuchadas.appendChild(tarjeta);
    });
}

window.renderizarLikesHome = renderizarLikesHome;
window.renderizarMasEscuchadasHome = renderizarMasEscuchadasHome;

// LÓGICA DE LIKES GLOBAL
window.toggleLikeCancion = async function(cancion) {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual) {
        alert("Debes tener una cuenta en MuBo para guardar canciones preferidas.");
        return;
    }

    const userRef = doc(db, "usuarios", usuarioActual.uid);
    if(!window.muboUsuarioLikes) window.muboUsuarioLikes = [];
    
    const cancionLimpia = {
        titulo: cancion.titulo || "Desconocido",
        artista: cancion.artista || "Artista MuBo",
        portadaUrl: cancion.portadaUrl || "https://via.placeholder.com/150",
        audioUrl: cancion.audioUrl
    };

    const existe = window.muboUsuarioLikes.some(c => c.audioUrl === cancionLimpia.audioUrl);

    try {
        if (existe) {
            window.muboUsuarioLikes = window.muboUsuarioLikes.filter(c => c.audioUrl !== cancionLimpia.audioUrl);
            await updateDoc(userRef, { canciones_guardadas: window.muboUsuarioLikes });
        } else {
            window.muboUsuarioLikes.push(cancionLimpia);
            await updateDoc(userRef, { canciones_guardadas: window.muboUsuarioLikes });
        }

        if(typeof window.actualizarBotonLikePlayer === 'function') window.actualizarBotonLikePlayer();
        
        renderizarLikesHome();
        renderizarMasEscuchadasHome();
        
        if (typeof window.renderizarLikesPaginaCompleta === 'function') window.renderizarLikesPaginaCompleta();
        if (typeof window.renderizarMasEscuchadasPaginaCompleta === 'function') window.renderizarMasEscuchadasPaginaCompleta();

    } catch (error) {
        console.error("Error al actualizar favoritos:", error);
    }
};

// ==========================================================================
// BUSCADOR PRINCIPAL
// ==========================================================================
const buscadorInput = document.getElementById('buscador');
const btnBuscar = document.getElementById('btn-buscar');
const resultadosDiv = document.getElementById('resultados-busqueda');

let temporizadorBusqueda;

async function ejecutarBusqueda() {
    const texto = buscadorInput.value.trim().toLowerCase();
    
    if (texto === "") {
        resultadosDiv.innerHTML = "";
        resultadosDiv.classList.add('oculto');
        return;
    }

    try {
        resultadosDiv.innerHTML = '<div class="mensaje-buscador" style="color: #ffffff; padding: 10px;">Buscando coincidencias...</div>';
        resultadosDiv.classList.remove('oculto');

        const [usuariosSnap, albumesSnap, cancionesSnap, musicaViejaSnap] = await Promise.all([
            getDocs(collection(db, "usuarios")),
            getDocs(collection(db, "albumes")),
            getDocs(collectionGroup(db, "canciones")),
            getDocs(collection(db, "musica"))
        ]);

        const mapaUsuarios = {};
        usuariosSnap.forEach(doc => { mapaUsuarios[doc.id] = doc.data(); });

        const mapaAlbumes = {};
        albumesSnap.forEach(doc => { mapaAlbumes[doc.id] = doc.data(); });

        const resultados = [];

        usuariosSnap.forEach(docSnap => {
            const data = docSnap.data();
            const nombre = data.username || data.nombre || "";
            if (nombre.toLowerCase().includes(texto)) {
                // Validación estricta para la foto de perfil en el buscador
                let fotoRaw = data.fotoPerfilUrl || data.foto_perfil || data.fotoPerfil;
                let fotoSegura = (fotoRaw && fotoRaw.trim() !== "") ? fotoRaw : "https://via.placeholder.com/150/111111/ff48d0?text=MuBo";

                resultados.push({
                    id: docSnap.id,
                    nombre: nombre,
                    imagen: fotoSegura,
                    tipo: "artista",
                    url: `perfil.html?id=${docSnap.id}`
                });
            }
        });

        albumesSnap.forEach(docSnap => {
            const data = docSnap.data();
            const titulo = data.titulo || "";
            if (titulo.toLowerCase().includes(texto)) {
                const artistaId = data.usuarioId || data.artistaId || "";
                const artistaData = mapaUsuarios[artistaId];
                const nombreArtista = artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo";

                resultados.push({
                    id: docSnap.id,
                    nombre: titulo,
                    imagen: data.imagenUrl || data.portadaUrl || "https://via.placeholder.com/150",
                    tipo: "álbum",
                    nombreArtista: nombreArtista,
                    url: `perfil.html?id=${artistaId}&playAlbum=${docSnap.id}`
                });
            }
        });

        cancionesSnap.forEach(docSnap => {
            const data = docSnap.data();
            const titulo = data.titulo || "";
            if (titulo.toLowerCase().includes(texto)) {
                const albumId = docSnap.ref.parent.parent ? docSnap.ref.parent.parent.id : null;
                const albumData = albumId ? mapaAlbumes[albumId] : null;
                
                const portadaReal = data.imagenUrl || (albumData ? albumData.imagenUrl || albumData.portadaUrl : "https://via.placeholder.com/150");
                const artistaId = data.usuarioId || (albumData ? albumData.usuarioId || albumData.artistaId : null);
                const artistaData = artistaId ? mapaUsuarios[artistaId] : null;
                const nombreArtista = artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo";

                resultados.push({
                    id: docSnap.id,
                    nombre: titulo,
                    imagen: portadaReal, 
                    tipo: "canción",
                    audioUrl: data.audioUrl,
                    nombreArtista: nombreArtista
                });
            }
        });

        musicaViejaSnap.forEach(docSnap => {
            const data = docSnap.data();
            const titulo = data.titulo || "";
            if (titulo.toLowerCase().includes(texto)) {
                const artistaId = data.artistaId || data.usuarioId || "";
                const artistaData = mapaUsuarios[artistaId];
                const nombreArtista = artistaData ? (artistaData.username || artistaData.nombre) : "Artista MuBo";

                if (data.tipo === 'album') {
                    resultados.push({
                        id: docSnap.id,
                        nombre: titulo,
                        imagen: data.portadaUrl || data.imagenUrl || "https://via.placeholder.com/150",
                        tipo: "álbum",
                        nombreArtista: nombreArtista,
                        url: `perfil.html?id=${artistaId}&playAlbum=${docSnap.id}`
                    });
                } else {
                    resultados.push({
                        id: docSnap.id,
                        nombre: titulo,
                        imagen: data.portadaUrl || data.imagenUrl || "https://via.placeholder.com/150",
                        tipo: "canción",
                        audioUrl: data.audioUrl,
                        nombreArtista: nombreArtista
                    });
                }
            }
        });

        resultadosDiv.innerHTML = "";

        if (resultados.length === 0) {
            resultadosDiv.innerHTML = '<div class="mensaje-buscador" style="color: #ff48d0; padding: 10px;">No se encontraron resultados</div>';
            return;
        }

        resultados.forEach(item => {
            const itemHtml = document.createElement('div');
            itemHtml.className = 'resultado-item';
            
            const subetiqueta = item.tipo === 'artista' ? 'Artista' : `${item.tipo} • ${item.nombreArtista}`;

            itemHtml.innerHTML = `
                <img src="${item.imagen}" class="resultado-img" alt="Foto">
                <div class="resultado-info">
                    <h4>${item.nombre}</h4>
                    <span style="color: #00ffce; font-size: 0.75rem; text-transform: uppercase;">${subetiqueta}</span>
                </div>
            `;
            
            itemHtml.addEventListener('click', () => {
                if (item.tipo === "canción") {
                    if (typeof window.reproducirLista === "function") {
                        const trackMuBo = {
                            titulo: item.nombre,
                            audioUrl: item.audioUrl,
                            artista: item.nombreArtista,
                            portadaUrl: item.imagen
                        };
                        window.reproducirLista([trackMuBo], 0);
                        resultadosDiv.classList.add('oculto'); 
                    }
                } else if (item.url) {
                    window.location.href = item.url;
                }
            });
            
            resultadosDiv.appendChild(itemHtml);
        });

    } catch (error) {
        console.error("Error al buscar en Firestore:", error);
        resultadosDiv.innerHTML = '<div class="mensaje-buscador" style="color: #ff48d0; padding: 10px;">Error de conexión.</div>';
    }
}

buscadorInput.addEventListener('input', () => {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(ejecutarBusqueda, 500);
});

btnBuscar.addEventListener('click', (e) => {
    e.preventDefault();
    clearTimeout(temporizadorBusqueda);
    ejecutarBusqueda();
});

document.addEventListener('click', (e) => {
    if (!buscadorInput.contains(e.target) && !resultadosDiv.contains(e.target)) {
        resultadosDiv.classList.add('oculto');
    }
});

// ==========================================================================
// SECCIÓN DE ARTISTAS MÁS SEGUIDOS
// ==========================================================================
async function cargarArtistasMasSeguidos() {
    const contenedorArtistas = document.getElementById('top-artistas');
    if (!contenedorArtistas) return;

    try {
        const usuariosSnap = await getDocs(collection(db, "usuarios"));
        let artistas = [];

        usuariosSnap.forEach(docSnap => {
            const data = docSnap.data();
            const seguidores = data.seguidores || [];
            
            // Validación estricta: Si el string está vacío (""), forzamos la imagen por defecto
            let fotoRaw = data.fotoPerfilUrl || data.foto_perfil || data.fotoPerfil;
            let fotoSegura = (fotoRaw && fotoRaw.trim() !== "") ? fotoRaw : "https://via.placeholder.com/150/111111/ff48d0?text=MuBo";
            
            artistas.push({
                id: docSnap.id,
                nombre: data.username || data.nombre || "Artista MuBo",
                fotoUrl: fotoSegura,
                seguidores: seguidores,
                seguidoresCount: seguidores.length
            });
        });

        artistas.sort((a, b) => b.seguidoresCount - a.seguidoresCount);
        const topArtistas = artistas.slice(0, 8); 

        renderizarTopArtistas(topArtistas);

    } catch (error) {
        console.error("Error cargando artistas:", error);
        contenedorArtistas.innerHTML = '<p style="color:var(--mubo-magenta);">Error al cargar artistas.</p>';
    }
}

function renderizarTopArtistas(artistas) {
    const contenedorArtistas = document.getElementById('top-artistas');
    if (!contenedorArtistas) return;
    
    contenedorArtistas.innerHTML = "";
    contenedorArtistas.style.display = 'flex';
    contenedorArtistas.style.gap = '20px';
    contenedorArtistas.style.overflowX = 'auto'; 
    contenedorArtistas.style.paddingBottom = '15px'; 

    const usuarioActual = auth.currentUser;

    if (artistas.length === 0) {
        contenedorArtistas.innerHTML = '<p style="color:var(--mubo-blanco); opacity:0.7;">No hay artistas registrados aún.</p>';
        return;
    }

    artistas.forEach(artista => {
        const tarjeta = document.createElement('div');
        tarjeta.style.minWidth = '140px';
        tarjeta.style.textAlign = 'center';
        tarjeta.style.backgroundColor = '#121212';
        tarjeta.style.padding = '15px';
        tarjeta.style.borderRadius = '8px';
        tarjeta.style.cursor = 'pointer';
        tarjeta.style.transition = 'transform 0.2s';

        tarjeta.onmouseover = () => tarjeta.style.transform = 'scale(1.05)';
        tarjeta.onmouseout = () => tarjeta.style.transform = 'scale(1)';

        const loSigo = usuarioActual ? artista.seguidores.includes(usuarioActual.uid) : false;
        const textoBoton = loSigo ? "Siguiendo" : "Seguir";
        const colorBoton = loSigo ? "transparent" : "var(--mubo-cyan)";
        const colorTextoBtn = loSigo ? "var(--mubo-cyan)" : "#000";
        const borderBtn = loSigo ? "1px solid var(--mubo-cyan)" : "none";

        tarjeta.innerHTML = `
            <img src="${artista.fotoUrl}" style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover; border: 2px solid var(--mubo-magenta); margin-bottom: 10px;">
            <h4 style="color: white; margin: 0; font-size: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${artista.nombre}</h4>
            <p style="color: #aaa; font-size: 0.8rem; margin: 5px 0;">${artista.seguidoresCount} seguidores</p>
            <button class="btn-seguir-inicio" style="background: ${colorBoton}; color: ${colorTextoBtn}; border: ${borderBtn}; padding: 4px 12px; border-radius: 20px; cursor: pointer; font-family: 'Anton', sans-serif; text-transform: uppercase; margin-top: 8px; font-size: 0.8rem; width: 100%;">
                ${textoBoton}
            </button>
        `;

        tarjeta.querySelector('img').addEventListener('click', () => window.location.href = `perfil.html?id=${artista.id}`);
        tarjeta.querySelector('h4').addEventListener('click', () => window.location.href = `perfil.html?id=${artista.id}`);

        tarjeta.querySelector('.btn-seguir-inicio').addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!usuarioActual) {
                alert("Inicia sesión para seguir artistas.");
                return;
            }
            if (usuarioActual.uid === artista.id) {
                alert("No puedes seguirte a ti mismo.");
                return;
            }
            await window.toggleSeguirArtista(artista.id, artista.seguidores);
        });

        contenedorArtistas.appendChild(tarjeta);
    });
}

window.toggleSeguirArtista = async function(artistaId, seguidoresArray) {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual) return;

    const artistaRef = doc(db, "usuarios", artistaId);
    const index = seguidoresArray.indexOf(usuarioActual.uid);
    
    try {
        if (index > -1) {
            await updateDoc(artistaRef, { seguidores: arrayRemove(usuarioActual.uid) });
        } else {
            await updateDoc(artistaRef, { seguidores: arrayUnion(usuarioActual.uid) });
        }
        await cargarArtistasMasSeguidos();
    } catch (error) {
        console.error("Error al seguir/dejar de seguir:", error);
    }
};