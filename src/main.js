import './style.css'
import { enviarSolicitud, obtenerSolicitudes } from './services/firebase.js'

// --- CONSTANTES ---
const paisesLatam = [
    "Ecuador", "Colombia", "Perú", "Argentina", "Chile", "México", 
    "Estados Unidos", "España", "Brasil", "Bolivia", "Uruguay", 
    "Paraguay", "Panamá", "Costa Rica", "República Dominicana", "Venezuela"
];

// --- REFERENCIAS DOM ---
const form = document.querySelector('#visaForm');
const container = document.querySelector('#solicitudes-container');
const selectPais = document.querySelector('#pais');
const selectTramite = document.querySelector('#tramite');
const divVisa = document.querySelector('#opciones-visa');
const divOtros = document.querySelector('#opciones-otros');

// --- 1. POBLAR SELECT DE PAÍSES ---
if (selectPais) {
    paisesLatam.sort().forEach(pais => {
        const option = document.createElement('option');
        option.value = pais;
        option.textContent = pais;
        selectPais.appendChild(option);
    });
}

// --- 2. LÓGICA DE VISIBILIDAD DE CAMPOS (VISA / OTROS) ---
if (selectTramite) {
    selectTramite.addEventListener('change', (e) => {
        const valor = e.target.value;

        // Resetear visibilidad
        divVisa.classList.add('hidden');
        divOtros.classList.add('hidden');
        
        // Resetear requisitos de campos ocultos para que no bloqueen el envío
        const visaSelect = document.querySelector('#tipo-visa');
        const otrosInput = document.querySelector('#detalle-otros');
        
        if(visaSelect) visaSelect.required = false;
        if(otrosInput) otrosInput.required = false;

        if (valor === 'Visa') {
            divVisa.classList.remove('hidden');
            if(visaSelect) visaSelect.required = true;
        } else if (valor === 'Otros') {
            divOtros.classList.remove('hidden');
            if(otrosInput) otrosInput.required = true;
        }
        // Paquete y Seguro no hacen nada (flujo normal)
    });
}

// --- 3. MANEJO DEL FORMULARIO (SUBMIT) ---
if (form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Captura de datos
        const nombres = document.querySelector('#nombres').value;
        const apellidos = document.querySelector('#apellidos').value;
        const correo = document.querySelector('#correo').value;
        const telefono = document.querySelector('#telefono').value;
        const pais = document.querySelector('#pais').value;
        const tramiteBase = selectTramite.value;

        // Determinar el "Tramite Final" para guardar y mostrar
        let tramiteFinal = tramiteBase;
        let detalleExtra = ""; // Esto se guarda en DB pero NO se mostrará en público

        if (tramiteBase === 'Visa') {
            const tipoVisa = document.querySelector('#tipo-visa').value;
            tramiteFinal = `Visa ${tipoVisa}`;
        } else if (tramiteBase === 'Otros') {
            // Guardamos lo que escribió el usuario en la DB
            detalleExtra = document.querySelector('#detalle-otros').value;
        }

        const nuevaSolicitud = {
            nombres,
            apellidos,
            correo,      // Privado (Solo DB)
            telefono,    // Privado (Solo DB)
            pais,        // Público
            tramite: tramiteFinal, // Público (Ej: "Visa Americana" o "Otros")
            detalle: detalleExtra, // Privado (Solo DB - CORREGIDO)
            fecha: new Date().toLocaleDateString(),
            timestamp: Date.now()
        };

        // Feedback botón
        const btn = form.querySelector('button');
        const originalText = btn.innerText;
        btn.innerText = 'Enviando...';
        btn.disabled = true;

        try {
            await enviarSolicitud(nuevaSolicitud);
            alert('¡Gracias! Hemos recibido tu solicitud. Te contactaremos pronto.');
            form.reset();
            // Ocultar campos condicionales tras reset
            divVisa.classList.add('hidden');
            divOtros.classList.add('hidden');
            renderizarSolicitudes(); 
        } catch (error) {
            console.error(error);
            alert('Error al enviar. Intenta nuevamente.');
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    });
}

// --- 4. RENDERIZADO DE TARJETAS (PRIVACIDAD TOTAL) ---
async function renderizarSolicitudes() {
    if (!container) return;

    try {
        const datos = await obtenerSolicitudes();
        container.innerHTML = '';

        if (!datos) {
            container.innerHTML = '<p class="text-oser-dark text-center col-span-full">Esperando nuevas solicitudes...</p>';
            return;
        }

        Object.values(datos).slice(-6).reverse().forEach(solicitud => {
            const card = document.createElement('div');
            card.className = 'bg-white p-5 rounded-xl border-2 border-gray-100 shadow-sm hover:shadow-md transition flex items-start space-x-4 animate-fade-in-up';
            
            // Configuración visual según trámite
            let iconClass = 'fa-paper-plane';
            let bgClass = 'bg-blue-100 text-oser-blue';
            
            // Detección segura de strings
            const tramiteStr = solicitud.tramite || '';

            if (tramiteStr.includes('Visa')) {
                iconClass = 'fa-passport';
                bgClass = 'bg-indigo-100 text-indigo-700';
            } else if (tramiteStr.includes('Paquete')) {
                iconClass = 'fa-suitcase-rolling';
                bgClass = 'bg-orange-100 text-orange-600';
            } else if (tramiteStr.includes('Seguro')) {
                iconClass = 'fa-shield-heart';
                bgClass = 'bg-green-100 text-green-600';
            } else if (tramiteStr.includes('Otros')) {
                iconClass = 'fa-comments';
                bgClass = 'bg-gray-100 text-gray-600';
            }

            // HTML SEGURO:
            // - No muestra Correo
            // - No muestra Teléfono
            // - No muestra Detalle de "Otros"
            card.innerHTML = `
                <div class="flex-shrink-0 w-12 h-12 rounded-full ${bgClass} flex items-center justify-center text-xl">
                    <i class="fas ${iconClass}"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex justify-between items-start">
                        <h4 class="font-bold text-oser-dark text-sm truncate pr-2">${solicitud.nombres} ${solicitud.apellidos}</h4>
                        <span class="text-xs text-gray-400 whitespace-nowrap">${solicitud.fecha}</span>
                    </div>
                    
                    <div class="flex items-center mt-1 text-xs text-gray-500 font-medium">
                        <i class="fas fa-map-marker-alt mr-1 text-oser-blue"></i> ${solicitud.pais || 'Internacional'}
                    </div>

                    <p class="text-sm font-bold text-oser-blue mt-2 bg-blue-50 inline-block px-2 py-1 rounded">
                        ${tramiteStr}
                    </p>
                </div>
            `;
            container.appendChild(card);
        });

    } catch (error) {
        console.error("Error:", error);
    }
}

// Iniciar
document.addEventListener('DOMContentLoaded', renderizarSolicitudes);