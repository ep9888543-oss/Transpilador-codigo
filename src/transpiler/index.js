import { tokenize, TranspileError } from './tokenizer.js';
import { convert } from './converter.js';

export { TranspileError };

const MAX_SOURCE_LENGTH = 100_000;

/** Valida y transpila código PHP a Python. Lanza TranspileError si hay un problema. */
export function transpile(php) {
  if (typeof php !== 'string' || !php.trim()) {
    throw new TranspileError('Escribe código PHP antes de transpilar.');
  }
  if (php.length > MAX_SOURCE_LENGTH) {
    throw new TranspileError(`El código supera el límite de ${MAX_SOURCE_LENGTH.toLocaleString('es')} caracteres.`);
  }

  const opens = (php.match(/<\?php\b/gi) ?? []).length;
  const closes = (php.match(/\?>/g) ?? []).length;
  if (closes > opens && opens === 0) {
    throw new TranspileError('Etiqueta de cierre PHP inesperada.');
  }

  // Se quitan las etiquetas PHP conservando el número de línea.
  const clean = php.replace(/<\?php|\?>/g, (m) => ' '.repeat(m.length));
  const result = convert(tokenize(clean)).trim();
  if (!result) {
    throw new TranspileError('El código PHP no genera ninguna instrucción.');
  }
  return result;
}
