const WHEEL_SIZE = 300;
const MAX_SLOTS = 52;

const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');
const spinButton = document.getElementById('spinButton');

let wheelContents = [];
let isSpinning = false;
let currentAngleRad = 0;
let spinIntervalId = null;
let rafId = null;

function getDateNumber() {
  const active =
    typeof window !== 'undefined' && typeof window.getSpinDate === 'function'
      ? window.getSpinDate()
      : null;

  let dd;
  let mm;
  let yy;

  if (active && active.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(active.isoDate)) {
    const [yyyy, month, day] = active.isoDate.split('-');
    dd = day;
    mm = month;
    yy = yyyy.slice(-2);
  } else {
    const now = new Date();
    dd = String(now.getDate()).padStart(2, '0');
    mm = String(now.getMonth() + 1).padStart(2, '0');
    yy = String(now.getFullYear()).slice(-2);
  }

  return parseInt(`${dd}${mm}${yy}`, 10);
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isUgly(n) {
  const s = String(n);
  if (['10000', '20000', '30000', '40000', '50000', '99999'].includes(s)) {
    return true;
  }
  if (['11111', '22222', '33333', '44444', '55555'].includes(s)) {
    return true;
  }
  if (s === '12345' || s === '54321') {
    return true;
  }
  if (s.endsWith('000') || s.endsWith('999')) {
    return true;
  }
  return false;
}

function randomFiltered(min, max, exclude) {
  let n = 0;
  let tries = 0;
  do {
    n = rand(min, max);
    tries += 1;
    if (tries > 2000) return null;
  } while (exclude.includes(n) || isUgly(n));
  return n;
}

function generateRows(dateNum) {
  let digits;
  let minVal;
  let maxVal;

  if (dateNum > 39996) {
    digits = 5;
    minVal = 9000;
    maxVal = 99999;
  } else {
    digits = 4;
    minVal = 2000;
    maxVal = 9999;
  }

  // --- 4 ROW MODE ---
  for (let attempt = 0; attempt < 800; attempt += 1) {
    const rows = [];

    const r1 = randomFiltered(minVal, maxVal, []);
    if (!r1) continue;
    rows.push(r1);

    const remaining = dateNum - r1;
    const partMin = minVal * 3;
    const partMax = maxVal * 3;
    if (remaining < partMin || remaining > partMax) continue;

    const r2 = randomFiltered(minVal, maxVal, rows);
    if (!r2) continue;
    rows.push(r2);

    const r3 = randomFiltered(minVal, maxVal, rows);
    if (!r3) continue;
    rows.push(r3);

    const r4 = remaining - r2 - r3;
    if (r4 < minVal || r4 > maxVal) continue;
    if (isUgly(r4)) continue;
    if (rows.includes(r4)) continue;

    rows.push(r4);
    return rows.map((n) => n.toString().padStart(digits, '0'));
  }

  // --- 3 ROW MODE ---
  for (let attempt = 0; attempt < 800; attempt += 1) {
    const rows = [];

    const r1 = randomFiltered(minVal, maxVal, []);
    if (!r1) continue;
    rows.push(r1);

    const r2 = randomFiltered(minVal, maxVal, rows);
    if (!r2) continue;
    rows.push(r2);

    const r3 = dateNum - r1 - r2;
    if (r3 < minVal || r3 > maxVal) continue;
    if (isUgly(r3)) continue;
    if (rows.includes(r3)) continue;

    rows.push(r3);
    return rows.map((n) => n.toString().padStart(digits, '0'));
  }

  // --- 5 ROW MODE ---
  if (dateNum > minVal * 5) {
    for (let attempt = 0; attempt < 800; attempt += 1) {
      const rows = [];
      let sum = 0;

      for (let i = 0; i < 4; i += 1) {
        const r = randomFiltered(minVal, maxVal, rows);
        if (!r) continue;
        rows.push(r);
        sum += r;
      }

      const r5 = dateNum - sum;
      if (r5 < minVal || r5 > maxVal) continue;
      if (isUgly(r5)) continue;
      if (rows.includes(r5)) continue;

      rows.push(r5);
      return rows.map((n) => n.toString().padStart(digits, '0'));
    }
  }

  // --- SAFE FALLBACK ---
  return [
    String(minVal).padStart(digits, '0'),
    String(minVal).padStart(digits, '0'),
    String(minVal).padStart(digits, '0'),
  ];
}

function buildSlotContents(rows) {
  const slots = Array(MAX_SLOTS).fill('');
  const arcSize = MAX_SLOTS / rows.length;
  const offset = Math.floor(Math.random() * 4);

  for (let i = 0; i < rows.length; i += 1) {
    const base = Math.floor(i * arcSize + arcSize / 2);
    const start = (base + offset) % MAX_SLOTS;
    const digits = rows[i].split('');
    for (let k = 0; k < digits.length; k += 1) {
      slots[(start + k) % MAX_SLOTS] = digits[k];
    }
  }
  return slots;
}

function drawWheel(rotationRad) {
  const dpr = window.devicePixelRatio || 1;
  const targetSize = WHEEL_SIZE * dpr;
  if (canvas.width !== targetSize || canvas.height !== targetSize) {
    canvas.width = targetSize;
    canvas.height = targetSize;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

  const cx = WHEEL_SIZE / 2;
  const cy = WHEEL_SIZE / 2;

  ctx.translate(cx, cy);
  ctx.rotate(rotationRad);

  // Wheel base circle
  ctx.beginPath();
  ctx.arc(0, 0, WHEEL_SIZE / 2 - 3, 0, Math.PI * 2);
  ctx.fillStyle = '#f9f9f9';
  ctx.fill();

  // Outer ring
  ctx.beginPath();
  ctx.arc(0, 0, WHEEL_SIZE / 2 - 3, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ff6600';
  ctx.stroke();

  // Inner ring
  ctx.beginPath();
  ctx.arc(0, 0, (WHEEL_SIZE * 0.7) / 2, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ff6600';
  ctx.stroke();

  // Slots
  const slotCount = wheelContents.length || 1;
  const radius = WHEEL_SIZE / 2 - 30;

  ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < wheelContents.length; i += 1) {
    const content = wheelContents[i];
    if (!content) continue;

    const angle = (2 * Math.PI * i) / slotCount;
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.roundRect(-10, -10, 20, 20, 4);
    ctx.fill();

    ctx.fillStyle = '#222';
    ctx.fillText(content, 0, 0.5);
    ctx.restore();
  }

  ctx.restore();
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function handleSpin() {
  if (isSpinning) return;
  isSpinning = true;

  const dateNum = getDateNumber();
  const rows = generateRows(dateNum);
  const finalContents = buildSlotContents(rows);
  const slotCount = finalContents.length;

  if (spinIntervalId) {
    clearInterval(spinIntervalId);
    spinIntervalId = null;
  }
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  wheelContents = Array.from({ length: slotCount }, () =>
    String(Math.floor(Math.random() * 10))
  );
  drawWheel(currentAngleRad);

  spinIntervalId = setInterval(() => {
    wheelContents = wheelContents.map(() =>
      String(Math.floor(Math.random() * 10))
    );
    drawWheel(currentAngleRad);
  }, 80);

  const startAngle = currentAngleRad;
  const totalRotationRad = (2 + Math.random() * 2) * Math.PI * 2;
  const duration = 2200;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutCubic(progress);

    currentAngleRad = startAngle + totalRotationRad * eased;
    drawWheel(currentAngleRad);

    if (progress < 1) {
      rafId = requestAnimationFrame(step);
    } else {
      clearInterval(spinIntervalId);
      spinIntervalId = null;
      rafId = null;
      wheelContents = finalContents;
      drawWheel(currentAngleRad);
      isSpinning = false;
    }
  }

  rafId = requestAnimationFrame(step);
}

window.addEventListener('spin:datechange', () => {
  if (!isSpinning) {
    const rows = generateRows(getDateNumber());
    wheelContents = buildSlotContents(rows);
    drawWheel(currentAngleRad);
  }
});

spinButton.addEventListener('click', handleSpin);
drawWheel(currentAngleRad);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}
