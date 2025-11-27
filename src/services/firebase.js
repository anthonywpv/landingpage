const FIREBASE_URL = import.meta.env.VITE_FIREBASE_URL;

/**
 * FETCH POST: Guarda los datos en Firebase
 * Cumple con el criterio: "fetch - HTTP POST"
 */
export async function enviarSolicitud(data) {
    if (!FIREBASE_URL) {
        console.error("Falta la URL de Firebase en el archivo .env");
        return;
    }

    // Añadimos .json al final para usar la REST API
    const response = await fetch(`${FIREBASE_URL}solicitudes.json`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) throw new Error('Error en la petición POST a Firebase');
    return await response.json();
}

/**
 * FETCH GET: Obtiene los datos de Firebase
 * Cumple con el criterio: "reflejar en el mismo sitio"
 */
export async function obtenerSolicitudes() {
    if (!FIREBASE_URL) return null;

    const response = await fetch(`${FIREBASE_URL}solicitudes.json`, {
        method: 'GET'
    });

    if (!response.ok) throw new Error('Error en la petición GET a Firebase');
    return await response.json();
}