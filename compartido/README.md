# Contratos compartidos

Esta carpeta contiene piezas que la aplicación y los motores pueden importar sin cargar la implementación
de otro motor ni un adaptador de ejecución.

- [Contratos](contratos/README.md): tipos, identidades y opciones que cruzan las fronteras entre componentes.
- [Utilidades](utilidades/README.md): operaciones puras utilizadas por esas capas.

No se adquieren fuentes, se abren conexiones ni se leen archivos aquí. Un cambio de contrato requiere revisar
sus consumidores y las pruebas de compatibilidad; un tipo compartido no convierte una entrada externa en válida.
Las pruebas de independencia de motores comprueban la dirección de las dependencias.
