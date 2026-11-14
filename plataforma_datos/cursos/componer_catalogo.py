"""Compone Cursos dentro de la candidata común; nunca descarga o sirve tráfico.

La única SQLite operativa vive en var/actualizacion/validados/catalogo-cursos.
Su promoción a una instalación pertenece a actualizar.py junto con datos/web;
este comando prepara solamente los bytes de esa candidata. Bootstrap no es consulta.
"""

import hashlib
import json
import shutil
import sqlite3
import tempfile
from contextlib import closing
from datetime import UTC, datetime, timedelta
from pathlib import Path

from plataforma_datos.comun.entrada_salida import guardar_json
from plataforma_datos.comun.nucleo import DATOS_RELATIVOS, RAIZ
from plataforma_datos.cursos import admision_catalogo as admision
from plataforma_datos.cursos import almacen_catalogo as almacen
from plataforma_datos.cursos import entrega_catalogo as entrega
from plataforma_datos.cursos import operacion_fuente, publicar_catalogo, registro_vigencia
from plataforma_datos.cursos.fuentes.barcelonactiva import actualizacion as cibernarium
from plataforma_datos.cursos.fuentes.cibervoluntarios import actualizacion as ciber
from plataforma_datos.cursos.fuentes.claude_academy import actualizacion as academy
from plataforma_datos.cursos.fuentes.fundae import actualizacion as fundae
from plataforma_datos.cursos.fuentes.hp_life import actualizacion as hp
from plataforma_datos.cursos.fuentes.hp_life.recepciones import fecha_utc
from plataforma_datos.orquestacion import sustitucion
from plataforma_datos.orquestacion.ordenes import con_motivo


def _sha(ruta: Path) -> str:
    with ruta.open("rb") as archivo:
        return hashlib.file_digest(archivo, "sha256").hexdigest()


def _control(solicitud: admision.SolicitudAdmision) -> dict:
    ref = solicitud.procedencia["control-catalogo"]
    return json.loads(hp.leer_verificado(ref, admision.indices_evidencias.MAX_INDICE))


def _corte(base: Path, defecto: str) -> str:
    with closing(sqlite3.connect(base.as_uri() + "?mode=ro&immutable=1", uri=True)) as conexion:
        mayor = conexion.execute("SELECT max(corte_us) FROM evaluaciones_vigencia").fetchone()[0]
    if mayor is None:
        return defecto
    return (datetime(1970, 1, 1, tzinfo=UTC) + timedelta(microseconds=mayor)).isoformat().replace("+00:00", "Z")


def _heredar_procedencias(anterior: dict, nuevo: dict) -> None:
    """Retiene las dependencias ajenas cuyo SHA sigue conservado en la nueva casa."""
    por_sha = {p["sha256"]: p["archivo"] for p in nuevo["archivos_conservados"]}
    for nombre, ref in anterior["procedencia"].items():
        if nombre in nuevo["procedencia"]:
            continue
        relativa = por_sha.get(ref["sha256"])
        entrega.exigir(relativa is not None, "Procedencia anterior sin archivo conservado: " + nombre)
        nuevo["procedencia"][nombre] = {"archivo": relativa, "sha256": ref["sha256"]}


def _aplicar_hp(raiz: Path, base: Path, trabajo: Path, salida: Path, corte: str) -> Path:
    conjunto = operacion_fuente.leer_validado("hp_life", raiz)
    if conjunto is None:
        return base
    control = _control(almacen.solicitud(base))
    # La misma recepción requiere recalcular si cambia su método, contrato o evaluador;
    # la fecha de consulta sigue en el recibo y nunca se sustituye por este corte.
    firma = {
        "recepciones": conjunto,
        "evaluador": registro_vigencia.firma_evaluador()["sha256"],
        "codigo_hp": {n: _sha(hp.RAIZ / "plataforma_datos" / n) for n in hp.ARCHIVOS_CODIGO},
        "contrato": _sha(hp.lotes.RUTA_CONTRATO),
        "politica": _sha(Path(hp.__file__).with_name("politica_vigencia_v2.json")),
    }
    huella = hashlib.sha256(operacion_fuente.json_bytes(firma)).hexdigest()
    if control["aplicados_por_fuente"].get("hp_life") == huella:
        return base
    original, _, _ = operacion_fuente.rutas_de_la_fuente("hp_life", raiz)

    def referencia(ref: dict) -> admision.ReferenciaArchivo:
        return admision.ReferenciaArchivo(ruta=almacen.ruta_relativa(original, ref["archivo"]), sha256=ref["sha256"])

    # Las pendientes son consultas admitidas cuyo catálogo no llegó a instalarse; entran con su fecha.
    filas = [*conjunto.get("pendientes", []), *conjunto["recepciones"]]
    recepciones = tuple(
        hp.RecepcionEnDisco(id=fila["id"], cuerpo=referencia(fila["cuerpo"]), recibo=referencia(fila["recibo"]))
        for fila in filas
        if fila["cuerpo"] is not None
    )
    # Un intento sin respuesta llega al registro como fallo de su unidad; no aporta contenido.
    fallos = tuple(
        hp.IntentoFallidoEnDisco(id=fila["id"], intento=referencia(fila["intento"]))
        for fila in filas
        if fila["cuerpo"] is None
    )
    entrada = almacen.solicitud(base)
    solicitud = hp.SolicitudHpLife(
        admision=entrada,
        sha256_admision=_sha(entrada.validacion_destino),
        recepciones=recepciones,
        fallos=fallos,
        raiz_evidencias=base / "evidencias",
        area=trabajo / "hp-life",
        corte_utc=corte,
    )
    hp.preparar(solicitud)
    actualizada = hp.solicitud_admision(solicitud.area)
    nuevo = almacen.conservar(
        almacen.EntradaCatalogo(admision=actualizada, sha256_admision=_sha(actualizada.validacion_destino)),
        destino=salida,
    )
    _heredar_procedencias(control, nuevo)
    nuevo["aplicados_por_fuente"] = {**control["aplicados_por_fuente"], "hp_life": huella}
    guardar_json(salida / almacen.CONTROL, nuevo)
    admision.admitir_snapshot(almacen.solicitud(salida))
    return salida


def _aplicar_academy(raiz: Path, base: Path, salida: Path, corte: str, conjunto: dict | None = None) -> Path:
    conjunto = operacion_fuente.leer_validado("claude_academy", raiz) if conjunto is None else conjunto
    if conjunto is None:
        return base
    entrada = almacen.solicitud(base)
    control = _control(entrada)
    if control["aplicados_por_fuente"].get("claude_academy") == academy.firma(conjunto):
        return base
    original, _, _ = operacion_fuente.rutas_de_la_fuente("claude_academy", raiz)
    academy.aplicar(
        almacen.EntradaCatalogo(admision=entrada, sha256_admision=_sha(entrada.validacion_destino)),
        conjunto=conjunto,
        original=original,
        destino=salida,
        corte=corte,
    )
    return salida


def _aplicar_ciber(raiz: Path, base: Path, salida: Path, corte: str, conjunto: dict | None = None) -> Path:
    conjunto = operacion_fuente.leer_validado("cibervoluntarios", raiz) if conjunto is None else conjunto
    if conjunto is None:
        return base
    entrada = almacen.solicitud(base)
    control = _control(entrada)
    if control["aplicados_por_fuente"].get("cibervoluntarios") == ciber.firma(conjunto):
        return base
    original, _, _ = operacion_fuente.rutas_de_la_fuente("cibervoluntarios", raiz)
    ciber.aplicar(
        almacen.EntradaCatalogo(admision=entrada, sha256_admision=_sha(entrada.validacion_destino)),
        conjunto=conjunto,
        original=original,
        destino=salida,
        corte=corte,
    )
    return salida


def _aplicar_fundae(raiz: Path, base: Path, salida: Path, corte: str, conjunto: dict | None = None) -> Path:
    conjunto = operacion_fuente.leer_validado("fundae", raiz) if conjunto is None else conjunto
    if conjunto is None:
        return base
    entrada = almacen.solicitud(base)
    if _control(entrada)["aplicados_por_fuente"].get("fundae") == fundae.firma(conjunto):
        return base
    original, _, _ = operacion_fuente.rutas_de_la_fuente("fundae", raiz)
    fundae.aplicar(
        almacen.EntradaCatalogo(admision=entrada, sha256_admision=_sha(entrada.validacion_destino)),
        conjunto=conjunto,
        original=original,
        destino=salida,
        corte=corte,
    )
    return salida


def _aplicar_cibernarium(raiz: Path, base: Path, salida: Path, corte: str, conjunto: dict | None = None) -> Path:
    conjunto = operacion_fuente.leer_validado("barcelonactiva", raiz) if conjunto is None else conjunto
    if conjunto is None:
        return base
    entrada = almacen.solicitud(base)
    if _control(entrada)["aplicados_por_fuente"].get("barcelonactiva") == cibernarium.firma(conjunto):
        return base
    original, _, _ = operacion_fuente.rutas_de_la_fuente("barcelonactiva", raiz)
    cibernarium.aplicar(
        almacen.EntradaCatalogo(admision=entrada, sha256_admision=_sha(entrada.validacion_destino)),
        conjunto=conjunto,
        original=original,
        destino=salida,
        corte=corte,
    )
    return salida


def componer(*, raiz: Path = RAIZ, corte_utc: str | None = None) -> dict:
    """Prepara admisión, instantánea y publicación únicamente dentro de la candidata.

    Sin recepción nueva conserva el corte registrado y los bytes de la instantánea;
    proyectar o copiar no renueva la comprobación de una fuente. El consumidor
    solo retira una oferta al alcanzar su límite publicado.

    Returns:
        Referencia pública y estado de los productores, sin afirmar activación real.

    Raises:
        sustitucion.RecuperacionIncompleta: Si debe conservarse la candidata para recuperación.
    """
    base = raiz / almacen.RUTA
    if not base.exists():
        return {"estado": "sin_inicializacion", "publicacion_confirmada": None}
    corte = corte_utc or datetime.now(UTC).isoformat().replace("+00:00", "Z")
    fecha_utc(corte)
    entrada = almacen.solicitud(base)
    admision.exigir_snapshot_admitido(entrada, sha256_validacion=_sha(entrada.validacion_destino))
    temporales = raiz / DATOS_RELATIVOS / "preparados"
    temporales.mkdir(parents=True, exist_ok=True)
    local = Path(tempfile.mkdtemp(dir=temporales, prefix=".componer-cursos-"))
    externo = Path(tempfile.mkdtemp(prefix="componer-cursos-", dir=Path(tempfile.gettempdir()).resolve(strict=True)))
    conservar = False
    try:
        nueva = _aplicar_hp(raiz, base, externo, local / "hp" / almacen.RUTA, corte)
        for fuente, nombre, aplicar in (
            ("cibervoluntarios", "ciber", _aplicar_ciber),
            ("claude_academy", "academy", _aplicar_academy),
            ("fundae", "fundae", _aplicar_fundae),
            ("barcelonactiva", "cibernarium", _aplicar_cibernarium),
        ):
            # Los ciclos admitidos sin catálogo instalado van antes, cada uno con su corte y sus auxiliares.
            for numero, (propio, pendiente) in enumerate(operacion_fuente.leer_pendientes(fuente, raiz)):
                destino = local / f"{nombre}-pendiente-{numero}" / almacen.RUTA
                nueva = aplicar(raiz, nueva, destino, propio, pendiente)
            nueva = aplicar(raiz, nueva, local / nombre / almacen.RUTA, corte)
        if nueva != base:
            final = local / "raiz" / almacen.RUTA
            final.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(nueva, final)
            nueva = final
        admision_final = almacen.solicitud(nueva)
        proyeccion = entrega.SolicitudEntrega(
            admision=admision_final,
            sha256_admision=_sha(admision_final.validacion_destino),
            area=externo / "proyeccion",
            corte_utc=_corte(admision_final.snapshot.ruta, corte),
        )
        entrega.preparar(proyeccion)
        entrega.validar(proyeccion)
        referencia = publicar_catalogo.publicar(proyeccion, web=raiz / "web")
        if nueva != base:
            # Es una candidata sin tráfico; la entrega común promueve SQLite y web juntas después del gate.
            sustitucion.sustituir(raiz, local / "raiz", (almacen.RUTA.as_posix(),), diario=local / "diario.json")
        return {
            "estado": "candidata_preparada",
            "referencia": referencia,
            "snapshot_sha256": _sha(base / "catalogo.sqlite3"),
            "publicacion_confirmada": None,
        }
    except sustitucion.RecuperacionIncompleta:
        conservar = True
        print(f"Recuperación de candidata pendiente. Conservar {local} y {externo}")
        raise
    finally:
        if not conservar:
            shutil.rmtree(local)
            shutil.rmtree(externo)


def main() -> int:
    """Entrada fijada por el ciclo común, sobre su propia copia de trabajo.

    Returns:
        Código con motivo legible; no instala ni activa una generación.
    """

    def ejecutar() -> None:
        print(json.dumps(componer(), ensure_ascii=False))

    return con_motivo(ejecutar)


if __name__ == "__main__":
    raise SystemExit(main())
