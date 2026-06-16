const inputText = document.getElementById('inputText');
const ocrText = document.getElementById('ocrText');
const clinicalOutput = document.getElementById('clinicalOutput');
const patientOutput = document.getElementById('patientOutput');
const ocrStatus = document.getElementById('ocrStatus');
const ocrProgress = document.getElementById('ocrProgress');
const imageInput = document.getElementById('imageInput');
const dropzone = document.getElementById('dropzone');

const sample = `·Tratamiento al alta. Tome la medicación exactamente como se indica:
- omeprazol 20...: 1 cada 12 horas.
- pradaxa 150...: 1 en desayuno, 1 en cena.
- amiodarona 2...: 1 en desayuno.
- furosemida 4...: 2 en desayuno.
- trulicity 0,...: 1 cada 7 dias.
- trazodona 10...: 1 por la noche.
- rosuvastatin...: 1 en cena.
- bisoprolol 2...: 0,5 en desayuno.
- toujeo 300 u...: 35 en cena.
- valsartan /...: 1 en desayuno, 0,5 en cena.
- solinitrina...: 1 en desayuno.
- synjardy 12,...: 1 en desayuno, 1 en cena.
- lexatin 1.5m...: 1 por la noche.
- eplerenona 2...: 1 en desayuno.
- paracetamol...: 1 en desayuno, 1 en comida, 1 en cena.
- acido acetil...: 1 en comida.`;

// Diccionario editable de expansiones. La clave es el comienzo truncado que suele devolver el hospital.
// Mantener las claves en minúsculas, sin tildes si se desea más tolerancia.
const drugExpansions = [
  ['acido acetil', 'ácido acetilsalicílico 100 mg'],
  ['atorvastatin 4', 'atorvastatina 40 mg'],
  ['atorvastatin', 'atorvastatina'],
  ['rosuvastatin', 'rosuvastatina'],
  ['rosuvastatina 2', 'rosuvastatina 20 mg'],
  ['omeprazol 20', 'omeprazol 20 mg'],
  ['pradaxa 150', 'pradaxa 150 mg'],
  ['amiodarona 2', 'amiodarona 200 mg'],
  ['furosemida 4', 'furosemida 40 mg'],
  ['trulicity 0,', 'trulicity 0,75 mg'],
  ['trazodona 10', 'trazodona 100 mg'],
  ['bisoprolol 2', 'bisoprolol 2,5 mg'],
  ['bisoprolol 5', 'bisoprolol 5 mg'],
  ['toujeo 300 u', 'toujeo 300 unidades/ml'],
  ['valsartan /', 'valsartán / hidroclorotiazida'],
  ['valsartan', 'valsartán'],
  ['solinitrina', 'solinitrina'],
  ['synjardy 12,', 'synjardy 12,5/1000 mg'],
  ['lexatin 1.5m', 'lexatin 1,5 mg'],
  ['lexatin 1,5m', 'lexatin 1,5 mg'],
  ['eplerenona 2', 'eplerenona 25 mg'],
  ['paracetamol', 'paracetamol'],
  ['adiro 100', 'adiro 100 mg'],
  ['ezetimiba 10', 'ezetimiba 10 mg'],
  ['dapagliflozi', 'dapagliflozina'],
  ['doxazosina 8', 'doxazosina 8 mg'],
  ['eutirox 100', 'eutirox 100 mcg'],
  ['eutirox 88', 'eutirox 88 mcg'],
  ['metamizol 57', 'metamizol 575 mg'],
  ['bromazepam 1', 'bromazepam 1,5 mg']
];

function stripAccents(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function expandDrugName(name) {
  let cleaned = name
    .replace(/\.{2,}/g, '')      // elimina puntos suspensivos
    .replace(/\s+([/:])/g, '$1')
    .replace(/([/:])\s+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  const comparable = stripAccents(cleaned.toLowerCase());
  let best = null;
  for (const [prefix, expansion] of drugExpansions) {
    const key = stripAccents(prefix.toLowerCase());
    if (comparable.startsWith(key) && (!best || key.length > best.key.length)) {
      best = { key, expansion };
    }
  }
  return best ? best.expansion : cleaned;
}

function normalizeDoseText(text) {
  return text
    .replace(/!+/g, '')
    .replace(/\.{2,}/g, '')
    .replace(/\bdias\b/g, 'días')
    .replace(/\bsemanas\b/g, 'semanas')
    .replace(/,\s*-/g, '-') // corrige 1,-0 sin romper 0,5
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeLine(line) {
  let txt = line
    .replace(/^\s*[-–—]+\s*/u, '')
    .replace(/^\s*\(?[a-zA-Z]\)?\s*\)?\s*/u, '') // quita C), (C), D), etc. al inicio
    .replace(/\t/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!txt) return '';
  if (/^tratamiento\s+al\s+alta/i.test(txt) || /^tome\s+la\s+medicaci/i.test(txt)) return '';

  // Formato tipo: "omeprazol 20...: 1 cada 12 horas."
  const colon = txt.match(/^(.+?):\s*(.+)$/);
  if (colon) {
    const name = expandDrugName(colon[1]);
    const dose = normalizeDoseText(colon[2]);
    return `${name} (${dose})`;
  }

  // Formato tipo: "ADIRO 100 MG... (0-1-0-0)"
  const paren = txt.match(/^(.*?)\s*(\([^)]*\))\s*$/);
  if (paren) {
    const name = expandDrugName(paren[1]);
    const dose = normalizeDoseText(paren[2].replace(/[()]/g, ''));
    return `${name} (${dose})`;
  }

  return normalizeDoseText(expandDrugName(txt));
}

function extractItems(raw) {
  if (!raw || !raw.trim()) return [];
  const cleaned = raw
    .replace(/\r/g, '\n')
    .replace(/[•·]/g, '\n')
    .replace(/\t/g, ' ');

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
    if (!match) return `- ${item}.`;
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
