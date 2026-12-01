<?php

declare(strict_types=1);

// ==========================================
// 1. IMPRESIONES: cadenas, variables, etc.
// ==========================================
echo "=== 1. IMPRESIONES ===\n";

$saludo = "Hola mundo";
echo "Cadena simple con echo\n";
print "Cadena con print (retorna 1)\n";
echo $saludo . "\n";

$debugDatos = ["PHP", 8, true];
print_r($debugDatos);
var_dump($saludo, 42, 3.14, true, null);

// ==========================================
// 2. VARIABLES: indefinidas, declaradas, tipo de datos
// ==========================================
echo "\n=== 2. VARIABLES Y TIPOS DE DATOS ===\n";

$texto = "Ana";
$edad = 28;
$salario = 18500.50;
$activo = true;
$nulo = null;

echo "Tipo de \$texto: " . gettype($texto) . "\n";
echo "Tipo de \$edad: " . gettype($edad) . "\n";
echo "Tipo de \$salario: " . gettype($salario) . "\n";
echo "Tipo de \$activo: " . gettype($activo) . "\n";
echo "Tipo de \$nulo: " . gettype($nulo) . "\n";

echo "¿\$variableNoDefinida existe (isset)? " . (isset($variableNoDefinida) ? "Sí" : "No") . "\n";
echo "¿\$nulo está definida pero es null (isset)? " . (isset($nulo) ? "Sí" : "No") . "\n";
echo "¿\$variableNoDefinida está vacía (empty)? " . (empty($variableNoDefinida) ? "Sí" : "No") . "\n";

$valorSeguro = $variableNoDefinida ?? "Valor por defecto";
echo "Valor con null coalescing: $valorSeguro\n";

// ==========================================
// 3. FUNCIONES: sencillas, argumentos, retornos, mixtas
// ==========================================
echo "\n=== 3. FUNCIONES ===\n";

function mostrarSeparador(): void
{
    echo "------------------------------\n";
}

function saludarUsuario(string $nombre, string $rol = "invitado"): void
{
    echo "Bienvenido, $nombre (Rol: $rol)\n";
}

function obtenerVersionPhp(): string
{
    return "Versión actual de PHP: " . PHP_VERSION;
}

function calcularTotalConIva(float $subtotal, float $iva = 0.16): float
{
    return round($subtotal * (1 + $iva), 2);
}

mostrarSeparador();
saludarUsuario("Carlos", "admin");
saludarUsuario("Lucía");
echo obtenerVersionPhp() . "\n";
echo "Total con IVA de 1000: $" . calcularTotalConIva(1000.0) . "\n";

// ==========================================
// 4. ESTRUCTURAS DE CONTROL: switch, if
// ==========================================
echo "\n=== 4. ESTRUCTURAS DE CONTROL (IF / SWITCH) ===\n";

$calificacion = 85;

if ($calificacion >= 90) {
    echo "Evaluación: Excelente\n";
} elseif ($calificacion >= 70) {
    echo "Evaluación: Aprobado\n";
} else {
    echo "Evaluación: Reprobado\n";
}

$dia = "martes";

switch ($dia) {
    case "lunes":
        echo "Inicio de semana\n";
        break;
    case "martes":
    case "miercoles":
        echo "Mitad temprana de semana\n";
        break;
    case "viernes":
        echo "Casi fin de semana\n";
        break;
    default:
        echo "Otro día de la semana\n";
        break;
}

// ==========================================
// 5. CICLOS DE REPETICIÓN: for, while
// ==========================================
echo "\n=== 5. CICLOS DE REPETICIÓN (FOR / WHILE) ===\n";

echo "Ciclo for (0 a 4): ";
for ($i = 0; $i < 5; $i++) {
    echo $i . ($i < 4 ? ", " : "\n");
}

echo "Ciclo while (cuenta regresiva desde 3): ";
$contador = 3;
while ($contador > 0) {
    echo $contador . ($contador > 1 ? "... " : "¡Listo!\n");
    $contador--;
}

// ==========================================
// 6. ESTRUCTURA DE DATOS: Array, Object
// ==========================================
echo "\n=== 6. ESTRUCTURAS DE DATOS (ARRAY / OBJECT) ===\n";

$frutas = ["Manzana", "Plátano", "Naranja"];
$usuarioArray = [
    "nombre" => "Sofía",
    "correo" => "sofia@ejemplo.com",
    "activo" => true,
];

echo "Primera fruta: " . $frutas[0] . "\n";
echo "Usuario (array): " . $usuarioArray["nombre"] . " - " . $usuarioArray["correo"] . "\n";

class Producto
{
    public function __construct(
        public string $nombre,
        public float $precio
    ) {}

    public function resumen(): string
    {
        return "{$this->nombre} (\${$this->precio})";
    }
}

$producto = new Producto("Teclado mecánico", 1299.99);
echo "Objeto de clase: " . $producto->resumen() . "\n";

$configObjeto = (object) [
    "entorno" => "produccion",
    "debug" => false,
];
echo "Objeto stdClass: entorno=" . $configObjeto->entorno . "\n";

// ==========================================
// 7. CONCATENACIÓN: cadenas, variables
// ==========================================
echo "\n=== 7. CONCATENACIÓN ===\n";

$marca = "PHP";
$anio = 2026;

$concatPunto = "Lenguaje: " . $marca . " | Año: " . $anio;
echo $concatPunto . "\n";

$mensajeAcumulado = "Hola";
$mensajeAcumulado .= ", ";
$mensajeAcumulado .= $marca;
$mensajeAcumulado .= "!";
echo $mensajeAcumulado . "\n";

$interpolado = "Ejecutando pruebas de $marca en el año $anio.";
echo $interpolado . "\n";

// ==========================================
// 8. CONTROL DE ERRORES: try, catch
// ==========================================
echo "\n=== 8. CONTROL DE ERRORES (TRY / CATCH) ===\n";

function dividir(float $a, float $b): float
{
    if ($b === 0.0) {
        throw new InvalidArgumentException("No es posible dividir entre cero.");
    }
    return $a / $b;
}

try {
    echo "10 / 2 = " . dividir(10, 2) . "\n";
    echo "10 / 0 = " . dividir(10, 0) . "\n";
} catch (InvalidArgumentException $e) {
    echo "Error de argumento: " . $e->getMessage() . "\n";
} catch (Throwable $e) {
    echo "Error general capturado: " . $e->getMessage() . "\n";
} finally {
    echo "Bloque finally ejecutado (limpieza o cierre).\n";
}
