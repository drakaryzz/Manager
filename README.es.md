# Manager

Una aplicación de gestión ligera para pequeñas empresas e instituciones.

Manager empieza como una aplicación web para un taller de reparaciones
(registrar los equipos eléctricos y mecánicos que ingresan) y está pensada para
crecer, paso a paso, hasta convertirse en una herramienta sencilla para
pequeñas organizaciones: registros, tareas, actividades, planes de trabajo y
contabilidad básica. Es una alternativa pequeña y enfocada a herramientas como
Odoo, sin su tamaño ni su complejidad.

> **Estado:** desarrollo inicial. La capa de dominio funciona y se prueba desde
> la terminal; la API y la persistencia están en progreso.

## Objetivos

- Fácil de instalar y ejecutar, incluso sin conexión o con pocos recursos.
- Modular: cada área (taller, usuarios, contabilidad, tareas...) es un módulo independiente.
- Arquitectura limpia: las reglas de negocio no dependen del framework ni de la base de datos.

## Funcionalidades actuales

- Gestión de equipos (mecánicos y eléctricos) con validación y cálculo de precio
- Taller con colección de equipos y precio total
- Usuarios con contraseñas cifradas y bloqueo de acceso tras intentos fallidos

## Planificado

Consulta el [Roadmap](https://github.com/OWNER/REPO/projects) y los
[hitos](https://github.com/OWNER/REPO/milestones) abiertos.

## Estructura del proyecto

```
backend/
  domain/           Reglas de negocio (dispositivos, usuarios, taller, errores)
  app/              Casos de uso / servicios
  infrastructure/   Persistencia y seguridad
  interfaces/api/   API HTTP (routers, dependencias)
frontend/           Cliente web
```

## Ejecutar las pruebas (terminal)

Desde la raíz del repositorio:

```bash
python cli.py          # prueba de humo automática
python cli.py --menu   # menú interactivo
```

## Ramas

- `main`: estable
- `Test`: desarrollo actual

## Contribuir

El backend y el frontend se desarrollan por separado. Abre un issue antes de
empezar un módulo nuevo y mantén el código, los comentarios y los mensajes en
inglés.

## Licencia

Por definir.
