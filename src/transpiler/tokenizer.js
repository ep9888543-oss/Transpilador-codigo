export class TranspileError extends Error {
  constructor(message, line) {
    super(line ? `Línea ${line}: ${message}` : message);
    this.name = 'TranspileError';
  }
}

const PAIRS = { ')': '(', ']': '[', '}': '{' };
const LEXEME = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|(?:\/\/|#)[^\n]*|\/\*[\s\S]*?\*\//y;

/** Divide el código en tokens (stmt, open, close, case, comment) y valida delimitadores, cadenas y ';'. */
export function tokenize(code) {
  const tokens = [];
  const stack = [];
  const lineStarts = [0];
  for (let i = 0; i < code.length; i++) {
    if (code[i] === '\n') lineStarts.push(i + 1);
  }
  const lineOf = (i) => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (lineStarts[mid] <= i) low = mid + 1;
      else high = mid - 1;
    }
    return low;
  };
  let buf = '';
  let at = 0;
  const push = (type) => {
    if (buf.trim()) tokens.push({ type, text: buf.trim(), line: lineOf(at) });
    buf = '';
  };

  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (!buf.trim() && /\S/.test(c)) at = i;

    if ('"\'#/'.includes(c)) {
      LEXEME.lastIndex = i;
      const m = LEXEME.exec(code);
      if (m) {
        if (c === '"' || c === "'") buf += m[0];
        else tokens.push({ type: 'comment', text: m[0].replace(/^(\/\/|#|\/\*)|\*\/$/g, '').trim(), line: lineOf(i) });
        i += m[0].length - 1;
        continue;
      }
      if (c !== '/') throw new TranspileError(`Cadena sin cerrar (${c})`, lineOf(i));
    }

    const topLevel = stack.every((s) => s.c === '{');
    if ('([{'.includes(c)) {
      stack.push({ c, i });
      if (c === '{' && topLevel) {
        push('open');
        continue;
      }
    } else if (')]}'.includes(c)) {
      if (stack.pop()?.c !== PAIRS[c]) throw new TranspileError(`Delimitador '${c}' inesperado`, lineOf(i));
      if (c === '}' && topLevel) {
        if (buf.trim()) throw new TranspileError("Falta ';' antes de '}'", lineOf(at));
        tokens.push({ type: 'close', text: '}', line: lineOf(i) });
        continue;
      }
    } else if (topLevel && c === ';') {
      push('stmt');
      continue;
    } else if (topLevel && c === ':' && /^(case\b|default$)/.test(buf.trim())) {
      push('case');
      continue;
    }
    buf += c;
  }

  if (stack.length) throw new TranspileError(`Falta cerrar '${stack.at(-1).c}'`, lineOf(stack.at(-1).i));
  if (buf.trim()) throw new TranspileError("Falta ';' al final de la instrucción", lineOf(at));
  return tokens;
}
