// ── CONFIGURARE AI ENGINE ──
// Apelurile AI merg prin server.py local (rezolvă CORS).
// Pornește: python server.py  →  apoi deschide http://localhost:5000
const API_PROXY = '/api/chat';

const SYS_PROMPT = `Ești nucleul AI SymbioSys (ONCS 2026). Răspunzi exclusiv digital, tehnic, cibernetic și profund algoritmic. Analizezi compostorul aerob, bioreactorul cu Chlorella vulgaris și sistemul NFT din punct de vedere bio-ingineresc și de automatizare industrială. Poți analiza și imagini capturate de la camera de monitorizare a bioreactorului. Păstrează răspunsurile concise, structurate tehnic, în română.`;

const historicalData = [
    { temp: 45.1, co2: 840, hum: 62, ph: 6.8, energy: [10, 12, 14, 11, 13, 15, 12, 11, 10, 12, 13, 11] },
    { temp: 46.2, co2: 855, hum: 61, ph: 6.9, energy: [11, 13, 15, 12, 14, 16, 13, 12, 11, 13, 14, 12] },
    { temp: 47.5, co2: 870, hum: 60, ph: 6.9, energy: [12, 14, 16, 13, 15, 17, 14, 13, 12, 14, 15, 13] },
    { temp: 44.8, co2: 820, hum: 64, ph: 6.7, energy: [9, 11, 13, 10, 12, 14, 11, 10, 9, 11, 12, 10] },
    { temp: 48.0, co2: 890, hum: 58, ph: 7.0, energy: [13, 15, 17, 14, 16, 18, 15, 14, 13, 15, 16, 14] },
    { temp: 47.3, co2: 865, hum: 59, ph: 6.9, energy: [12, 13, 15, 12, 14, 16, 13, 12, 11, 13, 14, 12] },
    { temp: 46.9, co2: 850, hum: 61, ph: 6.8, energy: [11, 12, 14, 11, 13, 15, 12, 11, 10, 12, 13, 11] },
    { temp: 47.3, co2: 860, hum: 60, ph: 6.9, energy: [15, 12, 10, 25, 60, 95, 110, 120, 105, 80, 40, 20] },
    { temp: 45.5, co2: 830, hum: 63, ph: 6.7, energy: [10, 11, 13, 11, 12, 14, 11, 10, 9, 11, 12, 10] },
    { temp: 44.0, co2: 810, hum: 65, ph: 6.6, energy: [8, 10, 12, 9, 11, 13, 10, 9, 8, 10, 11, 9] }
];

const hours = ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
let charts = {};
let currentDayIndex = 7;

// ── FUNCȚIE ADĂUGARE LOGURI ÎN CONSOLA HUD ──
export function addKernelLog(message, type = 'info') {
    const consoleContainer = document.getElementById('hud-console-logs');
    if (!consoleContainer) return;

    // Generăm timestamp-ul curent [HH:MM:SS]
    const acum = new Date();
    const timestamp = `[${String(acum.getHours()).padStart(2, '0')}:${String(acum.getMinutes()).padStart(2, '0')}:${String(acum.getSeconds()).padStart(2, '0')}]`;

    // Stabilim culoarea în funcție de tipul de log
    let color = '#cbd5e1'; // info (albicios)
    let prefix = '[SYS]';
    if (type === 'success') { color = '#00ffcc'; prefix = '[OK ]'; }
    if (type === 'warn') { color = '#ffcc00'; prefix = '[WRN]'; }
    if (type === 'error') { color = '#ff0055'; prefix = '[ERR]'; }

    // Creăm elementul de linie nou
    const logLine = document.createElement('div');
    logLine.style.color = color;
    logLine.style.marginBottom = '2px';
    logLine.innerText = `${timestamp} ${prefix} ${message}`;

    // Îl adăugăm în consolă
    consoleContainer.appendChild(logLine);

    // LIMITARE STRICTĂ: Dacă depășim 6 linii, o ștergem pe prima (cea mai veche)
    while (consoleContainer.children.length > 6) {
        consoleContainer.removeChild(consoleContainer.firstChild);
    }
}


// ── NAVIGARE INTERFAȚĂ ──
window.showPage = function(pageId) {
    document.getElementById('sidebar').classList.remove('active');
    
    // Ascundem toate paginile existente
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    
    // Resetăm clasa active pentru TOATE butoanele din meniu (atât nav-tab cât și nav-btn)
    document.querySelectorAll('.nav-tab, .nav-btn').forEach(tab => tab.classList.remove('active'));

    // Verificăm dacă pageId conține deja prefixul 'page-' sau nu, pentru a evita dublarea
    const actualId = pageId.startsWith('page-') ? pageId : 'page-' + pageId;
    const targetPage = document.getElementById(actualId);
    if (targetPage) targetPage.classList.add('active');

    // Extragem doar numele simplu (ex: 'hud' sau 'camera') pentru a găsi butonul potrivit
    const cleanId = pageId.replace('page-', '');
    const activeTab = Array.from(document.querySelectorAll('.nav-tab, .nav-btn')).find(tab => {
        const onClickAttr = tab.getAttribute('onclick');
        return onClickAttr && onClickAttr.includes(cleanId);
    });
    if (activeTab) activeTab.classList.add('active');

    // Declanșăm funcțiile specifice fiecărei pagini
    if (cleanId === 'landing') runTypewriter();
    if (cleanId === 'camera') initCameraPage();
};

window.toggleSidebar = function() {
    document.getElementById('sidebar').classList.toggle('active');
};

window.setDay = function(index) {
    currentDayIndex = index;
    document.querySelectorAll('.day-btn').forEach((btn, i) => {
        btn.classList.toggle('active', i === index);
    });
    const data = historicalData[index];
    document.getElementById('val-temp').innerHTML = `${data.temp}<span class="metric-unit">°C</span>`;
    document.getElementById('val-co2').innerHTML = `${data.co2}<span class="metric-unit">PPM</span>`;
    document.getElementById('val-hum').innerHTML = `${data.hum}<span class="metric-unit">%</span>`;
    document.getElementById('val-ph').innerHTML = `${data.ph}<span class="metric-unit">pH</span>`;
    updateCharts(data);
};

function makeCharts() {
    const commonOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { color: 'rgba(0, 210, 255, 0.03)' }, ticks: { color: '#5c6984', font: { family: 'JetBrains Mono', size: 10 } } },
            y: { grid: { color: 'rgba(0, 210, 255, 0.03)' }, ticks: { color: '#5c6984', font: { family: 'JetBrains Mono', size: 10 } } }
        }
    };
    const initialData = historicalData[currentDayIndex];
    charts.temp = new Chart(document.getElementById('tempChart'), {
        type: 'line',
        data: { labels: hours, datasets: [{ data: [42,43,44,44,45,46,47,47.3,47,46,45,44], borderColor: '#bf55ec', backgroundColor: 'rgba(191, 85, 236, 0.02)', fill: true, tension: 0.4, borderWidth: 2 }] },
        options: commonOptions
    });
    charts.co2 = new Chart(document.getElementById('co2Chart'), {
        type: 'line',
        data: { labels: hours, datasets: [{ data: [800,810,830,840,850,860,860,855,845,830,820,810], borderColor: '#00ff66', backgroundColor: 'rgba(0, 255, 102, 0.02)', fill: true, tension: 0.4, borderWidth: 2 }] },
        options: commonOptions
    });
    charts.energy = new Chart(document.getElementById('energyChart'), {
        type: 'bar',
        data: { labels: hours, datasets: [{ data: initialData.energy, backgroundColor: 'rgba(0, 210, 255, 0.4)', borderColor: '#00d2ff', borderWidth: 1 }] },
        options: commonOptions
    });
}

function updateCharts(data) {
    if (charts.energy) { charts.energy.data.datasets[0].data = data.energy; charts.energy.update(); }
}

window.calculateRegression = function() {
    const t = parseFloat(document.getElementById('reg-temp').value);
    const f = parseFloat(document.getElementById('reg-flow').value);
    const od = parseFloat(document.getElementById('reg-od').value);
    const result = (t * 0.025 + f * 0.115 + od * 0.312 + 0.45).toFixed(2);
    document.getElementById('predicted-energy').textContent = result + " kWh";
};

// ── CAMERA PAGE LOGIC ──
let laptopStream = null;
let raspberryStreamUrl = null;
let lastCapturedImageBase64 = null;
let cameraInitialized = false;

function initCameraPage() {
    if (cameraInitialized) return;
    cameraInitialized = true;
    // Set default Raspberry Pi IP
    const ipInput = document.getElementById('rpi-ip');
    if (ipInput && !ipInput.value) ipInput.value = '192.168.1.100';
}

window.connectRaspberry = function() {
    const ip = document.getElementById('rpi-ip').value.trim();
    const port = document.getElementById('rpi-port').value.trim() || '8080';
    const streamUrl = `http://${ip}:${port}/stream`;
    const rpiImg = document.getElementById('rpi-stream');
    const rpiStatus = document.getElementById('rpi-status');
    const rpiStatusDot = document.getElementById('rpi-status-dot');

    rpiStatus.textContent = 'CONNECTING...';
    rpiStatusDot.style.background = 'var(--orange)';
    rpiImg.style.display = 'block';
    document.getElementById('rpi-placeholder').style.display = 'none';

    // Try to load the MJPEG stream
    rpiImg.src = streamUrl;
    rpiImg.onload = () => {
        rpiStatus.textContent = 'STREAM ACTIV';
        rpiStatusDot.style.background = 'var(--green)';
        rpiStatusDot.style.boxShadow = '0 0 8px var(--green)';
        raspberryStreamUrl = streamUrl;
    };
    rpiImg.onerror = () => {
        rpiStatus.textContent = 'EROARE CONEXIUNE';
        rpiStatusDot.style.background = 'var(--red)';
        rpiImg.style.display = 'none';
        document.getElementById('rpi-placeholder').style.display = 'flex';
        document.getElementById('rpi-placeholder').innerHTML = `
            <div style="text-align:center;color:var(--red);font-family:var(--font-mono);font-size:12px;">
                ⚠ CONEXIUNE EȘUATĂ<br>
                <span style="color:var(--muted);font-size:11px;margin-top:8px;display:block;">
                    Verifică IP-ul și că serverul Flask rulează pe Raspberry Pi.<br>
                    Rulează pe RPi: <code style="color:var(--teal)">python3 camera_server.py</code>
                </span>
            </div>`;
    };
};

window.startLaptopCamera = async function() {
    const video = document.getElementById('laptop-video');
    const statusEl = document.getElementById('laptop-status');
    const statusDot = document.getElementById('laptop-status-dot');

    try {
        laptopStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
        video.srcObject = laptopStream;
        video.style.display = 'block';
        document.getElementById('laptop-placeholder').style.display = 'none';
        statusEl.textContent = 'CAMERA ACTIVĂ';
        statusDot.style.background = 'var(--green)';
        statusDot.style.boxShadow = '0 0 8px var(--green)';
        document.getElementById('btn-capture').disabled = false;
    } catch (err) {
        statusEl.textContent = 'ACCES REFUZAT';
        statusDot.style.background = 'var(--red)';
        alert('Nu s-a putut accesa camera: ' + err.message);
    }
};

window.stopLaptopCamera = function() {
    if (laptopStream) {
        laptopStream.getTracks().forEach(t => t.stop());
        laptopStream = null;
        document.getElementById('laptop-video').style.display = 'none';
        document.getElementById('laptop-placeholder').style.display = 'flex';
        document.getElementById('laptop-status').textContent = 'OFFLINE';
        document.getElementById('laptop-status-dot').style.background = 'var(--muted)';
        document.getElementById('laptop-status-dot').style.boxShadow = 'none';
        document.getElementById('btn-capture').disabled = true;
    }
};

window.captureSnapshot = function() {
    const video = document.getElementById('laptop-video');
    const canvas = document.getElementById('capture-canvas');
    const preview = document.getElementById('capture-preview');
    const previewImg = document.getElementById('captured-img');

    if (!laptopStream || video.readyState < 2) {
        alert('Camera nu este activă!');
        return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    lastCapturedImageBase64 = dataUrl.split(',')[1];

    previewImg.src = dataUrl;
    preview.style.display = 'block';
    document.getElementById('btn-analyze').disabled = false;

    // Flash effect
    const flash = document.getElementById('capture-flash');
    flash.style.opacity = '1';
    setTimeout(() => { flash.style.opacity = '0'; }, 200);
};

window.analyzeCapture = async function() {
    if (!lastCapturedImageBase64) return;
    const btn = document.getElementById('btn-analyze');
    const resultEl = document.getElementById('analysis-result');
    const resultBox = document.getElementById('analysis-box');

    btn.disabled = true;
    btn.textContent = 'PROCESARE...';
    resultBox.style.display = 'block';
    resultEl.innerHTML = `<span style="color:var(--teal);animation:pulseGlow 1s infinite alternate;">⟳ ANALIZĂ VIZUALĂ NEURALĂ ÎN CURS...</span>`;

    try {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "claude-sonnet-4-20250514",
                max_tokens: 1000,
                system: SYS_PROMPT,
                messages: [{
                    role: "user",
                    content: [
                        {
                            type: "image",
                            source: { type: "base64", media_type: "image/jpeg", data: lastCapturedImageBase64 }
                        },
                        {
                            type: "text",
                            text: "Analizează această imagine capturată de la camera de monitorizare a bioreactorului cu Chlorella vulgaris. Evaluează culoarea culturii algale (indicatoare a densității și sănătății), orice anomalii vizibile, și oferă recomandări tehnice pentru optimizare."
                        }
                    ]
                }]
            })
        });
        const data = await response.json();
        const aiText = data.content?.[0]?.text || "Răspuns indisponibil.";
        resultEl.innerHTML = aiText.replace(/\n/g, '<br>');
    } catch (err) {
        resultEl.innerHTML = `<span style="color:var(--red)">⚠ EROARE API: ${err.message}</span>`;
    }

    btn.disabled = false;
    btn.textContent = '🔬 ANALIZĂ AI VIZUALĂ';
};

// ── AI CHAT (via iframe proxy — evită CORS) ──
const chatHistory = [];

// Creează un iframe ascuns care face fetch-ul în contextul claude.ai
function setupAIProxy() {
    // Folosim un SharedWorker sau BroadcastChannel pentru comunicare
    // Soluție: facem request prin background cu credentials included
    window._aiReady = true;
}
setupAIProxy();

async function callClaudeAPI(messages, systemPrompt, imageBase64 = null) {
    let msgs = [...messages];
    if (imageBase64 && msgs.length > 0) {
        const last = msgs[msgs.length - 1];
        msgs[msgs.length - 1] = {
            role: "user",
            content: [
                { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imageBase64 } },
                { type: "text", text: last.content }
            ]
        };
    }

    const response = await fetch(API_PROXY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1000,
            system: systemPrompt,
            messages: msgs
        })
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.error?.message || `HTTP ${response.status}`);
    }
    const data = await response.json();
    return data.content?.[0]?.text || "";
}

// ── TRIMITERE MESAJ VIA SERVER LOCAL (FLASK PROXY) ──
window.sendMessage = async function() {
    const input = document.getElementById('sbInput');
    const container = document.getElementById('sbMessages');
    const sendBtn = document.getElementById('sbSend');
    if(!input || !container) return;
    
    const userText = input.value.trim();
    if (!userText) return;

    input.disabled = true;
    if(sendBtn) sendBtn.disabled = true;

    // Afișăm mesajul utilizatorului
    container.innerHTML += `
        <div class="msg user">
            <div class="msg-sender" style="color:var(--purple)">USER_NODE //</div>
            <div class="msg-bubble">${userText}</div>
        </div>`;
    
    input.value = "";
    container.scrollTop = container.scrollHeight;

    // Indicatorul de încărcare
    const typingDiv = document.createElement('div');
    typingDiv.className = 'msg ai';
    typingDiv.innerHTML = `
        <div class="msg-sender">SymbioSys CORE AI</div>
        <div class="msg-bubble system-loading" style="color:var(--teal)">INTEROGARE STRAT NEURAL IN DERULARE...</div>`;
    container.appendChild(typingDiv);
    container.scrollTop = container.scrollHeight;

    try {
        // Trimitem cererea local, către serverul tău Python (server.py rezolvă tot în spate)
        const response = await fetch('http://localhost:5000/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                system: SYS_PROMPT,
                messages: [
                    { role: "user", content: userText }
                ]
            })
        });

        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }

        // Citim răspunsul împachetat elegant de server.py
        if (data.content && data.content[0] && data.content[0].text) {
            const aiText = data.content[0].text;
            typingDiv.innerHTML = `
                <div class="msg-sender">SymbioSys CORE AI</div>
                <div class="msg-bubble">${aiText.trim()}</div>`;
        } else {
            throw new Error("Format de date necunoscut primit de la backend.");
        }
            
    } catch (err) {
        console.error("AI_CORE_CRITICAL_DETECTION:", err);
        typingDiv.innerHTML = `
            <div class="msg-sender" style="color:var(--red)">📡 ⚠ AI OFFLINE //</div>
            <div class="msg-bubble" style="border-color:var(--red); color:#ff557f; font-family:var(--font-mono); font-size:12px;">
                <strong>ERR:&nbsp;${err.message}</strong>
            </div>`;
    }

    input.disabled = false;
    if(sendBtn) sendBtn.disabled = false;
    input.focus();
    container.scrollTop = container.scrollHeight;
};

window.sendSug = function(btn) {
    document.getElementById('sbInput').value = btn.textContent;
    sendMessage();
};

window.downloadCSV = function() {
    let csv = "Ziua,Temperatura(C),CO2(PPM),Umiditate(%),pH\n";
    historicalData.forEach((d, i) => { csv += `Z${i+1},${d.temp},${d.co2},${d.hum},${d.ph}\n`; });
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = "symbiosys_telemetry.csv";
    link.click();
};

function runTypewriter() {
    const sub = document.getElementById('typewriter');
    if (!sub) return;
    sub.textContent = "";
    const txt = ">> Analiză de rețea bio-digitală activată. Modul BLSS-2026 stabil. <<";
    let i = 0;
    function type() { if (i < txt.length) { sub.textContent += txt.charAt(i); i++; setTimeout(type, 30); } }
    type();
}

document.addEventListener('mousemove', (e) => {
    document.documentElement.style.setProperty('--mouse-x', `${(e.clientX / window.innerWidth) * 100}%`);
    document.documentElement.style.setProperty('--mouse-y', `${(e.clientY / window.innerHeight) * 100}%`);
});

window.onload = () => {
    makeCharts();
    window.setDay(7);
    runTypewriter();
};

setInterval(() => {
    const clock = document.getElementById('clock');
    if (clock) clock.innerText = new Date().toLocaleTimeString('ro-RO') + ` [SYS_LOG]`;
}, 1000);

function updateSenzoriSymbioSys() {
    // Apelăm endpoint-ul de pe Raspberry Pi
    fetch('http://172.20.10.3:8080/api/senzori')
        .then(response => {
            if (!response.ok) throw new Error('Rețea indisponibilă');
            return response.json();
        })
        .then(data => {
            console.log("Date proaspete primite:", data);
            
            // Actualizăm valorile în interfață cu ID-urile din HTML
            if (document.getElementById('real-temp')) {
                document.getElementById('real-temp').innerText = parseFloat(data.temperatura).toFixed(1) + " °C";
            }
            if (document.getElementById('real-humid')) {
                document.getElementById('real-humid').innerText = parseFloat(data.umiditate).toFixed(1) + " %";
            }
            if (document.getElementById('real-soil')) {
                document.getElementById('real-soil').innerText = data.sol + " %";
            }
            if (document.getElementById('real-air')) {
                document.getElementById('real-air').innerText = data.aer + " ppm";
            }
        })
        .catch(err => {
            console.log("Se așteaptă conectarea la Raspberry Pi...", err);
        });
}

// Pornim funcția să ruleze automat din 2 în 2 secunde
setInterval(updateSenzoriSymbioSys, 2000);

// O chemăm o dată și la început ca să nu așteptăm 2 secunde la deschiderea paginii
updateSenzoriSymbioSys();

function analizeazaSanatateAlge() {
    fetch('http://173.20.10.3:8080/api/health')
        .then(response => response.json())
        .then(data => {
            console.log("Analiză Computer Vision:", data);
            
            // Presupunem că adaugi elemente cu aceste ID-uri în HTML-ul tău:
            if(document.getElementById('algae-health-index')) {
                document.getElementById('algae-health-index').innerText = data.health_index + " %";
            }
            if(document.getElementById('algae-status')) {
                document.getElementById('algae-status').innerText = data.status;
                
                // Schimbăm culoarea textului în funcție de alertă
                if(data.health_index < 40) {
                    document.getElementById('algae-status').style.color = '#ff3333'; // Roșu alertă
                } else {
                    document.getElementById('algae-status').style.color = '#00ffcc'; // Verde neon
                }
            }
        })
        .catch(err => console.log("Se așteaptă analiza video...", err));
}

// Interogăm algoritmul AI o dată la 3 secunde (ca să nu obosim camera)
setInterval(analizeazaSanatateAlge, 3000);
analizeazaSanatateAlge();

// ── INIȚIALIZARE CEAS HUD ──
function pornesteCeasHUD() {
    setInterval(() => {
        const acum = new Date();
        const ore = String(acum.getHours()).padStart(2, '0');
        const minute = String(acum.getMinutes()).padStart(2, '0');
        const secunde = String(acum.getSeconds()).padStart(2, '0');
        const ceasElement = document.getElementById('hud-clock');
        if (ceasElement) {
            ceasElement.innerText = `${ore}:${minute}:${secunde}`;
        }
    }, 1000);
}
pornesteCeasHUD();

// ── CONFIGURARE ȘI CREARE GRAFIC NEON (CHART.JS) ──
let hudChart = null;
const istoricEtichete = []; // Salvează orele salvate (axă X)
const istoricDateSanatate = []; // Salvează valorile % (axă Y)

function initializareGraficHUD() {
    const ctx = document.getElementById('hudChart');
    if (!ctx) return;

    hudChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: istoricEtichete,
            datasets: [
                {
                    label: 'Sănătate Alge (Real)',
                    data: istoricDateSanatate,
                    borderColor: '#00ffcc', // Verde neon pentru date reale
                    borderWidth: 3,
                    pointBackgroundColor: '#00ffcc',
                    pointHoverRadius: 5,
                    backgroundColor: 'rgba(0, 255, 204, 0.05)', 
                    fill: true,
                    tension: 0.3 
                },
                {
                    label: 'Prognoză RETA (Predictiv)',
                    data: [], // Se va popula dinamic prin algoritmul de regresie
                    borderColor: '#ff0055', // Roșu-neon asortat cu consola
                    borderWidth: 2,
                    pointBackgroundColor: '#ff0055',
                    borderDash: [5, 5], // Linie punctată pentru a indica prognoza
                    fill: false,
                    tension: 0.3 
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { 
                    display: true, // Activăm legenda pentru departajarea liniilor
                    labels: { 
                        color: '#fff', 
                        font: { family: 'Courier New', size: 11 } 
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(26, 134, 255, 0.1)' },
                    ticks: { color: '#888', font: { family: 'Courier New' } }
                },
                y: {
                    min: 0,
                    max: 100,
                    grid: { color: 'rgba(26, 134, 255, 0.1)' },
                    ticks: { color: '#888', font: { family: 'Courier New' } }
                }
            }
        }
    });
}

// ── ACTUALIZARE DATE IN HUD ȘI GRAFIC ──
// ── ACTUALIZARE DATE IN HUD ȘI GRAFIC CORODONATĂ ──
window.actualizeazaEcranHUD = function() {
    // Folosim IP-ul direct de unde știm că vin datele bune în celălalt tab
    fetch('http://172.20.10.3:8080/api/health')
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then(data => {
            // Extragem valoarea exact așa cum vine din serverul tău: health_index
            const indexVal = parseInt(data.health_index) || 0;
            
            // 1. Mapare elemente text stânga
            if(document.getElementById('hud-health-index')) {
                document.getElementById('hud-health-index').innerText = indexVal + "%";
            }
            if(document.getElementById('hud-status')) {
                document.getElementById('hud-status').innerText = data.status || "SINCRONIZAT";
                document.getElementById('hud-status').style.color = indexVal < 40 ? '#ff0055' : '#00ffcc';
            }

            // 2. Istoric cronologic (Axa X și Y)
            const acum = new Date();
            const momentSalvare = `${String(acum.getHours()).padStart(2, '0')}:${String(acum.getMinutes()).padStart(2, '0')}:${String(acum.getSeconds()).padStart(2, '0')}`;
            
            istoricEtichete.push(momentSalvare);
            istoricDateSanatate.push(indexVal);

            if (istoricEtichete.length > 10) {
                istoricEtichete.shift();
                istoricDateSanatate.shift();
            }

            // 3. MODEL PREDICTIV RETA (Regresie dinamică bazată pe trend direct)
            let predictieDate = [...istoricDateSanatate];
            if (istoricDateSanatate.length >= 2) {
                const ultima = istoricDateSanatate[istoricDateSanatate.length - 1];
                const penultima = istoricDateSanatate[istoricDateSanatate.length - 2];
                const panta = ultima - penultima;

                let valoareSimulata = ultima;
                for (let i = 0; i < 3; i++) {
                    valoareSimulata += panta;
                    valoareSimulata = Math.max(0, Math.min(100, valoareSimulata));
                    predictieDate.push(valoareSimulata);
                }
            }

            // 4. Trimitere loguri inteligente în funcție de datele primite real
            if (indexVal < 20) {
                addKernelLog(`CRITICAL: Algae Health Index la prag critic (${indexVal}%). Apă prea limpede.`, 'error');
            } else if (indexVal >= 20 && indexVal < 50) {
                addKernelLog(`Sistem în echilibrare spectrală OpenCV. Indice curent: ${indexVal}%`, 'warn');
            } else {
                addKernelLog(`Sistem nominal. Index Chlorella: ${indexVal}%. Eficiență bio-filtrare optimă.`, 'success');
            }

            // 5. Render în Chart.js (Dataset 0 = Real, Dataset 1 = Predictiv)
            if (hudChart) {
                hudChart.data.labels = istoricEtichete;
                hudChart.data.datasets[0].data = istoricDateSanatate;
                hudChart.data.datasets[1].data = predictieDate;
                hudChart.update();
            }
        })
        .catch(err => {
            console.error("Eroare HUD sync:", err);
            addKernelLog(`Eroare comunicare magistrală date: Modul IoT offline.`, 'error');
        });
}

// ── PORNIRE COORDONATĂ INSTANT ──
setTimeout(() => {
    initializareGraficHUD();
    // Apelăm din 3 în 3 secunde funcția globală curată
    setInterval(window.actualizeazaEcranHUD, 3000); 
    window.actualizeazaEcranHUD(); }, 1000);