// La pata de los 80 años es válida hasta junio de 2027: desde el 1 de julio (hora de Medellín) deja de mostrarse sola.
const FIN = Date.parse('2027-07-01T00:00:00-05:00');
export const pataVigente = (ahora: Date = new Date()) => ahora.getTime() < FIN;
