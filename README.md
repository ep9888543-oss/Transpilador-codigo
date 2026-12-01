# Transpilador PHP → Python (JavaScript moderno + Webpack + Babel)

```
php2py/
├── package.json · webpack.config.mjs · .babelrc · .gitignore
└── src/
    ├── index.html · index.js          # plantilla y punto de entrada
    ├── styles/main.css
    ├── ui/        alerts.js           # alertas personalizadas
    └── transpiler/ index.js · tokenizer.js (validación) · converter.js (regex)
```

## Uso
```
npm install
npm start          # http://localhost:3000
npm test           # ejecuta pruebas unitarias y funcionales
npm run build      # genera dist/
npm run deploy     # publica dist/ en GitHub Pages
```

Las pruebas funcionales por área están en `test/functional.test.js`. Se ejecutan con Node.js y comparan la salida PHP transpilada con el resultado Python esperado. Los casos marcados `TODO` corresponden a características aún no soportadas.

## Validaciones

- Rechaza campos vacíos.
- Limita el código PHP a 100 000 caracteres.
- Detecta etiquetas de cierre PHP inesperadas; permite omitir `?>` al final del archivo.
- Detecta cadenas y delimitadores sin cerrar.
- Exige `;` al final de las instrucciones.
- Reporta el número de línea del error.
