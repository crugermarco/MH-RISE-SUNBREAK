let allMonsters = [];
let activeElementFilter = 'all';
let activeGameFilter = 'all';

// Mapeo de Elementos con Iconos, Nombres en Español y Clases CSS
const ELEMENT_CONFIG = {
    'Fire': { name: 'Fuego', icon: '🔥', class: 'elem-fire' },
    'Water': { name: 'Agua', icon: '💧', class: 'elem-water' },
    'Thunder': { name: 'Rayo', icon: '⚡', class: 'elem-thunder' },
    'Ice': { name: 'Hielo', icon: '❄️', class: 'elem-ice' },
    'Dragon': { name: 'Draco', icon: '🐉', class: 'elem-dragon' }
};

// Inicialización de la aplicación
async function loadMonsters() {
    const grid = document.getElementById('monsterGrid');
    grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔥</div><p>Consultando los Archivos de Kamura y Elgado...</p></div>';

    try {
        const response = await fetch('monsters_catalog.json');
        allMonsters = await response.json();
        
        // Renderizar inicial
        renderMonsters(allMonsters);
        updateGlobalStats(allMonsters);
        setupEventListeners();
        initSparks();
    } catch (error) {
        console.error('Error cargando monstruos:', error);
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⚠️</div>
                <p>Error al conectar con los archivos de la aldea al cargar el catálogo de monstruos.</p>
            </div>
        `;
    }
}

// Generar estrellas de debilidad
function getStars(count) {
    if (count === 0) return '<span style="color: #64748b; font-size: 0.9rem;">✕ Inmune</span>';
    return '<span class="star">' + '★'.repeat(count) + '</span>' + '<span style="color: #475569">' + '★'.repeat(Math.max(0, 3 - count)) + '</span>';
}

// Renderizado de tarjetas de monstruos
function renderMonsters(monsters) {
    const grid = document.getElementById('monsterGrid');
    const resultsCount = document.getElementById('resultsCount');
    grid.innerHTML = '';

    if (resultsCount) {
        resultsCount.textContent = `Registros Mostrados: ${monsters.length} Monstruo(s)`;
    }

    if (monsters.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔍</div>
                <h3 style="font-family: var(--font-heading); color: var(--guild-gold); margin-bottom: 0.5rem;">Sin registros coincidentes</h3>
                <p>No se encontraron especímenes que coincidan con los filtros o criterios de búsqueda.</p>
            </div>
        `;
        return;
    }

    monsters.forEach(monster => {
        const card = document.createElement('article');
        card.className = 'monster-card';
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Ver notas de campo de ${monster.name}`);

        const isElder = monster.type.toLowerCase().includes('elder') || monster.type.toLowerCase().includes('anciano');
        const threatVal = monster.threat || 3;
        const threatStars = '★'.repeat(threatVal);
        const gameName = monster.game || (monster.icon.includes('MHRS') || monster.icon.includes('Sunbreak') ? 'Sunbreak' : 'Rise');

        // Debilidades principales (ordenadas de mayor a menor)
        const sortedWeaknesses = Object.entries(monster.weaknesses)
            .sort((a, b) => b[1] - a[1])
            .filter(([_, val]) => val > 0);

        let chipsHtml = '';
        sortedWeaknesses.forEach(([elem, val]) => {
            const config = ELEMENT_CONFIG[elem] || { name: elem, icon: '⚔️', class: '' };
            const starStr = '★'.repeat(val);
            chipsHtml += `
                <span class="weakness-chip ${config.class}" title="${config.name}: ${val} estrellas">
                    <span>${config.icon}</span>
                    <span>${config.name}</span>
                    <span style="letter-spacing: 0;">${starStr}</span>
                </span>
            `;
        });

        if (!chipsHtml) {
            chipsHtml = '<span class="weakness-chip" style="background: rgba(255,255,255,0.05); color: #94a3b8;">Sin debilidades notables</span>';
        }

        const gameBadgeClass = gameName.toLowerCase() === 'sunbreak' ? 'badge-sunbreak' : 'badge-rise';

        card.innerHTML = `
            <div>
                <div class="card-top-row">
                    <div class="icon-frame">
                        <img src="${monster.icon}" alt="${monster.name} Icon" class="monster-icon-img" loading="lazy" onerror="this.onerror=null; this.src='MHR_Monster_Icons_HD/png/MHR_Malzeno_Icon.png'">
                    </div>
                    <div class="card-title-group">
                        <h2 class="monster-name">${monster.name}</h2>
                        <div class="card-badges">
                            <span class="game-badge ${gameBadgeClass}">MH ${gameName}</span>
                            <span class="threat-rating" title="Nivel de Peligro: ${threatVal} estrellas">
                                Rango ${threatStars}
                            </span>
                        </div>
                    </div>
                </div>

                <div class="monster-type-badge ${isElder ? 'elder-dragon' : ''}">
                    Clasificación: ${monster.type}
                </div>

                <div class="quick-weaknesses">
                    <div class="weakness-title">
                        <span>Vulnerabilidades</span>
                        <span style="color: var(--guild-gold); font-size: 0.75rem;">Eficacia ★</span>
                    </div>
                    <div class="weakness-chips-list">
                        ${chipsHtml}
                    </div>
                </div>
            </div>
            <div class="card-action-hint">
                <span>Notas de Caza ➔</span>
            </div>
        `;

        card.addEventListener('click', () => showModal(monster));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                showModal(monster);
            }
        });

        grid.appendChild(card);
    });
}

// Estadísticas del HUD Superior
function updateGlobalStats(monsters) {
    const banner = document.getElementById('globalStats');
    if (!banner || monsters.length === 0) return;

    const total = monsters.length;
    const riseCount = monsters.filter(m => m.game === 'Rise').length;
    const sunbreakCount = monsters.filter(m => m.game === 'Sunbreak').length;
    const elderCount = monsters.filter(m => m.type.toLowerCase().includes('elder') || m.type.toLowerCase().includes('anciano')).length;

    // Elemento más efectivo
    const elementSums = { 'Fire': 0, 'Water': 0, 'Thunder': 0, 'Ice': 0, 'Dragon': 0 };
    monsters.forEach(m => {
        for (const [elem, val] of Object.entries(m.weaknesses)) {
            if (elementSums[elem] !== undefined) {
                elementSums[elem] += val;
            }
        }
    });

    let bestElem = 'Thunder';
    let maxVal = -1;
    for (const [elem, val] of Object.entries(elementSums)) {
        if (val > maxVal) {
            maxVal = val;
            bestElem = elem;
        }
    }

    const elemData = ELEMENT_CONFIG[bestElem] || { name: bestElem, icon: '⚔️' };

    banner.innerHTML = `
        <div class="stat-item">
            <h3>Monstruos Registrados</h3>
            <p>${total}</p>
        </div>
        <div class="stat-item">
            <h3>Rise & Sunbreak</h3>
            <p>${riseCount} <span style="font-size: 1rem; color: #94a3b8;">Rise</span> / ${sunbreakCount} <span style="font-size: 1rem; color: #fca5a5;">Sunbreak</span></p>
        </div>
        <div class="stat-item">
            <h3>Dragones Ancianos</h3>
            <p>${elderCount}</p>
        </div>
        <div class="stat-item">
            <h3>Debilidad Predominante</h3>
            <p>${elemData.icon} ${elemData.name}</p>
        </div>
    `;
}

// Modal de Notas de Campo del Gremio
function showModal(monster) {
    const modal = document.getElementById('monsterModal');
    const details = document.getElementById('modalDetails');
    const isElder = monster.type.toLowerCase().includes('elder') || monster.type.toLowerCase().includes('anciano');
    const threatVal = monster.threat || 3;

    // Tabla de debilidades elementales
    let weaknessesHtml = '';
    const allElements = ['Fire', 'Water', 'Thunder', 'Ice', 'Dragon'];
    
    allElements.forEach(elem => {
        const val = monster.weaknesses[elem] || 0;
        const config = ELEMENT_CONFIG[elem];
        weaknessesHtml += `
            <div class="weakness-row-pro">
                <span class="elem-badge-label">
                    <span style="font-size: 1.2rem;">${config.icon}</span>
                    <span>${config.name} (${elem})</span>
                </span>
                <span class="star-rating">${getStars(val)}</span>
            </div>
        `;
    });

    const gameName = monster.game || 'Rise / Sunbreak';

    details.innerHTML = `
        <div class="modal-header-container">
            <div class="modal-icon-frame">
                <img src="${monster.icon}" alt="${monster.name} HD Icon" class="modal-icon-img" onerror="this.onerror=null; this.src='MHR_Monster_Icons_HD/png/MHR_Malzeno_Icon.png'">
            </div>
            <div class="modal-header-info">
                <h2 class="modal-title">${monster.name}</h2>
                <div class="modal-meta-row">
                    <span class="modal-type-tag ${isElder ? 'elder-dragon' : ''}">Especie: ${monster.type}</span>
                    <span class="modal-threat-badge">Peligro: Rango ${'★'.repeat(threatVal)}</span>
                    <span class="modal-type-tag" style="color: var(--guild-gold);">[MH ${gameName}]</span>
                </div>
            </div>
        </div>

        <div class="modal-grid-layout">
            <div>
                <h3 class="modal-section-title"><span>🔥</span> Eficacia Elemental del Gremio</h3>
                <div class="weakness-table">
                    ${weaknessesHtml}
                </div>
            </div>
            <div>
                <h3 class="modal-section-title"><span>⚔️</span> Estrategia de Caza & Tips</h3>
                <div class="tactical-advice-box">
                    <strong>INFORME TÁCTICO DE CAMPO:</strong>
                    <p>${monster.note}</p>
                    <div style="margin-top: 1.25rem; padding-top: 0.75rem; border-top: 1px dashed var(--steel-border); font-size: 0.8rem; color: #cbd5e1;">
                        💡 <em>Tip del Cordóptero: Emplea tus Alambreópteros para realizar Cordocaídas tras recibir un golpe y aprovecha la Fauna Local para infligir Plagas Elementales.</em>
                    </div>
                </div>
            </div>
        </div>
    `;

    modal.style.display = "block";
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = "hidden";
}

function closeModal() {
    const modal = document.getElementById('monsterModal');
    if (modal) {
        modal.style.display = "none";
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = "auto";
    }
}

// Configuración de Filtros y Búsqueda
function setupEventListeners() {
    const searchInput = document.getElementById('monsterSearch');
    const clearBtn = document.getElementById('clearSearch');
    const elemFilterButtons = document.querySelectorAll('.elem-filter-btn');
    const gameFilterButtons = document.querySelectorAll('.game-filter-btn');

    function applyFilters() {
        const query = searchInput.value.trim().toLowerCase();

        const filtered = allMonsters.filter(monster => {
            const matchesQuery = !query || 
                monster.name.toLowerCase().includes(query) ||
                monster.type.toLowerCase().includes(query) ||
                (monster.game && monster.game.toLowerCase().includes(query));

            let matchesElem = true;
            if (activeElementFilter !== 'all') {
                const weaknessVal = monster.weaknesses[activeElementFilter] || 0;
                matchesElem = weaknessVal >= 2;
            }

            let matchesGame = true;
            if (activeGameFilter !== 'all') {
                matchesGame = monster.game && monster.game.toLowerCase() === activeGameFilter.toLowerCase();
            }

            return matchesQuery && matchesElem && matchesGame;
        });

        renderMonsters(filtered);
    }

    searchInput.addEventListener('input', (e) => {
        clearBtn.style.display = e.target.value ? 'block' : 'none';
        applyFilters();
    });

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearBtn.style.display = 'none';
        searchInput.focus();
        applyFilters();
    });

    elemFilterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            elemFilterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeElementFilter = btn.getAttribute('data-element');
            applyFilters();
        });
    });

    gameFilterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            gameFilterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeGameFilter = btn.getAttribute('data-game');
            applyFilters();
        });
    });

    // Cerrar modal
    const closeBtn = document.querySelector('.close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    const backdrop = document.querySelector('.modal-backdrop');
    if (backdrop) backdrop.addEventListener('click', closeModal);

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

// Sistema de partículas de brasas y chispas de Kamura & Elgado
function initSparks() {
    const canvas = document.getElementById('sparkCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const sparkCount = Math.min(70, Math.floor(width / 20));
    const sparks = [];

    const sparkColors = [
        'rgba(249, 115, 22, ',  // Naranja fuego
        'rgba(239, 68, 68, ',   // Rojo brasas
        'rgba(245, 158, 11, ',  // Dorado
        'rgba(220, 38, 38, '    // Carmesí Sunbreak
    ];

    for (let i = 0; i < sparkCount; i++) {
        sparks.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: Math.random() * 2.2 + 0.6,
            speedY: -(Math.random() * 0.9 + 0.3),
            speedX: Math.random() * 0.6 - 0.3,
            opacity: Math.random() * 0.7 + 0.2,
            colorPrefix: sparkColors[Math.floor(Math.random() * sparkColors.length)],
            pulse: Math.random() * Math.PI
        });
    }

    function animate() {
        ctx.clearRect(0, 0, width, height);

        sparks.forEach(spark => {
            spark.y += spark.speedY;
            spark.x += spark.speedX + Math.sin(spark.pulse) * 0.4;
            spark.pulse += 0.025;

            if (spark.y < -10) {
                spark.y = height + 10;
                spark.x = Math.random() * width;
            }
            if (spark.x > width) spark.x = 0;
            if (spark.x < 0) spark.x = width;

            ctx.beginPath();
            ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
            ctx.fillStyle = `${spark.colorPrefix}${spark.opacity})`;
            ctx.shadowBlur = spark.radius > 1.8 ? 8 : 2;
            ctx.shadowColor = `${spark.colorPrefix}0.8)`;
            ctx.fill();
        });

        requestAnimationFrame(animate);
    }

    animate();
}

// Iniciar aplicación
loadMonsters();
