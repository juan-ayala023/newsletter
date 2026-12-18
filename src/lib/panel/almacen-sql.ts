// Guardado en SQL Server (tablas newsletter_ de sql/001). Se usa cuando DB_SERVIDOR está definido.
// Solo hace SELECT, INSERT, UPDATE y DELETE sobre esas tablas. Todo valor va como parámetro.
import sql from 'mssql';
import type { Bilingue, Noticia } from '../edicion';
import type { EdicionGuardada, Sesion, Usuario, Voto } from './almacen';

const MAXIMO_VOTOS = 20000; // por edición, para que la tabla no crezca sin fin

let conexion: Promise<sql.ConnectionPool> | undefined;
function pool() {
  conexion ??= new sql.ConnectionPool({
    server: process.env.DB_SERVIDOR!,
    port: Number(process.env.DB_PUERTO || 1433),
    database: process.env.DB_BASE!,
    user: process.env.DB_USUARIO!,
    password: process.env.DB_CLAVE!,
    pool: { max: 5, min: 0 },
    connectionTimeout: 15000,
    requestTimeout: 30000,
    // El servidor de la red interna usa un certificado propio.
    options: { encrypt: true, trustServerCertificate: true },
  }).connect().catch((error) => {
    conexion = undefined; // el siguiente intento vuelve a conectar
    throw error;
  });
  return conexion;
}

export async function cerrar() {
  if (conexion) await (await conexion).close();
  conexion = undefined;
}

type Valor = [sql.ISqlType | (() => sql.ISqlType), unknown];
async function consulta(origen: sql.ConnectionPool | sql.Transaction, texto: string, valores: Record<string, Valor> = {}) {
  const peticion = new sql.Request(origen as sql.ConnectionPool);
  for (const [nombre, [tipo, valor]] of Object.entries(valores)) peticion.input(nombre, tipo as sql.ISqlType, valor);
  return (await peticion.query<Record<string, any>>(texto)).recordset ?? [];
}

async function transaccion<T>(tarea: (t: sql.Transaction) => Promise<T>) {
  const t = new sql.Transaction(await pool());
  await t.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
  try {
    const resultado = await tarea(t);
    await t.commit();
    return resultado;
  } catch (error) {
    await t.rollback().catch(() => {});
    throw error;
  }
}

const n = (largo: number | typeof sql.MAX, valor: string | null | undefined): Valor => [sql.NVarChar(largo as number), valor || null];
const v = (largo: number, valor: string | null | undefined): Valor => [sql.VarChar(largo), valor || null];
const entero = (valor: number | null): Valor => [sql.Int, valor];
const momento = (valor: string | null | undefined): Valor => [sql.DateTime2(0), valor ? new Date(valor) : null];
const par = (fila: Record<string, any>, nombre: string): Bilingue => ({ es: fila[`${nombre}_es`] ?? '', en: fila[`${nombre}_en`] ?? '' });

// ---------- Ediciones ----------

async function leer(origen: sql.ConnectionPool | sql.Transaction, numero?: number): Promise<(EdicionGuardada & { id: number })[]> {
  const filtro: Record<string, Valor> = numero === undefined ? {} : { numero: entero(numero) };
  const solo = numero === undefined ? '' : ' WHERE e.numero = @numero';
  // Una tras otra: dentro de una transacción no se pueden lanzar a la vez.
  const ediciones = await consulta(origen, `SELECT e.*, u.nombre AS aprobador FROM dbo.newsletter_edicion e LEFT JOIN dbo.newsletter_usuario u ON u.id = e.aprobada_por${solo}`, filtro);
  const de = (tabla: string, orden: string) =>
    consulta(origen, `SELECT x.* FROM dbo.${tabla} x JOIN dbo.newsletter_edicion e ON e.id = x.edicion_id${solo} ORDER BY ${orden}`, filtro);
  const noticias = await de('newsletter_noticia', 'x.orden, x.id');
  const breves = await de('newsletter_breve', 'x.orden');
  const eventos = await de('newsletter_evento', 'x.orden, x.id');
  const medios = await consulta(origen, `SELECT m.* FROM dbo.newsletter_medio m JOIN dbo.newsletter_noticia x ON x.id = m.noticia_id JOIN dbo.newsletter_edicion e ON e.id = x.edicion_id${solo} ORDER BY m.orden, m.id`, filtro);

  return ediciones.map((e) => {
    const evento = eventos.find((x) => x.edicion_id === e.id);
    const edicion: EdicionGuardada & { id: number } = {
      id: e.id,
      number: e.numero,
      date: (e.fecha as Date).toISOString().slice(0, 10),
      demo: false,
      tagline: par(e, 'frase'),
      status: e.estado,
      publishAt: e.publicar_en ? (e.publicar_en as Date).toISOString() : null,
      ...(e.aprobada_por && { approvedBy: e.aprobador }),
      ...(e.aprobada_en && { approvedAt: (e.aprobada_en as Date).toISOString() }),
      brief: breves.filter((b) => b.edicion_id === e.id).map((b) => ({ target: b.destino ?? '', text: par(b, 'texto') })),
      stories: noticias.filter((x) => x.edicion_id === e.id).map((x) => {
        const m = medios.find((medio) => medio.noticia_id === x.id);
        const noticia: Noticia = {
          n: x.orden,
          slug: x.slug,
          section: x.seccion_clave,
          block: x.bloque,
          title: par(x, 'titulo'),
          excerpt: par(x, 'resumen'),
          media: {
            type: m?.tipo ?? 'photo',
            label: m ? par(m, 'etiqueta') : { es: '', en: '' },
            ...(m?.ruta_archivo && { image: m.ruta_archivo }),
            ...(m?.vimeo_id && { vimeoId: m.vimeo_id }),
          },
          ...((x.texto_es || x.texto_en) && { body: par(x, 'texto') }),
          ...(x.autor && { author: x.autor }),
          ...(x.boton_url && { button: { url: x.boton_url, text: par(x, 'boton_texto') } }),
          ...(x.origen_clave && { origin: x.origen_clave }),
        };
        return noticia;
      }),
    };
    if (evento) {
      edicion.event = {
        n: evento.orden, section: evento.seccion_clave, date: (evento.fecha_evento as Date).toISOString(),
        kicker: par(evento, 'antetitulo'), time: par(evento, 'cuando'), title: par(evento, 'titulo'), text: par(evento, 'texto'),
        challengeTitle: par(evento, 'reto_titulo'), challengeText: par(evento, 'reto_texto'),
        cta: par(evento, 'boton_texto'), url: evento.boton_url ?? '', signoff: par(evento, 'despedida'),
      };
    }
    return edicion;
  });
}

export async function leerEdiciones(): Promise<EdicionGuardada[]> {
  return (await leer(await pool())).map(({ id: _id, ...edicion }) => edicion);
}

// Reescribe el contenido de una edición (historias, fotos, «En breve» y evento).
async function escribirContenido(t: sql.Transaction, id: number, e: EdicionGuardada) {
  const edicion = { edicion: entero(id) };
  await consulta(t, `DELETE FROM dbo.newsletter_breve WHERE edicion_id = @edicion;
    DELETE m FROM dbo.newsletter_medio m JOIN dbo.newsletter_noticia x ON x.id = m.noticia_id WHERE x.edicion_id = @edicion;
    DELETE FROM dbo.newsletter_noticia WHERE edicion_id = @edicion;
    DELETE FROM dbo.newsletter_evento WHERE edicion_id = @edicion;`, edicion);

  const ids = new Map<string, number>();
  for (const x of e.stories) {
    const [fila] = await consulta(t, `INSERT INTO dbo.newsletter_noticia
      (edicion_id, seccion_clave, orden, slug, bloque, titulo_en, titulo_es, resumen_en, resumen_es, texto_en, texto_es, autor, boton_texto_en, boton_texto_es, boton_url, origen_clave)
      OUTPUT inserted.id
      VALUES (@edicion, @seccion, @orden, @slug, @bloque, @ten, @tes, @ren, @res, @xen, @xes, @autor, @ben, @bes, @url, @origen)`, {
      ...edicion, seccion: v(40, x.section), orden: entero(x.n), slug: v(200, x.slug), bloque: v(20, x.block),
      ten: n(300, x.title.en), tes: n(300, x.title.es), ren: n(1000, x.excerpt.en), res: n(1000, x.excerpt.es),
      xen: n(sql.MAX, x.body?.en), xes: n(sql.MAX, x.body?.es), autor: n(150, x.author),
      ben: n(100, x.button?.text.en), bes: n(100, x.button?.text.es), url: n(500, x.button?.url), origen: n(200, x.origin),
    });
    ids.set(x.slug, fila.id);
    await consulta(t, `INSERT INTO dbo.newsletter_medio (noticia_id, tipo, ruta_archivo, vimeo_id, etiqueta_en, etiqueta_es)
      VALUES (@noticia, @tipo, @ruta, @vimeo, @een, @ees)`, {
      noticia: entero(fila.id), tipo: v(20, x.media.type), ruta: n(400, x.media.image), vimeo: v(30, x.media.vimeoId),
      een: n(300, x.media.label.en), ees: n(300, x.media.label.es),
    });
  }

  for (const [i, punto] of e.brief.entries()) {
    await consulta(t, `INSERT INTO dbo.newsletter_breve (edicion_id, noticia_id, destino, orden, texto_en, texto_es)
      VALUES (@edicion, @noticia, @destino, @orden, @en, @es)`, {
      ...edicion, noticia: entero(ids.get(punto.target) ?? null), destino: v(200, punto.target), orden: entero(i + 1),
      en: n(500, punto.text.en), es: n(500, punto.text.es),
    });
  }

  const x = e.event;
  if (x) {
    await consulta(t, `INSERT INTO dbo.newsletter_evento
      (edicion_id, seccion_clave, orden, fecha_evento, antetitulo_en, antetitulo_es, cuando_en, cuando_es, titulo_en, titulo_es, texto_en, texto_es,
       reto_titulo_en, reto_titulo_es, reto_texto_en, reto_texto_es, boton_texto_en, boton_texto_es, boton_url, despedida_en, despedida_es)
      VALUES (@edicion, @seccion, @orden, @fecha, @aen, @aes, @cen, @ces, @ten, @tes, @xen, @xes, @rten, @rtes, @rxen, @rxes, @ben, @bes, @url, @den, @des)`, {
      ...edicion, seccion: v(40, x.section), orden: entero(x.n), fecha: momento(x.date),
      aen: n(150, x.kicker.en), aes: n(150, x.kicker.es), cen: n(150, x.time.en), ces: n(150, x.time.es),
      ten: n(300, x.title.en), tes: n(300, x.title.es), xen: n(1000, x.text.en), xes: n(1000, x.text.es),
      rten: n(200, x.challengeTitle.en), rtes: n(200, x.challengeTitle.es), rxen: n(1000, x.challengeText.en), rxes: n(1000, x.challengeText.es),
      ben: n(100, x.cta.en), bes: n(100, x.cta.es), url: n(500, x.url), den: n(200, x.signoff.en), des: n(200, x.signoff.es),
    });
  }
}

const datosDe = (e: EdicionGuardada): Record<string, Valor> => ({
  fecha: [sql.Date, new Date(`${e.date}T00:00:00Z`)], publicar: momento(e.publishAt), estado: v(20, e.status),
  fen: n(300, e.tagline.en), fes: n(300, e.tagline.es), aprobador: n(150, e.approvedBy), aprobada: momento(e.approvedAt),
});
const APROBADOR = '(SELECT TOP 1 id FROM dbo.newsletter_usuario WHERE nombre = @aprobador ORDER BY id)';

export async function guardarEdicionNueva(nueva: EdicionGuardada) {
  await transaccion(async (t) => {
    const hay = await consulta(t, 'SELECT id FROM dbo.newsletter_edicion WHERE numero = @numero', { numero: entero(nueva.number) });
    if (hay.length) throw new Error(`La edición ${nueva.number} ya existe.`);
    const [fila] = await consulta(t, `INSERT INTO dbo.newsletter_edicion (numero, fecha, publicar_en, estado, frase_en, frase_es, aprobada_por, aprobada_en)
      OUTPUT inserted.id VALUES (@numero, @fecha, @publicar, @estado, @fen, @fes, ${APROBADOR}, @aprobada)`, { numero: entero(nueva.number), ...datosDe(nueva) });
    await escribirContenido(t, fila.id, nueva);
  });
}

export async function cambiarEdicion(numero: number, cambiar: (edicion: EdicionGuardada) => void) {
  await transaccion(async (t) => {
    const [edicion] = await leer(t, numero);
    if (!edicion) throw new Error(`La edición ${numero} no existe.`);
    cambiar(edicion);
    await consulta(t, `UPDATE dbo.newsletter_edicion SET fecha = @fecha, publicar_en = @publicar, estado = @estado, frase_en = @fen, frase_es = @fes,
      aprobada_por = ${APROBADOR}, aprobada_en = @aprobada, actualizada_en = SYSUTCDATETIME() WHERE id = @id`, { id: entero(edicion.id), ...datosDe(edicion) });
    await escribirContenido(t, edicion.id, edicion);
  });
}

// ---------- Usuarios, sesiones y votos ----------

export async function leerUsuarios(): Promise<Usuario[]> {
  const filas = await consulta(await pool(), 'SELECT correo, nombre, rol, clave_hash, activo FROM dbo.newsletter_usuario');
  return filas.map((u) => ({ email: u.correo, name: u.nombre, role: u.rol, hash: u.clave_hash, active: Boolean(u.activo) }));
}

export async function guardarUsuario(u: Usuario) {
  await transaccion((t) => consulta(t, `UPDATE dbo.newsletter_usuario SET nombre = @nombre, rol = @rol, clave_hash = @hash, activo = @activo WHERE correo = @correo;
    IF @@ROWCOUNT = 0 INSERT INTO dbo.newsletter_usuario (correo, nombre, rol, clave_hash, activo) VALUES (@correo, @nombre, @rol, @hash, @activo);`, {
    correo: n(200, u.email), nombre: n(150, u.name), rol: v(20, u.role), hash: v(255, u.hash), activo: [sql.Bit, u.active],
  }));
}

const SESIONES = `SELECT s.token_hash, s.expira_en, u.correo FROM dbo.newsletter_sesion s JOIN dbo.newsletter_usuario u ON u.id = s.usuario_id`;
const aSesion = (s: Record<string, any>): Sesion => ({ tokenHash: s.token_hash, email: s.correo, expires: (s.expira_en as Date).toISOString() });

export async function leerSesiones() {
  return (await consulta(await pool(), SESIONES)).map(aSesion);
}

export async function cambiarSesiones(cambiar: (lista: Sesion[]) => Sesion[]) {
  await transaccion(async (t) => {
    await consulta(t, 'DELETE FROM dbo.newsletter_sesion WHERE expira_en <= SYSUTCDATETIME()');
    const antes = (await consulta(t, SESIONES)).map(aSesion);
    const despues = cambiar(antes);
    for (const s of antes.filter((a) => !despues.some((d) => d.tokenHash === a.tokenHash)))
      await consulta(t, 'DELETE FROM dbo.newsletter_sesion WHERE token_hash = @hash', { hash: v(64, s.tokenHash) });
    for (const s of despues.filter((d) => !antes.some((a) => a.tokenHash === d.tokenHash)))
      await consulta(t, `INSERT INTO dbo.newsletter_sesion (token_hash, usuario_id, expira_en)
        SELECT @hash, id, @expira FROM dbo.newsletter_usuario WHERE correo = @correo`, { hash: v(64, s.tokenHash), expira: momento(s.expires), correo: n(200, s.email) });
  });
}

export async function agregarVoto(voto: Voto) {
  await consulta(await pool(), `INSERT INTO dbo.newsletter_voto (edicion_id, seccion_clave, valor, idioma, creado_en)
    SELECT id, @seccion, @valor, @idioma, @en FROM dbo.newsletter_edicion
    WHERE numero = @numero AND (SELECT COUNT(*) FROM dbo.newsletter_voto v WHERE v.edicion_id = newsletter_edicion.id) < ${MAXIMO_VOTOS}`, {
    numero: entero(voto.edition), seccion: v(40, voto.section), valor: [sql.TinyInt, voto.value], idioma: v(2, voto.lang), en: momento(voto.at),
  });
}
