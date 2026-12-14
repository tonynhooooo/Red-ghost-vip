// Estado padrão das configurações
const defaultSettings = {
    aimAssist: false,
    aimbot: false,
    noRecoil: false,
    headshot: false,
    esp: false,
    fov: 80,
    sensitivity: 100
};

// Carrega configurações salvas no iPhone ou usa o padrão
let settings = JSON.parse(localStorage.getItem('redGhostVipSettings')) || { ...defaultSettings };

// Elementos da UI
const toggles = {
    aimAssist: document.getElementById('toggle-aimassist'),
    aimbot: document.getElementById('toggle-aimbot'),
    noRecoil: document.getElementById('toggle-norecoil'),
    headshot: document.getElementById('toggle-headshot'),
    esp: document.getElementById('toggle-esp')
};

const rangeFov = document.getElementById('range-fov');
const fovValue = document.getElementById('fov-value');
const rangeSens = document.getElementById('range-sens');
const sensValue = document.getElementById('sens-value');
const resetBtn = document.getElementById('reset-btn');
const fireBtn = document.getElementById('fire-btn');
const hudStatus = document.getElementById('hud-status');

// Salva no dispositivo
function saveSettings() {
    localStorage.setItem('redGhostVipSettings', JSON.stringify(settings));
    updateCardStyles();
}

// Atualiza visual dos cards ativos
function updateCardStyles() {
    Object.keys(toggles).forEach(key => {
        const card = toggles[key].closest('.control-card');
        if (settings[key]) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });
}

// Inicializa os inputs com os valores salvos
function initUI() {
    toggles.aimAssist.checked = settings.aimAssist;
    toggles.aimbot.checked = settings.aimbot;
    toggles.noRecoil.checked = settings.noRecoil;
    toggles.headshot.checked = settings.headshot;
    toggles.esp.checked = settings.esp;

    rangeFov.value = settings.fov;
    fovValue.textContent = `${settings.fov}px`;

    rangeSens.value = settings.sensitivity;
    sensValue.textContent = `${settings.sensitivity}%`;

    updateCardStyles();
}

// Listeners para os switches ON/OFF
Object.keys(toggles).forEach(key => {
    toggles[key].addEventListener('change', (e) => {
        settings[key] = e.target.checked;
        // Evita conflito lógico: Aimbot sobrepõe Aim Assist
        if (key === 'aimbot' && e.target.checked) {
            settings.aimAssist = false;
            toggles.aimAssist.checked = false;
        } else if (key === 'aimAssist' && e.target.checked) {
            settings.aimbot = false;
            toggles.aimbot.checked = false;
        }
        saveSettings();
    });
});

// Listeners para Sliders
rangeFov.addEventListener('input', (e) => {
    settings.fov = parseInt(e.target.value);
    fovValue.textContent = `${settings.fov}px`;
    saveSettings();
});

rangeSens.addEventListener('input', (e) => {
    settings.sensitivity = parseInt(e.target.value);
    sensValue.textContent = `${settings.sensitivity}%`;
    saveSettings();
});

// Botão Reset
resetBtn.addEventListener('click', () => {
    settings = { ...defaultSettings };
    saveSettings();
    initUI();
    hudStatus.textContent = "CONFIGURAÇÕES RESETADAS";
});

// ==========================================
// SIMULADOR INTERATIVO (CANVAS)
// ==========================================
const canvas = document.getElementById('trainingCanvas');
const ctx = canvas.getContext('2d');

// Ajusta resolução do Canvas para telas Retina (iPhone)
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let width = canvas.getBoundingClientRect().width;
let height = canvas.getBoundingClientRect().height;

// Mira do jogador
let crosshair = { x: width / 2, y: height / 2 };
let recoilOffset = 0;
let isDragging = false;
let lastTouch = { x: 0, y: 0 };

// Alvos fictícios na arena
let targets = [
    { x: 80, y: 90, vx: 1.2, vy: 0.5, radius: 16, hp: 100 },
    { x: 260, y: 140, vx: -1.5, vy: -0.7, radius: 16, hp: 100 }
];

// Controle por toque na tela do iPhone
canvas.addEventListener('touchstart', (e) => {
    isDragging = true;
    const touch = e.touches[0];
    lastTouch = { x: touch.clientX, y: touch.clientY };
});

canvas.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    const sensMultiplier = settings.sensitivity / 100;
    
    const dx = (touch.clientX - lastTouch.x) * sensMultiplier;
    const dy = (touch.clientY - lastTouch.y) * sensMultiplier;

    crosshair.x = Math.max(10, Math.min(width - 10, crosshair.x + dx));
    crosshair.y = Math.max(10, Math.min(height - 10, crosshair.y + dy));

    lastTouch = { x: touch.clientX, y: touch.clientY };
});

canvas.addEventListener('touchend', () => {
    isDragging = false;
});

// Botão de Disparo (Simula Recoil e Hit)
fireBtn.addEventListener('click', () => {
    // Aplica recuo se "No Recoil" estiver desligado
    if (!settings.noRecoil) {
        recoilOffset = 18;
    }

    // Verifica acerto nos alvos
    targets.forEach(t => {
        const targetY = settings.headshot ? t.y - 8 : t.y;
        const dist = Math.hypot(crosshair.x - t.x, (crosshair.y - recoilOffset) - targetY);
        if (dist <= t.radius + 6) {
            hudStatus.textContent = settings.headshot ? "HEADSHOT! (-100 HP)" : "ACERTOU ALVO! (-45 HP)";
            t.x = Math.random() * (width - 60) + 30;
            t.y = Math.random() * (height - 60) + 30;
        }
    });
});

// Loop principal de animação
function updateAndDraw() {
    width = canvas.getBoundingClientRect().width;
    height = canvas.getBoundingClientRect().height;
    ctx.clearRect(0, 0, width, height);

    // Recuperação suave do recuo
    if (recoilOffset > 0) {
        recoilOffset *= 0.85;
        if (recoilOffset < 0.5) recoilOffset = 0;
    }

    let lockedTarget = null;
    let minDistance = Infinity;

    // Atualiza posição dos alvos e encontra o mais próximo da mira
    targets.forEach(t => {
        t.x += t.vx;
        t.y += t.vy;

        if (t.x < 25 || t.x > width - 25) t.vx *= -1;
        if (t.y < 25 || t.y > height - 25) t.vy *= -1;

        const targetY = settings.headshot ? t.y - 8 : t.y;
        const dist = Math.hypot(crosshair.x - t.x, crosshair.y - targetY);

        if (dist < settings.fov && dist < minDistance) {
            minDistance = dist;
            lockedTarget = { x: t.x, y: targetY, raw: t };
        }

        // Desenha o Alvo
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#2c2c38';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ff1e27';
        ctx.stroke();

        // Ponto da cabeça (Headshot zone)
        ctx.beginPath();
        ctx.arc(t.x, t.y - 8, 4, 0, Math.PI * 2);
        ctx.fillStyle = settings.headshot ? '#00ff88' : '#ff1e27';
        ctx.fill();

        // 5. ESP Visual
        if (settings.esp) {
            // Caixa ESP
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(t.x - 20, t.y - 22, 40, 44);

            // Linha ESP (Snapline)
            ctx.beginPath();
            ctx.moveTo(width / 2, height);
            ctx.lineTo(t.x, t.y + 22);
            ctx.strokeStyle = 'rgba(255, 30, 39, 0.5)';
            ctx.stroke();

            // Texto de distância
            ctx.fillStyle = '#00ff88';
            ctx.font = '10px monospace';
            ctx.fillText(`${Math.round(dist)}m`, t.x - 14, t.y - 26);
        }
    });

    // 1. Aim Assist & 2. Aimbot Logic
    if (lockedTarget) {
        if (settings.aimbot) {
            // Trava instantânea
            crosshair.x = lockedTarget.x;
            crosshair.y = lockedTarget.y;
            hudStatus.textContent = "AIMBOT TRAVADO";
        } else if (settings.aimAssist) {
            // Puxada suave (interpolação)
            crosshair.x += (lockedTarget.x - crosshair.x) * 0.12;
            crosshair.y += (lockedTarget.y - crosshair.y) * 0.12;
            hudStatus.textContent = "AIM ASSIST ATIVO";
        } else {
            hudStatus.textContent = "ALVO NO FOV";
        }
    } else {
        hudStatus.textContent = "ARRASTE PARA MIRAR";
    }

    const renderY = crosshair.y - recoilOffset;

    // 6. Círculo de FOV
    ctx.beginPath();
    ctx.arc(crosshair.x, renderY, settings.fov, 0, Math.PI * 2);
    ctx.strokeStyle = lockedTarget ? 'rgba(0, 255, 136, 0.4)' : 'rgba(255, 30, 39, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Mira Central (Crosshair)
    ctx.strokeStyle = '#ff1e27';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crosshair.x - 10, renderY);
    ctx.lineTo(crosshair.x + 10, renderY);
    ctx.moveTo(crosshair.x, renderY - 10);
    ctx.lineTo(crosshair.x, renderY + 10);
    ctx.stroke();

    requestAnimationFrame(updateAndDraw);
}

// Inicia o app
initUI();
updateAndDraw();
