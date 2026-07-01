/* ============================================
   VIRTUAL CHEMISTRY LABORATORY — SCRIPT
   Mohr's Method: Chloride Ion Determination
   ============================================ */

// ========== STATE ==========
const state = {
  darkMode: localStorage.getItem('vcl-dark') === 'true',
  soundOn: localStorage.getItem('vcl-sound') !== 'false',
  labStep: 1,
  buretteVolume: 0,
  buretteFilled: false,
  sampleAdded: false,
  endpointReached: false,
  endpointVolume: 0, // calculated from config
  sampleVolume: 20,  // mL — user configurable
  normality: 0.02,   // N — user configurable
  blankCorrection: 0.10, // mL — user configurable
  quizIndex: 0,
  quizScore: 0,
  quizAnswered: false,
  achievements: JSON.parse(localStorage.getItem('vcl-achievements') || '[]'),
  sectionsVisited: JSON.parse(localStorage.getItem('vcl-sections') || '[]'),
};

// ========== INIT ==========
document.addEventListener('DOMContentLoaded', () => {
  // Dark mode
  if (state.darkMode) document.body.classList.add('dark-mode');
  updateThemeIcon();

  // Sound icon
  updateSoundIcon();

  // Generate random endpoint volume for this session (based on random chloride 80-220 mg/L, sample 20mL, N 0.02)
  const randomChloride = 80 + Math.random() * 140;
  const defaultCalculatedV = (randomChloride * 20) / (0.02 * 35.5 * 1000);
  state.endpointVolume = +defaultCalculatedV.toFixed(2);

  // Update instruction banner
  updateInstructionBanner();

  // Setup
  setupNavigation();
  setupRevealAnimations();
  setupProgressBar();
  setupLabSteps();
  drawLab();
  loadQuiz();
  drawObsChart();
});

// ========== THEME ==========
document.getElementById('themeToggle').addEventListener('click', () => {
  state.darkMode = !state.darkMode;
  document.body.classList.toggle('dark-mode');
  localStorage.setItem('vcl-dark', state.darkMode);
  updateThemeIcon();
  drawLab();
  drawObsChart();
});

function updateThemeIcon() {
  document.getElementById('themeToggle').textContent = state.darkMode ? '☀️' : '🌙';
}

// ========== SOUND ==========
document.getElementById('soundToggle').addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  localStorage.setItem('vcl-sound', state.soundOn);
  updateSoundIcon();
});

function updateSoundIcon() {
  document.getElementById('soundToggle').textContent = state.soundOn ? '🔊' : '🔇';
}

function playSound(type) {
  if (!state.soundOn) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = 0.08;

    switch (type) {
      case 'click':
        osc.frequency.value = 800;
        gain.gain.value = 0.05;
        osc.start(); osc.stop(ctx.currentTime + 0.05);
        break;
      case 'pour':
        osc.frequency.value = 200;
        osc.type = 'sine';
        gain.gain.value = 0.04;
        osc.start(); osc.stop(ctx.currentTime + 0.3);
        break;
      case 'drop':
        osc.frequency.value = 1200;
        osc.type = 'sine';
        gain.gain.value = 0.03;
        osc.start(); osc.stop(ctx.currentTime + 0.08);
        break;
      case 'success':
        osc.frequency.value = 523;
        osc.type = 'sine';
        osc.start();
        osc.frequency.setValueAtTime(659, ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        osc.stop(ctx.currentTime + 0.5);
        break;
      case 'error':
        osc.frequency.value = 200;
        osc.type = 'square';
        gain.gain.value = 0.04;
        osc.start(); osc.stop(ctx.currentTime + 0.2);
        break;
    }
  } catch (e) { /* silent */ }
}

// ========== NAVIGATION ==========
function setupNavigation() {
  const hamburger = document.getElementById('navHamburger');
  const links = document.getElementById('navLinks');

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    links.classList.toggle('mobile-open');
  });

  // Close mobile menu on link click
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('active');
      links.classList.remove('mobile-open');
    });
  });

  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 50);
  });

  // Active section highlighting
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-links a');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
        // Track visited sections
        if (!state.sectionsVisited.includes(id)) {
          state.sectionsVisited.push(id);
          localStorage.setItem('vcl-sections', JSON.stringify(state.sectionsVisited));
          if (state.sectionsVisited.length === 5) {
            showAchievement('🔍', 'Explorer', 'Visited 5 sections!');
          }
          if (state.sectionsVisited.length >= 10) {
            showAchievement('🌟', 'Completionist', 'Visited all sections!');
          }
        }
      }
    });
  }, { threshold: 0.3, rootMargin: `-${parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'))}px 0px 0px 0px` });

  sections.forEach(s => observer.observe(s));
}

// ========== PROGRESS BAR ==========
function setupProgressBar() {
  const bar = document.getElementById('progressBar');
  window.addEventListener('scroll', () => {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const pct = (window.scrollY / total) * 100;
    bar.style.width = pct + '%';
  });
}

// ========== REVEAL ANIMATIONS ==========
function setupRevealAnimations() {
  const reveals = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
      }
    });
  }, { threshold: 0.1 });
  reveals.forEach(el => observer.observe(el));
}

// ========== LAB STEP CLICK HANDLERS ==========
function setupLabSteps() {
  document.querySelectorAll('.lab-step').forEach(el => {
    el.addEventListener('click', () => {
      const clickedStep = parseInt(el.dataset.step);
      playSound('click');

      // If experiment is complete
      if (state.endpointReached) {
        setFeedback('✅ Experiment complete! Click "Reset" to start a new trial.');
        return;
      }

      // If clicking the current active step — trigger its action
      if (clickedStep === state.labStep) {
        if (state.titrating) {
          addDrop();
        } else {
          labAction();
        }
        return;
      }

      // If clicking a completed step
      if (el.classList.contains('completed')) {
        const stepNames = {
          1: 'Fill Burette',
          2: 'Pipette Sample',
          3: 'Add Indicator',
          4: 'Titration',
          5: 'Observe Colour Change'
        };
        setFeedback(`✅ Step ${clickedStep} (${stepNames[clickedStep]}) is already completed.`);
        return;
      }

      // If clicking a future step
      const currentStepName = {
        1: 'Fill the burette',
        2: 'Pipette the sample',
        3: 'Add the indicator',
        4: 'Start the titration',
        5: 'Continue adding drops'
      };
      setFeedback(`⏳ Complete step ${state.labStep} first: ${currentStepName[state.labStep] || 'current step'}.`, 'error');
    });
  });
}

// ========== LAB CONFIG ==========
function applyLabConfig() {
  // Only allow config changes before titration starts
  if (state.buretteFilled) {
    setFeedback('⚠️ Reset the experiment first to change settings.', 'error');
    playSound('error');
    return;
  }

  const sampleVol = parseFloat(document.getElementById('sampleVolInput').value);
  const normality = parseFloat(document.getElementById('normalityInput').value);
  const chlorideInput = parseFloat(document.getElementById('chlorideInput').value);

  // Read blank correction from the blank table inputs
  const blankInit = parseFloat(document.getElementById('blankInit').value) || 0;
  const blankFinal = parseFloat(document.getElementById('blankFinal').value) || 0;
  const blankCorr = +(blankFinal - blankInit).toFixed(2);

  // Validate
  if (!sampleVol || sampleVol < 5 || sampleVol > 100) {
    setFeedback('❌ Sample volume must be between 5–100 mL.', 'error');
    playSound('error');
    return;
  }
  if (!normality || normality < 0.001 || normality > 1) {
    setFeedback('❌ Normality must be between 0.001–1 N.', 'error');
    playSound('error');
    return;
  }

  // Calculate temporary endpoint volume to validate against burette capacity
  let tempEndpoint = 0;
  if (chlorideInput && chlorideInput > 0) {
    const calculatedV = (chlorideInput * sampleVol) / (normality * 35.5 * 1000);
    // Add ±5% random variation to simulate real measurement
    const variation = 0.95 + Math.random() * 0.1;
    tempEndpoint = +(calculatedV * variation).toFixed(2);
  } else {
    // Generate realistic random chloride concentration (80 to 220 mg/L)
    const randomChloride = 80 + Math.random() * 140;
    const calculatedV = (randomChloride * sampleVol) / (normality * 35.5 * 1000);
    tempEndpoint = +calculatedV.toFixed(2);
  }

  // Check if endpoint exceeds 50 mL burette capacity
  if (tempEndpoint > 50) {
    setFeedback(`❌ Calculated endpoint volume (${tempEndpoint} mL) exceeds the 50 mL burette capacity. Please increase AgNO₃ normality or decrease the sample volume to keep it within 50 mL.`, 'error');
    playSound('error');
    return;
  }

  state.sampleVolume = sampleVol;
  state.normality = normality;
  state.blankCorrection = blankCorr;
  state.endpointVolume = tempEndpoint;

  // Auto-fill calculator fields
  document.getElementById('calcN').value = normality;
  document.getElementById('calcS').value = sampleVol;

  // Sync sample volume in observation table
  document.querySelectorAll('.sample-vol-cell').forEach(cell => {
    cell.textContent = sampleVol;
  });

  playSound('success');
  setFeedback(`✅ Settings applied — Sample: ${sampleVol} mL, AgNO₃: ${normality} N. Ready to begin!`, 'success');
  updateInstructionBanner();
}

function updateInstructionBanner() {
  const badge = document.getElementById('libStepBadge');
  const text = document.getElementById('libText');
  if (!badge || !text) return;

  const instructions = {
    1: `Click "🧪 Fill Burette" to fill with ${state.normality}N AgNO₃.`,
    2: `Pipette ${state.sampleVolume} mL water sample into the conical flask.`,
    3: 'Add 1 mL of K₂CrO₄ indicator to the flask.',
    4: 'Click "💧 Add Drop" repeatedly to titrate drop by drop.',
    5: '⚠️ Near endpoint — add drops very carefully!',
    6: '🎉 Endpoint reached! Record your observation.'
  };

  badge.textContent = `Step ${state.labStep}`;
  text.textContent = instructions[state.labStep] || 'Follow the steps.';
}

// ========== VIRTUAL LAB ==========
let labCanvas, labCtx;

function drawLab() {
  labCanvas = document.getElementById('labCanvas');
  if (!labCanvas) return;
  labCtx = labCanvas.getContext('2d');

  // Responsive sizing
  const rect = labCanvas.parentElement.getBoundingClientRect();
  labCanvas.width = Math.min(rect.width, 800);
  labCanvas.height = 450;

  const w = labCanvas.width;
  const h = labCanvas.height;
  const isDark = state.darkMode;

  // Clear
  labCtx.clearRect(0, 0, w, h);

  // Lab bench surface
  const benchY = h - 60;
  labCtx.fillStyle = isDark ? '#1a2332' : '#e8ecf1';
  labCtx.fillRect(0, benchY, w, 60);
  labCtx.strokeStyle = isDark ? '#2a3a4e' : '#c8d0da';
  labCtx.lineWidth = 1;
  labCtx.beginPath();
  labCtx.moveTo(0, benchY);
  labCtx.lineTo(w, benchY);
  labCtx.stroke();

  // Grid lines
  labCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
  for (let i = 0; i < w; i += 40) {
    labCtx.beginPath(); labCtx.moveTo(i, 0); labCtx.lineTo(i, benchY); labCtx.stroke();
  }
  for (let i = 0; i < benchY; i += 40) {
    labCtx.beginPath(); labCtx.moveTo(0, i); labCtx.lineTo(w, i); labCtx.stroke();
  }

  // Draw burette stand
  const bx = w / 2 - 80;
  const by = 30;
  // Stand base
  labCtx.fillStyle = isDark ? '#4a5568' : '#8899aa';
  labCtx.fillRect(bx - 50, benchY - 10, 100, 10);
  // Stand rod
  labCtx.fillRect(bx - 3, by, 6, benchY - by - 10);
  // Clamp
  labCtx.fillRect(bx, by + 20, 120, 6);

  // Burette
  const buretteX = bx + 120;
  const buretteTop = by + 10;
  const buretteHeight = 180;
  const buretteWidth = 16;

  // Burette body
  labCtx.strokeStyle = isDark ? '#8899aa' : '#667788';
  labCtx.lineWidth = 1.5;
  labCtx.strokeRect(buretteX - buretteWidth/2, buretteTop, buretteWidth, buretteHeight);

  // Burette top
  labCtx.fillStyle = isDark ? '#4a5568' : '#8899aa';
  labCtx.fillRect(buretteX - buretteWidth/2 - 4, buretteTop - 8, buretteWidth + 8, 8);

  // Liquid in burette
  if (state.buretteFilled) {
    const fillPct = 1 - (state.buretteVolume / 50);
    const fillH = buretteHeight * fillPct;
    const fillY = buretteTop + (buretteHeight - fillH);

    const grad = labCtx.createLinearGradient(buretteX, fillY, buretteX, buretteTop + buretteHeight);
    grad.addColorStop(0, 'rgba(180, 180, 200, 0.6)');
    grad.addColorStop(1, 'rgba(180, 180, 200, 0.3)');
    labCtx.fillStyle = grad;
    labCtx.fillRect(buretteX - buretteWidth/2 + 1, fillY, buretteWidth - 2, fillH);
  }

  // Graduation marks
  for (let i = 0; i <= 50; i += 5) {
    const y = buretteTop + (i / 50) * buretteHeight;
    const len = i % 10 === 0 ? 10 : 5;
    labCtx.strokeStyle = isDark ? '#667788' : '#99aabb';
    labCtx.lineWidth = 0.5;
    labCtx.beginPath();
    labCtx.moveTo(buretteX + buretteWidth/2, y);
    labCtx.lineTo(buretteX + buretteWidth/2 + len, y);
    labCtx.stroke();
    if (i % 10 === 0) {
      labCtx.fillStyle = isDark ? '#8899aa' : '#667788';
      labCtx.font = '9px Inter';
      labCtx.fillText(i.toString(), buretteX + buretteWidth/2 + 12, y + 3);
    }
  }

  // Stopcock
  const scy = buretteTop + buretteHeight + 5;
  labCtx.fillStyle = isDark ? '#4a5568' : '#8899aa';
  labCtx.fillRect(buretteX - 10, scy, 20, 8);
  // Tip
  labCtx.beginPath();
  labCtx.moveTo(buretteX - 2, scy + 8);
  labCtx.lineTo(buretteX + 2, scy + 8);
  labCtx.lineTo(buretteX, scy + 25);
  labCtx.closePath();
  labCtx.fillStyle = isDark ? '#4a5568' : '#8899aa';
  labCtx.fill();

  // Dropping animation
  if (state.titrating && state.buretteFilled && !state.endpointReached) {
    labCtx.fillStyle = 'rgba(180,180,200,0.7)';
    const dropY = scy + 25 + (Date.now() % 500) / 500 * 50;
    labCtx.beginPath();
    labCtx.ellipse(buretteX, dropY, 2, 3, 0, 0, Math.PI * 2);
    labCtx.fill();
  }

  // Conical Flask
  const fx = buretteX;

  // Magnetic Stirrer Plate
  const plateW = 120;
  const plateH = 14;
  labCtx.fillStyle = isDark ? '#334155' : '#cbd5e1';
  labCtx.fillRect(fx - plateW/2, benchY - plateH, plateW, plateH);
  labCtx.fillStyle = isDark ? '#1e293b' : '#94a3b8';
  labCtx.fillRect(fx - plateW/2, benchY - plateH, plateW, 4); // top surface
  // Stirrer dial
  labCtx.fillStyle = isDark ? '#0f172a' : '#64748b';
  labCtx.beginPath();
  labCtx.arc(fx + 30, benchY - plateH/2 + 2, 4, 0, Math.PI * 2);
  labCtx.fill();

  const fy = benchY - plateH; // Flask sits on top of the plate
  const fNeckW = 20;
  const fBaseW = 100;
  const fHeight = 130;
  const fNeckH = 40;

  // Flask body (trapezoid + neck)
  labCtx.beginPath();
  labCtx.moveTo(fx - fNeckW/2, fy - fHeight); // top-left of neck
  labCtx.lineTo(fx + fNeckW/2, fy - fHeight); // top-right of neck
  labCtx.lineTo(fx + fNeckW/2, fy - fHeight + fNeckH); // bottom-right of neck
  labCtx.lineTo(fx + fBaseW/2, fy - 5); // bottom-right of body
  labCtx.lineTo(fx - fBaseW/2, fy - 5); // bottom-left of body
  labCtx.lineTo(fx - fNeckW/2, fy - fHeight + fNeckH); // bottom-left of neck
  labCtx.closePath();
  labCtx.strokeStyle = isDark ? '#8899aa' : '#667788';
  labCtx.lineWidth = 1.5;
  labCtx.stroke();

  // Liquid in flask
  if (state.sampleAdded) {
    const liqH = 60;
    const liqY = fy - 5 - liqH;
    const liqTopW = fBaseW * 0.6;

    // Determine liquid color based on state
    let liqColor;
    if (state.endpointReached) {
      liqColor = 'rgba(180, 80, 60, 0.7)'; // reddish-brown
    } else if (state.buretteVolume > 0 && state.indicatorAdded) {
      // Gradually change from yellow to more opaque as titration progresses
      const progress = state.buretteVolume / state.endpointVolume;
      if (progress > 0.9) {
        const t = (progress - 0.9) / 0.1;
        const r = Math.round(240 + t * (180 - 240));
        const g = Math.round(200 - t * 120);
        const b = Math.round(50 + t * 10);
        liqColor = `rgba(${r}, ${g}, ${b}, 0.6)`;
      } else {
        liqColor = 'rgba(240, 200, 50, 0.5)';
      }
    } else if (state.indicatorAdded) {
      liqColor = 'rgba(240, 200, 50, 0.5)'; // yellow from indicator
    } else {
      liqColor = 'rgba(200, 220, 240, 0.4)'; // clear water
    }

    labCtx.beginPath();
    labCtx.moveTo(fx - liqTopW/2, liqY);
    labCtx.lineTo(fx + liqTopW/2, liqY);
    labCtx.lineTo(fx + fBaseW/2 - 2, fy - 6);
    labCtx.lineTo(fx - fBaseW/2 + 2, fy - 6);
    labCtx.closePath();
    labCtx.fillStyle = liqColor;
    labCtx.fill();

    // Magnetic stirrer (Stir bar) inside the flask
    const stirrerW = 24;
    const stirrerH = 6;
    const stirrerY = fy - 9;
    let currentW = stirrerW;
    // Animate spinning if titrating
    if (state.titrating && !state.endpointReached) {
      currentW = Math.max(2, stirrerW * Math.abs(Math.cos(Date.now() * 0.015)));
    }
    labCtx.fillStyle = isDark ? '#e2e8f0' : '#ffffff';
    labCtx.beginPath();
    labCtx.ellipse(fx, stirrerY, currentW / 2, stirrerH / 2, 0, 0, Math.PI * 2);
    labCtx.fill();
    labCtx.lineWidth = 1;
    labCtx.strokeStyle = isDark ? '#94a3b8' : '#999999';
    labCtx.stroke();

    // White precipitate particles (AgCl) if titrating
    if (state.buretteVolume > 0 && state.indicatorAdded) {
      const numParticles = Math.min(Math.floor(state.buretteVolume * 3), 40);
      for (let i = 0; i < numParticles; i++) {
        const px = fx - fBaseW/2 + 20 + Math.sin(i * 7.3 + Date.now() * 0.001) * (fBaseW - 40) * 0.5 + (fBaseW - 40) * 0.5;
        const py = liqY + 10 + (i * 13 % liqH) * 0.8;
        labCtx.fillStyle = state.endpointReached ? 'rgba(180, 80, 60, 0.5)' : 'rgba(255, 255, 255, 0.6)';
        labCtx.beginPath();
        labCtx.arc(px, py, 1.5 + Math.random(), 0, Math.PI * 2);
        labCtx.fill();
      }
    }
  }

  // Flask opening rim
  labCtx.fillStyle = isDark ? '#4a5568' : '#8899aa';
  labCtx.fillRect(fx - fNeckW/2 - 4, fy - fHeight - 4, fNeckW + 8, 4);

  // Labels
  labCtx.fillStyle = isDark ? '#8899aa' : '#667788';
  labCtx.font = '11px Inter';
  labCtx.textAlign = 'center';
  labCtx.fillText('Burette (AgNO₃)', buretteX, buretteTop - 16);
  
  // Shift flask label down below the stirrer plate
  const labelY = benchY + 18; 
  labCtx.fillText('Conical Flask', fx, labelY);
  if (state.sampleAdded && !state.indicatorAdded) {
    labCtx.fillText('Water Sample', fx, labelY + 14);
  } else if (state.indicatorAdded) {
    labCtx.fillText('Sample + K₂CrO₄', fx, labelY + 14);
  }

  // Endpoint celebration particles
  if (state.endpointReached) {
    const time = Date.now() * 0.003;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + time;
      const radius = 60 + Math.sin(time * 2 + i) * 20;
      const px = fx + Math.cos(angle) * radius;
      const py = (fy - fHeight/2) + Math.sin(angle) * radius * 0.5;
      labCtx.fillStyle = `hsla(${i * 30}, 80%, 60%, ${0.4 + Math.sin(time + i) * 0.2})`;
      labCtx.beginPath();
      labCtx.arc(px, py, 3, 0, Math.PI * 2);
      labCtx.fill();
    }
  }

  // Animation loop if titrating or endpoint
  if ((state.titrating && !state.endpointReached) || state.endpointReached) {
    requestAnimationFrame(drawLab);
  }
}

function setLabStep(step) {
  state.labStep = step;
  document.querySelectorAll('.lab-step').forEach(el => {
    const s = parseInt(el.dataset.step);
    el.classList.remove('active', 'completed');
    if (s === step) el.classList.add('active');
    if (s < step) el.classList.add('completed');
  });
}

function setFeedback(text, type = '') {
  const fb = document.getElementById('labFeedback');
  fb.querySelector('.feedback-text').textContent = text;
  fb.className = 'lab-feedback' + (type ? ' ' + type : '');
  fb.querySelector('.feedback-icon').textContent = type === 'success' ? '✅' : type === 'error' ? '❌' : '🔬';
}

function labAction() {
  const btn = document.getElementById('labActionBtn');
  const dropBtn = document.getElementById('addDropBtn');

  switch (state.labStep) {
    case 1: // Fill burette
      state.buretteFilled = true;
      state.buretteVolume = 0;
      // Lock config panel
      document.getElementById('labConfig').classList.add('disabled');
      playSound('pour');
      setFeedback(`Burette filled with ${state.normality}N AgNO₃ solution. Now pipette the sample.`, 'success');
      btn.textContent = '🧫 Pipette Sample';
      setLabStep(2);
      updateInstructionBanner();
      drawLab();
      break;

    case 2: // Add sample
      state.sampleAdded = true;
      playSound('pour');
      setFeedback(`${state.sampleVolume} mL water sample transferred to conical flask. Add 1 mL indicator.`, 'success');
      btn.textContent = '🟡 Add Indicator';
      setLabStep(3);
      updateInstructionBanner();
      drawLab();
      break;

    case 3: // Add indicator
      state.indicatorAdded = true;
      playSound('click');
      setFeedback('1 mL K₂CrO₄ indicator added — solution turns bright yellow. Begin titration!', 'success');
      btn.textContent = '▶️ Start Titration';
      setLabStep(4);
      updateInstructionBanner();
      drawLab();
      break;

    case 4: // Start titration
      state.titrating = true;
      playSound('click');
      setFeedback('Open the stopcock slowly. Use "Start Flow" or "Add Drop" to release AgNO₃.');
      btn.style.display = 'none';
      dropBtn.style.display = 'inline-flex';

      // Also show flow and add1mL buttons
      const add1mLBtn = document.getElementById('add1mLBtn');
      if (add1mLBtn) add1mLBtn.style.display = 'inline-flex';
      const flowBtnEl = document.getElementById('flowBtn');
      if (flowBtnEl) flowBtnEl.style.display = 'inline-flex';

      setLabStep(4);
      updateInstructionBanner();
      drawLab();
      break;
  }
}

function addDrop() {
  if (!state.titrating || state.endpointReached) return;

  const dropSize = 0.05; // precise drop size
  state.buretteVolume = +(state.buretteVolume + dropSize).toFixed(2);

  document.getElementById('buretteReading').textContent = state.buretteVolume.toFixed(2) + ' mL';
  playSound('drop');

  checkEndpoint();
}

function add1mL() {
  if (!state.titrating || state.endpointReached) return;
  playSound('drop');

  const amt = 1.0;
  state.buretteVolume = +(state.buretteVolume + amt).toFixed(2);

  document.getElementById('buretteReading').textContent = state.buretteVolume.toFixed(2) + ' mL';
  checkEndpoint();
}

function toggleFlow() {
  if (!state.titrating || state.endpointReached) return;

  const flowBtn = document.getElementById('flowBtn');

  if (state.flowInterval) {
    // Pause flow
    clearInterval(state.flowInterval);
    state.flowInterval = null;
    if (flowBtn) flowBtn.textContent = '▶️ Start Flow';
    playSound('click');
    setFeedback(`Flow paused at ${state.buretteVolume.toFixed(2)} mL.`);
  } else {
    // Start flow
    if (flowBtn) flowBtn.textContent = '⏸️ Pause Flow';
    playSound('click');
    setFeedback('Titrant flowing continuously. Swirling conical flask...');

    state.flowInterval = setInterval(() => {
      const flowAmt = 0.10;
      state.buretteVolume = +(state.buretteVolume + flowAmt).toFixed(2);
      document.getElementById('buretteReading').textContent = state.buretteVolume.toFixed(2) + ' mL';
      checkEndpoint();
    }, 100);
  }
}

function checkEndpoint() {
  const diff = state.endpointVolume - state.buretteVolume;

  if (diff <= 0) {
    // Endpoint reached
    state.endpointReached = true;
    state.titrating = false;
    state.buretteVolume = +state.endpointVolume.toFixed(2);
    document.getElementById('buretteReading').textContent = state.buretteVolume.toFixed(2) + ' mL';

    // Stop flow if active
    if (state.flowInterval) {
      clearInterval(state.flowInterval);
      state.flowInterval = null;
    }
    const flowBtn = document.getElementById('flowBtn');
    if (flowBtn) flowBtn.textContent = '▶️ Start Flow';

    playSound('success');
    setFeedback(`🎉 Endpoint detected! Colour changed from BRIGHT YELLOW to REDDISH BROWN at ${state.buretteVolume.toFixed(2)} mL.`, 'success');
    
    // Hide titration buttons
    document.getElementById('addDropBtn').style.display = 'none';
    const add1mLBtn = document.getElementById('add1mLBtn');
    if (add1mLBtn) add1mLBtn.style.display = 'none';
    const flowBtnEl = document.getElementById('flowBtn');
    if (flowBtnEl) flowBtnEl.style.display = 'none';
    document.getElementById('labActionBtn').style.display = 'none';

    setLabStep(6);
    updateInstructionBanner();

    // Auto-fill calculation
    const calcVt = document.getElementById('calcVt');
    if(calcVt) calcVt.value = state.buretteVolume.toFixed(2);
    document.getElementById('calcN').value = state.normality;
    document.getElementById('calcS').value = state.sampleVolume;

    // Automatically record observation!
    recordObservation();

    // Show completion overlay
    const overlay = document.getElementById('labCompleteOverlay');
    if (overlay) {
      overlay.style.display = 'flex';
      document.getElementById('lcoVolume').textContent = `Volume of AgNO₃ used: ${state.buretteVolume.toFixed(2)} mL`;
    }

    showAchievement('🧪', 'Titration Master', 'Completed your first titration!');
  } else if (diff < 1.0) {
    setLabStep(5);
    setFeedback(`Volume added: ${state.buretteVolume.toFixed(2)} mL. ⚠️ Near endpoint — add drops carefully!`);
  } else {
    setFeedback(`Volume added: ${state.buretteVolume.toFixed(2)} mL. White AgCl precipitate forming.`);
  }

  drawLab();
}

function recordObservation() {
  const finalReading = state.buretteVolume;
  const initReading = 0.00;

  const tbody = document.getElementById('obsTableBody');
  let rowToFill = null;

  // Find the first row that doesn't have a final reading filled out
  const rows = Array.from(tbody.rows);
  for (let row of rows) {
    const finalInput = row.querySelector('.final-reading');
    if (finalInput && !finalInput.value) {
      rowToFill = row;
      break;
    }
  }

  // If no empty row is found, add a new one
  if (!rowToFill) {
    const rowCount = tbody.rows.length + 1;
    rowToFill = document.createElement('tr');
    rowToFill.innerHTML = `
      <td>${rowCount}</td>
      <td class="sample-vol-cell">${state.sampleVolume}</td>
      <td><input type="number" class="init-reading" step="0.01" placeholder="0.00" value="0.00"></td>
      <td><input type="number" class="final-reading" step="0.01" placeholder="0.00"></td>
      <td class="volume-cell">—</td>
      <td><button class="delete-row" onclick="deleteRow(this)">✕</button></td>
    `;
    tbody.appendChild(rowToFill);
  }

  // Fill in the readings
  rowToFill.querySelector('.init-reading').value = initReading.toFixed(2);
  rowToFill.querySelector('.final-reading').value = finalReading.toFixed(2);

  // Sync sample volume in this row
  rowToFill.querySelector('.sample-vol-cell').textContent = state.sampleVolume;

  // Calculate and update the chart silently (automatic)
  calculateVolumes();
}

function resetLab() {
  state.labStep = 1;
  state.buretteVolume = 0;
  state.buretteFilled = false;
  state.sampleAdded = false;
  state.indicatorAdded = false;
  state.titrating = false;
  state.endpointReached = false;

  // Clear flow interval
  if (state.flowInterval) {
    clearInterval(state.flowInterval);
    state.flowInterval = null;
  }
  const flowBtn = document.getElementById('flowBtn');
  if (flowBtn) flowBtn.textContent = '▶️ Start Flow';

  // Re-read config values & recalculate endpoint
  const chlorideInput = parseFloat(document.getElementById('chlorideInput').value);
  const sampleVol = state.sampleVolume;
  const normality = state.normality;

  let tempEndpoint = 0;
  if (chlorideInput && chlorideInput > 0) {
    const calculatedV = (chlorideInput * sampleVol) / (normality * 35.5 * 1000);
    const variation = 0.95 + Math.random() * 0.1;
    tempEndpoint = +(calculatedV * variation).toFixed(2);
  } else {
    // Generate realistic random chloride concentration (80 to 220 mg/L)
    const randomChloride = 80 + Math.random() * 140;
    const calculatedV = (randomChloride * sampleVol) / (normality * 35.5 * 1000);
    tempEndpoint = +calculatedV.toFixed(2);
  }

  state.endpointVolume = tempEndpoint;

  // Unlock config panel
  document.getElementById('labConfig').classList.remove('disabled');

  // Hide completion overlay
  const overlay = document.getElementById('labCompleteOverlay');
  if (overlay) overlay.style.display = 'none';

  document.getElementById('buretteReading').textContent = '0.00 mL';
  document.getElementById('labActionBtn').textContent = '🧪 Fill Burette';
  document.getElementById('labActionBtn').style.display = 'inline-flex';
  document.getElementById('addDropBtn').style.display = 'none';
  const add1mLBtn = document.getElementById('add1mLBtn');
  if (add1mLBtn) add1mLBtn.style.display = 'none';
  const flowBtnEl = document.getElementById('flowBtn');
  if (flowBtnEl) flowBtnEl.style.display = 'none';

  setLabStep(1);
  updateInstructionBanner();
  setFeedback('Lab reset. Configure your sample above, then click "🧪 Fill Burette" to begin.');
  drawLab();
}

// ========== OBSERVATION TABLE ==========
function addRow() {
  const tbody = document.getElementById('obsTableBody');
  const rowCount = tbody.rows.length + 1;
  const row = document.createElement('tr');
  row.innerHTML = `
    <td>${rowCount}</td>
    <td class="sample-vol-cell">${state.sampleVolume}</td>
    <td><input type="number" class="init-reading" step="0.01" placeholder="0.00" value="0.00"></td>
    <td><input type="number" class="final-reading" step="0.01" placeholder="0.00"></td>
    <td class="volume-cell">—</td>
    <td><button class="delete-row" onclick="deleteRow(this)">✕</button></td>
  `;
  tbody.appendChild(row);
  playSound('click');
}

function deleteRow(btn) {
  const tbody = document.getElementById('obsTableBody');
  if (tbody.rows.length <= 1) return;
  btn.closest('tr').remove();
  // Re-number
  Array.from(tbody.rows).forEach((row, i) => {
    row.cells[0].textContent = i + 1;
  });
  calculateVolumes();
}

function calculateVolumes() {
  // 1. Calculate Blank Table
  const blankInit = parseFloat(document.getElementById('blankInit').value) || 0;
  const blankFinal = parseFloat(document.getElementById('blankFinal').value) || 0;
  const blankVol = +(blankFinal - blankInit).toFixed(2);
  document.getElementById('blankVol').textContent = blankVol.toFixed(2);
  state.blankCorrection = blankVol;

  // 2. Calculate Main Table (Vt)
  const tbody = document.getElementById('obsTableBody');
  const volumes = [];

  Array.from(tbody.rows).forEach(row => {
    const init = parseFloat(row.querySelector('.init-reading').value) || 0;
    const final = parseFloat(row.querySelector('.final-reading').value) || 0;
    
    // Vt is raw final - initial
    let vol = +(final - init).toFixed(2);
    
    const cell = row.querySelector('.volume-cell');

    if (final > 0 && vol > 0) {
      cell.textContent = vol.toFixed(2);
      volumes.push(vol);
      row.querySelector('.final-reading').classList.remove('error');
    } else if (final > 0 && vol <= 0) {
      cell.textContent = 'Error';
      row.querySelector('.final-reading').classList.add('error');
    } else {
      cell.textContent = '—';
    }
  });

  // Mean Titer Calculation using Robust Concordance Algorithm
  const meanDisplay = document.getElementById('meanDisplay');
  if (volumes.length >= 2) {
    // Sort ascending
    volumes.sort((a, b) => a - b);

    // Find the largest group of concordant readings (difference <= 0.2 mL between min and max in group)
    let bestGroup = [];
    for (let i = 0; i < volumes.length; i++) {
      let currentGroup = [volumes[i]];
      for (let j = i + 1; j < volumes.length; j++) {
        if (volumes[j] - volumes[i] <= 0.2) {
          currentGroup.push(volumes[j]);
        } else {
          break; // sorted, so no subsequent elements will be <= 0.2
        }
      }
      if (currentGroup.length > bestGroup.length) {
        bestGroup = currentGroup;
      }
    }

    let mean = 0;
    if (bestGroup.length >= 2) {
      // Concordant readings found! Average them.
      mean = +(bestGroup.reduce((s, v) => s + v, 0) / bestGroup.length).toFixed(2);
    } else {
      // No concordant readings found (all differ by > 0.2 mL). Fallback to averaging all readings.
      mean = +(volumes.reduce((s, v) => s + v, 0) / volumes.length).toFixed(2);
    }

    document.getElementById('meanValue').textContent = mean.toFixed(2) + ' mL';
    meanDisplay.style.display = 'flex';

    // Auto-fill calculator
    document.getElementById('calcVt').value = mean.toFixed(2);
    document.getElementById('calcVb').value = blankVol.toFixed(2);

    // Automatically trigger calculations!
    performCalculation();
  } else if (volumes.length === 1) {
    document.getElementById('meanValue').textContent = volumes[0].toFixed(2) + ' mL';
    meanDisplay.style.display = 'flex';
    document.getElementById('calcVt').value = volumes[0].toFixed(2);
    document.getElementById('calcVb').value = blankVol.toFixed(2);

    // Automatically trigger calculations!
    performCalculation();
  } else {
    meanDisplay.style.display = 'none';
  }

  drawObsChart();
  playSound('click');

  if (volumes.length >= 3) {
    showAchievement('📋', 'Data Collector', 'Recorded 3+ observation readings!');
  }
}

function drawObsChart() {
  const canvas = document.getElementById('obsChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = 250;

  const w = canvas.width;
  const h = canvas.height;
  const isDark = state.darkMode;

  ctx.clearRect(0, 0, w, h);

  // Get volumes
  const tbody = document.getElementById('obsTableBody');
  const volumes = [];
  Array.from(tbody.rows).forEach(row => {
    const cell = row.querySelector('.volume-cell');
    const val = parseFloat(cell.textContent);
    if (!isNaN(val) && val > 0) volumes.push(val);
  });

  if (volumes.length === 0) {
    ctx.fillStyle = isDark ? '#64748b' : '#8896a6';
    ctx.font = '14px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('Complete observation table to see chart', w/2, h/2);
    return;
  }

  const padding = { top: 30, right: 20, bottom: 40, left: 50 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  const maxVol = Math.max(...volumes) * 1.3;
  const barWidth = Math.min(60, (chartW / volumes.length) * 0.6);
  const gap = (chartW - barWidth * volumes.length) / (volumes.length + 1);

  // Y-axis
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
  ctx.fillStyle = isDark ? '#8899aa' : '#667788';
  ctx.font = '10px Inter';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    const val = (maxVol / 5 * i).toFixed(1);
    const y = padding.top + chartH - (i / 5) * chartH;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(val, padding.left - 8, y + 3);
  }

  // Bars
  volumes.forEach((vol, i) => {
    const x = padding.left + gap + i * (barWidth + gap);
    const barH = (vol / maxVol) * chartH;
    const y = padding.top + chartH - barH;

    const grad = ctx.createLinearGradient(x, y, x, y + barH);
    grad.addColorStop(0, '#4da3ff');
    grad.addColorStop(1, '#0a7cff');
    ctx.fillStyle = grad;

    // Rounded top bar
    ctx.beginPath();
    ctx.moveTo(x, y + barH);
    ctx.lineTo(x, y + 4);
    ctx.quadraticCurveTo(x, y, x + 4, y);
    ctx.lineTo(x + barWidth - 4, y);
    ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + 4);
    ctx.lineTo(x + barWidth, y + barH);
    ctx.closePath();
    ctx.fill();

    // Value on top
    ctx.fillStyle = isDark ? '#f1f5f9' : '#1a1a2e';
    ctx.font = 'bold 11px JetBrains Mono';
    ctx.textAlign = 'center';
    ctx.fillText(vol.toFixed(2), x + barWidth/2, y - 8);

    // Trial label
    ctx.fillStyle = isDark ? '#8899aa' : '#667788';
    ctx.font = '11px Inter';
    ctx.fillText(`Trial ${i + 1}`, x + barWidth/2, padding.top + chartH + 20);
  });

  // Y-axis label
  ctx.save();
  ctx.fillStyle = isDark ? '#8899aa' : '#667788';
  ctx.font = '11px Inter';
  ctx.textAlign = 'center';
  ctx.translate(14, padding.top + chartH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Volume (mL)', 0, 0);
  ctx.restore();
}

// ========== CALCULATIONS ==========
function performCalculation() {
  const Vt = parseFloat(document.getElementById('calcVt').value) || 0;
  const Vb = parseFloat(document.getElementById('calcVb').value) || 0;
  const N2 = parseFloat(document.getElementById('calcN').value) || 0.02;
  const S = parseFloat(document.getElementById('calcS').value) || 10;

  if (Vt <= 0) {
    setFeedback('Please enter a valid Mean Titer (Vt).', 'error');
    return;
  }

  const V2 = +(Vt - Vb).toFixed(2);
  const N1 = (N2 * V2) / S;
  const strength = +(N1 * 35.5 * 1000).toFixed(2);

  // Show result
  document.getElementById('calcResultBox').style.display = 'block';
  animateValue('calcResultValue', 0, strength, 1500);

  // Update steps
  document.getElementById('stepS').textContent = S + ' ml';
  document.getElementById('stepV2').textContent = V2.toFixed(2) + ' ml';
  document.getElementById('stepVt').textContent = Vt.toFixed(2);
  document.getElementById('stepVb').textContent = Vb.toFixed(2);
  document.getElementById('stepN').textContent = N2 + ' N';
  
  document.getElementById('stepN1').textContent = N1.toFixed(4);
  document.getElementById('stepN_2').textContent = N2;
  document.getElementById('stepV2_2').textContent = V2.toFixed(2);
  document.getElementById('stepS_2').textContent = S;
  
  document.getElementById('stepCalc').textContent = `${N1.toFixed(4)}`;
  document.getElementById('stepResult').textContent = strength.toFixed(2) + ' ppm';

  // Animate steps
  document.querySelectorAll('.calc-step').forEach((step, i) => {
    setTimeout(() => step.classList.add('visible'), i * 250);
  });

  // Update results section
  updateResults(strength);

  playSound('success');
  showAchievement('🔢', 'Calculator', 'Performed chloride calculation!');
}

function animateValue(id, start, end, duration) {
  const el = document.getElementById(id);
  const range = end - start;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = start + range * eased;
    el.textContent = current.toFixed(2);
    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

// ========== RESULTS ==========
function updateResults(chloride) {
  const conc = document.getElementById('resultConc');
  if (conc) {
    conc.innerHTML = `${chloride.toFixed(2)} <span class="unit">mg/L</span>`;
  }

  const badge = document.getElementById('resultBadge');
  const interp = document.getElementById('resultInterp');
  const meter = document.getElementById('qualityMeter');
  const sample = document.getElementById('yourSampleVal');
  const finalValEl = document.getElementById('finalResultVal');

  if (sample) {
    sample.textContent = chloride.toFixed(2) + ' mg/L';
  }
  if (finalValEl) {
    finalValEl.textContent = chloride.toFixed(2);
  }

  if (badge) {
    if (chloride <= 250) {
      badge.className = 'result-badge safe';
      badge.innerHTML = '✅ Safe — Within WHO Guidelines';
    } else if (chloride <= 1000) {
      badge.className = 'result-badge marginal';
      badge.innerHTML = '⚠️ Marginal — Exceeds WHO Limit';
    } else {
      badge.className = 'result-badge unsafe';
      badge.innerHTML = '❌ Unsafe — Exceeds All Limits';
    }
  }

  if (interp) {
    if (chloride <= 250) {
      interp.textContent = `The chloride concentration of ${chloride.toFixed(2)} mg/L is within the WHO recommended limit of 250 mg/L. The water is suitable for drinking purposes.`;
    } else if (chloride <= 1000) {
      interp.textContent = `The chloride concentration of ${chloride.toFixed(2)} mg/L exceeds the WHO guideline of 250 mg/L but is within BIS permissible limits (1000 mg/L). The water may have a salty taste.`;
    } else {
      interp.textContent = `The chloride concentration of ${chloride.toFixed(2)} mg/L exceeds all permissible limits. The water is not suitable for drinking and may cause health issues.`;
    }
  }

  if (meter) {
    meter.style.width = Math.min((chloride / 1500) * 100, 100) + '%';
    if (chloride <= 250) {
      meter.style.background = 'linear-gradient(90deg, #00c853, #4CAF50)';
    } else if (chloride <= 1000) {
      meter.style.background = 'linear-gradient(90deg, #ff9800, #ff6b35)';
    } else {
      meter.style.background = 'linear-gradient(90deg, #ff3b5c, #d32f2f)';
    }
  }
}

function generateReport() {
  const finalValEl = document.getElementById('finalResultVal');
  const conc = finalValEl ? finalValEl.textContent.trim() + " mg/L" : "— mg/L";
  
  const chloride = parseFloat(conc) || 0;
  let interp = '';
  if (chloride <= 250) {
    interp = `The chloride concentration of ${chloride.toFixed(2)} mg/L is within the WHO recommended limit of 250 mg/L. The water is suitable for drinking purposes.`;
  } else if (chloride <= 1000) {
    interp = `The chloride concentration of ${chloride.toFixed(2)} mg/L exceeds the WHO guideline of 250 mg/L but is within BIS permissible limits (1000 mg/L). The water may have a salty taste.`;
  } else {
    interp = `The chloride concentration of ${chloride.toFixed(2)} mg/L exceeds all permissible limits. The water is not suitable for drinking and may cause health issues.`;
  }

  const report = `
═══════════════════════════════════════════════════
    VIRTUAL CHEMISTRY LABORATORY REPORT
    Determination of Chloride Ions in Water
    by Argentometric Titration (Mohr's Method)
═══════════════════════════════════════════════════

Date: ${new Date().toLocaleDateString()}
Time: ${new Date().toLocaleTimeString()}

EXPERIMENT DETAILS
──────────────────
Aim: To determine the amount of chloride ions
     present in the given water sample.

Method: Mohr's Method (Argentometric Titration)
Titrant: 0.02 N Silver Nitrate (AgNO₃)
Indicator: Potassium Chromate (K₂CrO₄)
Sample Volume: ${state.sampleVolume} mL

RESULT
──────
Chloride Concentration: ${conc}

INTERPRETATION
──────────────
${interp}

STANDARDS REFERENCE
───────────────────
WHO Guideline:        ≤ 250 mg/L
BIS Acceptable:       ≤ 250 mg/L
BIS Permissible:      ≤ 1000 mg/L

═══════════════════════════════════════════════════
Generated by Virtual Chemistry Laboratory
© 2026 Department of Chemistry
═══════════════════════════════════════════════════
  `.trim();

  const blob = new Blob([report], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Chloride_Analysis_Report.txt';
  a.click();
  URL.revokeObjectURL(url);

  playSound('success');
  showAchievement('📄', 'Report Writer', 'Downloaded your lab report!');
}

// ========== QUIZ ==========
const quizQuestions = [
  {
    category: 'Theory',
    question: 'What is the indicator used in Mohr\'s method?',
    options: ['Phenolphthalein', 'Methyl Orange', 'Potassium Chromate (K₂CrO₄)', 'Starch Solution'],
    correct: 2,
    explanation: 'Potassium chromate (K₂CrO₄) is used as the indicator in Mohr\'s method. It reacts with excess Ag⁺ to form reddish-brown Ag₂CrO₄ at the endpoint.'
  },
  {
    category: 'Theory',
    question: 'What colour change indicates the endpoint of Mohr\'s titration?',
    options: ['Clear to blue', 'Yellow to reddish-brown', 'Pink to colourless', 'Green to yellow'],
    correct: 1,
    explanation: 'The endpoint is indicated by a change from yellow (K₂CrO₄) to a persistent reddish-brown colour due to the formation of Ag₂CrO₄ precipitate.'
  },
  {
    category: 'Theory',
    question: 'What is the white precipitate formed during the titration?',
    options: ['AgNO₃', 'Ag₂CrO₄', 'AgCl', 'NaCl'],
    correct: 2,
    explanation: 'Silver chloride (AgCl) is the white precipitate formed when Ag⁺ reacts with Cl⁻ during the titration.'
  },
  {
    category: 'Procedure',
    question: 'What is the standard solution filled in the burette?',
    options: ['NaCl solution', 'K₂CrO₄ solution', 'Distilled water', 'AgNO₃ solution'],
    correct: 3,
    explanation: 'The burette is filled with standard Silver Nitrate (AgNO₃) solution, which is the titrant in Mohr\'s method.'
  },
  {
    category: 'Procedure',
    question: 'What volume of water sample is typically taken for each trial?',
    options: ['10 mL', '20 mL', '50 mL', '100 mL'],
    correct: 1,
    explanation: '20 mL of water sample is typically pipetted into the conical flask for each trial in this experiment.'
  },
  {
    category: 'Calculations',
    question: 'What is the equivalent weight of chloride ion (Cl⁻)?',
    options: ['17', '35.5', '71', '58.5'],
    correct: 1,
    explanation: 'The equivalent weight of Cl⁻ is 35.5, which equals its atomic mass since it has a valency of 1.'
  },
  {
    category: 'Theory',
    question: 'Mohr\'s method works best in which pH range?',
    options: ['1–3 (strongly acidic)', '6.5–10 (near neutral)', '11–14 (strongly basic)', 'Any pH'],
    correct: 1,
    explanation: 'Mohr\'s method works best at pH 6.5–10. In acidic conditions, CrO₄²⁻ converts to Cr₂O₇²⁻, and in strongly basic conditions, Ag₂O may precipitate.'
  },
  {
    category: 'Theory',
    question: 'Which type of titration is Mohr\'s method?',
    options: ['Acid-base titration', 'Redox titration', 'Precipitation titration', 'Complexometric titration'],
    correct: 2,
    explanation: 'Mohr\'s method is a type of precipitation titration (specifically argentometric) where the analyte is precipitated with the titrant.'
  },
  {
    category: 'Calculations',
    question: 'If 15 mL of 0.02N AgNO₃ is used for 20 mL sample, what is the chloride concentration?',
    options: ['35.5 mg/L', '17.75 mg/L', '53.25 mg/L', '532.5 mg/L'],
    correct: 3,
    explanation: 'Chloride = (V × N × Eq.Wt × 1000) / Sample = (15 × 0.02 × 35.5 × 1000) / 20 = 10650 / 20 = 532.5 mg/L.'
  },
  {
    category: 'Safety',
    question: 'What precaution should be taken while handling AgNO₃?',
    options: ['It is completely safe to handle', 'Wear gloves — it causes black stains', 'Store in plastic containers', 'Mix with strong acids'],
    correct: 1,
    explanation: 'Silver nitrate (AgNO₃) causes black stains on skin and clothing. Always wear nitrile gloves and handle carefully.'
  },
  {
    category: 'Theory',
    question: 'Why is potassium chromate used only in small quantities?',
    options: ['It is expensive', 'Excess CrO₄²⁻ would precipitate Ag₂CrO₄ prematurely', 'It evaporates quickly', 'It reacts with water'],
    correct: 1,
    explanation: 'If too much K₂CrO₄ is added, the concentration of CrO₄²⁻ would be high enough to precipitate Ag₂CrO₄ before all the Cl⁻ is consumed, giving a premature endpoint.'
  },
  {
    category: 'Procedure',
    question: 'What type of flask is used to hold the sample during titration?',
    options: ['Volumetric flask', 'Round-bottom flask', 'Conical (Erlenmeyer) flask', 'Flat-bottom flask'],
    correct: 2,
    explanation: 'A conical (Erlenmeyer) flask is used because its shape allows easy swirling and mixing without spillage during titration.'
  },
  {
    category: 'Theory',
    question: 'What is the solubility product (Ksp) order for the precipitates formed?',
    options: ['Ksp(AgCl) > Ksp(Ag₂CrO₄)', 'Ksp(AgCl) < Ksp(Ag₂CrO₄)', 'Both are equal', 'Cannot be compared'],
    correct: 1,
    explanation: 'Ksp(AgCl) = 1.8 × 10⁻¹⁰ is less than Ksp(Ag₂CrO₄) = 1.1 × 10⁻¹². Actually, AgCl precipitates first because its Ksp is lower, meaning Ag₂CrO₄ only forms after all Cl⁻ is consumed.'
  },
  {
    category: 'Safety',
    question: 'How should chromate-containing waste be disposed?',
    options: ['Pour down the drain', 'Collect in a designated waste container', 'Evaporate in open air', 'Mix with bleach'],
    correct: 1,
    explanation: 'Chromate compounds are toxic and potential carcinogens. They must be collected in designated chemical waste containers and disposed according to institutional guidelines.'
  },
  {
    category: 'Calculations',
    question: 'What does "concordant readings" mean in titration?',
    options: [
      'Readings that differ by more than 1 mL',
      'Two or more readings that agree within ±0.2 mL',
      'The first reading taken',
      'Readings from different experiments'
    ],
    correct: 1,
    explanation: 'Concordant readings are two or more titration readings that agree closely (typically within ±0.2 mL). Their mean is used for calculations to ensure accuracy.'
  }
];

let shuffledQuestions = [];

function loadQuiz() {
  shuffledQuestions = [...quizQuestions].sort(() => Math.random() - 0.5).slice(0, 10);
  state.quizIndex = 0;
  state.quizScore = 0;
  state.quizAnswered = false;
  displayQuestion();
}

function displayQuestion() {
  if (state.quizIndex >= shuffledQuestions.length) {
    showQuizComplete();
    return;
  }

  const q = shuffledQuestions[state.quizIndex];
  document.getElementById('quizCategory').textContent = q.category;
  document.getElementById('quizQuestion').textContent = q.question;
  document.getElementById('quizProgressFill').style.width = ((state.quizIndex) / shuffledQuestions.length * 100) + '%';
  document.getElementById('quizProgressText').textContent = `${state.quizIndex + 1} / ${shuffledQuestions.length}`;
  document.getElementById('quizScoreDisplay').textContent = state.quizScore;

  const optionsDiv = document.getElementById('quizOptions');
  optionsDiv.innerHTML = '';

  const letters = ['A', 'B', 'C', 'D'];
  q.options.forEach((opt, i) => {
    const div = document.createElement('div');
    div.className = 'quiz-option';
    div.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
    div.addEventListener('click', () => selectAnswer(i));
    optionsDiv.appendChild(div);
  });

  document.getElementById('quizFeedback').className = 'quiz-feedback';
  document.getElementById('quizFeedback').style.display = 'none';
  document.getElementById('quizNextBtn').style.display = 'none';
  state.quizAnswered = false;
}

function selectAnswer(index) {
  if (state.quizAnswered) return;
  state.quizAnswered = true;

  const q = shuffledQuestions[state.quizIndex];
  const options = document.querySelectorAll('.quiz-option');
  const feedback = document.getElementById('quizFeedback');

  options.forEach((opt, i) => {
    opt.style.pointerEvents = 'none';
    if (i === q.correct) opt.classList.add('correct');
    if (i === index && i !== q.correct) opt.classList.add('wrong');
    if (i === index) opt.classList.add('selected');
  });

  if (index === q.correct) {
    state.quizScore++;
    feedback.className = 'quiz-feedback correct show';
    feedback.textContent = '✅ Correct! ' + q.explanation;
    playSound('success');
    document.getElementById('quizScoreDisplay').textContent = state.quizScore;
  } else {
    feedback.className = 'quiz-feedback incorrect show';
    feedback.textContent = '❌ Incorrect. ' + q.explanation;
    playSound('error');
  }

  document.getElementById('quizNextBtn').style.display = 'inline-flex';
}

function nextQuestion() {
  state.quizIndex++;
  displayQuestion();
}

function showQuizComplete() {
  const card = document.getElementById('quizCard');
  const pct = Math.round((state.quizScore / shuffledQuestions.length) * 100);
  document.getElementById('quizProgressFill').style.width = '100%';

  card.innerHTML = `
    <div class="quiz-complete">
      <div class="trophy">${pct >= 80 ? '🏆' : pct >= 50 ? '🌟' : '📚'}</div>
      <h3>${pct >= 80 ? 'Excellent Work!' : pct >= 50 ? 'Good Effort!' : 'Keep Learning!'}</h3>
      <div class="final-score">${state.quizScore} / ${shuffledQuestions.length}</div>
      <p style="color:var(--text-secondary);margin-bottom:24px;">${pct}% — ${pct >= 80 ? 'You have a strong understanding of Mohr\'s method!' : pct >= 50 ? 'Review the theory section to improve further.' : 'Revisit the theory and procedure sections.'}</p>
      <button class="btn btn-primary" onclick="retakeQuiz()">🔄 Retake Quiz</button>
    </div>
  `;

  if (pct >= 80) {
    showAchievement('🏆', 'Quiz Champion', `Scored ${pct}% on the Viva Voce!`);
  }
}

function retakeQuiz() {
  document.getElementById('quizCard').innerHTML = `
    <span class="quiz-category" id="quizCategory">Theory</span>
    <p class="quiz-question" id="quizQuestion">Loading question...</p>
    <div class="quiz-options" id="quizOptions"></div>
    <div class="quiz-feedback" id="quizFeedback"></div>
    <div class="quiz-actions">
      <button class="btn btn-sm btn-primary" id="quizNextBtn" onclick="nextQuestion()" style="display:none;">Next Question →</button>
    </div>
  `;
  loadQuiz();
}

// ========== CHATBOT ==========
document.getElementById('chatbotToggle').addEventListener('click', () => {
  const panel = document.getElementById('chatbotPanel');
  panel.classList.toggle('open');
  if (panel.classList.contains('open')) {
    document.getElementById('chatInput').focus();
  }
});

const chatKB = {
  'mohr': 'Mohr\'s method is an argentometric titration that uses potassium chromate (K₂CrO₄) as an indicator to determine chloride ions in a sample by titrating with standard AgNO₃ solution.',
  'endpoint': 'The endpoint of Mohr\'s titration is detected when a persistent reddish-brown colour appears due to the formation of silver chromate (Ag₂CrO₄) precipitate.',
  'indicator': 'Potassium chromate (K₂CrO₄) is the indicator used. It is added as a 5% solution and imparts a yellow colour to the sample.',
  'agno3': 'Silver Nitrate (AgNO₃) is the standard titrant. In this experiment, we use a 0.02N (N/50) standardized solution filled in the burette.',
  'silver nitrate': 'Silver Nitrate (AgNO₃, MW: 169.87 g/mol) is a white crystalline solid used as the titrant. It reacts with Cl⁻ to form white AgCl precipitate.',
  'chloride': 'Chloride ions (Cl⁻) are common anions in water from natural salt deposits, industrial discharge, and sewage. WHO recommends ≤ 250 mg/L in drinking water.',
  'formula': 'Chloride (mg/L) = (Volume of AgNO₃ × Normality × Equivalent Weight × 1000) / Volume of Sample. Equivalent weight of Cl⁻ = 35.5.',
  'agcl': 'Silver chloride (AgCl) is a white curdy precipitate formed during the titration as Ag⁺ reacts with Cl⁻. It is insoluble in water (Ksp = 1.8 × 10⁻¹⁰).',
  'ag2cro4': 'Silver chromate (Ag₂CrO₄) is the reddish-brown precipitate that signals the endpoint. It forms only after all Cl⁻ has been consumed.',
  'k2cro4': 'Potassium chromate (K₂CrO₄) is a yellow compound used as the indicator. A small amount (1 mL of 5% solution) is added to the sample before titration.',
  'safety': 'Key safety rules: 1) Wear gloves and goggles, 2) AgNO₃ stains skin black, 3) K₂CrO₄ is toxic — use fume hood, 4) Never pipette by mouth, 5) Collect waste properly.',
  'ph': 'Mohr\'s method works best at pH 6.5–10. In acidic pH, CrO₄²⁻ converts to Cr₂O₇²⁻ (orange). In highly basic pH, Ag₂O may precipitate instead.',
  'concordant': 'Concordant readings are two or more titre values that agree within ±0.2 mL. Their mean is used for calculations to ensure accuracy.',
  'who': 'WHO recommends ≤ 250 mg/L chloride in drinking water. BIS (IS 10500) has an acceptable limit of 250 mg/L and maximum permissible limit of 1000 mg/L.',
  'burette': 'A burette is a graduated glass tube with a stopcock, used to deliver precise volumes of liquid. In this experiment, it holds AgNO₃ solution (50 mL capacity, ±0.05 mL precision).',
  'pipette': 'A pipette is used to transfer an exact volume (20 mL) of the water sample into the conical flask. Always use a rubber bulb — never pipette by mouth.',
  'hello': 'Hello! 👋 I\'m your virtual lab assistant. Ask me about Mohr\'s method, the chemicals, procedure, calculations, or safety guidelines!',
  'hi': 'Hi there! 🧪 How can I help you with the experiment? Ask me about any step, chemical, or concept!',
  'help': 'I can help with: Mohr\'s method, endpoint detection, chemicals (AgNO₃, K₂CrO₄), calculations, safety, WHO standards, concordant readings, pH requirements, and more!',
  'precipitate': 'Two precipitates form: 1) White AgCl — forms during titration as Ag⁺ reacts with Cl⁻, 2) Reddish-brown Ag₂CrO₄ — forms at the endpoint when excess Ag⁺ reacts with CrO₄²⁻.',
  'normality': 'Normality (N) of AgNO₃ used is typically N/50 or 0.02 N. It can be standardized using a standard NaCl solution.',
  'equivalent weight': 'The equivalent weight of Cl⁻ is 35.5 g/eq (same as atomic mass since its valency is 1). For AgNO₃, the equivalent weight is 169.87 g/eq.',
  'reaction': 'Main reaction: AgNO₃ + NaCl → AgCl↓ + NaNO₃. Endpoint reaction: 2Ag⁺ + CrO₄²⁻ → Ag₂CrO₄↓ (reddish-brown).',
  'argentometric': 'Argentometric titration is a precipitation titration using silver ions (Ag⁺). The word comes from "argentum" (Latin for silver). Mohr\'s, Volhard\'s, and Fajans\' methods are common types.',
};

function sendChat() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;

  addMessage(text, 'user');
  input.value = '';

  setTimeout(() => {
    const response = getBotResponse(text);
    addMessage(response, 'bot');
    playSound('click');
  }, 500);
}

function addMessage(text, type) {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-message ${type}`;
  div.textContent = text;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function getBotResponse(input) {
  const lower = input.toLowerCase();

  // Check keywords
  for (const [key, value] of Object.entries(chatKB)) {
    if (lower.includes(key)) return value;
  }

  // Fallback responses
  const fallbacks = [
    'That\'s a great question! Try asking about specific topics like "Mohr\'s method", "endpoint", "formula", "safety", or "chemicals".',
    'I\'m specialized in Mohr\'s method and chloride determination. Could you rephrase your question? Try keywords like "indicator", "AgNO₃", or "WHO standards".',
    'Hmm, I\'m not sure about that. Ask me about the experiment procedure, reactions, calculations, or safety guidelines!',
  ];
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

// ========== ACHIEVEMENTS ==========
function showAchievement(icon, title, desc) {
  if (state.achievements.includes(title)) return;
  state.achievements.push(title);
  localStorage.setItem('vcl-achievements', JSON.stringify(state.achievements));

  const toast = document.getElementById('achievementToast');
  document.getElementById('achIcon').textContent = icon;
  document.getElementById('achTitle').textContent = title;
  document.getElementById('achDesc').textContent = desc;

  toast.classList.add('show');
  playSound('success');

  setTimeout(() => toast.classList.remove('show'), 4000);
}

// ========== CERTIFICATE ==========
function openCertificateModal() {
  document.getElementById('certModal').classList.add('open');
}

function closeCertModal() {
  document.getElementById('certModal').classList.remove('open');
}

function generateCertificate() {
  const name = document.getElementById('certName').value.trim() || 'Student';
  const canvas = document.getElementById('certCanvas');
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Background
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#0a1628');
  bgGrad.addColorStop(0.5, '#0d2137');
  bgGrad.addColorStop(1, '#0a1628');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Border
  ctx.strokeStyle = '#4da3ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(15, 15, w - 30, h - 30);

  // Inner border
  ctx.strokeStyle = 'rgba(10,124,255,0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(25, 25, w - 50, h - 50);

  // Corner decorations
  const corners = [[30,30], [w-30,30], [30,h-30], [w-30,h-30]];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = '#0a7cff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Title
  ctx.fillStyle = '#4da3ff';
  ctx.font = 'bold 14px Outfit';
  ctx.textAlign = 'center';
  ctx.fillText('VIRTUAL CHEMISTRY LABORATORY', w/2, 65);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Outfit';
  ctx.fillText('Certificate of Completion', w/2, 110);

  // Decorative line
  const lineGrad = ctx.createLinearGradient(w/2 - 120, 0, w/2 + 120, 0);
  lineGrad.addColorStop(0, 'transparent');
  lineGrad.addColorStop(0.5, '#4da3ff');
  lineGrad.addColorStop(1, 'transparent');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w/2 - 120, 125);
  ctx.lineTo(w/2 + 120, 125);
  ctx.stroke();

  // Text
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '14px Inter';
  ctx.fillText('This is to certify that', w/2, 170);

  ctx.fillStyle = '#00d4aa';
  ctx.font = 'bold 26px Outfit';
  ctx.fillText(name, w/2, 210);

  // Underline for name
  const nameWidth = ctx.measureText(name).width;
  ctx.strokeStyle = 'rgba(0,212,170,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w/2 - nameWidth/2 - 10, 218);
  ctx.lineTo(w/2 + nameWidth/2 + 10, 218);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '14px Inter';
  ctx.fillText('has successfully completed the virtual experiment', w/2, 255);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Outfit';
  ctx.fillText('"Determination of Chloride Ions in Water"', w/2, 290);

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '13px Inter';
  ctx.fillText('by Argentometric Titration (Mohr\'s Method)', w/2, 315);

  // Date
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '12px Inter';
  ctx.fillText(`Date: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, w/2, 360);

  // Quiz score if available
  if (state.quizScore > 0) {
    ctx.fillText(`Viva Score: ${state.quizScore} / ${shuffledQuestions.length}`, w/2, 380);
  }

  // Trophy
  ctx.font = '40px serif';
  ctx.fillText('🏆', w/2, 430);

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = '10px Inter';
  ctx.fillText('Department of Chemistry | Virtual Laboratory Platform', w/2, 475);

  playSound('success');
  showAchievement('🎓', 'Graduate', 'Generated your completion certificate!');
}

function downloadCertificate() {
  const canvas = document.getElementById('certCanvas');
  const link = document.createElement('a');
  link.download = 'Virtual_Lab_Certificate.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

// ========== VOICE (basic narration) ==========
function speak(text) {
  if (!state.soundOn || !('speechSynthesis' in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.9;
  utter.pitch = 1;
  speechSynthesis.speak(utter);
}

// ========== RESIZE HANDLER ==========
window.addEventListener('resize', () => {
  drawLab();
  drawObsChart();
});
