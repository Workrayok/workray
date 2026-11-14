"""El catálogo detecta una edición distinta antes de tocar los originales del método admitido."""

import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

import plataforma_datos.ia_y_trabajo.fuentes.tich.lector as tich
from plataforma_datos.comun import red
from plataforma_datos.comun.entrada_salida import sha256_bytes
from plataforma_datos.comun.nucleo import Descarga, FormatoInesperado
from plataforma_datos.comun.observacion_remota import VARIABLE_RECEPCION, contexto_descarga, observar
from plataforma_datos.ia_y_trabajo.fuentes.tich.ediciones import edicion_del_catalogo


def catalogo(resultados: int = 2025, microdatos: int = 2025) -> str:
    """Catálogo mínimo con el rótulo y las opciones reales de INEbase.

    Returns:
        HTML sintético sin depender de la web ni de las rutas operativas.
    """
    return (
        f'<p><strong>Resultados año {resultados}</strong></p><select id="ir_1254736063703">'
        f'<option value="/ftp/microdatos/tich/datos_{microdatos}.zip">{microdatos}</option>'
        '<option value="/ftp/microdatos/tich/datos_2023.zip">2023</option></select>'
    )


class PruebaCatalogoTich(unittest.TestCase):
    """Resultados y disponibilidad de microdatos se leen como dos hechos distintos."""

    def test_lee_ultimo_zip_sin_confundir_otras_fechas(self) -> None:
        """Solo los resultados y las opciones de microdatos determinan los años descubiertos."""
        pagina = catalogo() + '<p>Actualizado 2027</p><option value="/otro.zip">2029</option>'
        self.assertEqual(
            edicion_del_catalogo(pagina),
            {
                "anio_resultados": 2025,
                "anio_microdatos": 2025,
                "url_microdatos": "https://www.ine.es/ftp/microdatos/tich/datos_2025.zip",
            },
        )

    def test_no_infiere_microdatos_del_anio_de_resultados(self) -> None:
        """Una publicación puede preceder a la disponibilidad de sus microdatos."""
        edicion = edicion_del_catalogo(catalogo(2026, 2025))
        self.assertEqual((edicion["anio_resultados"], edicion["anio_microdatos"]), (2026, 2025))

    def test_sucesora_con_ruta_desconocida_y_parrafo_anidado_no_se_ocultan(self) -> None:
        """Una ruta nueva o un párrafo abierto no permiten acreditar la edición anterior."""
        for pagina in (
            catalogo().replace(
                "</select>", '<option value="/ftp/microdatos/tich2026/datos_2026.zip">2026</option></select>'
            ),
            catalogo() + "<p>Resultados año 2026<p>Otro</p>",
            catalogo().replace('id="ir_1254736063703"', 'id="otro"'),
            catalogo() + catalogo().split("</p>", 1)[1],
        ):
            with self.subTest(pagina=pagina), self.assertRaises(FormatoInesperado):
                edicion_del_catalogo(pagina)

    def test_rechaza_catalogos_ambiguos_incompletos_o_direcciones_ajenas(self) -> None:
        """Los errores de identidad o de estructura fallan sin fabricar una dirección alternativa."""
        base = catalogo()
        for pagina in (
            "<p>Sin catálogo</p>",
            base.replace("Resultados año 2025", "Resultados desconocidos"),
            base + "<p>Resultados año 2026</p>",
            base.replace(
                "/ftp/microdatos/tich/datos_2025.zip", "https://otro.example/ftp/microdatos/tich/datos_2025.zip"
            ),
            base.replace("datos_2025.zip", "datos_2025.zip?version=otra"),
            base.replace(">2025</option>", ">2026</option>"),
            base.replace("</select>", '<option value="/ftp/microdatos/tich/datos_2025.zip">2025</option></select>'),
            base.rsplit("</option>", 1)[0],
            base + "<p>Resultados año 2026",
            base.removesuffix("</select>"),
        ):
            with self.subTest(pagina=pagina), self.assertRaises(FormatoInesperado):
                edicion_del_catalogo(pagina)


class PruebaDescubrimientoTich(unittest.TestCase):
    """Ninguna aceptación de bytes autoriza otra edición; los recibos vinculan los cinco recursos."""

    def test_otra_edicion_se_detiene_antes_de_descargar_o_escribir_originales(self) -> None:
        """El cambio de año exige revisión aunque se haya autorizado sustituir bytes."""
        for resultados, microdatos in ((2026, 2026), (2026, 2025), (2025, 2026), (2024, 2024)):
            for aceptar in (False, True):
                with self.subTest(resultados=resultados, microdatos=microdatos, aceptar=aceptar):
                    descarga = Descarga(catalogo(resultados, microdatos).encode(), tich.RESULTADOS, "text/html")
                    with (
                        mock.patch.object(red, "descargar_url", return_value=descarga) as consultar,
                        mock.patch.object(tich, "descargar_originales") as descargar,
                        mock.patch.object(red, "conservar_o_sustituir") as escribir,
                        mock.patch.object(tich, "guardar_json") as guardar,
                        mock.patch.object(tich.time, "sleep") as pausa,
                        self.assertRaisesRegex(FormatoInesperado, "contrato admitido es 2025.*cuestionario"),
                    ):
                        tich.descargar(aceptar)
                    consultar.assert_called_once_with(tich.RESULTADOS)
                    for operacion in (descargar, escribir, guardar, pausa):
                        operacion.assert_not_called()

    def test_catalogo_y_cuatro_originales_quedan_vinculados_a_sus_respuestas(self) -> None:
        """Las cinco respuestas tienen originales exactos y el mismo catálogo conserva su fecha histórica."""
        with tempfile.TemporaryDirectory() as temporal:
            raiz = Path(temporal)
            recibo = raiz / "recibo.json"
            configuracion = json.dumps({"ruta": str(recibo), "fuente": "tich", "intento": "ediciones93"})
            fecha_previa = "2026-01-01T00:00:00+00:00"
            (raiz / "procedencia.json").write_text(
                json.dumps(
                    {
                        "archivos": [],
                        "descubrimiento": [
                            {
                                "archivo": tich.CATALOGO,
                                "sha256": sha256_bytes(catalogo().encode()),
                                "descargado_utc": fecha_previa,
                            }
                        ],
                    }
                )
            )

            def descargar(url: str, *_: object) -> Descarga:
                datos = catalogo().encode() if url == tich.RESULTADOS else b"original sintetico"
                observar(url, "GET", None, url, datos)
                return Descarga(datos, url, "text/html" if url == tich.RESULTADOS else "text/plain")

            with (
                mock.patch.dict("os.environ", {VARIABLE_RECEPCION: configuracion}),
                mock.patch.object(tich, "ORIGINAL", raiz),
                mock.patch.object(tich, "PROCEDENCIA", raiz / "procedencia.json"),
                mock.patch.object(red, "descargar_url", side_effect=descargar),
                mock.patch.object(tich.time, "sleep") as pausa,
                redirect_stdout(io.StringIO()),
                contexto_descarga(),
            ):
                tich.descargar()
            pausa.assert_called_once_with(red.PAUSA_ENTRE_PETICIONES_S)
            procedencia = json.loads((raiz / "procedencia.json").read_text())
            self.assertEqual(procedencia["edicion"], edicion_del_catalogo(catalogo()))
            self.assertEqual([v["archivo"] for v in procedencia["archivos"]], [v["archivo"] for v in tich.ARCHIVOS])
            descubrimiento = procedencia["descubrimiento"]
            self.assertEqual(len(descubrimiento), 1)
            self.assertEqual(descubrimiento[0]["archivo"], tich.CATALOGO)
            self.assertEqual(descubrimiento[0]["descargado_utc"], fecha_previa)
            self.assertEqual((raiz / tich.CATALOGO).read_text(), catalogo())
            peticiones = json.loads(recibo.read_text())["peticiones"]
            self.assertEqual(len(peticiones), 5)
            for peticion in peticiones:
                self.assertEqual(peticion["respuesta_sha256"], peticion["original_sha256"])
                self.assertEqual(peticion["bytes"], peticion["original_bytes"])

    def test_catalogo_redirigido_o_no_utf8_no_es_admitido(self) -> None:
        """Un transporte sin identidad o codificación verificable no inicia las descargas de datos."""
        for descarga, motivo in (
            (Descarga(catalogo().encode(), "https://otro.example/", "text/html"), "redirige"),
            (Descarga(b"\xff", tich.RESULTADOS, "text/html"), "UTF-8"),
        ):
            with (
                self.subTest(motivo=motivo),
                mock.patch.object(red, "descargar_url", return_value=descarga),
                mock.patch.object(red, "conservar_o_sustituir") as escribir,
                mock.patch.object(tich, "descargar_originales") as descargar,
                self.assertRaisesRegex(FormatoInesperado, motivo),
            ):
                tich.descargar()
            escribir.assert_not_called()
            descargar.assert_not_called()

    def test_catalogo_se_registra_al_completar_los_originales(self) -> None:
        """Con huella nueva, `descargado_utc` del catálogo es el momento posterior a los cuatro originales.

        Una entrada anterior con la misma huella y sin fecha falla también después de descargarlos, sin guardar la
        procedencia: TIC-H conserva el momento de su registro aunque comparta el descubrimiento con otras fuentes.
        """
        cuerpo = catalogo().encode()
        descarga = Descarga(cuerpo, tich.RESULTADOS, "text/html")
        for previo, esperado in (
            (None, "reloj"),
            ({"archivo": tich.CATALOGO, "sha256": sha256_bytes(cuerpo)}, KeyError),
        ):
            with self.subTest(previo=previo), tempfile.TemporaryDirectory() as carpeta:
                procedencia = Path(carpeta) / "procedencia.json"
                if previo is not None:
                    procedencia.write_text(json.dumps({"descubrimiento": [previo]}), encoding="utf-8")
                efectos: list[str] = []

                def descargar_originales(*_: object, efectos: list[str] = efectos) -> list[object]:
                    efectos.append("originales")
                    return []

                def conservar(*_: object, efectos: list[str] = efectos) -> bytes:
                    efectos.append("catalogo")
                    return cuerpo

                def reloj(efectos: list[str] = efectos) -> str:
                    efectos.append("reloj")
                    return "2026-10-29T03:00:00+00:00"

                with (
                    mock.patch.object(tich, "ORIGINAL", Path(carpeta)),
                    mock.patch.object(tich, "PROCEDENCIA", procedencia),
                    mock.patch.object(red, "descargar_url", return_value=descarga),
                    mock.patch.object(red, "conservar_o_sustituir", side_effect=conservar),
                    mock.patch.object(red, "observar_original"),
                    mock.patch.object(red, "ahora_utc", side_effect=reloj),
                    mock.patch.object(tich, "descargar_originales", side_effect=descargar_originales),
                    mock.patch.object(tich, "guardar_json") as guardar,
                    mock.patch.object(tich.time, "sleep"),
                ):
                    if esperado is KeyError:
                        with self.assertRaises(KeyError):
                            tich.descargar()
                        self.assertEqual(efectos, ["catalogo", "originales"])
                        guardar.assert_not_called()
                    else:
                        tich.descargar()
                        self.assertEqual(efectos, ["catalogo", "originales", "reloj"])
                        registro = guardar.call_args.args[1]["descubrimiento"][0]
                        self.assertEqual(registro["descargado_utc"], "2026-10-29T03:00:00+00:00")
                        self.assertEqual(registro["sha256"], sha256_bytes(cuerpo))


if __name__ == "__main__":
    unittest.main()
