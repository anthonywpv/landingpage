import './style.css'
import { 
    enviarSolicitud, 
    obtenerSolicitudes, 
    obtenerCupos, 
    actualizarCupo 
} from './services/firebase.js'

// --- CONFIGURACIÓN DE PAQUETES ---
// Usamos IDs simples para la base de datos (sin espacios ni tildes)
const paquetesConfig = {
    'Caribe Relax': { id: 'caribe', spanId: 'cupos-Caribe' },
    'Mágico Disney': { id: 'disney', spanId: 'cupos-Disney' },
    'Eurotour 2025': { id: 'europa', spanId: 'cupos-Europa' },
    'Crucero Bahamas': { id: 'crucero', spanId: 'cupos-Crucero' }
};

// Inventario Local (Se sincronizará con Firebase)
let inventario = {
    caribe: 5,
    disney: 5,
    europa: 5,
    crucero: 5
};

// --- SINCRONIZACIÓN INICIAL (GET) ---
async function sincronizarCupos() {
    try {
        const cuposRemotos = await obtenerCupos();
        
        if (cuposRemotos) {
            // Si ya existen en Firebase, usamos esos datos
            inventario = { ...inventario, ...cuposRemotos };
        } else {
            // Si es la primera vez (null), inicializamos Firebase con los 5 por defecto
            // Esto es opcional, pero ayuda a que la DB tenga estructura
            Object.keys(inventario).forEach(key => {
                actualizarCupo(key, 5);
            });
        }
        
        // Actualizamos la vista HTML con los datos reales
        actualizarVistaTodo();
    } catch (error) {
        console.error("Error sincronizando cupos:", error);
    }
}

function actualizarVistaTodo() {
    Object.keys(paquetesConfig).forEach(nombreReal => {
        const config = paquetesConfig[nombreReal];
        const cantidad = inventario[config.id];
        actualizarDOMCupo(config.spanId, cantidad, nombreReal);
    });
}

function actualizarDOMCupo(spanId, cantidad, nombrePaquete) {
    const span = document.getElementById(spanId);
    if (!span) return;

    span.innerText = cantidad;
    
    // Lógica visual de "Agotado"
    if (cantidad <= 0) {
        const badge = span.parentElement;
        if(badge) {
            badge.classList.replace('bg-red-600', 'bg-gray-600');
            badge.innerText = '¡Agotado!';
        }
        
        // Deshabilitar botón específico
        const botones = document.querySelectorAll('button');
        botones.forEach(btn => {
            // Buscamos el botón que abre este paquete específico
            if(btn.onclick && btn.outerHTML.includes(nombrePaquete)) {
                btn.disabled = true;
                btn.classList.add('opacity-50', 'cursor-not-allowed', 'bg-gray-800');
                btn.classList.remove('bg-slate-900', 'hover:bg-slate-700');
                btn.innerText = 'Sold Out';
            }
        });
    }
}

// --- MODAL FUNCTIONS (Globales) ---
window.abrirModalReserva = (paquete) => {
    const config = paquetesConfig[paquete];
    if (!config) return;

    // Validación extra antes de abrir
    if (inventario[config.id] <= 0) {
        alert("Lo sentimos, este paquete ya está agotado.");
        return;
    }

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

// --- POBLAR PAÍSES ---
const paisesLatam = [
    "Ecuador", "Colombia", "Perú", "Argentina", "Chile", "México", 
    "Estados Unidos", "España", "Brasil", "Bolivia", "Uruguay", 
    "Paraguay", "Panamá", "Costa Rica", "República Dominicana", "Venezuela"
];

const selectPaisGeneral = document.getElementById('pais');
const selectPaisReserva = document.getElementById('reservaPais');

function poblarSelect(select) {
    if(select) {
        select.innerHTML = '<option value="">Seleccione su país</option>';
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

// --- LÓGICA DE RESERVA (MODAL) ---
const formReserva = document.getElementById('formReserva');
if (formReserva) {
    formReserva.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const nombrePaquete = document.getElementById('nombrePaqueteHidden').value;
        const config = paquetesConfig[nombrePaquete];
        
        // Validación de seguridad
        if (!config || inventario[config.id] <= 0) {
            alert("Error: Paquete no válido o agotado.");
            return;
        }

        const btn = formReserva.querySelector('button');
        const originalText = btn.innerText;
        btn.innerText = 'Procesando...';
        btn.disabled = true;

        try {
            // 1. Actualizar estado local
            inventario[config.id]--;
            actualizarVistaTodo(); // Reflejar cambio inmediato en UI

            // 2. Actualizar en Firebase (Base de Datos Realtime)
            await actualizarCupo(config.id, inventario[config.id]);

            // 3. Guardar la solicitud/reserva
            const solicitud = {
                nombres: document.getElementById('reservaNombres').value,
                apellidos: document.getElementById('reservaApellidos').value,
                correo: document.getElementById('reservaCorreo').value, // Privado
                celular: document.getElementById('reservaCelular').value, // Privado
                pais: document.getElementById('reservaPais').value,
                tramite: `Reserva: ${nombrePaquete}`,
                fecha: new Date().toLocaleDateString(),
                timestamp: Date.now(),
                tipo: 'reserva'
            };

            await enviarSolicitud(solicitud);

            alert(`¡Reserva Confirmada! Quedan ${inventario[config.id]} cupos.`);
            window.cerrarModalReserva();
            formReserva.reset();
            renderizarSolicitudes(); // Actualizar lista "En Vivo"

        } catch (error) {
            console.error(error);
            alert('Hubo un error al procesar la reserva. Intenta de nuevo.');
            // Revertir en caso de error (Optimistic UI rollback)
            inventario[config.id]++;
            actualizarVistaTodo();
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    });
}

// --- FORMULARIO GENERAL (Lógica de siempre) ---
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
        
        const btn = formGeneral.querySelector('button');
        const originalText = btn.innerText;
        btn.innerText = 'Enviando...';
        btn.disabled = true;

        const base = selectTramite.value;
        let final = base;
        let detalle = "";
        
        if(base === 'Visa') final = `Visa ${document.getElementById('tipo-visa').value}`;
        if(base === 'Otros') detalle = document.getElementById('detalle-otros').value;

        const solicitud = {
            nombres: document.getElementById('nombres').value,
            apellidos: document.getElementById('apellidos').value,
            correo: document.getElementById('correo').value,
            telefono: document.getElementById('telefono').value,
            pais: selectPaisGeneral.value,
            tramite: final,
            detalle: detalle,
            fecha: new Date().toLocaleDateString(),
            timestamp: Date.now()
        };

        try {
            await enviarSolicitud(solicitud);
            alert('Consulta enviada con éxito.');
            formGeneral.reset();
            document.getElementById('opciones-visa').classList.add('hidden');
            document.getElementById('opciones-otros').classList.add('hidden');
            renderizarSolicitudes();
        } catch (e) { 
            alert('Error al enviar'); 
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    });
}

// --- RENDERIZADO DE SOLICITUDES (CON TUS ÍCONOS) ---
async function renderizarSolicitudes() {
    const container = document.getElementById('solicitudes-container');
    if (!container) return;
    
    try {
        const datos = await obtenerSolicitudes();
        container.innerHTML = '';
        
        if (!datos) {
            container.innerHTML = '<p class="col-span-full text-center text-gray-500">Sin actividad reciente.</p>';
            return;
        }

        Object.values(datos).slice(-6).reverse().forEach(sol => {
            const card = document.createElement('div');
            card.className = 'bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-start space-x-3 animate-fade-in-up';
            
            // Iconos Bonitos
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
                <div class="flex-shrink-0 w-10 h-10 rounded-full ${bgClass} flex items-center justify-center">
                    <i class="fas ${iconClass}"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex justify-between">
                        <h4 class="font-bold text-sm truncate text-slate-900">${sol.nombres} ${sol.apellidos}</h4>
                        <span class="text-xs text-gray-400">${sol.fecha}</span>
                    </div>
                    <div class="text-xs text-gray-500 mt-1">
                        <i class="fas fa-globe-americas mr-1 text-slate-400"></i> ${sol.pais || 'Web'}
                    </div>
                    <span class="text-xs font-bold mt-1 block text-slate-600 truncate">
                        ${tramiteStr}
                    </span>
                </div>
            `;
            container.appendChild(card);
        });
    } catch (e) { console.error(e); }
}

// INICIALIZACIÓN
document.addEventListener('DOMContentLoaded', () => {
    sincronizarCupos(); // Cargar inventario real
    renderizarSolicitudes(); // Cargar lista
});