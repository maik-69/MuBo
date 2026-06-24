import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, collection, addDoc, query, where, getDocs, orderBy, updateDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

const firebaseConfig = {
    apiKey: "AIzaSyBZ83Bfq_7IYkNwCcy0eWIm-pnagTkn694", 
    authDomain: "mubo-8f720.firebaseapp.com",
    projectId: "mubo-8f720",
    storageBucket: "mubo-8f720.firebasestorage.app",
    messagingSenderId: "208606506504",
    appId: "1:208606506504:web:f0d7dff26e7269c9007bbd",
    measurementId: "G-ZQ05G4E3TD"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// MAPEO EXACTO DE IDs DEL HTML
const fotoPerfil = document.getElementById('perfil-img');
const nombreUsuario = document.getElementById('perfil-username');
const descripcionUsuario = document.getElementById('perfil-descripcion');
const musicaGrid = document.getElementById('contenedor-musica');
const pantallaCarga = document.getElementById('perfil-pantalla-carga');

const btnEditarPerfil = document.getElementById('btn-editar-perfil');
const btnSubirMusica = document.getElementById('btn-subir-musica');
const btnGuardarPerfil = document.getElementById('btn-guardar-perfil');
const btnCancelarPerfil = document.getElementById('btn-cancelar-perfil');

const modalSubir = document.getElementById('modal-subir-musica');
const clsSubir = document.getElementById('btn-cerrar-modal');
const formSubir = document.getElementById('form-subir-musica');

const vistaDatos = document.getElementById('vista-datos');
const vistaEdicion = document.getElementById('vista-edicion');
const editFotoContainer = document.getElementById('edit-foto-container');
const inputDesc = document.getElementById('input-descripcion');
const inputFoto = document.getElementById('input-foto');
const fotoError = document.getElementById('foto-error');
const charCount = document.getElementById('char-count');

const selectTipoRadios = document.querySelectorAll('input[name="tipo-subida"]');
const camposCancion = document.getElementById('seccion-sencillo');
const camposAlbum = document.getElementById('seccion-album');
const containerFilasCanciones = document.getElementById('lista-canciones-album');
const btnAgregarFila = document.getElementById('btn-agregar-cancion-row');

// NUEVOS BOTONES DE SEGUIDORES
const textoSeguidores = document.getElementById('perfil-seguidores');
const btnSeguirPerfil = document.getElementById('btn-seguir-perfil');

let usuarioActual = null;
let datosPerfil = null; 
let esPerfilPropio = false;

const params = new URLSearchParams(window.location.search);
const perfilIdUrl = params.get('id');

onAuthStateChanged(auth, async (user) => {
    if (user) {
        usuarioActual = user;
        
        await cargarLikesUsuario(user.uid);

        if (!perfilIdUrl || perfilIdUrl === user.uid) {
            esPerfilPropio = true;
            await cargarDatosPerfil(user.uid);
        } else {
            esPerfilPropio = false;
            await cargarDatosPerfil(perfilIdUrl);
        }
        configurarPermisosOpciones();
    } else {
        if (perfilIdUrl) {
            esPerfilPropio = false;
            await cargarDatosPerfil(perfilIdUrl);
            configurarPermisosOpciones();
        } else {
            window.location.href = "index.html";
        }
    }
});

async function cargarDatosPerfil(uid) {
    try {
        const docRef = doc(db, "usuarios", uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            datosPerfil = docSnap.data();
            
            if(nombreUsuario) nombreUsuario.innerText = "@" + (datosPerfil.username || "usuario");
            if(descripcionUsuario) descripcionUsuario.innerText = datosPerfil.descripcion || "Sin descripción todavía.";
            if (datosPerfil.fotoPerfilUrl && fotoPerfil) {
                fotoPerfil.src = datosPerfil.fotoPerfilUrl;
            }

            // ACTUALIZAR SEGUIDORES VISUALMENTE
            if (!datosPerfil.seguidores) datosPerfil.seguidores = [];
            if (textoSeguidores) {
                textoSeguidores.innerText = `${datosPerfil.seguidores.length} Seguidores`;
            }

            // EVALUAR ESTADO DEL BOTÓN SEGUIR
            if (usuarioActual && btnSeguirPerfil) {
                const loSigo = datosPerfil.seguidores.includes(usuarioActual.uid);
                actualizarEstiloBotonSeguir(loSigo);
            }

            await cargarContenidoMusical(uid);
            
            const playAlbumId = params.get('playAlbum');
            if (playAlbumId) {
                setTimeout(() => {
                    const botonAlbum = document.getElementById(`album-${playAlbumId}`);
                    if (botonAlbum) {
                        botonAlbum.click(); 
                        setTimeout(() => {
                            const primeraPista = botonAlbum.parentElement.querySelector('.album-track-item');
                            if(primeraPista) primeraPista.click();
                        }, 300);
                    }
                }, 600);
            }

        } else {
            if(musicaGrid) musicaGrid.innerHTML = "<p>El usuario no existe.</p>";
            if (pantallaCarga) pantallaCarga.classList.add('oculto');
        }
    } catch (error) {
        console.error("Error al cargar datos del perfil:", error);
        if (pantallaCarga) pantallaCarga.classList.add('oculto');
    }
}

function configurarPermisosOpciones() {
    if (esPerfilPropio) {
        if (btnEditarPerfil) btnEditarPerfil.classList.remove('oculto');
        if (btnSubirMusica) btnSubirMusica.classList.remove('oculto');
        if (btnSeguirPerfil) btnSeguirPerfil.classList.add('oculto');
    } else {
        if (btnEditarPerfil) btnEditarPerfil.classList.add('oculto');
        if (btnSubirMusica) btnSubirMusica.classList.add('oculto');
        if (editFotoContainer) editFotoContainer.classList.add('oculto');
        if (btnSeguirPerfil) btnSeguirPerfil.classList.remove('oculto');
    }
}

function actualizarEstiloBotonSeguir(loSigo) {
    if (!btnSeguirPerfil) return;
    if (loSigo) {
        btnSeguirPerfil.innerText = "SIGUIENDO";
        btnSeguirPerfil.style.backgroundColor = "transparent";
        btnSeguirPerfil.style.color = "var(--mubo-magenta)";
        btnSeguirPerfil.style.border = "1px solid var(--mubo-magenta)";
    } else {
        btnSeguirPerfil.innerText = "SEGUIR ARTISTA";
        btnSeguirPerfil.style.backgroundColor = "var(--mubo-magenta)";
        btnSeguirPerfil.style.color = "#000";
        btnSeguirPerfil.style.border = "none";
    }
}

// LÓGICA PARA SEGUIR / DEJAR DE SEGUIR EN FIREBASE
if (btnSeguirPerfil) {
    btnSeguirPerfil.addEventListener('click', async () => {
        if (!usuarioActual) {
            alert("Debes iniciar sesión para seguir a este artista.");
            return;
        }
        
        btnSeguirPerfil.disabled = true;
        const artistaRef = doc(db, "usuarios", perfilIdUrl);
        const loSigo = datosPerfil.seguidores.includes(usuarioActual.uid);
        
        try {
            if (loSigo) {
                await updateDoc(artistaRef, { seguidores: arrayRemove(usuarioActual.uid) });
                datosPerfil.seguidores = datosPerfil.seguidores.filter(id => id !== usuarioActual.uid);
            } else {
                await updateDoc(artistaRef, { seguidores: arrayUnion(usuarioActual.uid) });
                datosPerfil.seguidores.push(usuarioActual.uid);
            }
            
            if (textoSeguidores) textoSeguidores.innerText = `${datosPerfil.seguidores.length} Seguidores`;
            actualizarEstiloBotonSeguir(!loSigo);
            
        } catch(e) {
            console.error("Error al seguir/dejar de seguir:", e);
        } finally {
            btnSeguirPerfil.disabled = false;
        }
    });
}

async function cargarContenidoMusical(uid) {
    try {
        if(!musicaGrid) return;
        musicaGrid.innerHTML = ""; 

        const cancionesQuery = query(collection(db, "canciones"), where("usuarioId", "==", uid));
        const querySnapCanciones = await getDocs(cancionesQuery);

        const albumesQuery = query(collection(db, "albumes"), where("usuarioId", "==", uid));
        const querySnapAlbumes = await getDocs(albumesQuery);

        const musicaViejaQuery = query(collection(db, "musica"), where("artistaId", "==", uid));
        const querySnapMusicaVieja = await getDocs(musicaViejaQuery);

        let itemsTotales = [];

        querySnapCanciones.forEach(docSnap => {
            itemsTotales.push({ id: docSnap.id, tipo: "cancion", ...docSnap.data() });
        });

        querySnapAlbumes.forEach(docSnap => {
            itemsTotales.push({ id: docSnap.id, tipo: "album", ...docSnap.data() });
        });

        querySnapMusicaVieja.forEach(docSnap => {
            const data = docSnap.data();
            itemsTotales.push({ 
                id: docSnap.id, 
                tipo: data.tipo === 'album' ? 'album_viejo' : 'cancion', 
                titulo: data.titulo,
                imagenUrl: data.portadaUrl,
                audioUrl: data.audioUrl,
                canciones: data.canciones, 
                creadoEn: { seconds: data.fecha ? data.fecha / 1000 : 0 }
            });
        });

        if (itemsTotales.length === 0) {
            musicaGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 50px 20px; background: #111111; border: 2px dashed var(--mubo-magenta); border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                    <span class="material-icons" style="font-size: 4rem; color: var(--mubo-magenta); margin-bottom: 15px; opacity: 0.8;">library_music</span>
                    <h3 style="color: var(--mubo-blanco); font-family: 'Anton', sans-serif; font-weight: normal; font-stretch: normal; font-size: 1.5rem; letter-spacing: 1px; margin-bottom: 8px;">SIN LANZAMIENTOS</h3>
                    <p style="color: #aaa; font-size: 1rem; font-family: 'Elms Sans Regular', sans-serif;">Este artista aún no ha publicado música en su perfil.</p>
                </div>
            `;
        } else {
            itemsTotales.sort((a, b) => (b.creadoEn?.seconds || 0) - (a.creadoEn?.seconds || 0));
            
            let playlistGlobalArtista = [];
            
            const itemsResueltos = await Promise.all(itemsTotales.map(async (item) => {
                let cancionesDelItem = [];
                const nombreArtistaActual = datosPerfil.username || "Artista MuBo";
                const urlPortadaActual = item.imagenUrl || item.portadaUrl || 'https://via.placeholder.com/150';
                
                if (item.tipo === 'cancion') {
                    cancionesDelItem.push({
                        audioUrl: item.audioUrl,
                        titulo: item.titulo,
                        artista: nombreArtistaActual,
                        portadaUrl: urlPortadaActual
                    });
                } else if (item.tipo === 'album_viejo') {
                    if (item.canciones) {
                        cancionesDelItem = item.canciones.map(c => ({
                            audioUrl: c.audioUrl,
                            titulo: c.titulo,
                            artista: nombreArtistaActual,
                            portadaUrl: urlPortadaActual
                        }));
                    }
                } else if (item.tipo === 'album') {
                     const cancionesRef = query(collection(db, "albumes", item.id, "canciones"), orderBy("orden", "asc"));
                     const snap = await getDocs(cancionesRef);
                     snap.forEach(docSnap => {
                         const c = docSnap.data();
                         cancionesDelItem.push({
                             audioUrl: c.audioUrl,
                             titulo: c.titulo,
                             artista: nombreArtistaActual,
                             portadaUrl: urlPortadaActual,
                             orden: c.orden
                         });
                     });
                     cancionesDelItem.sort((a, b) => (a.orden || 0) - (b.orden || 0));
                }
                
                playlistGlobalArtista = playlistGlobalArtista.concat(cancionesDelItem);
                return { ...item, cancionesProcesadas: cancionesDelItem };
            }));

            itemsResueltos.forEach(item => {
                renderizarContenido(item, playlistGlobalArtista);
            });
        }

    } catch (error) {
        console.error("Error al recopilar el contenido musical:", error);
        if(musicaGrid) musicaGrid.innerHTML = "<p style='font-family: Elms Sans Regular, sans-serif;'>Error al cargar la música.</p>";
    } finally {
        if (pantallaCarga) pantallaCarga.classList.add('oculto');
    }
}

function renderizarContenido(item, playlistGlobalArtista) {
    if(!musicaGrid) return;
    
    const contenedorTarjeta = document.createElement('div');
    contenedorTarjeta.style.display = 'flex';
    contenedorTarjeta.style.flexDirection = 'column';
    
    const tarjeta = document.createElement('div');
    tarjeta.className = 'tarjeta-musica';
    tarjeta.id = `album-${item.id}`;
    
    const tipoMostrar = item.tipo === "album_viejo" ? "album" : (item.tipo === "cancion" ? "sencillo" : item.tipo);
    const badgeColor = tipoMostrar === "sencillo" ? "var(--mubo-magenta)" : "var(--mubo-cyan)";

    const urlPortadaActual = item.imagenUrl || item.portadaUrl || 'https://via.placeholder.com/150';
    const nombreArtistaActual = datosPerfil.username || "Artista MuBo";

    tarjeta.innerHTML = `
        <img src="${urlPortadaActual}" alt="Portada">
        <h4>${item.titulo}</h4>
        <span class="badge-tipo" style="background-color: ${badgeColor}; color: #000; font-size: 0.7rem; padding: 2px 6px; border-radius:4px; font-weight:bold; text-transform:uppercase; font-family: 'Elms Sans Regular', sans-serif;">
            ${tipoMostrar}
        </span>
    `;
    
    contenedorTarjeta.appendChild(tarjeta);

    if (item.tipo === "cancion") {
        tarjeta.addEventListener('click', () => {
            const indexGlobal = playlistGlobalArtista.findIndex(p => p.audioUrl === item.audioUrl);
            if (window.reproducirLista && indexGlobal !== -1) {
                window.reproducirLista(playlistGlobalArtista, indexGlobal);
            } else if (window.cargarYReproducirCancion) {
                window.cargarYReproducirCancion(item.titulo, nombreArtistaActual, urlPortadaActual, item.audioUrl);
            }
        });
    } else if (item.tipo === "album" || item.tipo === "album_viejo") {
        
        const tracklistDiv = document.createElement('div');
        tracklistDiv.className = 'album-tracklist';
        tracklistDiv.style.display = 'none';
        tracklistDiv.style.marginTop = '10px';
        tracklistDiv.style.backgroundColor = '#111';
        tracklistDiv.style.borderRadius = '8px';
        tracklistDiv.style.padding = '10px 0';
        
        contenedorTarjeta.appendChild(tracklistDiv);
        
        tarjeta.addEventListener('click', (e) => {
            tracklistDiv.style.display = tracklistDiv.style.display === 'none' ? 'block' : 'none';
            
            if (tracklistDiv.innerHTML === '' && item.cancionesProcesadas) {
                 if (item.cancionesProcesadas.length === 0) {
                     tracklistDiv.innerHTML = '<p style="font-size:0.8rem; color:#aaa; margin:0 15px; font-family: \'Elms Sans Regular\', sans-serif;">No hay pistas en este álbum.</p>';
                 } else {
                     item.cancionesProcesadas.forEach((cancion, indexEnAlbum) => {
                        const trackItem = document.createElement('div');
                        trackItem.className = 'album-track-item';
                        
                        trackItem.style.display = "flex";
                        trackItem.style.alignItems = "center";
                        trackItem.style.padding = "10px 15px";
                        trackItem.style.borderBottom = "1px solid #282828";
                        trackItem.style.transition = "background-color 0.2s";
                        trackItem.style.cursor = "pointer";
                        trackItem.style.fontFamily = "'Elms Sans Regular', sans-serif";
                        
                        trackItem.onmouseover = () => trackItem.style.backgroundColor = "rgba(255,255,255,0.05)";
                        trackItem.onmouseout = () => trackItem.style.backgroundColor = "transparent";

                        trackItem.innerHTML = `
                            <span style="width: 30px; color: #b3b3b3; text-align: right; margin-right: 15px; font-size: 1rem;">${indexEnAlbum + 1}</span>
                            <span style="flex-grow: 1; color: var(--mubo-blanco); font-size: 1.05rem; text-align: left;">${cancion.titulo}</span>
                            <span class="material-icons track-play-btn" style="color: var(--mubo-cyan); font-size: 30px;" 
                                  data-audio="${cancion.audioUrl}" 
                                  data-title="${cancion.titulo}" 
                                  data-cover="${urlPortadaActual}">
                                play_circle_outline
                            </span>
                        `;

                        trackItem.addEventListener('click', (evento) => {
                            evento.stopPropagation(); 
                            
                            const indexGlobal = playlistGlobalArtista.findIndex(p => p.audioUrl === cancion.audioUrl);
                            
                            if (window.reproducirLista && indexGlobal !== -1) {
                                window.reproducirLista(playlistGlobalArtista, indexGlobal);
                            } else if (window.cargarYReproducirCancion) {
                                window.cargarYReproducirCancion(cancion.titulo, nombreArtistaActual, urlPortadaActual, cancion.audioUrl);
                            }
                        });
                        tracklistDiv.appendChild(trackItem);
                    });
                 }
            }
        });
    }

    musicaGrid.appendChild(contenedorTarjeta);
}

// EVENTOS DE BOTONES Y EDICIÓN
if (btnEditarPerfil) {
    btnEditarPerfil.addEventListener('click', () => {
        if (vistaDatos) vistaDatos.classList.add('oculto');
        if (vistaEdicion) vistaEdicion.classList.remove('oculto');
        if (editFotoContainer) editFotoContainer.classList.remove('oculto');
        if (inputDesc) inputDesc.value = datosPerfil.descripcion || "";
        if (charCount && inputDesc) charCount.innerText = `${inputDesc.value.length} / 300`;
    });
}

if (btnCancelarPerfil) {
    btnCancelarPerfil.addEventListener('click', () => {
        if (vistaDatos) vistaDatos.classList.remove('oculto');
        if (vistaEdicion) vistaEdicion.classList.add('oculto');
        if (editFotoContainer) editFotoContainer.classList.add('oculto');
        if (fotoError) fotoError.style.display = 'none';
    });
}

if (inputDesc && charCount) {
    inputDesc.addEventListener('input', () => {
        charCount.innerText = `${inputDesc.value.length} / 300`;
    });
}

if (inputFoto) {
    inputFoto.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                if (fotoError) fotoError.style.display = 'block';
                inputFoto.value = '';
            } else {
                if (fotoError) fotoError.style.display = 'none';
                const reader = new FileReader();
                reader.onload = (event) => {
                    if (fotoPerfil) fotoPerfil.src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        }
    });
}

if (btnGuardarPerfil) {
    btnGuardarPerfil.addEventListener('click', async () => {
        if (!usuarioActual) return;
        btnGuardarPerfil.disabled = true;
        btnGuardarPerfil.innerText = "GUARDANDO...";
        
        try {
            let nuevaDesc = inputDesc ? inputDesc.value.trim() : '';
            let fotoUrl = datosPerfil.fotoPerfilUrl || '';
            const file = inputFoto ? inputFoto.files[0] : null;

            if (file) {
                const refFoto = ref(storage, `usuarios/fotos/${usuarioActual.uid}_perfil`);
                const snapFoto = await uploadBytes(refFoto, file);
                fotoUrl = await getDownloadURL(snapFoto.ref);
            }

            await setDoc(doc(db, "usuarios", usuarioActual.uid), {
                username: datosPerfil.username || usuarioActual.displayName || "usuario",
                descripcion: nuevaDesc,
                fotoPerfilUrl: fotoUrl
            }, { merge: true });

            datosPerfil.descripcion = nuevaDesc;
            datosPerfil.fotoPerfilUrl = fotoUrl;

            if (descripcionUsuario) descripcionUsuario.innerText = nuevaDesc;
            if (fotoPerfil && fotoUrl) fotoPerfil.src = fotoUrl;

            if (vistaDatos) vistaDatos.classList.remove('oculto'); 
            if (vistaEdicion) vistaEdicion.classList.add('oculto'); 
            if (editFotoContainer) editFotoContainer.classList.add('oculto');
            
            alert("¡Perfil actualizado con éxito!");
        } catch (error) {
            console.error("Error al guardar perfil:", error);
            alert("No se pudieron guardar los cambios.");
        } finally {
            btnGuardarPerfil.disabled = false;
            btnGuardarPerfil.innerText = "GUARDAR CAMBIOS";
        }
    });
}

if (btnSubirMusica) {
    btnSubirMusica.addEventListener('click', () => {
        if (modalSubir) modalSubir.classList.remove('oculto');
    });
}
if (clsSubir) {
    clsSubir.addEventListener('click', () => {
        if (modalSubir) modalSubir.classList.add('oculto');
    });
}

selectTipoRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        const inputAudioSencillo = document.getElementById('input-audio-sencillo');
        if (e.target.value === 'sencillo') {
            if (camposCancion) camposCancion.classList.remove('oculto');
            if (camposAlbum) camposAlbum.classList.add('oculto');
            if (inputAudioSencillo) inputAudioSencillo.required = true;
        } else {
            if (camposCancion) camposCancion.classList.add('oculto');
            if (camposAlbum) camposAlbum.classList.remove('oculto');
            if (inputAudioSencillo) inputAudioSencillo.required = false;
        }
    });
});

if (btnAgregarFila) {
    btnAgregarFila.addEventListener('click', () => {
        const index = containerFilasCanciones.children.length + 1;
        const nuevaFila = document.createElement('div');
        nuevaFila.className = 'cancion-album-row';
        nuevaFila.innerHTML = `
            <div class="campo-form">
                <label>#${index} Título de la Canción:</label>
                <input type="text" placeholder="Nombre de la pista" class="album-track-title-input" required>
            </div>
            <div class="campo-form">
                <label>Archivo MP3:</label>
                <input type="file" class="album-track-audio-input" accept="audio/*" required>
            </div>
        `;
        if (containerFilasCanciones) containerFilasCanciones.appendChild(nuevaFila);
    });
}

if (formSubir) {
    formSubir.addEventListener('submit', async (e) => {
        e.preventDefault();

        const btnPublicar = document.getElementById('btn-confirmar-subida');
        if (btnPublicar) {
            btnPublicar.disabled = true;
            btnPublicar.innerText = "SUBIENDO ARCHIVOS...";
        }

        const radioChecked = document.querySelector('input[name="tipo-subida"]:checked');
        const tipo = radioChecked ? radioChecked.value : 'sencillo';
        const titulo = document.getElementById('input-titulo-principal').value.trim();
        const archivoImagen = document.getElementById('input-portada').files[0];

        try {
            if (!archivoImagen) throw new Error("Debes seleccionar una imagen de portada.");

            const timestamp = Date.now();
            const refPortada = ref(storage, `musica/portadas/${usuarioActual.uid}_${timestamp}_${archivoImagen.name}`);
            const snapPortada = await uploadBytes(refPortada, archivoImagen);
            const imagenUrl = await getDownloadURL(snapPortada.ref);

            if (tipo === 'sencillo') {
                const archivoAudio = document.getElementById('input-audio-sencillo').files[0];
                if (!archivoAudio) throw new Error("Debes seleccionar un archivo de audio para la canción.");

                const refAudio = ref(storage, `musica/audios/${usuarioActual.uid}_${timestamp}_${archivoAudio.name}`);
                const snapAudio = await uploadBytes(refAudio, archivoAudio);
                const audioUrl = await getDownloadURL(snapAudio.ref);

                await addDoc(collection(db, "canciones"), {
                    usuarioId: usuarioActual.uid,
                    titulo: titulo,
                    imagenUrl: imagenUrl,
                    audioUrl: audioUrl,
                    creadoEn: new Date()
                });

            } else if (tipo === 'album') {
                const albumDocRef = await addDoc(collection(db, "albumes"), {
                    usuarioId: usuarioActual.uid,
                    titulo: titulo,
                    imagenUrl: imagenUrl,
                    creadoEn: new Date()
                });

                const filas = document.querySelectorAll('.cancion-album-row');
                if (filas.length === 0) throw new Error("Debes añadir al menos una canción a tu álbum.");

                for (let i = 0; i < filas.length; i++) {
                    const fila = filas[i];
                    const trackTitle = fila.querySelector('.album-track-title-input').value.trim();
                    const trackAudioFile = fila.querySelector('.album-track-audio-input').files[0];

                    if (!trackTitle || !trackAudioFile) continue;

                    const refTrackAudio = ref(storage, `musica/audios/${usuarioActual.uid}_album_${albumDocRef.id}_track_${i}_${timestamp}`);
                    const snapTrackAudio = await uploadBytes(refTrackAudio, trackAudioFile);
                    const trackAudioUrl = await getDownloadURL(snapTrackAudio.ref);

                    await addDoc(collection(db, "albumes", albumDocRef.id, "canciones"), {
                        titulo: trackTitle,
                        audioUrl: trackAudioUrl,
                        orden: i
                    });
                }
            }

            alert("¡Tu música ha sido publicada en MuBo con éxito!");
            if (modalSubir) modalSubir.classList.add('oculto');
            formSubir.reset();
            if (containerFilasCanciones) containerFilasCanciones.innerHTML = ""; 
            
            await cargarContenidoMusical(usuarioActual.uid);

        } catch (error) {
            console.error("Error al procesar la subida del archivo:", error);
            alert("Hubo un error al subir el contenido: " + error.message);
        } finally {
            if (btnPublicar) {
                btnPublicar.disabled = false;
                btnPublicar.innerText = "PUBLICAR EN MUBO";
            }
        }
    });
}

// ==========================================================================
// LÓGICA DE CANCIONES GUARDADAS EN EL PERFIL
// ==========================================================================
async function cargarLikesUsuario(uid) {
    try {
        const userRef = doc(db, "usuarios", uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            window.muboUsuarioLikes = userSnap.data().canciones_guardadas || [];
            if (typeof window.actualizarBotonLikePlayer === 'function') {
                window.actualizarBotonLikePlayer();
            }
        }
    } catch (error) {
        console.error("Error cargando likes del usuario:", error);
    }
}

window.toggleLikeCancion = async function(cancion) {
    const usuarioAutenticado = auth.currentUser;
    if (!usuarioAutenticado) {
        alert("Debes iniciar sesión para guardar canciones.");
        return;
    }

    const userRef = doc(db, "usuarios", usuarioAutenticado.uid);
    if (!window.muboUsuarioLikes) window.muboUsuarioLikes = [];
    
    const cancionExistente = window.muboUsuarioLikes.find(c => c.audioUrl === cancion.audioUrl);

    try {
        if (cancionExistente) {
            window.muboUsuarioLikes = window.muboUsuarioLikes.filter(c => c.audioUrl !== cancion.audioUrl);
            await updateDoc(userRef, { canciones_guardadas: window.muboUsuarioLikes });
        } else {
            const trackParaGuardar = {
                titulo: cancion.titulo || "Desconocido",
                artista: cancion.artista || "Artista MuBo",
                portadaUrl: cancion.portadaUrl || "https://via.placeholder.com/150",
                audioUrl: cancion.audioUrl
            };
            window.muboUsuarioLikes.push(trackParaGuardar);
            await updateDoc(userRef, { canciones_guardadas: window.muboUsuarioLikes });
        }

        if (typeof window.actualizarBotonLikePlayer === 'function') {
            window.actualizarBotonLikePlayer();
        }
        
    } catch (error) {
        console.error("Error al actualizar favoritos:", error);
        alert("Hubo un error al guardar la canción.");
    }
};