import './style.css'
import { enviarSolicitud, obtenerSolicitudes } from './services/firebase.js'

// --- ESTADO Y CUPOS ---
const mapaCupos = {
    'Caribe Relax': 'cupos-Caribe',
    'Mágico Disney': 'cupos-Disney',
    'Eurotour 2025': 'cupos-Europa',
    'Crucero Bahamas': 'cupos-Crucero'
};

const inventario = {
    'Caribe Relax': 5,
    'Mágico Disney': 5,
    'Eurotour 2025': 5,
    'Crucero Bahamas': 5
};

// --- MODAL FUNCTIONS (EXPUESTAS A WINDOW) ---
window.abrirModalReserva = (paquete) => {
    const modal = document.getElementById('modalReserva');
    if(modal) {
        modal.classList.remove('hidden');
        document.getElementById('modalTituloPaquete').innerText = paquete;
        document.getElementById('nombrePaqueteHidden').value = paquete;
    }
};

window.cerrarModalReserva = () => {
    const modal = document.getElementById('modalReserva');
    if(modal) modal.classList.add('hidden');
};

// --- LISTA DE PAÍSES ---
const paisesLatam = [
    "Ecuador", "Colombia", "Perú", "Argentina", "Chile", "México", 
    "Estados Unidos", "España", "Brasil", "Bolivia", "Uruguay", 
    "Paraguay", "Panamá", "Costa Rica", "República Dominicana", "Venezuela"
];

// --- POBLAR DROPDOWNS ---
const selectPaisGeneral = document.getElementById('pais');
const selectPaisReserva = document.getElementById('reservaPais');

function poblarSelect(select) {
    if(select) {
        paisesLatam.sort().forEach(pais => {
            const option = document.createElement('option');
            option.value = pais;
            option.textContent = pais;
            select.appendChild(option);
        });
    }
}

poblarSelect(selectPaisGeneral);
poblarSelect(selectPaisReserva);

// --- FORMULARIO RESERVA ---
const formReserva = document.getElementById('formReserva');
if (formReserva) {
    formReserva.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const paquete = document.getElementById('nombrePaqueteHidden').value;
        const nombres = document.getElementById('reservaNombres').value;
        const apellidos = document.getElementById('reservaApellidos').value;
        const correo = document.getElementById('reservaCorreo').value; 
        const celular = document.getElementById('reservaCelular').value; 
        const pais = document.getElementById('reservaPais').value;

        if (inventario[paquete] > 0) {
            inventario[paquete]--;
            actualizarVisualizacionCupos(paquete);

            const solicitud = {
                nombres, apellidos, correo, celular,
                pais: pais,
                tramite: `Reserva: ${paquete}`,
                fecha: new Date().toLocaleDateString(),
                timestamp: Date.now(),
                tipo: 'reserva'
            };

            try {
                await enviarSolicitud(solicitud);
                alert(`¡Reserva Confirmada!`);
                window.cerrarModalReserva();
                formReserva.reset();
                renderizarSolicitudes();
            } catch (error) { alert('Error al reservar'); }
        } else {
            alert('Agotado.');
        }
    });
}

function actualizarVisualizacionCupos(paquete) {
    const idSpan = mapaCupos[paquete];
    const cantidad = inventario[paquete];
    const span = document.getElementById(idSpan);
    if (span) {
        span.innerText = cantidad;
        if (cantidad === 0) {
            span.parentElement.classList.replace('bg-red-600', 'bg-gray-600');
            span.parentElement.innerText = 'Agotado';
            const botones = document.querySelectorAll('button');
            botones.forEach(btn => {
                if(btn.onclick && btn.outerHTML.includes(paquete)) {
                    btn.disabled = true;
                    btn.classList.add('opacity-50', 'cursor-not-allowed');
                    btn.innerText = 'Sold Out';
                }
            });
        }
    }
}

// --- FORMULARIO GENERAL ---
const formGeneral = document.getElementById('visaForm');
const selectTramite = document.getElementById('tramite');

if (selectTramite) {
    selectTramite.addEventListener('change', (e) => {
        document.getElementById('opciones-visa').classList.add('hidden');
        document.getElementById('opciones-otros').classList.add('hidden');
        if(e.target.value === 'Visa') document.getElementById('opciones-visa').classList.remove('hidden');
        if(e.target.value === 'Otros') document.getElementById('opciones-otros').classList.remove('hidden');
    });
}

if (formGeneral) {
    formGeneral.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nombres = document.getElementById('nombres').value;
        const apellidos = document.getElementById('apellidos').value;
        const correo = document.getElementById('correo').value;
        const telefono = document.getElementById('telefono').value;
        const pais = selectPaisGeneral.value;
        const base = selectTramite.value;
        
        let final = base;
        let detalle = "";
        if(base === 'Visa') final = `Visa ${document.getElementById('tipo-visa').value}`;
        if(base === 'Otros') detalle = document.getElementById('detalle-otros').value;

        const solicitud = {
            nombres, apellidos, correo, telefono, pais,
            tramite: final, detalle,
            fecha: new Date().toLocaleDateString(),
            timestamp: Date.now()
        };

        try {
            await enviarSolicitud(solicitud);
            alert('Consulta enviada.');
            formGeneral.reset();
            document.getElementById('opciones-visa').classList.add('hidden');
            document.getElementById('opciones-otros').classList.add('hidden');
            renderizarSolicitudes();
        } catch (e) { alert('Error'); }
    });
}

// --- RENDERIZADO DE SOLICITUDES ---
async function renderizarSolicitudes() {
    const container = document.getElementById('solicitudes-container');
    if (!container) return;
    try {
        const datos = await obtenerSolicitudes();
        container.innerHTML = '';
        if (!datos) {
            container.innerHTML = '<p class="col-span-full text-center">Sin actividad reciente.</p>';
            return;
        }

        Object.values(datos).slice(-6).reverse().forEach(sol => {
            const card = document.createElement('div');
            card.className = 'bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-start space-x-3 animate-fade-in-up';
            
            let iconClass = 'fa-paper-plane';
            let bgClass = 'bg-blue-100 text-blue-800'; 
            
            const tramiteStr = sol.tramite || '';

            if (tramiteStr.includes('Visa')) {
                iconClass = 'fa-passport';
                bgClass = 'bg-indigo-100 text-indigo-700';
            } else if (tramiteStr.includes('Paquete') || tramiteStr.includes('Reserva')) {
                iconClass = 'fa-suitcase-rolling';
                bgClass = 'bg-orange-100 text-orange-600';
            } else if (tramiteStr.includes('Seguro')) {
                iconClass = 'fa-shield-heart';
                bgClass = 'bg-green-100 text-green-600';
            } else if (tramiteStr.includes('Otros')) {
                iconClass = 'fa-comments';
                bgClass = 'bg-gray-100 text-gray-600';
            }

            card.innerHTML = `
                <div class="flex-shrink-0 w-12 h-12 rounded-full ${bgClass} flex items-center justify-center text-xl">
                    <i class="fas ${iconClass}"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex justify-between">
                        <h4 class="font-bold text-sm truncate text-slate-900">${sol.nombres} ${sol.apellidos}</h4>
                        <span class="text-xs text-gray-400">${sol.fecha}</span>
                    </div>
                    <div class="text-xs text-gray-500 mt-1">
                        <i class="fas fa-globe-americas mr-1 text-slate-400"></i> ${sol.pais}
                    </div>
                    <span class="text-xs font-bold mt-1 block text-slate-600">
                        ${tramiteStr}
                    </span>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (e) { console.error(e); }
}

document.addEventListener('DOMContentLoaded', renderizarSolicitudes);