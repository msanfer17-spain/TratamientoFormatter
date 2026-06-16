const inputText = document.getElementById('inputText');
const outputText = document.getElementById('outputText');
const drugCount = document.getElementById('drugCount');
const copyOutput = document.getElementById('copyOutput');
const clearAll = document.getElementById('clearAll');
const loadExample = document.getElementById('loadExample');
const toast = document.getElementById('toast');

const options = {
  stripCodes: document.getElementById('stripCodes'),
  lowercase: document.getElementById('lowercase'),
  fixAccidentalCommas: document.getElementById('fixAccidentalCommas'),
  removeEllipsisSpaces: document.getElementById('removeEllipsisSpaces'),
};

const exampleTreatment = `C) DAFLON 500 M... (0-0-1-0)

(C) FOSTER 200 M... (2-0-2-0)

(C) UNIVERSAL-CH... (1 cada 4 mes)

(D) TRAMADOL/PAR... (1-0-0-1)

(D) METAMIZOL 57... (1-1-1-0)

(D) PARACETAMOL ... (1-0-1-0)

(A) BROMAZEPAM 1... (0-0-0-1)

(C) PLANTAGO OVA... (1-0-0-0)

(C) EUTIROX 100 ... (2 cada 1 semanas)

(C) EUTIROX 88 M... (1,-0-0-0)

(C) MINOXIDIL BI... (1 cada 24 horas)

(C) FARMALASTIC ... (1 cada 6 mes)

(C) DOXAZOSINA 8... (0-0-0,5-0)

(C) LORAZEPAM 1 ... (1 cada 3 dias)

(C) DAPAGLIFLOZI... (1-0-0-0)

(C) ATROALDO 20 ... (2-2-2-0)

(C) IDEOS 500 MG... (0-1-0-0)

(C) FUROSEMIDA 4... (1-0-0-0)

(C) ADIRO 100 MG... (0-1-0-0)

(C) OLMESARTAN 4... (0-0-1-0)

(C) BISOPROLOL 5... (1-0-0-0)

(D) ESOMEPRAZOL ... (1-0-1-0)

(C) EZETIMIBA 10... (1-0-0-0)

(C) CAFINITRINA ... (3 cada 1 semanas)`;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 1800);
}

function normalizeLine(line) {
  let cleaned = line.trim();

  if (!cleaned) return '';

  if (options.stripCodes.checked) {
    // Elimina prefijos administrativos habituales: C), (C), D), (D), A), (A), etc.
    cleaned = cleaned.replace(/^\(?\s*[a-z]\s*\)?\s+/i, '');
  }

  if (options.removeEllipsisSpaces.checked) {
    cleaned = cleaned
      .replace(/\s+/g, ' ')
      .replace(/\s+\.\.\./g, '...')
      .replace(/\.\.\.\s+/g, '... ')
      .replace(/\s+\(/g, ' (')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')');
  }

  if (options.fixAccidentalCommas.checked) {
    // Corrige solo comas claramente accidentales antes de un guion: 1,-0 -> 1-0.
    // No cambia decimales válidos como 0,5.
    cleaned = cleaned.replace(/(\d),-/g, '$1-');
  }

  if (options.lowercase.checked) {
    cleaned = cleaned.toLocaleLowerCase('es-ES');
  }

  return cleaned;
}

function formatTreatment(rawText) {
  const items = rawText
    .split(/\n+/)
    .map(normalizeLine)
    .filter(Boolean);

  return {
    text: items.join('; '),
    count: items.length,
  };
}

function updateOutput() {
  const formatted = formatTreatment(inputText.value);
  outputText.value = formatted.text;
  drugCount.textContent = String(formatted.count);
  localStorage.setItem('tratamientoFormatter.input', inputText.value);
}

inputText.addEventListener('input', updateOutput);
Object.values(options).forEach(option => option.addEventListener('change', updateOutput));

copyOutput.addEventListener('click', async () => {
  if (!outputText.value.trim()) {
    showToast('No hay texto para copiar');
    return;
  }

  try {
    await navigator.clipboard.writeText(outputText.value);
    showToast('Tratamiento copiado');
  } catch (error) {
    outputText.select();
    document.execCommand('copy');
    showToast('Tratamiento copiado');
  }
});

clearAll.addEventListener('click', () => {
  inputText.value = '';
  updateOutput();
  inputText.focus();
});

loadExample.addEventListener('click', () => {
  inputText.value = exampleTreatment;
  updateOutput();
});

const savedInput = localStorage.getItem('tratamientoFormatter.input');
if (savedInput) {
  inputText.value = savedInput;
  updateOutput();
}
