// ==========================================================================
// LÓGICA DE TÍTULOS CON COLORES ALEATORIOS
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
    const combinacionesColor = [
        { texto: "#0000ff", fondo: "#ffe600" },
        { texto: "#ffe600", fondo: "#0000ff" },
        { texto: "#0000ff", fondo: "#00ffce" },
        { texto: "#00ffce", fondo: "#0000ff" },
        { texto: "#0000ff", fondo: "#ff48d0" },
        { texto: "#ff48d0", fondo: "#0000ff" } 
    ];

    const titulos = document.querySelectorAll(".mubo-titulo");

    titulos.forEach(titulo => {
        const indiceAleatorio = Math.floor(Math.random() * combinacionesColor.length);
        const comboElegido = combinacionesColor[indiceAleatorio];

        titulo.style.color = comboElegido.texto;
        titulo.style.backgroundColor = comboElegido.fondo;
    });
});

// ==========================================================================
// LÓGICA DEL REPRODUCTOR DE MÚSICA GLOBAL (ESTILO SPOTIFY)
// ==========================================================================
const audioEl = document.getElementById('audio-elemento');
const btnPlayPause = document.getElementById('btn-play-pause');
const iconoPlay = btnPlayPause ? btnPlayPause.querySelector('.material-icons') : null;
const playerCover = document.getElementById('player-cover');
const playerTitle = document.getElementById('player-title');
const playerArtist = document.getElementById('player-artist');
const progressBar = document.getElementById('progress-bar');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const volumeSlider = document.getElementById('volume-slider');

let reproduciendo = false;

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// NUEVA REPRODUCCIÓN: Registra automáticamente las vistas en Firebase de forma reactiva
window.cargarYReproducirCancion = function(titulo, artista, urlPortada, urlAudio) {
    if(playerTitle) playerTitle.textContent = titulo;
    if(playerArtist) playerArtist.textContent = artista;
    if(playerCover) playerCover.src = urlPortada;
    if(audioEl) {
        audioEl.src = urlAudio;
        audioEl.play();
    }
    reproduciendo = true;
    if(iconoPlay) iconoPlay.textContent = "pause_circle_filled";

    // NUEVO: Avisarle a Firebase que sume una reproducción a este archivo de audio
    if (typeof window.muboRegistrarReproduccion === 'function') {
        window.muboRegistrarReproduccion(urlAudio);
    }
};

if (audioEl) {
    audioEl.addEventListener('loadedmetadata', () => {
        if(progressBar) progressBar.max = audioEl.duration;
        if(totalTimeEl) totalTimeEl.textContent = formatTime(audioEl.duration);
    });

    audioEl.addEventListener('timeupdate', () => {
        if(progressBar) progressBar.value = audioEl.currentTime;
        if(currentTimeEl) currentTimeEl.textContent = formatTime(audioEl.currentTime);
    });
}

if (progressBar) {
    progressBar.addEventListener('input', () => {
        if(audioEl) audioEl.currentTime = progressBar.value;
    });
}

if (btnPlayPause) {
    btnPlayPause.addEventListener('click', () => {
        if (!audioEl.src || audioEl.src === window.location.href) return;

        if (reproduciendo) {
            audioEl.pause();
            if(iconoPlay) iconoPlay.textContent = "play_circle_filled";
        } else {
            audioEl.play();
            if(iconoPlay) iconoPlay.textContent = "pause_circle_filled";
        }
        reproduciendo = !reproduciendo;
    });
}

if (volumeSlider && audioEl) {
    volumeSlider.addEventListener('input', () => {
        audioEl.volume = volumeSlider.value;
    });
}

// ==========================================================================
// SISTEMA DE LISTAS DE REPRODUCCIÓN (SIGUIENTE / ANTERIOR)
// ==========================================================================
window.muboPlaylist = [];
window.muboCurrentIndex = -1;

window.reproducirLista = function(lista, index) {
    window.muboPlaylist = lista;
    window.muboCurrentIndex = index;
    const track = lista[index];
    window.cargarYReproducirCancion(track.titulo, track.artista, track.portadaUrl, track.audioUrl);
};

const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');

if (btnNext) {
    btnNext.addEventListener('click', () => {
        if (window.muboPlaylist.length > 0) {
            let nextIndex = window.muboCurrentIndex + 1;
            if (nextIndex >= window.muboPlaylist.length) nextIndex = 0; 
            window.reproducirLista(window.muboPlaylist, nextIndex);
        }
    });
}

if (btnPrev) {
    btnPrev.addEventListener('click', () => {
        if (window.muboPlaylist.length > 0) {
            let prevIndex = window.muboCurrentIndex - 1;
            if (prevIndex < 0) prevIndex = window.muboPlaylist.length - 1; 
            window.reproducirLista(window.muboPlaylist, prevIndex);
        }
    });
}

if (audioEl) {
    audioEl.addEventListener('ended', () => {
        if (window.muboPlaylist.length > 0) {
            let nextIndex = window.muboCurrentIndex + 1;
            if (nextIndex < window.muboPlaylist.length) {
                window.reproducirLista(window.muboPlaylist, nextIndex);
            } else {
                if(iconoPlay) iconoPlay.textContent = "play_circle_filled";
                reproduciendo = false;
                if(progressBar) progressBar.value = 0;
                if(currentTimeEl) currentTimeEl.textContent = "0:00";
            }
        } else {
            if(iconoPlay) iconoPlay.textContent = "play_circle_filled";
            reproduciendo = false;
            if(progressBar) progressBar.value = 0;
            if(currentTimeEl) currentTimeEl.textContent = "0:00";
        }
    });
}

// ==========================================================================
// LÓGICA DE CANCIONES GUARDADAS INDIVIDUALES (ESTILO SPOTIFY)
// ==========================================================================
window.muboUsuarioLikes = [];

window.actualizarBotonLikePlayer = function() {
    const iconLike = document.getElementById('icon-like-player');
    if (!iconLike) return;

    if (!window.muboPlaylist || window.muboCurrentIndex === undefined || window.muboPlaylist.length === 0) {
        iconLike.textContent = "add";
        return;
    }

    const cancionActual = window.muboPlaylist[window.muboCurrentIndex];
    if (!cancionActual) return;

    const existe = window.muboUsuarioLikes.some(c => c.audioUrl === cancionActual.audioUrl);
    iconLike.textContent = existe ? "check" : "add";
};

if (audioEl) {
    audioEl.addEventListener('loadedmetadata', () => {
        window.actualizarBotonLikePlayer();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const btnLikePlayer = document.getElementById('btn-like-player');
    if (btnLikePlayer) {
        btnLikePlayer.addEventListener('click', () => {
            if (!window.muboPlaylist || window.muboCurrentIndex === undefined || window.muboPlaylist.length === 0) return;
            const cancionActual = window.muboPlaylist[window.muboCurrentIndex];
            if (cancionActual && window.toggleLikeCancion) {
                window.toggleLikeCancion(cancionActual);
            }
        });
    }
});