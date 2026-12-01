import './styles/main.css';
import { transpile } from './transpiler/index.js';
import { showAlert } from './ui/alerts.js';

const $ = (selector) => document.querySelector(selector);
const [input, output] = ['#input', '#output'].map($);

const setValidity = (element, valid) => {
  element.setAttribute('aria-invalid', String(!valid));
};

const run = () => {
  try {
    output.value = transpile(input.value);
    setValidity(input, true);
    showAlert('Código transpilado correctamente.', 'success');
  } catch ({ message }) {
    output.value = '';
    setValidity(input, false);
    showAlert(message, 'error', 6000);
  }
};

$('#btn-transpile').onclick = run;
input.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'Enter') run();
});
input.addEventListener('input', () => setValidity(input, true));
$('#btn-clear').onclick = () => {
  input.value = output.value = '';
  setValidity(input, true);
  input.focus();
  showAlert('Formulario limpio.', 'info', 2000);
};
$('#btn-copy').onclick = () => {
  if (!output.value) return showAlert('No hay código para copiar. Transpila primero.', 'warning');
  navigator.clipboard.writeText(output.value).then(
    () => showAlert('Código copiado al portapapeles.', 'success', 2500),
    () => showAlert('No se pudo copiar el código.', 'error'),
  );
};
