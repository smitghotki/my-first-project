/* ─────────────────────────────────────────
   CALC — Neon Chrome  |  script.js
───────────────────────────────────────── */

const expressionEl = document.getElementById('expression');
const resultEl     = document.getElementById('result');
const calcEl       = document.getElementById('calculator');

// ── State ──────────────────────────────
let state = {
  current:       '0',   // what's shown in main display
  previous:      '',    // left operand stored
  operator:      null,  // pending operator
  justEvaluated: false, // did we just press =
  freshOperand:  false  // next digit replaces current
};

// ── Render ─────────────────────────────
function render() {
  // Shrink font when number is long
  const len = state.current.length;
  if (len > 12) {
    expressionEl.style.fontSize = '1.2rem';
  } else if (len > 9) {
    expressionEl.style.fontSize = '1.5rem';
  } else if (len > 6) {
    expressionEl.style.fontSize = '1.85rem';
  } else {
    expressionEl.style.fontSize = '2.2rem';
  }

  expressionEl.textContent = state.current;

  // Show "previous op" hint in small display
  if (state.previous !== '' && state.operator) {
    resultEl.textContent = `${state.previous} ${state.operator}`;
  } else {
    resultEl.textContent = '';
  }
}

// ── Helpers ────────────────────────────
function popAnimate() {
  expressionEl.classList.remove('pop');
  void expressionEl.offsetWidth; // reflow
  expressionEl.classList.add('pop');
}

function shakeError() {
  calcEl.classList.remove('shake');
  void calcEl.offsetWidth;
  calcEl.classList.add('shake');
  state.current = 'Error';
  state.previous = '';
  state.operator = null;
  state.freshOperand = true;
  render();
}

function formatNumber(num) {
  // Avoid scientific notation for reasonable numbers; trim float noise
  if (!isFinite(num)) return 'Error';
  let s = parseFloat(num.toPrecision(12)).toString();
  return s;
}

// ── Action Handlers ────────────────────

function handleNumber(digit) {
  if (state.current === 'Error') { state.current = '0'; }

  if (state.freshOperand || state.justEvaluated) {
    state.current = digit === '.' ? '0.' : digit;
    state.freshOperand  = false;
    state.justEvaluated = false;
  } else {
    if (state.current === '0' && digit !== '.') {
      state.current = digit;
    } else if (digit === '.' && state.current.includes('.')) {
      return; // ignore duplicate decimal
    } else {
      if (state.current.replace('-', '').length >= 15) return; // cap length
      state.current += digit;
    }
  }
  popAnimate();
  render();
}

function handleOperator(op) {
  if (state.current === 'Error') return;

  // If we already have a pending operation, evaluate first (chaining)
  if (state.operator && !state.freshOperand) {
    const prev = parseFloat(state.previous);
    const curr = parseFloat(state.current);
    const res  = compute(prev, curr, state.operator);
    if (!isFinite(res)) { shakeError(); return; }
    state.current  = formatNumber(res);
    state.previous = state.current;
  } else {
    state.previous = state.current;
  }

  state.operator      = op;
  state.freshOperand  = true;
  state.justEvaluated = false;

  // Highlight active operator button
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.btn-op').forEach(b => {
    if (b.dataset.value === op) b.classList.add('active');
  });

  render();
}

function handleEquals() {
  if (!state.operator || state.current === 'Error') return;

  const prev = parseFloat(state.previous);
  const curr = parseFloat(state.current);
  const res  = compute(prev, curr, state.operator);

  if (!isFinite(res)) { shakeError(); return; }

  const formatted = formatNumber(res);

  // Show expression hint then result
  resultEl.textContent = `${state.previous} ${state.operator} ${state.current} =`;
  state.current       = formatted;
  state.previous      = '';
  state.operator      = null;
  state.justEvaluated = true;
  state.freshOperand  = false;

  // Remove active highlight
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));

  popAnimate();
  expressionEl.textContent = state.current;
  // result line stays
  if (state.current === '0') render(); else {
    const len = formatted.length;
    if (len > 12)     expressionEl.style.fontSize = '1.2rem';
    else if (len > 9) expressionEl.style.fontSize = '1.5rem';
    else if (len > 6) expressionEl.style.fontSize = '1.85rem';
    else              expressionEl.style.fontSize = '2.2rem';
  }
}

function handleClear() {
  state = {
    current: '0', previous: '', operator: null,
    justEvaluated: false, freshOperand: false
  };
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
  resultEl.textContent = '';
  render();
}

function handleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  popAnimate();
  render();
}

function handlePercent() {
  if (state.current === 'Error') return;
  const n = parseFloat(state.current);
  if (isNaN(n)) return;
  state.current = formatNumber(n / 100);
  popAnimate();
  render();
}

function handleDecimal() {
  handleNumber('.');
}

// ── Core Math ──────────────────────────
function compute(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? NaN : a / b;
    default:  return b;
  }
}

// ── Event Delegation ───────────────────
document.querySelector('.buttons').addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const action = btn.dataset.action;
  const value  = btn.dataset.value;

  switch (action) {
    case 'number':   handleNumber(value);    break;
    case 'operator': handleOperator(value);  break;
    case 'equals':   handleEquals();         break;
    case 'clear':    handleClear();          break;
    case 'sign':     handleSign();           break;
    case 'percent':  handlePercent();        break;
    case 'decimal':  handleDecimal();        break;
  }
});

// ── Keyboard Support ───────────────────
document.addEventListener('keydown', e => {
  const k = e.key;
  if (k >= '0' && k <= '9')          handleNumber(k);
  else if (k === '.')                 handleDecimal();
  else if (k === '+')                 handleOperator('+');
  else if (k === '-')                 handleOperator('−');
  else if (k === '*')                 handleOperator('×');
  else if (k === '/')                 { e.preventDefault(); handleOperator('÷'); }
  else if (k === 'Enter' || k === '=') handleEquals();
  else if (k === 'Escape')            handleClear();
  else if (k === '%')                 handlePercent();
  else if (k === 'Backspace') {
    if (state.current.length > 1 && !state.justEvaluated) {
      state.current = state.current.slice(0, -1) || '0';
    } else {
      state.current = '0';
    }
    popAnimate();
    render();
  }
});

// ── Init ───────────────────────────────
render();