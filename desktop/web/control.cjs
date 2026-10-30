function validateAction(action, width, height) {
  if (!action || typeof action !== 'object') throw new Error('Acción inválida');
  if (action.type === 'click' || action.type === 'double_click') {
    if (!Number.isInteger(action.x) || !Number.isInteger(action.y) || action.x < 0 || action.y < 0 || action.x >= width || action.y >= height) throw new Error('Coordenadas fuera de pantalla');
    return { type: action.type, x: action.x, y: action.y };
  }
  if (action.type === 'type' && typeof action.text === 'string' && action.text.length > 0 && action.text.length <= 2000) return { type: 'type', text: action.text };
  if (action.type === 'key' && ['Enter', 'Tab', 'Escape', 'Backspace', 'Space', 'Left', 'Right', 'Up', 'Down'].includes(action.key)) return { type: 'key', key: action.key };
  throw new Error('Acción no permitida');
}
module.exports = { validateAction };