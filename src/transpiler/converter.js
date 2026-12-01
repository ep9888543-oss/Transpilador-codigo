import { TranspileError } from './tokenizer.js';

const STR = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g;
const DOT = '\u000b'; // punto de las llamadas a métodos generadas (no es concatenación)
const METHODS = { strtoupper: 'upper', strtolower: 'lower', trim: 'strip', ucfirst: 'capitalize' };
const MARKS = [['\u0001', '['], ['\u0002', ']'], ['\u0003', '{'], ['\u0004', '}']];
const isStr = (s) => /^\u0005\d+\u0006$/.test(s.trim());

/** Divide por `sep` solo en el nivel superior (fuera de (), [], {} y cadenas). */
function split(s, sep) {
  const parts = [];
  let depth = 0;
  let last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") for (i++; i < s.length && s[i] !== c; i++) s[i] === '\\' && i++;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === sep && !depth && !(sep === '.' && /\d/.test(s[i - 1]) && /\d/.test(s[i + 1]))) {
      parts.push(s.slice(last, i));
      last = i + 1;
    }
  }
  return [...parts, s.slice(last)];
}

/** "Hola $x {$y}" -> f"Hola {x} {y}" (las comillas simples quedan igual). */
const fstr = (s) =>
  s[0] === "'" || !s.includes('$')
    ? s
    : (() => {
        const values = [];
        const keep = (value) => `\u0007${values.push(value) - 1}\u0008`;
        let body = s.slice(1, -1).replace(/\\\$/g, keep('$'));
        body = body
          .replace(/\{\$this->(\w+)\}/g, (_, name) => keep(`{self.${name}}`))
          .replace(/\{\$(\w+)\}/g, (_, name) => keep(`{${name}}`))
          .replace(/\$this->(\w+)/g, (_, name) => keep(`{self.${name}}`))
          .replace(/\$(\w+)/g, (_, name) => keep(`{${name}}`))
          .replace(/[{}]/g, '$&$&')
          .replace(/\u0007(\d+)\u0008/g, (_, i) => values[i]);
        return `f"${body}"`;
      })();

/** array(...) y [...] -> list; con "=>" -> dict. */
function arrays(s) {
  for (let p; p !== s; ) (p = s), (s = s.replace(/\barray\(([^()]*)\)/g, '[$1]'));
  for (let p; p !== s; ) {
    p = s;
    s = s.replace(/\[([^[\]]*)\]/g, (_, inner, off, all) =>
      !/[\w$)\u0002\u0004\u0006]/.test(all[off - 1] ?? ' ') && inner.includes('=>')
        ? `\u0003${inner.replace(/\s*=>\s*/g, ': ')}\u0004`
        : `\u0001${inner}\u0002`,
    );
  }
  return MARKS.reduce((a, [mark, char]) => a.replaceAll(mark, char), s);
}

/** Concatenación "." -> "+", envolviendo con str() lo que no sea cadena literal. */
function concat(s) {
  let out = '';
  for (let i = 0, j; i < s.length; i = j) {
    if (s[i] !== '(') {
      out += s[i];
      j = i + 1;
      continue;
    }
    for (let d = 0, k = i; k < s.length; k++) if (!(d += s[k] === '(' ? 1 : s[k] === ')' ? -1 : 0)) (j = k), (k = s.length);
    out += `(${concat(s.slice(i + 1, j))})`;
    j++;
  }
  return split(out, ',')
    .map((seg) => {
      const parts = split(seg, '.');
      const wrap = (p) => (isStr(p) || /^\s*str\([^()]*\)\s*$/.test(p) ? p.trim() : `str(${p.trim()})`);
      return parts.length < 2 ? seg : parts.map(wrap).join(' + ');
    })
    .join(',');
}

const RULES = [
  [/\bnew\s+/g, ''],
  [/\$(\w+)->getMessage\(\)/g, 'str($1)'],
  [/\b(?:count|strlen)\(/g, 'len('],
  [/\b(?:print_r|var_dump)\(/g, 'print('],
  [/\b(strtoupper|strtolower|trim|ucfirst)\(([^()]*)\)/g, (_, f, a) => `${/^[\w$\u0005\u0006[\]]+$/.test(a.trim()) ? a.trim() : `(${a})`}${DOT}${METHODS[f]}()`],
  [/\bisset\(([^()]+)\)/g, '$1 is not None'],
  [/\bempty\(([^()]+)\)/g, 'not $1'],
];

const OPERATORS = [
  [/!==/g, '!='], [/===/g, '=='], [/&&/g, ' and '], [/\|\|/g, ' or '], [/!(?!=)/g, 'not '],
  [/\btrue\b/gi, 'True'], [/\bfalse\b/gi, 'False'], [/\bnull\b/gi, 'None'],
  [/->/g, '.'], [/\$this\b/g, 'self'],
  [/\$(?=[A-Za-z_])/g, ''], [/ {2,}/g, ' '],
];

/** Convierte una expresión PHP a Python. */
export function expr(src) {
  const strs = [];
  const keep = (s) => `\u0005${strs.push(s) - 1}\u0006`;
  let e = arrays(src.replace(STR, (m) => keep(fstr(m))).replace(/\bPHP_EOL\b/g, () => keep('"\\n"')));
  for (const [re, to] of RULES) for (let p; p !== e; ) (p = e), (e = e.replace(re, to));
  e = OPERATORS.reduce((a, [re, to]) => a.replace(re, to), concat(e)).trim();
  const t = /^(?<c>.+?)\s\?\s(?<y>.+?)\s:\s(?<n>.+)$/s.exec(e)?.groups;
  if (t) e = `${t.y} if ${t.c} else ${t.n}`;
  return e.replaceAll(DOT, '.').replace(/\u0005(\d+)\u0006/g, (_, i) => strs[i]);
}

const params = (s) =>
  split(s, ',')
    .filter((p) => p.trim())
    .map((p) => {
      const g = /^\s*(?:(?:public|protected|private)\s+)?(?:readonly\s+)?(?:\??[\w\\]+\s+)?&?\$(?<name>\w+)\s*(?:=\s*(?<def>.+))?$/s.exec(p)?.groups;
      if (!g) throw new TranspileError(`Parámetro no válido: ${p.trim()}`);
      return g.def ? `${g.name}=${expr(g.def)}` : g.name;
    })
    .join(', ');

/** print() ya agrega salto de línea: se quita el "\n" final que PHP imprimía a mano. */
const printArgs = (s) => {
  const args = split(s, ',').map(expr);
  args[args.length - 1] = args.at(-1).replace(/ \+ (["'])\\n\1$/, '').replace(/\\n(["'])$/, '$1');
  return args.filter((a) => a !== '"\\n"').join(', ');
};

const inc = ({ v, op }) => `${expr(v)} ${op[0]}= 1`;
const append = ({ arr, value }) => `${expr(arr)}.append(${expr(value)})`;
const STATEMENTS = [
  [/^(?<v>\$\w+)\s*(?<op>\+\+|--)$/, inc],
  [/^(?<op>\+\+|--)(?<v>\$\w+)$/, inc],
  [/^(?:echo|print)\s+(?<args>.+)$/s, ({ args }) => `print(${printArgs(args)})`],
  [/^return(?:\s+(?<value>.+))?$/s, ({ value }) => (value ? `return ${expr(value)}` : 'return')],
  [/^throw\s+(?<value>.+)$/s, ({ value }) => `raise ${expr(value)}`],
  [/^array_push\s*\(\s*(?<arr>[^,]+?)\s*,\s*(?<value>.+)\)$/s, append],
  [/^(?<arr>\$\w+)\s*\[\s*\]\s*=\s*(?<value>.+)$/s, append],
  [/^\$(?<name>\w+)$/, ({ name }) => `${name} = None`],
  [
    /^(?<lhs>\$[^=]*?)\s*(?<op>[-+*/%.])?=(?!=)\s*(?<rhs>.+)$/s,
    ({ lhs, op = '', rhs }) =>
      op === '.' ? `${expr(lhs)} += ${expr(`"" . ${rhs}`)}`.replace('"" + ', '') : `${expr(lhs)} ${op}= ${expr(rhs)}`,
  ],
  [/^(?:\$\w|\w+\s*\()/, (_, text) => expr(text)],
];

const simple = (text, line) => {
  for (const [re, build] of STATEMENTS) {
    const m = re.exec(text);
    if (m) return build(m.groups ?? {}, text);
  }
  throw new TranspileError(`Instrucción no reconocida: ${text}`, line);
};

/** Convierte los tokens en Python, llevando la indentación con una pila de bloques. */
export function convert(tokens) {
  const out = [];
  const stack = [];
  const emit = (l) => (out.push('    '.repeat(stack.length) + l), stack.at(-1) && stack.at(-1).n++);
  const open = (l, kind = 'block', tail = []) => (emit(l), stack.push({ kind, tail, n: 0 }));
  const constructor = ({ a }) => {
    const promoted = split(a, ',')
      .map((p) => /^\s*(?:public|protected|private)\s+(?:readonly\s+)?(?:\??[\w\\]+\s+)?\$(\w+)/.exec(p)?.[1])
      .filter(Boolean);
    open(`def __init__(self${a.trim() ? `, ${params(a)}` : ''}):`);
    promoted.forEach((name) => emit(`self.${name} = ${name}`));
  };
  const pop = () => {
    const { n, tail } = stack.at(-1);
    if (!n && !tail.length) emit('pass');
    tail.forEach(emit);
    stack.pop();
  };

  const forLoop = ({ init, cond, step }, line) => {
    const [i, c, s] = [
      [init, /^\$(\w+)\s*=\s*(.+)$/s], [cond, /^\$(\w+)\s*(<=|<|>=|>)\s*(.+)$/s], [step, /^\$(\w+)\s*(?:(\+\+|--)|([+-])=\s*(\d+))$/],
    ].map(([t, re]) => re.exec(t.trim()));
    const d = s && (s[2] ? (s[2] === '++' ? 1 : -1) : Number(s[3] + s[4]));
    if (i && c && s && i[1] === c[1] && c[1] === s[1] && d > 0 === c[2].startsWith('<')) {
      const e = expr(c[3]);
      const k = c[2].includes('=') ? Math.sign(d) : 0;
      const end = !k ? e : /^\d+$/.test(e) ? +e + k : `${e} ${k > 0 ? '+' : '-'} 1`;
      const start = expr(i[2]);
      return open(`for ${i[1]} in range(${d === 1 ? (start === '0' ? end : `${start}, ${end}`) : `${start}, ${end}, ${d}`}):`, 'loop');
    }
    emit(simple(init.trim(), line)); // caso general: while con el incremento al final del bloque
    open(`while ${expr(cond)}:`, 'loop', [simple(step.trim(), line)]);
  };

  const HEADERS = [
    [/^(?:final\s+|abstract\s+)?class\s+(?<name>\w+)(?:\s+extends\s+(?<base>\w+))?$/, ({ name, base }) => open(`class ${name}${base ? `(${base})` : ''}:`, 'class')],
    [/^(?:(?:public|protected|private)\s+)?function\s+(?<name>\w+)\s*\((?<a>.*)\)\s*(?::\s*\??[\w\\]+)?$/s, ({ name, a }) => {
      if (name === '__construct' && stack.at(-1)?.kind === 'class') constructor({ a });
      else {
        const method = stack.at(-1)?.kind === 'class';
        open(`def ${name}(${method ? 'self' : ''}${method && a.trim() ? ', ' : ''}${params(a)}):`);
      }
    }],
    [/^(?<kw>if|else\s*if|elseif)\s*\((?<c>.*)\)$/s, ({ kw, c }) => open(`${kw === 'if' ? 'if' : 'elif'} ${expr(c)}:`)],
    [/^while\s*\((?<c>.*)\)$/s, ({ c }) => open(`while ${expr(c)}:`, 'loop')],
    [/^switch\s*\((?<c>.*)\)$/s, ({ c }) => open(`match ${expr(c)}:`, 'switch')],
    [/^(?<kw>else|try|finally)$/, ({ kw }) => open(`${kw}:`)],
    [/^catch\s*\(\s*\\?(?<t>[\w\\]+)\s+\$(?<n>\w+)\s*\)$/, ({ t, n }) => open(`except ${t} as ${n}:`)],
    [
      /^foreach\s*\((?<it>.+?)\s+as\s+(?:\$(?<k>\w+)\s*=>\s*)?\$(?<v>\w+)\s*\)$/s,
      ({ it, k, v }) => open(`for ${k ? `${k}, ${v}` : v} in ${expr(it)}${k ? '.items()' : ''}:`, 'loop'),
    ],
    [/^for\s*\((?<init>.*?);(?<cond>.*?);(?<step>.*)\)$/s, forLoop],
  ];

  for (const { type, text, line } of tokens) {
    if (type === 'comment') text.split('\n').forEach((l) => emit(`# ${l.replace(/^\s*\*+\s?/, '').trim()}`));
    else if (type === 'open') {
      const hit = HEADERS.map(([re, fn]) => [re.exec(text), fn]).find(([m]) => m);
      if (!hit) throw new TranspileError(`Estructura no reconocida: ${text}`, line);
      hit[1](hit[0].groups, line);
    } else if (type === 'close') {
      if (!stack.length) throw new TranspileError("'}' sin bloque abierto", line);
      if (stack.at(-1).kind === 'case') pop();
      pop();
    } else if (type === 'case') {
      if (stack.at(-1)?.kind === 'case') pop();
      if (stack.at(-1)?.kind !== 'switch') throw new TranspileError("'case' fuera de un switch", line);
      const value = /^case\s+(.+)$/s.exec(text)?.[1];
      open(value ? `case ${expr(value)}:` : 'case _:', 'case');
    } else if (text === 'break') {
      if (stack.findLast((b) => b.kind !== 'block' && b.kind !== 'switch')?.kind !== 'case') emit('break');
    } else emit(text === 'continue' ? text : simple(text, line));
  }
  return out.join('\n');
}
