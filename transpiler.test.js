import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { transpile, TranspileError } from './src/transpiler/index.js';

test('transpila una instruccion PHP valida', () => {
  assert.equal(transpile('<?php echo "hola"; ?>'), 'print("hola")');
});

test('rechaza codigo PHP vacio', () => {
  assert.throws(() => transpile('   '), {
    name: 'TranspileError',
    message: 'Escribe código PHP antes de transpilar.',
  });
});

test('rechaza instrucciones sin punto y coma', () => {
  assert.throws(() => transpile('echo "hola"'), TranspileError);
});

test('rechaza cadenas sin cerrar', () => {
  assert.throws(() => transpile('echo "hola'), TranspileError);
});

test('acepta una etiqueta PHP de apertura sin cierre al final del archivo', () => {
  assert.equal(transpile('<?php echo "hola";'), 'print("hola")');
});

test('rechaza un cierre PHP inesperado', () => {
  assert.throws(() => transpile('?>'), /Etiqueta de cierre PHP inesperada/);
});

test.todo('genera Python válido y equivalente para el ejemplo completo de funcionalidad PHP');

test('el ejemplo completo de funcionalidad está disponible como fixture', async () => {
  const php = await readFile(new URL('./test/fixtures/funcionalidad.php', import.meta.url), 'utf8');
  assert.match(php, /gettype\(\$texto\)/);
  assert.match(php, /\?\?/);
  assert.match(php, /class Producto/);
  assert.match(php, /finally/);
  const python = transpile(php);
  assert.match(python, /class Producto:\n\s+def __init__\(self, nombre, precio\):/);
  assert.match(python, /self\.nombre = nombre/);
  assert.match(python, /def resumen\(self\):\n\s+return f"\{self\.nombre\} \(\$\{self\.precio\}\)"/);
  assert.match(python, /producto = Producto\("Teclado mecánico", 1299\.99\)/);
});
