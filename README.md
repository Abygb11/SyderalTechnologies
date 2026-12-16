# Syderal Technologies · Plan estratégico

Aplicación Vite multipágina para explorar y editar el Lean Canvas de la empresa.

## Rutas

- `/`: portada.
- `/inicio/`: mapa orbital con los nueve pasos del plan.
- `/api/data`: API de lectura y escritura para los datos del plan en Vercel Blob.

## Almacenamiento en Vercel

La app guarda cada registro del plan como un archivo JSON en Vercel Blob. La ruta `api/data.ts` usa el SDK oficial `@vercel/blob`; las funciones `/api` se despliegan junto al sitio en Vercel. Los cambios de otras sesiones se detectan mediante sondeo periódico.

1. Crea un Blob store desde **Storage** en tu proyecto de Vercel.
2. Añade `BLOB_READ_WRITE_TOKEN` a las variables de entorno del proyecto para los entornos que uses.
3. Despliega el proyecto en Vercel. Para desarrollo local, vincula el proyecto con `vercel link` y ejecuta `vercel env pull .env.local`.

La API requiere que el proyecto se sirva desde Vercel (o desde `vercel dev` local), porque el servidor de desarrollo de Vite por sí solo no ejecuta `api/data.ts`.

## Desarrollo

```sh
npm install
npm run dev
```

## Compilación

```sh
npm run build
```
