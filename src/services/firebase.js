// src/services/firebase.js
const FIREBASE_URL = import.meta.env.VITE_FIREBASE_URL;

// SOLICITUDES
export async function enviarSolicitud(data) {
    if (!FIREBASE_URL) return;
    const response = await fetch(`${FIREBASE_URL}solicitudes.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Error POST');
    return await response.json();
}

export async function obtenerSolicitudes() {
    if (!FIREBASE_URL) return null;
    const response = await fetch(`${FIREBASE_URL}solicitudes.json`);
    if (!response.ok) throw new Error('Error GET');
    return await response.json();
}

// GESTIÓN DE CUPOS

// 1. Obtener el inventario actual
export async function obtenerCupos() {
    if (!FIREBASE_URL) return null;
    const response = await fetch(`${FIREBASE_URL}cupos.json`);
    if (!response.ok) throw new Error('Error obteniendo cupos');
    return await response.json();
}

// 2. Actualizar un cupo específico (PATCH es ideal para editar solo uno)
export async function actualizarCupo(idPaquete, nuevaCantidad) {
    if (!FIREBASE_URL) return;
    const response = await fetch(`${FIREBASE_URL}cupos/${idPaquete}.json`, {
        method: 'PUT', // Usamos PUT para fijar el valor exacto (número simple)
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevaCantidad)
    });
    if (!response.ok) throw new Error('Error actualizando cupo');
    return await response.json();
}