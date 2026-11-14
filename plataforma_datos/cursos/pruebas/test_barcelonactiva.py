"""Pruebas de barcelonactiva.py: la lectura del catálogo y del Cibernàrium, el enlace por código y el contraste."""

import io
import json
import locale
import tempfile
import unittest
from contextlib import ExitStack, redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

import plataforma_datos.cursos.fuentes.barcelonactiva.lector as barcelonactiva
from plataforma_datos.comun.nucleo import FormatoInesperado
from plataforma_datos.orquestacion import admision

UUID_1 = "9e4269d5-e10e-4f49-ac99-65c833f933a2"
UUID_2 = "a8d05b64-f60b-4dd9-91c2-e2e63d82f2f5"


def nodo(uuid: str, texto: str) -> str:
    """Un enlace del árbol del catálogo, como lo pinta la página.

    Args:
        uuid: Identificador de la ficha.
        texto: Lo que se lee en el enlace: código, guion y denominació.

    Returns:
        El HTML del enlace.
    """
    return f'<a href="?idFicha={uuid}" class="tree-node-label"><strong>{texto}</strong></a>'


class PruebaCatalogo(unittest.TestCase):
    """Fichas del árbol, un código con varias fichas y el contraste de nombres."""

    def test_fichas_del_catalogo(self) -> None:
        """Lee código, identificador y nombre; las entidades HTML se deshacen y lo que no es ficha no cuenta."""
        pagina = nodo(UUID_1, "1112.1 - Governador/a de banc central") + nodo(UUID_2, "2512.1.3 - Analista d&#39;IA")
        fichas = barcelonactiva.fichas_del_catalogo(pagina)
        self.assertEqual([ficha["codigo"] for ficha in fichas], ["1112.1", "2512.1.3"])
        self.assertEqual(fichas[1], {"codigo": "2512.1.3", "id": UUID_2, "nombre": "Analista d'IA"})

    def test_lo_que_no_es_ficha_no_cuenta(self) -> None:
        """Cada guarda por separado: un identificador que no es UUID, y un enlace sin código delante del texto."""
        sin_uuid = nodo("x", "1112.1 - Governador/a")
        sin_codigo = nodo(UUID_1, "Grup 1")
        self.assertEqual(barcelonactiva.fichas_del_catalogo(sin_uuid), [])
        self.assertEqual(barcelonactiva.fichas_del_catalogo(sin_codigo), [])

    def test_un_codigo_con_varias_fichas_no_se_enlaza(self) -> None:
        """Solo el código exacto con una sola ficha tiene enlace: el ambiguo se cuenta y se queda sin él."""
        fichas = [
            {"codigo": "1112.1", "id": UUID_1, "nombre": "A"},
            {"codigo": "1112.2", "id": UUID_1, "nombre": "B"},
            {"codigo": "1112.2", "id": UUID_2, "nombre": "C"},
        ]
        self.assertEqual(barcelonactiva.enlaces(fichas), ({"1112.1": UUID_1}, ["1112.2"]))

    def test_coinciden(self) -> None:
        """La forma base sin «/a» o una de las formas de Faro bastan; una palabra distinta, no."""
        self.assertTrue(barcelonactiva.coinciden("Soldador/a", "soldador/soldadora"))
        self.assertTrue(barcelonactiva.coinciden("Cònsol/a", "cònsol"))
        self.assertTrue(barcelonactiva.coinciden("Tècnic/a d’IA", "tècnic d'IA/tècnica d'IA"))
        self.assertFalse(barcelonactiva.coinciden("Director/a general", "primer executiu/primera executiva"))
        self.assertFalse(barcelonactiva.coinciden("Governador/a de banc central", "governador del Banc Central"))

    def test_contraste(self) -> None:
        """Lista los códigos distintos con los dos nombres, el de Faro y el de Barcelona Activa."""
        fichas = [
            {"codigo": "1", "id": UUID_1, "nombre": "Soldador/a"},
            {"codigo": "2", "id": UUID_2, "nombre": "Director/a general"},
        ]
        revision = barcelonactiva.contraste(fichas, {"1": "soldador/soldadora", "2": "primer executiu"})
        self.assertEqual((revision["comparados"], revision["coinciden"]), (2, 1))
        self.assertEqual(
            revision["distintos"],
            [{"codigo": "2", "faro": "primer executiu", "barcelona_activa": "Director/a general"}],
        )

    def test_contraste_compara_solo_los_codigos_que_faro_nombra(self) -> None:
        """Una ficha cuyo código Faro no nombra no entra ni en los comparados ni en los distintos."""
        fichas = [
            {"codigo": "1", "id": UUID_1, "nombre": "Soldador/a"},
            {"codigo": "9", "id": UUID_2, "nombre": "Sin equivalente"},
        ]
        revision = barcelonactiva.contraste(fichas, {"1": "soldador/soldadora"})
        self.assertEqual((revision["comparados"], revision["coinciden"], revision["distintos"]), (1, 1, []))


class PruebaCibernarium(unittest.TestCase):
    """Las formaciones: fechas, modalidad y lo que no se guarda."""

    @staticmethod
    def fila() -> dict[str, str]:
        """Una actividad como la publica el Cibernàrium, nueva en cada llamada.

        Returns:
            La actividad, con los campos que se guardan y los que no.
        """
        return {
            "activityId": "1596468",
            "title": "Creativitat  amb Notion",
            "beginDateTime": "Thu Oct 08 10:00:00 CEST 2026",
            "endDateTime": "Thu Nov 05 12:00:00 CET 2026",
            "formationType": "PRESENCIAL",
            "description": "No se guarda.",
            "registrationDesc": "Places disponibles: 11.",
        }

    def test_actividad(self) -> None:
        """Solo título, días, modalidad e identificador: ni descripción ni plazas."""
        self.assertEqual(
            barcelonactiva.actividad(self.fila()),
            {
                "id": "1596468",
                "titulo": "Creativitat amb Notion",
                "inicio": "2026-10-08",
                "fin": "2026-11-05",
                "modalidad": "presencial",
            },
        )

    def test_modalidad_o_fecha_inesperadas(self) -> None:
        """Una modalidad que no se conoce detiene la lectura."""
        with self.assertRaises(FormatoInesperado):
            barcelonactiva.actividad({**self.fila(), "formationType": "HIBRIDA"})

    def test_fecha_con_otra_forma(self) -> None:
        """Una fecha que no tiene las seis partes del Cibernàrium detiene la lectura."""
        with self.assertRaises(FormatoInesperado):
            barcelonactiva.fecha("2026-10-08")


class PruebaEntradasDefectuosas(unittest.TestCase):
    """El borde JSON y la orden pública rechazan entradas defectuosas sin producir preparados parciales."""

    def setUp(self) -> None:
        """Originales sintéticos y salidas aisladas, sin datos operativos."""
        self.contextos = ExitStack()
        self.addCleanup(self.contextos.close)
        self.carpeta = Path(self.contextos.enter_context(tempfile.TemporaryDirectory()))
        self.contextos.enter_context(
            patch.object(barcelonactiva, "original", side_effect=lambda _, nombre: self.carpeta / nombre)
        )
        for constante, archivo in (("FICHAS", "fichas.jsonl"), ("ACTIVIDADES", "actividades.jsonl")):
            self.contextos.enter_context(patch.object(barcelonactiva, constante, self.carpeta / archivo))
        (self.carpeta / barcelonactiva.CATALOGO).write_text(nodo(UUID_1, "1112.1 - Governador/a"), encoding="utf-8")
        for nombre in barcelonactiva.ARCHIVOS_CIBERNARIUM:
            (self.carpeta / nombre).write_text(json.dumps({"activities": [PruebaCibernarium.fila()]}), encoding="utf-8")

    def test_identificador_solo_admite_digitos_ascii(self) -> None:
        """El consumidor concatena el identificador: no pueden llegar parámetros, rutas ni números no enteros."""
        for identificador in ("1&otro=2", "../1", "", "١٢", True, 1.5, None):
            with self.subTest(identificador=identificador), self.assertRaisesRegex(FormatoInesperado, "activityId"):
                barcelonactiva.actividad({**PruebaCibernarium.fila(), "activityId": identificador})

    def test_campos_ausentes_o_de_otro_tipo_tienen_motivo(self) -> None:
        """Cada campo consumido se comprueba antes de indexarlo, convertirlo o tratarlo como texto."""
        for campo in ("activityId", "title", "beginDateTime", "endDateTime", "formationType"):
            for caso in ("ausente", "tipo"):
                fila = PruebaCibernarium.fila()
                if caso == "ausente":
                    del fila[campo]
                else:
                    fila[campo] = []
                with self.subTest(campo=campo, caso=caso), self.assertRaises(FormatoInesperado):
                    barcelonactiva.actividad(fila)
        with self.assertRaises(FormatoInesperado):
            barcelonactiva.actividad([])

    def test_fecha_imposible_tiene_motivo(self) -> None:
        """Un día inexistente se expresa como error de fuente, sin ValueError fuera de la interfaz."""
        with self.assertRaisesRegex(FormatoInesperado, "fecha.*Cibernàrium"):
            barcelonactiva.fecha("Thu Feb 30 10:00:00 CET 2026")

    def test_fecha_no_ignora_hora_ni_zona_defectuosas(self) -> None:
        """La forma de fecha de la captura no admite partes arbitrarias que el lector descartaría."""
        for valor in ("Thu Oct 08 99:00:00 CEST 2026", "Thu Oct 08 10:00:00 XXX 2026"):
            with self.subTest(valor=valor), self.assertRaises(FormatoInesperado):
                barcelonactiva.fecha(valor)

    def test_fechas_independientes_del_idioma_y_sin_conversion_de_dia(self) -> None:
        """Los meses ingleses y CET/CEST conservan la fecha civil con configuración C explícita."""
        anterior = locale.setlocale(locale.LC_TIME)
        self.addCleanup(locale.setlocale, locale.LC_TIME, anterior)
        locale.setlocale(locale.LC_TIME, "C")
        for valor, esperado in (
            ("Tue Dec 01 00:00:00 CET 2026", "2026-12-01"),
            ("Sun Mar 29 23:59:00 CEST 2026", "2026-03-29"),
        ):
            with self.subTest(valor=valor):
                self.assertEqual(barcelonactiva.fecha(valor), esperado)

    def test_orden_informa_del_archivo_y_no_deja_preparados_parciales(self) -> None:
        """Una fila defectuosa acaba con salida 1 y nombre de archivo, sin traza ni publicación parcial."""
        nombre = barcelonactiva.ARCHIVOS_CIBERNARIUM[-1]
        fila = {**PruebaCibernarium.fila(), "activityId": "1&otro=2"}
        (self.carpeta / nombre).write_text(json.dumps({"activities": [fila]}), encoding="utf-8")
        salida = io.StringIO()
        with redirect_stderr(salida), redirect_stdout(io.StringIO()):
            self.assertEqual(barcelonactiva.main(["preparar"]), 1)
        self.assertIn(nombre, salida.getvalue())
        self.assertIn("actividad 1", salida.getvalue())
        self.assertIn("activityId", salida.getvalue())
        self.assertNotIn("Traceback", salida.getvalue())
        self.assertFalse(barcelonactiva.FICHAS.exists())
        self.assertFalse(barcelonactiva.ACTIVIDADES.exists())

    def test_orden_rechaza_la_forma_del_contenedor_json(self) -> None:
        """El objeto y su lista activities se exigen antes de recorrer las filas."""
        nombre = barcelonactiva.ARCHIVOS_CIBERNARIUM[0]
        for contenido in ([], {}, {"activities": {}}, {"activities": None}):
            (self.carpeta / nombre).write_text(json.dumps(contenido), encoding="utf-8")
            salida = io.StringIO()
            with self.subTest(contenido=contenido), redirect_stderr(salida), redirect_stdout(io.StringIO()):
                self.assertEqual(barcelonactiva.main(["preparar"]), 1)
                self.assertIn(nombre, salida.getvalue())
                self.assertFalse(barcelonactiva.FICHAS.exists())


class PruebaEdicionesRevisadas(unittest.TestCase):
    """Metadatos incorporados: unión exacta, duración completa y preparación/validación sin HTML externo."""

    def setUp(self) -> None:
        """Cada prueba escribe exclusivamente en su directorio temporal."""
        self.contextos = ExitStack()
        self.addCleanup(self.contextos.close)
        self.carpeta = Path(self.contextos.enter_context(tempfile.TemporaryDirectory()))
        raiz = Path(__file__).resolve().parents[3]
        self.actividades = [
            {k: a[k] for k in barcelonactiva.CAMPOS_ORIGINALES}
            for a in json.loads((raiz / "datos/barcelonactiva.json").read_text())["cibernarium"]
        ]
        self.revision = json.loads(barcelonactiva.REVISION_EDICIONES.read_text())
        self.ruta = self.carpeta / "revision.json"
        self.guardar_revision()

    def guardar_revision(self) -> None:
        """Una revisión de prueba no reemplaza el archivo incorporado."""
        self.ruta.write_text(json.dumps(self.revision, ensure_ascii=False), encoding="utf-8")

    def test_duracion_en_horas_minutos_y_decimales(self) -> None:
        """Las unidades publicadas, incluidas las fracciones, nunca se truncan a horas enteras."""
        for literal, horas in (
            ("1h30min", 1.5),
            ("2h30min", 2.5),
            ("90min", 1.5),
            ("2,5 hores", 2.5),
            ("2.5h", 2.5),
            ("1 sessió (1h 30min)", 1.5),
        ):
            with self.subTest(literal=literal):
                self.assertEqual(barcelonactiva.horas_publicadas(literal), horas)
        for literal in ("sin duración", "-1h", "2h y 3h", "0min"):
            with self.subTest(literal=literal), self.assertRaises(FormatoInesperado):
                barcelonactiva.horas_publicadas(literal)

    def test_las_45_revisiones_conservan_original_y_sha_con_una_pendiente(self) -> None:
        """44 ediciones vinculadas y una pendiente; el conjunto original se conserva íntegro."""
        antes = json.dumps(self.actividades, ensure_ascii=False)
        nuevas = barcelonactiva.con_ediciones_revisadas(self.actividades, self.ruta)
        revisadas = [a for a in nuevas if "edicion" in a]
        self.assertEqual(len(revisadas), 45)
        self.assertEqual(sum(a["edicion"]["vinculacion"] != "pendiente" for a in revisadas), 44)
        self.assertEqual(json.dumps(self.actividades, ensure_ascii=False), antes)
        for a in revisadas:
            self.assertEqual(len(a["edicion"]["evidencia"]["revisionSha256"]), 64)
        actual = next(a for a in revisadas if a["id"] == "1607444")
        self.assertEqual(
            (actual["inicio"], actual["edicion"]["sesiones"][0]["fecha"], actual["edicion"]["horas"]),
            ("2026-10-29", "2026-11-10", 1.5),
        )

    def test_union_obsoleta_no_se_admite(self) -> None:
        """Una fecha/título del original distintos no admiten una revisión anterior por proximidad de nombre."""
        self.revision["entradas"][0]["original"]["inicio"] = "2026-01-02"
        self.guardar_revision()
        with self.assertRaisesRegex(FormatoInesperado, "obsoleta"):
            barcelonactiva.con_ediciones_revisadas(self.actividades, self.ruta)

    def test_campos_ajenos_a_metadatos_se_rechazan(self) -> None:
        """No se exportan textos de fichas aunque alguien los añada a una revisión."""
        for posicion in (
            self.revision,
            self.revision["entradas"][0],
            self.revision["entradas"][0]["edicion"],
            self.revision["entradas"][0]["edicion"]["evidencia"],
        ):
            posicion["temario"] = "Texto que no puede entrar."
            self.guardar_revision()
            with self.assertRaisesRegex(FormatoInesperado, "campos no permitidos"):
                barcelonactiva.con_ediciones_revisadas(self.actividades, self.ruta)
            del posicion["temario"]

    def test_pendiente_no_puede_heredar_fechas_de_otra_edicion(self) -> None:
        """La falta de vinculación no se convierte en evidencia de otra edición."""
        pendiente = next(f for f in self.revision["entradas"] if f["original"]["id"] == "1587950")
        pendiente["edicion"]["plazas"] = "sin-plazas"
        self.guardar_revision()
        with self.assertRaisesRegex(FormatoInesperado, "pendiente no puede heredar"):
            barcelonactiva.con_ediciones_revisadas(self.actividades, self.ruta)

    def _originales_minimos(self, carpeta: Path) -> None:
        """Índice de metadatos del repo y catálogo sintético; ninguna ficha/HTML protegido es una dependencia."""
        import hashlib

        carpeta.mkdir()
        (carpeta / barcelonactiva.CATALOGO).write_text(nodo(UUID_1, "1112.1 - Cargo"), encoding="utf-8")
        meses = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
        filas = []
        for a in self.actividades:

            def fecha_publicada(iso: str) -> str:
                anio, mes, dia = map(int, iso.split("-"))
                return f"Mon {meses[mes - 1]} {dia:02} 10:00:00 CET {anio}"

            filas.append(
                {
                    "activityId": a["id"],
                    "title": a["titulo"],
                    "beginDateTime": fecha_publicada(a["inicio"]),
                    "endDateTime": fecha_publicada(a["fin"]),
                    "formationType": "ONLINE" if a["modalidad"] == "en-linea" else "PRESENCIAL",
                }
            )
        for i, nombre in enumerate(barcelonactiva.ARCHIVOS_CIBERNARIUM):
            (carpeta / nombre).write_text(
                json.dumps({"activities": filas[i :: len(barcelonactiva.ARCHIVOS_CIBERNARIUM)]}, ensure_ascii=False),
                encoding="utf-8",
            )
        archivos = [
            {"archivo": p.name, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p in carpeta.iterdir()
        ]
        (carpeta / "procedencia.json").write_text(json.dumps({"archivos": archivos}), encoding="utf-8")

    def _aislar_cadena(self) -> Path:
        """Redirige toda la E/S de la fuente a los temporales de la prueba.

        Returns:
            La carpeta validada de esta prueba.
        """
        from types import SimpleNamespace

        from plataforma_datos.comun import entrada_salida

        original, preparado, validado = (self.carpeta / c for c in ("original", "preparado", "validado"))
        self._originales_minimos(original)
        rutas = SimpleNamespace(
            original=original, preparado=preparado, validado=validado, validacion=validado / "validacion.json"
        )
        self.contextos.enter_context(patch.object(entrada_salida, "carpetas", return_value=rutas))
        self.contextos.enter_context(patch.object(admision, "carpetas", return_value=rutas))
        for clave, valor in {
            "ORIGINAL": original,
            "PROCEDENCIA": original / "procedencia.json",
            "FICHAS": preparado / "fichas.jsonl",
            "ACTIVIDADES": preparado / "cibernarium.jsonl",
            "REVISION": self.carpeta / "nombres.json",
            "REVISION_EDICIONES": self.ruta,
            "FICHAS_PUBLICADAS": 1,
        }.items():
            self.contextos.enter_context(patch.object(barcelonactiva, clave, valor))
        self.contextos.enter_context(patch.object(barcelonactiva, "nombres_de_faro", return_value={"1112.1": "Cargo"}))
        return validado

    def test_preparar_rechaza_union_obsoleta_antes_de_publicar(self) -> None:
        """Una revisión obsoleta no produce preparados, aunque los originales sean válidos."""
        self._aislar_cadena()
        self.revision["entradas"][0]["original"]["inicio"] = "2026-01-02"
        self.guardar_revision()
        with redirect_stdout(io.StringIO()), self.assertRaisesRegex(FormatoInesperado, "obsoleta"):
            barcelonactiva.preparar()
        self.assertFalse(barcelonactiva.ACTIVIDADES.exists())

    def test_preparar_rechaza_contenido_no_permitido_antes_de_publicar(self) -> None:
        """El borde de preparar rechaza contenido ajeno a los metadatos permitidos."""
        self._aislar_cadena()
        self.revision["entradas"][0]["edicion"]["temario"] = "No debe exportarse."
        self.guardar_revision()
        with redirect_stdout(io.StringIO()), self.assertRaisesRegex(FormatoInesperado, "campos no permitidos"):
            barcelonactiva.preparar()
        self.assertFalse(barcelonactiva.ACTIVIDADES.exists())

    def test_preparar_validar_offline_sin_var_compartido(self) -> None:
        """La cadena real prepara, valida y exporta dos veces iguales desde entradas locales aisladas."""
        from plataforma_datos.orquestacion.exportacion.validados import paquete_validado

        validado = self._aislar_cadena()
        anteriores = None
        for _ in range(2):
            with redirect_stdout(io.StringIO()):
                barcelonactiva.preparar()
                barcelonactiva.validar()
            contenido = (validado / "barcelonactiva.json").read_bytes()
            if anteriores is not None:
                self.assertEqual(contenido, anteriores)
            anteriores = contenido
            paquete = paquete_validado("barcelonactiva")
            self.assertEqual(sum("edicion" in a for a in paquete.datos["cibernarium"]), 45)
        self.revision["entradas"][0]["edicion"]["idioma"] = "fr"
        self.guardar_revision()
        with redirect_stdout(io.StringIO()), self.assertRaisesRegex(FormatoInesperado, "preparados distintos"):
            barcelonactiva.validar()


if __name__ == "__main__":
    unittest.main()
