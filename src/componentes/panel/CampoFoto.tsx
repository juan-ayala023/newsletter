'use client';
// Campo de foto: al elegirla la convierte y reduce en el navegador (ver preparar-foto.ts).
import { useState } from 'react';
import { prepararFoto } from '../../lib/panel/preparar-foto';

export function CampoFoto() {
  const [mensaje, setMensaje] = useState('');

  async function alElegir(evento: React.ChangeEvent<HTMLInputElement>) {
    const campo = evento.currentTarget;
    const archivo = campo.files?.[0];
    if (!archivo) { setMensaje(''); return; }
    // Mientras se prepara no se puede guardar, para no enviar la foto original.
    const botones = [...(campo.form?.querySelectorAll('button') ?? [])].filter((b) => !b.disabled);
    botones.forEach((b) => { b.disabled = true; });
    setMensaje('Preparando la foto…');
    try {
      const lista = await prepararFoto(archivo);
      const paquete = new DataTransfer();
      paquete.items.add(lista);
      campo.files = paquete.files;
      setMensaje(`Lista: ${lista.name} (${Math.max(1, Math.round(lista.size / 1024))} KB). Se sube al guardar.`);
    } catch (error) {
      campo.value = '';
      setMensaje((error as Error).message);
    } finally {
      botones.forEach((b) => { b.disabled = false; });
    }
  }

  return (
    <label>
      Foto (JPG, PNG o HEIC; se ajusta sola)
      <input type="file" name="foto" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" onChange={alElegir} />
      {mensaje && <span role="status" className="ayuda">{mensaje}</span>}
    </label>
  );
}
