export const LEGAL_VERSION = '2026-10-25';
export function validateRegistration(input: { name: string; password: string; confirmation: string; accepted: boolean }) {
 if (!input.accepted) throw new Error('Debes aceptar la política de privacidad y los términos.');
 if (input.name.trim().length < 2) throw new Error('Escribe tu nombre.');
 validatePassphrase(input.password);
 if (input.password !== input.confirmation) throw new Error('Las palabras clave no coinciden.');
}
export function validatePassphrase(password: string) {
 if (password.length < 12 || password.length > 128) throw new Error('Usa una palabra o frase clave de entre 12 y 128 caracteres.');
}
