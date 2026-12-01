import test from 'node:test';
import assert from 'node:assert/strict';
import { transpile } from '../src/transpiler/index.js';

test('impresiones: convierte echo, print, print_r y var_dump', () => {
  const php = '$saludo = "Hola"; echo "Texto"; print "uno"; echo $saludo . "!"; print_r(["PHP", 8, true]); var_dump($saludo, 42, true, null);';
  assert.equal(
    transpile(php),
    [
      'saludo = "Hola"',
      'print("Texto")',
      'print("uno")',
      'print(str(saludo) + "!")',
      'print(["PHP", 8, True])',
      'print(saludo, 42, True, None)',
    ].join('\n'),
  );
});

test('variables: convierte declaraciones, tipos escalares, isset y empty', () => {
  const php = '$texto = "Ana"; $edad = 28; $activo = true; $nulo = null; echo isset($texto); echo empty($nulo);';
  assert.equal(
    transpile(php),
    [
      'texto = "Ana"',
      'edad = 28',
      'activo = True',
      'nulo = None',
      'print(texto is not None)',
      'print(not nulo)',
    ].join('\n'),
  );
});

test.todo('variables: valida el uso de variables no definidas y convierte gettype');

test('funciones: convierte argumentos, valores por defecto, llamadas y retornos', () => {
  const php = 'function saludar(string $nombre, string $rol = "invitado"): void { echo "Hola $nombre $rol"; } function doble($n) { return $n * 2; } saludar("Ana"); echo doble(4);';
  assert.equal(
    transpile(php),
    [
      'def saludar(nombre, rol="invitado"):',
      '    print(f"Hola {nombre} {rol}")',
      'def doble(n):',
      '    return n * 2',
      'saludar("Ana")',
      'print(doble(4))',
    ].join('\n'),
  );
});

test('control: convierte if, elseif, else y switch', () => {
  const php = '$x = 5; if ($x > 5) { echo "mayor"; } elseif ($x === 5) { echo "igual"; } else { echo "menor"; } switch ($x) { case 5: echo "cinco"; break; default: echo "otro"; break; }';
  assert.equal(
    transpile(php),
    [
      'x = 5',
      'if x > 5:',
      '    print("mayor")',
      'elif x == 5:',
      '    print("igual")',
      'else:',
      '    print("menor")',
      'match x:',
      '    case 5:',
      '        print("cinco")',
      '    case _:',
      '        print("otro")',
    ].join('\n'),
  );
});

test('ciclos: convierte for y while con decremento', () => {
  const php = 'for ($i = 0; $i < 3; $i++) { echo $i; } $n = 2; while ($n > 0) { echo $n; $n--; }';
  assert.equal(
    transpile(php),
    [
      'for i in range(3):',
      '    print(i)',
      'n = 2',
      'while n > 0:',
      '    print(n)',
      '    n -= 1',
    ].join('\n'),
  );
});

test('arrays: convierte listas, diccionarios y acceso por clave o índice', () => {
  const php = '$lista = ["a", "b"]; $mapa = ["nombre" => "Ana", "activo" => true]; echo $lista[0]; echo $mapa["nombre"];';
  assert.equal(
    transpile(php),
    [
      'lista = ["a", "b"]',
      'mapa = {"nombre": "Ana", "activo": True}',
      'print(lista[0])',
      'print(mapa["nombre"])',
    ].join('\n'),
  );
});

test('objetos: convierte clase, constructor, método e invocación', () => {
  const php = 'class Producto { public function __construct(public string $nombre) {} public function resumen(): string { return $this->nombre; } } $producto = new Producto("Ana"); echo $producto->resumen();';
  assert.equal(
    transpile(php),
    [
      'class Producto:',
      '    def __init__(self, nombre):',
      '        self.nombre = nombre',
      '    def resumen(self):',
      '        return self.nombre',
      'producto = Producto("Ana")',
      'print(producto.resumen())',
    ].join('\n'),
  );
});

test.todo('objetos: convierte arreglos PHP a objetos stdClass');

test('concatenación: convierte punto, .= e interpolación', () => {
  const php = '$s = "hola"; $s .= " mundo"; echo "valor: " . $s; echo "hola $s";';
  assert.equal(
    transpile(php),
    [
      's = "hola"',
      's += " mundo"',
      'print("valor: " + str(s))',
      'print(f"hola {s}")',
    ].join('\n'),
  );
});

test('errores: convierte try, throw, catch y finally', () => {
  const php = 'try { throw new RuntimeException("fallo"); } catch (RuntimeException $e) { echo $e->getMessage(); } finally { echo "fin"; }';
  assert.equal(
    transpile(php),
    [
      'try:',
      '    raise RuntimeException("fallo")',
      'except RuntimeException as e:',
      '    print(str(e))',
      'finally:',
      '    print("fin")',
    ].join('\n'),
  );
});

test.todo('errores: mapea excepciones PHP a tipos de excepción de Python ejecutables');
