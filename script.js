/* --- 1. System: Theme Management --- */
const themeCheckbox = document.getElementById('theme-checkbox');
const body = document.body;

if(localStorage.getItem('theme') === 'dark') {
    body.setAttribute('data-theme', 'dark');
    themeCheckbox.checked = true;
}

themeCheckbox.addEventListener('change', (e) => {
    const theme = e.target.checked ? 'dark' : 'light';
    body.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    // Перерисовка графиков при смене темы
    requestAnimationFrame(() => {
        if(document.querySelector('#mode-graph.active-section')) drawGrid();
        if(document.querySelector('#mode-fractal.active-section')) drawFractal();
    });
});

/* --- 2. System: Tabs Switching --- */
function switchMode(modeName) {
    const activeSection = document.querySelector('.active-section');
    if(activeSection) {
        activeSection.style.opacity = '0';
        activeSection.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            activeSection.classList.remove('active-section');
            activeSection.style.display = 'none'; // Важно скрыть
            
            const newSection = document.getElementById(`mode-${modeName}`);
            newSection.style.display = 'block'; // Сначала показать
            
            // Небольшая задержка для применения display: block перед анимацией
            requestAnimationFrame(() => {
                newSection.classList.add('active-section');
                newSection.style.opacity = '1';
                newSection.style.transform = 'translateY(0)';
                
                // ВАЖНО: Ресайз канваса только когда он стал видимым
                if(modeName === 'graph') {
                    resizeCanvas(graphCanvas);
                    drawGrid();
                }
                if(modeName === 'fractal') {
                    resizeCanvas(fCanvas);
                    drawFractal();
                }
            });
        }, 300);
    }
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === modeName);
    });
}

function resizeCanvas(canvas) {
    const parent = canvas.parentElement;
    if (parent.clientWidth > 0) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight || 500;
    }
}

/* --- 3. Mode: 3D Shapes --- */
const shapeData = {
    cube: { name: "Куб", desc: "6 квадратных граней. Платоново тело." },
    pyramid: { name: "Пирамида", desc: "Квадратное основание, 4 треугольные грани." },
    prism: { name: "Призма", desc: "Треугольные основания, прямоугольные бока." },
    octahedron: { name: "Октаэдр", desc: "8 треугольных граней. Похож на две пирамиды." },
    tetrahedron: { name: "Тетраэдр", desc: "4 треугольные грани. Простейший многогранник." }
};

document.querySelectorAll('input[name="shape"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
        const val = e.target.value;
        document.querySelectorAll('.shape-container').forEach(el => el.classList.remove('active-shape'));
        document.getElementById(`shape-${val}`).classList.add('active-shape');
        
        const info = document.getElementById('shape-info');
        info.style.opacity = 0;
        setTimeout(() => {
            document.getElementById('shape-name').innerText = shapeData[val].name;
            document.getElementById('shape-desc').innerText = shapeData[val].desc;
            info.style.opacity = 1;
        }, 200);
    });
});

// Rotation Logic
const scene = document.querySelector('.scene');
let isDragging = false;
let startX, startY;
let currentRotX = -20, currentRotY = 30;

// Используем document для отпускания мыши вне элемента
document.addEventListener('mousedown', (e) => {
    if(e.target.closest('.viewport-3d')) {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        scene.style.cursor = 'grabbing';
    }
});

document.addEventListener('mouseup', () => {
    isDragging = false;
    scene.style.cursor = 'grab';
});

document.addEventListener('mousemove', (e) => {
    if(!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    
    currentRotY += dx * 0.5;
    currentRotX -= dy * 0.5;
    
    scene.style.transform = `rotateX(${currentRotX}deg) rotateY(${currentRotY}deg)`;
    
    startX = e.clientX;
    startY = e.clientY;
});

/* --- 4. Mode: Graph Calculator --- */
const graphCanvas = document.getElementById('graphCanvas');
const gCtx = graphCanvas.getContext('2d');
let gScale = 40; 

function toggleSidebar() {
    document.getElementById('function-sidebar').classList.toggle('open');
}

function drawGrid() {
    const w = graphCanvas.width;
    const h = graphCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    
    gCtx.clearRect(0,0,w,h);
    
    const isDark = body.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
    const axisColor = isDark ? '#fff' : '#333';

    gCtx.beginPath();
    gCtx.strokeStyle = gridColor;
    gCtx.lineWidth = 1;
    
    // Grid loops
    for(let x = cx; x < w; x+=gScale) { gCtx.moveTo(x,0); gCtx.lineTo(x,h); }
    for(let x = cx; x > 0; x-=gScale) { gCtx.moveTo(x,0); gCtx.lineTo(x,h); }
    for(let y = cy; y < h; y+=gScale) { gCtx.moveTo(0,y); gCtx.lineTo(w,y); }
    for(let y = cy; y > 0; y-=gScale) { gCtx.moveTo(0,y); gCtx.lineTo(w,y); }
    gCtx.stroke();
    
    // Axes
    gCtx.beginPath();
    gCtx.strokeStyle = axisColor;
    gCtx.lineWidth = 2;
    gCtx.moveTo(0, cy); gCtx.lineTo(w, cy);
    gCtx.moveTo(cx, 0); gCtx.lineTo(cx, h);
    gCtx.stroke();
}

function plotFunction(func) {
    drawGrid();
    const w = graphCanvas.width;
    const h = graphCanvas.height;
    const cx = w / 2;
    const cy = h / 2;

    gCtx.beginPath();
    gCtx.strokeStyle = getComputedStyle(body).getPropertyValue('--accent');
    gCtx.lineWidth = 3;

    let first = true;
    for(let i = 0; i < w; i+=1) {
        const x = (i - cx) / gScale;
        try {
            const y = func(x);
            const py = cy - (y * gScale);
            // Проверка на бесконечность (например tan(90))
            if (isFinite(py)) {
                if(first) { gCtx.moveTo(i, py); first = false; }
                else { gCtx.lineTo(i, py); }
            } else {
                first = true; // Разрыв линии
            }
        } catch(e) {}
    }
    gCtx.stroke();
}

function plotPreset(type) {
    const map = {
        'sin': Math.sin,
        'parabola': (x) => x*x,
        'complex': (x) => Math.sin(x) * x,
        'tan': Math.tan
    };
    // Обновляем input, чтобы пользователь видел формулу
    const formulaMap = {
        'sin': 'sin(x)', 'parabola': 'x^2', 'complex': 'sin(x)*x', 'tan': 'tan(x)'
    };
    document.getElementById('math-input').value = formulaMap[type];
    
    plotFunction(map[type]);
    if(window.innerWidth < 768) toggleSidebar(); // Закрыть меню на мобилках
}

function plotFromInput() {
    let raw = document.getElementById('math-input').value;
    if(!raw) return;

    raw = raw.replace(/\^/g, '**');
    raw = raw.replace(/Math\./g, ''); 
    raw = raw.replace(/(sin|cos|tan|sqrt|abs|log|pow|PI)/g, 'Math.$1');

    try {
        const f = new Function('x', 'return ' + raw);
        plotFunction(f);
    } catch(e) { 
        alert('Ошибка в формуле! Попробуйте например: sin(x) * x'); 
    }
}

function clearGraph() { 
    drawGrid(); 
    document.getElementById('math-input').value = ''; 
}

/* --- 5. Mode: Fractal Tree --- */
const fCanvas = document.getElementById('fractalCanvas');
const fCtx = fCanvas.getContext('2d');
const angleSlider = document.getElementById('angle-slider');
const angleVal = document.getElementById('angle-val');

function drawBranch(x, y, len, angle, width) {
    fCtx.beginPath();
    fCtx.save();
    
    fCtx.strokeStyle = `hsl(${Math.abs(angle) + 200}, 70%, 60%)`;
    fCtx.lineWidth = width;
    fCtx.lineCap = 'round';
    
    fCtx.translate(x, y);
    fCtx.rotate(angle * Math.PI/180);
    
    fCtx.moveTo(0, 0);
    fCtx.lineTo(0, -len);
    fCtx.stroke();
    
    if(len < 8) { fCtx.restore(); return; }
    
    const deg = parseFloat(angleSlider.value);
    drawBranch(0, -len, len*0.75, -deg, width*0.7);
    drawBranch(0, -len, len*0.75, deg, width*0.7);
    
    fCtx.restore();
}

function drawFractal() {
    const w = fCanvas.width;
    const h = fCanvas.height;
    fCtx.clearRect(0,0,w,h);
    angleVal.innerText = angleSlider.value + '°';
    drawBranch(w/2, h - 20, 100, 0, 12); // Немного уменьшил начальный размер
}

angleSlider.addEventListener('input', drawFractal);

// Init
window.addEventListener('resize', () => {
    if(document.getElementById('mode-graph').style.display !== 'none') {
        resizeCanvas(graphCanvas); drawGrid(); plotFromInput();
    }
    if(document.getElementById('mode-fractal').style.display !== 'none') {
        resizeCanvas(fCanvas); drawFractal();
    }
});