const inputText = document.getElementById('inputText');
const ocrText = document.getElementById('ocrText');
const clinicalOutput = document.getElementById('clinicalOutput');
const patientOutput = document.getElementById('patientOutput');
const ocrStatus = document.getElementById('ocrStatus');
const ocrProgress = document.getElementById('ocrProgress');
const imageInput = document.getElementById('imageInput');
const dropzone = document.getElementById('dropzone');

const sample = `C) DAFLON 500 M... (0-0-1-0)
(C) FOSTER 200 M... (2-0-2-0)
(D) TRAMADOL/PAR... (1-0-0-1)
(D) METAMIZOL 57... (1-1-1-0)
(C) EUTIROX 88 M... (1,-0-0-0)
(C) DOXAZOSINA 8... (0-0-0,5-0)
(C) DAPAGLIFLOZI... (1-0-0-0)
(C) ADIRO 100 MG... (0-1-0-0)
(C) BISOPROLOL 5... (1-0-0-0)`;

function normalizeLine(line) {
  return line
    .replace(/^\s*\(?[a-zA-Z]\)?\s*\)?\s*/u, '') // quita C), (C), D), etc. al inicio
    .replace(/\s+/g, ' ')
    .replace(/\s+\.\.\./g, '...')
    .replace(/,\s*-/g, '-') // corrige 1,-0 sin romper 0,5
    .replace(/\(\s*/g, '(')
    .replace(/\s*\)/g, ')')
    .trim()
    .toLowerCase();
}

function extractItems(raw) {
  if (!raw || !raw.trim()) return [];
  const cleaned = raw
    .replace(/\r/g, '\n')
    .replace(/[•·]/g, '\n')
    .replace(/\t/g, ' ');

  // Divide por líneas que contengan prefijo de medicamento o por salto de línea.
  return cleaned
    .split('\n')
    .map(normalizeLine)
    .filter(Boolean)
    .filter(line => /\(/.test(line) || /\d/.test(line))
    .filter(line => !/^tratamiento/i.test(line));
}

function toClinical(items) {
  if (!items.length) return '';
  return `medicación habitual: ${items.join('; ')}`;
}

function pautaToPatientText(pauta) {
  const p = pauta.replace(/[()]/g, '').trim();
  const schedule = p.match(/^(\d+(?:,\d+)?)-(\d+(?:,\d+)?)-(\d+(?:,\d+)?)-(\d+(?:,\d+)?)$/);
  if (schedule) {
    const [ , desayuno, comida, cena, noche ] = schedule;
    const parts = [];
    if (desayuno !== '0') parts.push(`${desayuno} en desayuno`);
    if (comida !== '0') parts.push(`${comida} en comida`);
    if (cena !== '0') parts.push(`${cena} en cena`);
    if (noche !== '0') parts.push(`${noche} por la noche`);
    return parts.length ? parts.join(', ') : p;
  }
  return p;
}

function toPatient(items) {
  if (!items.length) return '';
  const rows = items.map(item => {
    const match = item.match(/^(.*?)\s*(\([^)]*\))\s*$/);
    if (!match) return `- ${item}`;
    const name = match[1].trim();
    const pauta = pautaToPatientText(match[2]);
    return `- ${name}: ${pauta}.`;
  });
  return `Tratamiento al alta. Tome la medicación exactamente como se indica:\n${rows.join('\n')}`;
}

function format(raw) {
  const items = extractItems(raw);
  clinicalOutput.value = toClinical(items);
  patientOutput.value = toPatient(items);
}

function setActiveTab(id) {
  document.querySelectorAll('.tab').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === id));
  document.querySelectorAll('.panel').forEach(panel => panel.classList.toggle('active', panel.id === id));
}

document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => setActiveTab(btn.dataset.tab)));
document.getElementById('formatTextBtn').addEventListener('click', () => format(inputText.value));
document.getElementById('formatOcrBtn').addEventListener('click', () => format(ocrText.value));
document.getElementById('loadSampleBtn').addEventListener('click', () => { inputText.value = sample; format(sample); });
document.getElementById('clearBtn').addEventListener('click', () => {
  inputText.value = ''; ocrText.value = ''; clinicalOutput.value = ''; patientOutput.value = '';
  imageInput.value = ''; ocrProgress.value = 0; ocrStatus.textContent = 'Sin imagen cargada';
});

document.querySelectorAll('.copyBtn').forEach(btn => btn.addEventListener('click', async () => {
  const el = document.getElementById(btn.dataset.copy);
  if (!el.value) return;
  await navigator.clipboard.writeText(el.value);
  const old = btn.textContent;
  btn.textContent = 'Copiado';
  setTimeout(() => btn.textContent = old, 1200);
}));

async function runOcr(file) {
  if (!file) return;
  ocrStatus.textContent = 'Leyendo imagen...';
  ocrProgress.value = 0;
  try {
    const result = await Tesseract.recognize(file, 'spa+eng', {
      logger: m => {
        if (m.status) ocrStatus.textContent = `${m.status}${m.progress ? ` ${Math.round(m.progress * 100)}%` : ''}`;
        if (m.progress) ocrProgress.value = m.progress;
      }
    });
    ocrText.value = result.data.text || '';
    ocrStatus.textContent = 'OCR completado. Revisa el texto antes de formatear.';
    format(ocrText.value);
  } catch (err) {
    console.error(err);
    ocrStatus.textContent = 'No se pudo leer la imagen. Prueba con una captura más nítida.';
  }
}

imageInput.addEventListener('change', e => runOcr(e.target.files[0]));
['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); }));
['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); }));
dropzone.addEventListener('drop', e => runOcr(e.dataTransfer.files[0]));
