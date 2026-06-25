// Elementos de la interfaz
const mainNav = document.getElementById('mainNav');
const loginSection = document.getElementById('loginSection');
const loginForm = document.getElementById('loginForm');
const adminControls = document.getElementById('adminControls');
const btnInicio = document.getElementById('btnInicio');
const btnBuscar = document.getElementById('btnBuscar');
// const btnRegistro = document.getElementById('btnRegistro'); // Eliminado
const btnModificar = document.getElementById('btnModificar');
const btnEliminar = document.getElementById('btnEliminar');
const btnCerrarSesion = document.getElementById('btnCerrarSesion');
const contenido = document.getElementById('contenido');
// const registroProducto = document.getElementById('registroProducto'); // Eliminado
// Configuración de la API
const API_BASE = window.location.origin + '/api';
const statusBar = document.getElementById('statusBar');
const statusText = document.getElementById('statusText');

async function updateHealth() {
    try {
        const res = await fetch(window.location.origin + '/health', { cache: 'no-store' });
        if (!res.ok) throw new Error('No OK');
        const h = await res.json();
        if (statusBar) statusBar.style.display = 'block';
        if (statusText) statusText.textContent = (h.dbConnected ? 'Base de datos conectada' : 'Modo offline (JSON local)');
        if (!h.dbConnected) {
            statusText.style.color = '#ffffffff';
        } else {
            statusText.style.color = '#000000ff';
        }
    } catch (e) {
        if (statusBar) statusBar.style.display = 'block';
        if (statusText) {
            statusText.textContent = 'Servidor no responde /health';
            statusText.style.color = '#dc322f';
        }
    }
}

// Base de datos de usuarios
const usuarios = [
    // Usuarios Supervisor
    {
        username: 'supervisor',
        password: 'sp123',
        role: 'supervisor',
        nombre: 'Supervisor Total',
        compania: ['1','2','5','8','9','10','11','39']
    },
    // Usuarios administradores
    {
        username: 'adminMC',
        password: 'multiadmin',
        role: 'admin', 
        nombre: 'Administrador MultiCuentas',
        compania: ['1','2','5','8','9','10','11']
    },
    // Usuarios normales
    {
        username: 'mcusuario',
        password: 'multiusuario',
        role: 'user',
        nombre: 'Usuario MultiCuentas',
        compania: ['1','2','5','8','9','10','11']
    }
];
// const formProducto = document.getElementById('formProducto'); // Eliminado
const buscarProducto = document.getElementById('buscarProducto');//boton búsqueda
const searchQuery = document.getElementById('searchQuery');//cuadro de texto de búsqueda
const searchBy = document.getElementById('searchBy');//clave o descripción
const btnEjecutarBusqueda = document.getElementById('btnEjecutarBusqueda');
const resultados = document.getElementById('resultados');

// Función para obtener compañías permitidas según el rol
function obtenerCompaniasPermitidas() {
    const userLogin = localStorage.getItem('userLogin');
    console.log('🔍 DEBUG - Usuario logueado:', `"${userLogin}"`, 'Tipo:', typeof userLogin, 'Longitud:', userLogin ? userLogin.length : 0);
    
    // Supervisor tiene acceso a todas las compañías
    if (userLogin === 'supervisor') {
        console.log('✅ Supervisor detectado - Acceso a todas las compañías');
        return ['1', '2', '5', '8', '9', '10', '11', '39'];
    }
    
    // Usuarios MultiCuentas (admin y usuario normal)
    if (userLogin === 'adminMC' || userLogin === 'mcusuario') {
        console.log('✅ Usuario MultiCuentas detectado - Compañías: 1,2,5,8,9,10,11');
        return ['1', '2', '5', '8', '9', '10', '11'];
    }
    
    console.log('❌ Usuario no reconocido - Sin permisos. Usuario recibido:', `"${userLogin}"`);
    console.log('❌ Comparaciones realizadas:');
    console.log('  - supervisor:', userLogin === 'supervisor');
    console.log('  - adminMC:', userLogin === 'adminMC');
    console.log('  - mcusuario:', userLogin === 'mcusuario');
    return []; // Sin permisos por defecto
}

// Gestión de sesión
function iniciarSesion(username, password) {
    // Buscar el usuario en la base de datos
    const usuario = usuarios.find(u => u.username === username && u.password === password);
    
    if (usuario) {
        // Usuario válido encontrado
        localStorage.setItem('userRole', usuario.role);
        localStorage.setItem('userName', usuario.nombre);
        localStorage.setItem('userLogin', usuario.username);

        mostrarInterfazSegunRol();
    } else {
        // Credenciales incorrectas
        alert('Usuario o contraseña incorrectos');
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    }
}

function cerrarSesion() {
    // Limpiar todos los datos de sesión
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    localStorage.removeItem('userLogin');
    
    loginSection.style.display = 'block';
    mainNav.style.display = 'none';
    contenido.style.display = 'none';
    // registroProducto.style.display = 'none'; // Eliminado
    buscarProducto.style.display = 'none';
    if (searchQuery) searchQuery.value = '';//limpia la busqueda anterior
    if (resultados) resultados.innerHTML = '';//limpia los resultados de búsqueda
    // Limpia campos de inicio de sesión
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// Función de prueba para depurar permisos (ejecutar desde consola del navegador)
window.testPermisosDebug = function() {
    console.log('🧪 PRUEBA DE PERMISOS');
    console.log('===================');
    const userRole = localStorage.getItem('userRole');
    const userName = localStorage.getItem('userName');
    const userLogin = localStorage.getItem('userLogin');
    
    console.log('👤 Datos de sesión:');
    console.log('  - userRole:', `"${userRole}"`, typeof userRole);
    console.log('  - userName:', `"${userName}"`, typeof userName);
    console.log('  - userLogin:', `"${userLogin}"`, typeof userLogin);
    
    console.log('🔍 Todos los datos en localStorage:');
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        console.log(`  - ${key}: "${value}"`);
    }
    
    const companias = obtenerCompaniasPermitidas();
    console.log('🏢 Compañías permitidas:', companias);
    
    return { userRole, userName, userLogin, companias };
};

function mostrarInterfazSegunRol() {
    const userRole = localStorage.getItem('userRole');// Obtiene el rol del usuario
    const userName = localStorage.getItem('userName') || 'Usuario';
    const userLogin = localStorage.getItem('userLogin') || '';

    loginSection.style.display = 'none';
    mainNav.style.display = 'block';
    contenido.style.display = 'block';
    if (typeof buscarProducto !== 'undefined' && buscarProducto) buscarProducto.style.display = 'none'; // Oculta búsqueda siempre

    // Cargar KPIs del dashboard
    setTimeout(() => loadDashboardKPIs(), 100);

    // Supervisor y admin tienen los mismos permisos
    if (userRole === 'admin' || userRole === 'supervisor') {
        adminControls.style.display = 'inline';// Mostrar controles de admin
    } else {
        adminControls.style.display = 'none';// Ocultar controles de admin
    }

    const rolTexto = (userRole === 'admin' || userRole === 'supervisor') ? 'Administrador' : 'Usuario';
    mostrarSeccion('Inicio', `Bienvenido a RECSOLOG`);
}

// Función para mostrar secciones
function mostrarSeccion(titulo, texto) {
    contenido.innerHTML = `
        <h2>${titulo}</h2>
        <p>${texto}</p>
        
    `;
}   

// Event Listeners para autenticación
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();//evita recargar página
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    iniciarSesion(username, password);
   
});

btnCerrarSesion.addEventListener('click', cerrarSesion);

// Verifica si hay una sesión activa al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    const userRole = localStorage.getItem('userRole');
    if (userRole) {
        mostrarInterfazSegunRol();
    }
    updateHealth();
});

btnInicio.addEventListener('click', () => {
    mostrarInterfazSegunRol(); // Ahora la función ya oculta la búsqueda
});
btnBuscar.addEventListener('click', () => {
    // Mostrar sección de búsqueda
    contenido.style.display = 'none';
    // registroProducto.style.display = 'none'; // Eliminado
    buscarProducto.style.display = 'block';
    // limpiar búsqueda anterior
    if (searchQuery) searchQuery.value = '';
    if (resultados) resultados.innerHTML = '';
});

// Función para mostrar el formulario de registro
// btnRegistro.addEventListener('click', ... ) // Eliminado

// --- NAVEGACIÓN ---
function irABuscar() {
    if (btnBuscar) btnBuscar.click();
}

function getQueryCountToday() {
    const todayKey = new Date().toISOString().slice(0, 10);
    const storedDate = localStorage.getItem('queryCountDate');
    if (storedDate !== todayKey) {
        localStorage.setItem('queryCountDate', todayKey);
        localStorage.setItem('queryCountToday', '0');
    }
    return parseInt(localStorage.getItem('queryCountToday') || '0', 10);
}

function incrementQueryCountToday() {
    const nextValue = getQueryCountToday() + 1;
    localStorage.setItem('queryCountToday', String(nextValue));
    return nextValue;
}

async function loadDashboardKPIs() {
    const kpiTotal = document.getElementById('kpi-total');
    const kpiLocations = document.getElementById('kpi-locations');
    const kpiExpiring = document.getElementById('kpi-expiring');
    const kpiQueries = document.getElementById('kpi-queries');

    if (!kpiTotal) return; // Dashboard not loaded

    try {
        const res = await fetch(`${API_BASE}/dashboard-kpis`, { cache: 'no-store' });
        if (!res.ok) throw new Error('No se pudieron cargar los KPI');

        const data = await res.json();
        const formatNumber = (value) => new Intl.NumberFormat('es-MX').format(Number(value || 0));

        if (kpiTotal) kpiTotal.textContent = formatNumber(data.inventarioTotal);
        if (kpiLocations) kpiLocations.textContent = formatNumber(data.ubicaciones);
        if (kpiExpiring) kpiExpiring.textContent = formatNumber(data.productosPorVencer);
        if (kpiQueries) kpiQueries.textContent = formatNumber(getQueryCountToday());
    } catch (error) {
        console.error('Error al cargar KPIs:', error);
        const fallbackQueries = new Intl.NumberFormat('es-MX').format(getQueryCountToday());
        if (kpiTotal) kpiTotal.textContent = 'N/D';
        if (kpiLocations) kpiLocations.textContent = 'N/D';
        if (kpiExpiring) kpiExpiring.textContent = 'N/D';
        if (kpiQueries) kpiQueries.textContent = fallbackQueries;
    }
}

// --- BÚSQUEDA ---
// MOSTRAR EN HTML DE FORMA SEGURA
function escapeHtml(unsafe) {
    return (unsafe + '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function normalizarTipoUbicacion(tipoUbicacion) {
    const valor = (tipoUbicacion || '').toString().trim();
    if (!valor) return 'No definido';

    const limpio = valor.toLowerCase();
    if (limpio.includes('surtido')) return 'Surtido fijo';
    if (limpio.includes('general')) return 'Almacén general';
    return valor;
}

function renderGrupoProducto(productos) {
    if (!productos.length) return '';
    return productos.map(renderProducto).join('');
}

function renderProducto(p) {
    const compania = p.variedad || p.compania || p.companiaId || 'N/A';
    const ubicacion = p.ubicacion || '';
    const imgUrl = p.imagenUrl || (p.claveProducto ? `/imagenes/${encodeURIComponent(p.claveProducto)}` : '');
    const tipoUbicacion = normalizarTipoUbicacion(p.tipoUbicacion);
    const fechaCaducidad = p.fechaCaducidad || 'N/A';
    const cantidad = p.cantidad != null ? p.cantidad : 'N/A';
    const sku = p.claveProducto || 'SIN_SKU';
    const loteProveedor = p.loteProveedor || 'N/A';

    const tags = [
        p.segmento     ? `<span class="rc-tag rc-tag--seg">${escapeHtml(p.segmento)}</span>` : '',
        p.subsegmento  ? `<span class="rc-tag rc-tag--sub">${escapeHtml(p.subsegmento)}</span>` : '',
        p.clasificacionABC ? `<span class="rc-tag rc-tag--abc">ABC: ${escapeHtml(p.clasificacionABC)}</span>` : ''
    ].filter(Boolean).join('');

    return `
    <div class="rc-card">
        <div class="rc-img-col">
            <div class="zoom-wrap rc-img-wrap">
                ${imgUrl
                    ? `<img class="zoom-img" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(sku)}" onerror="this.style.display='none'">`
                    : '<div class="rc-img-empty">Sin imagen</div>'}
            </div>
        </div>

        <div class="rc-center-col">
            <p class="rc-sku-label">SKU</p>
            <p class="rc-sku-value">${escapeHtml(sku)}</p>
            <p class="rc-desc-value">${escapeHtml(p.descripcion || '')}</p>
            <div class="rc-tags">${tags}</div>
        </div>

        <div class="rc-barcode-col">
            <p class="rc-col-title">Código de barras</p>
            <svg class="barcode-producto" data-codigo="${escapeHtml(p.codigoBarras || sku)}"></svg>
        </div>

        <div class="rc-right-col">
            <div class="rc-info-row">
                <span class="rc-info-icon">📍</span>
                <span class="rc-info-label">Ubicación</span>
                <span class="rc-info-val rc-info-val--link">${escapeHtml(ubicacion || 'N/A')}</span>
            </div>
            <div class="rc-info-row">
                <span class="rc-info-icon">🏬</span>
                <span class="rc-info-label">Almacén</span>
                <span class="rc-info-val ${tipoUbicacion === 'Surtido fijo' ? 'rc-warehouse--fixed' : 'rc-warehouse--general'}">${escapeHtml(tipoUbicacion)}</span>
            </div>
            <div class="rc-info-row">
                <span class="rc-info-icon">📦</span>
                <span class="rc-info-label">Stock actual</span>
                <span class="rc-info-val rc-info-val--stock">${escapeHtml(String(cantidad))} unidades</span>
            </div>
            <div class="rc-info-row">
                <span class="rc-info-icon">📅</span>
                <span class="rc-info-label">Vencimiento</span>
                <span class="rc-info-val">${escapeHtml(fechaCaducidad)}</span>
            </div>
            <div class="rc-info-row">
                <span class="rc-info-icon">🏷️</span>
                <span class="rc-info-label">Lote</span>
                <span class="rc-info-val">${escapeHtml(loteProveedor)}</span>
            </div>
            <div class="rc-info-row">
                <span class="rc-info-icon">🛣️</span>
                <span class="rc-info-label">Pasillo / Lado</span>
                <span class="rc-info-val">${escapeHtml(p.pasillo || 'N/A')} / ${escapeHtml(p.lado || 'N/A')}</span>
            </div>
            <div class="rc-info-row">
                <span class="rc-info-icon">🗺️</span>
                <span class="rc-info-label">Posición (X/Y)</span>
                <span class="rc-info-val">${escapeHtml(p.posX || 'N/A')} / ${escapeHtml(p.posY || 'N/A')}</span>
            </div>
        </div>

        <div class="rc-export-col">
            <button type="button"
                class="prod-export-btn rc-export-btn no-export"
                onclick="exportarPokaYoke(this)"
                data-sku="${escapeHtml(sku)}"
                data-ubicacion="${escapeHtml(ubicacion || 'N/A')}"
                data-descripcion="${escapeHtml(p.descripcion || 'N/A')}"
                data-codigo="${escapeHtml(p.codigoBarras || '')}"
                data-pasillo="${escapeHtml(p.pasillo || 'N/A')}"
                data-lado="${escapeHtml(p.lado || 'N/A')}"
                data-imagen="${escapeHtml(imgUrl || '')}"
            >⬇ Exportar</button>
        </div>
    </div>
    <div class="rc-footer-hint">
        ℹ️ <strong>Verifica siempre:</strong> SKU, descripción, código de barras e imagen del producto antes de surtir.
    </div>`;
}

async function exportarPokaYoke(button) {
    if (!button) return;

    if (typeof html2canvas === 'undefined') {
        alert('No se pudo exportar: html2canvas no está disponible.');
        return;
    }

    if (typeof window.jspdf === 'undefined' || typeof window.jspdf.jsPDF === 'undefined') {
        alert('No se pudo exportar: jsPDF no está disponible.');
        return;
    }

    const sku = (button.getAttribute('data-sku') || 'SIN_SKU').trim();
    const ubicacion = (button.getAttribute('data-ubicacion') || 'SIN_UBICACION').trim();
    const descripcion = (button.getAttribute('data-descripcion') || 'N/A').trim();
    const codigo = (button.getAttribute('data-codigo') || '').trim();
    const pasillo = (button.getAttribute('data-pasillo') || 'N/A').trim();
    const lado = (button.getAttribute('data-lado') || 'N/A').trim();
    const imagen = (button.getAttribute('data-imagen') || '').trim();

    const nombreArchivo = `pokayoke_${sku}_${ubicacion}`
        .replace(/\s+/g, '_')
        .replace(/[^a-zA-Z0-9_\-]/g, '')
        .slice(0, 90) || 'pokayoke_producto';

    const textoOriginal = button.textContent;
    button.disabled = true;
    button.textContent = 'Exportando PDF...';

    try {
        const host = document.createElement('div');
        host.className = 'pokayoke-export-host';
        host.innerHTML = `
            <article class="pokayoke-sheet" aria-hidden="true">
                <div class="pokayoke-logo-band">
                    <img src="imagenlogo/RECSOLOGO.png" alt="Recsolog" class="pokayoke-logo-img">
                </div>

                <div class="pokayoke-body">
                    <div class="pokayoke-image-col">
                        <div class="pokayoke-image-frame">
                            ${imagen ? `<img src="${escapeHtml(imagen)}" alt="${escapeHtml(sku)}" crossorigin="anonymous" class="pokayoke-image">` : '<div class="pokayoke-image-empty">SIN IMAGEN</div>'}
                        </div>
                    </div>

                    <div class="pokayoke-info-col">
                        <div class="pokayoke-row pokayoke-top-row">
                            <div class="pokayoke-cell pokayoke-cell-sku">
                                <p class="pokayoke-label">SKU:</p>
                                <p class="pokayoke-sku-value">${escapeHtml(sku)}</p>
                            </div>
                            <div class="pokayoke-cell pokayoke-cell-desc">
                                <p class="pokayoke-label">DESCRIPCION:</p>
                                <p class="pokayoke-desc-value">${escapeHtml(descripcion)}</p>
                            </div>
                        </div>

                        <div class="pokayoke-row pokayoke-middle-row">
                            <div class="pokayoke-cell pokayoke-cell-barcode">
                                <p class="pokayoke-label">CODIGO DE BARRAS:</p>
                                <svg class="pokayoke-barcode"></svg>
                            </div>
                            <div class="pokayoke-cell pokayoke-cell-location">
                                <p class="pokayoke-label">UBICACION:</p>
                                <p class="pokayoke-location-value">${escapeHtml(ubicacion)}</p>
                                <p class="pokayoke-subtitle">PASILLO / LADO:</p>
                                <p class="pokayoke-pasillo-value">${escapeHtml(pasillo)} / ${escapeHtml(lado)}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </article>
        `;

        document.body.appendChild(host);
        const sheet = host.querySelector('.pokayoke-sheet');

        const barcodeSvg = host.querySelector('.pokayoke-barcode');
        if (barcodeSvg && typeof JsBarcode !== 'undefined') {
            const barcodeText = codigo || sku;
            JsBarcode(barcodeSvg, barcodeText, {
                format: 'CODE128',
                displayValue: true,
                fontSize: 12,
                height: 54,
                width: 1.35,
                margin: 0,
                background: '#ffffff',
                lineColor: '#000000'
            });
        }

        const images = Array.from(host.querySelectorAll('img'));
        await Promise.all(images.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
        }));

        const canvas = await html2canvas(sheet, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            logging: false
        });

        const { jsPDF } = window.jspdf;
        // Calcular alto del PDF proporcional al sheet renderizado (ancho = 12cm fijo)
        const pdfW = 120;
        const pdfH = Math.round((sheet.offsetHeight / sheet.offsetWidth) * pdfW * 10) / 10;
        const pdf = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: [pdfW, pdfH]
        });

        const imageData = canvas.toDataURL('image/png');
        pdf.addImage(imageData, 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
        pdf.save(`${nombreArchivo}_12x5cm.pdf`);

        host.remove();
    } catch (error) {
        console.error('Error al exportar poka-yoke:', error);
        alert('No se pudo exportar este poka-yoke en PDF. Intenta de nuevo.');
    } finally {
        const hostActual = document.querySelector('.pokayoke-export-host');
        if (hostActual) hostActual.remove();
        button.disabled = false;
        button.textContent = textoOriginal;
    }
}

window.exportarPokaYoke = exportarPokaYoke;



// Inicializa el zoom sobre imágenes en resultados 
function ensureZoomHandlers() {
    if (window.__zoomHandlersInit) return;
    window.__zoomHandlersInit = true;

    // Estilo opcional de cursor al hacer hover
    try {
        if (!document.getElementById('zoom-style')) {
            const style = document.createElement('style');
            style.id = 'zoom-style';
            style.textContent = `
                .zoom-wrap { cursor: zoom-in; }
                .zoom-wrap.zoomed { cursor: zoom-out; }
            `;
            document.head.appendChild(style);
        }
    } catch {}

    if (!resultados) return;
    resultados.addEventListener('mouseenter', (e) => {
        const wrap = e.target.closest('.zoom-wrap');
        if (!wrap) return;
        const img = wrap.querySelector('.zoom-img');
        if (!img) return;
        wrap.classList.add('zoomed');
        img.style.transform = 'scale(3)';//aumenta zoom
    }, true);

    resultados.addEventListener('mousemove', (e) => {
        const wrap = e.target.closest('.zoom-wrap');
        if (!wrap) return;
        const img = wrap.querySelector('.zoom-img');
        if (!img) return;
        const rect = wrap.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        img.style.transformOrigin = `${x}% ${y}%`;
    }, true);

    resultados.addEventListener('mouseleave', (e) => {
        const wrap = e.target.closest('.zoom-wrap');
        if (!wrap) return;
        const img = wrap.querySelector('.zoom-img');
        if (!img) return;
        wrap.classList.remove('zoomed');
        img.style.transform = 'scale(1)';
        img.style.transformOrigin = '50% 50%';
    }, true);
}

async function ejecutarBusqueda() {
    const q = (searchQuery.value || '').trim().toLowerCase();//
    if (!q) {
        resultados.innerHTML = '<p>Ingresa un término de búsqueda.</p>';
        return;
    }

    incrementQueryCountToday();
    
    try {
        resultados.innerHTML = '<p class="no-productos-msg">Buscando...</p>';
        

        // Usar el endpoint enriquecido con ubicación real
        const by = (searchBy.value || 'clave');
        const url = `${API_BASE}/productos-busqueda?by=${encodeURIComponent(by)}&q=${encodeURIComponent(q)}`;
        let data = [];
        try {
            const res = await fetch(url, { cache: 'no-store' });
            if (res.ok) {
                data = await res.json();
            } else {
                throw new Error('fallback');
            }
            // Fallback si el endpoint enriquecido responde 200 pero sin resultados
            if (Array.isArray(data) && data.length === 0) {
                const simple = await fetch(`${API_BASE}/productos-busqueda-simple?by=${encodeURIComponent(by)}&q=${encodeURIComponent(q)}`);
                if (!simple.ok) {
                    try { await updateHealth(); } catch {}
                    throw new Error('Error al obtener productos (simple)');
                }
                const productosActuales = await simple.json();
                data = productosActuales.map(p => {
                    // Si la búsqueda es por ubicacion, mantener los campos de ubicación devueltos por el endpoint simple
                    if (by === 'ubicacion') {
                        return {
                            ...p,
                            imagenUrl: p.claveProducto ? `/imagenes/${encodeURIComponent(p.claveProducto)}` : ''
                        };
                    }
                    return {
                        ...p,
                        cantidad: null,
                        loteProveedor: undefined,
                        fechaCaducidad: undefined,
                        ubicacion: undefined,
                        pasillo: undefined,
                        lado: undefined,
                        posX: undefined,
                        posY: undefined,
                        tipoUbicacion: undefined,
                        imagenUrl: p.claveProducto ? `/imagenes/${encodeURIComponent(p.claveProducto)}` : ''
                    };
                });
            }
        } catch {
            // Fallback a listado simple si el endpoint no está disponible
            const simple = await fetch(`${API_BASE}/productos-busqueda-simple?by=${encodeURIComponent(by)}&q=${encodeURIComponent(q)}`);
            if (!simple.ok) {
                try { await updateHealth(); } catch {}
                throw new Error('Error al obtener productos');
            }
            const productosActuales = await simple.json();
            data = productosActuales.map(p => {
                if (by === 'ubicacion') {
                    return {
                        ...p,
                        imagenUrl: p.claveProducto ? `/imagenes/${encodeURIComponent(p.claveProducto)}` : ''
                    };
                }
                return {
                    ...p,
                    cantidad: null,
                    loteProveedor: undefined,
                    fechaCaducidad: undefined,
                    ubicacion: undefined,
                    pasillo: undefined,
                    lado: undefined,
                    posX: undefined,
                    posY: undefined,
                    tipoUbicacion: undefined,
                    imagenUrl: p.claveProducto ? `/imagenes/${encodeURIComponent(p.claveProducto)}` : ''
                };
            });
        }

        // Filtrar productos por compañías permitidas según el rol
        const companiasPermitidas = obtenerCompaniasPermitidas();
        console.log(' Compañías permitidas:', companiasPermitidas);
        console.log(' Productos antes del filtro:', data.length);
        
        if (companiasPermitidas.length > 0) {
            const productosOriginales = [...data];
            data = data.filter(producto => {
                // Verificar si el producto pertenece a una compañía permitida
                const companiaProducto = String(producto.variedad || producto.compania || producto.companiaId || '');
                
                // Buscar si alguna compañía permitida coincide (búsqueda específica)
                const permitido = companiasPermitidas.some(compania => {
                    // Coincidencia exacta
                    if (companiaProducto === compania) return true;
                    
                    // Empieza con el código seguido de espacio (ej: "19 Overnia MKT")
                    if (companiaProducto.startsWith(compania + ' ')) return true;
                    
                    // Empieza con el código seguido de guión (ej: "19-Overnia")
                    if (companiaProducto.startsWith(compania + '-')) return true;
                    
                    // El código está al principio seguido de caracteres no numéricos
                    const regex = new RegExp(`^${compania}[^0-9]`);
                    if (regex.test(companiaProducto)) return true;
                    
                    return false;
                });
                
                if (productosOriginales.length <= 5) { // Solo mostrar detalles si hay pocos productos
                    console.log(`🏷️ Producto: ${producto.claveProducto} | Compañía: "${companiaProducto}" | Permitido: ${permitido}`);
                }
                
                return permitido;
            });
        }
        
        console.log(' Productos después del filtro:', data.length);

        // Mostrar productos individuales (diseño original)
        if (data.length) {
            const grupos = new Map();
            data.forEach(producto => {
                const clave = `${producto.claveProducto || ''}__${normalizarTipoUbicacion(producto.tipoUbicacion)}`;
                if (!grupos.has(clave)) grupos.set(clave, []);
                grupos.get(clave).push(producto);
            });

            const productosAgrupados = [];
            const productosPorClave = new Map();
            grupos.forEach((items) => {
                const claveProducto = items[0]?.claveProducto || '';
                if (!productosPorClave.has(claveProducto)) productosPorClave.set(claveProducto, []);
                productosPorClave.get(claveProducto).push(items);
            });

            productosPorClave.forEach((listas) => {
                listas.sort((a, b) => normalizarTipoUbicacion(a[0]?.tipoUbicacion).localeCompare(normalizarTipoUbicacion(b[0]?.tipoUbicacion), 'es'));
                listas.forEach(lista => productosAgrupados.push(renderGrupoProducto(lista)));
            });

            const totalProductos = data.length;
            const ahora = new Date();
            const fechaStr = ahora.toLocaleDateString('es-MX', { day:'2-digit', month:'2-digit', year:'numeric' }) +
                             ' ' + ahora.toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' });
            const headerResultados = `
                <div class="rc-results-header">
                    <div class="rc-results-title">
                        <span class="rc-results-icon">🔖</span>
                        <span>RESULTADO DE LA BÚSQUEDA</span>
                        <span class="rc-results-badge">${totalProductos} producto${totalProductos !== 1 ? 's' : ''} encontrado${totalProductos !== 1 ? 's' : ''}</span>
                    </div>
                    <div class="rc-results-time">🕐 Actualizado: ${fechaStr}</div>
                </div>
            `;
            resultados.innerHTML = headerResultados + productosAgrupados.join('');
        } else {
            resultados.innerHTML = '<p class="no-productos-msg">No se encontraron productos para tu perfil de usuario.</p>';
        }
    ensureZoomHandlers();
    generarCodigosBarrasUbicacion();
    generarCodigosBarrasProductos();
    } catch (error) {
        console.error('Error en búsqueda:', error);
        resultados.innerHTML = '<p style="color:red;">Estado de producto de Investigación / Merma </p>';
        try { await updateHealth(); } catch {}
    }
}

// Función para generar códigos de barras de ubicaciones
function generarCodigosBarrasUbicacion() {
    if (typeof JsBarcode === 'undefined') {
        console.warn('JsBarcode no está cargado');
        return;
    }
    
    const barcodes = document.querySelectorAll('.barcode-ubicacion');
    barcodes.forEach(svg => {
        const ubicacion = svg.getAttribute('data-ubicacion');
        if (ubicacion && ubicacion !== 'N/A') {
            try {
                JsBarcode(svg, ubicacion, {
                    format: 'CODE128',
                    width: 2,
                    height: 60,
                    displayValue: true,
                    fontSize: 14,
                    margin: 10
                });
            } catch (error) {
                console.error('Error generando código de barras:', error);
            }
        }
    });
}

// Función para generar códigos de barras de productos
function generarCodigosBarrasProductos() {
    if (typeof JsBarcode === 'undefined') {
        console.warn('JsBarcode no está cargado');
        return;
    }
    
    const barcodes = document.querySelectorAll('.barcode-producto');
    barcodes.forEach(svg => {
        const codigo = svg.getAttribute('data-codigo');
        if (codigo && codigo !== 'N/A') {
            try {
                // Detectar formato según la longitud del código
                let format = 'CODE128'; // Por defecto
                if (codigo.length === 13 && /^\d+$/.test(codigo)) {
                    format = 'EAN13';
                } else if (codigo.length === 12 && /^\d+$/.test(codigo)) {
                    format = 'UPC';
                } else if (codigo.length === 8 && /^\d+$/.test(codigo)) {
                    format = 'EAN8';
                }
                
                JsBarcode(svg, codigo, {
                    format: format,
                    width: 2,
                    height: 60,
                    displayValue: true,
                    fontSize: 14,
                    margin: 10
                });
            } catch (error) {
                console.error('Error generando código de barras del producto:', error);
                // Si falla con el formato detectado, intentar con CODE128
                try {
                    JsBarcode(svg, codigo, {
                        format: 'CODE128',
                        width: 2,
                        height: 60,
                        displayValue: true,
                        fontSize: 14,
                        margin: 10
                    });
                } catch (fallbackError) {
                    console.error('Error con formato fallback CODE128:', fallbackError);
                }
            }
        }
    });
}


if (btnEjecutarBusqueda) {
    btnEjecutarBusqueda.addEventListener('click', ejecutarBusqueda);
}
if (searchQuery) {
    searchQuery.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') ejecutarBusqueda();
    });
}
// Botón para limpiar búsqueda
const btnLimpiarBusqueda = document.getElementById('btnLimpiarBusqueda');
if(btnLimpiarBusqueda){
    btnLimpiarBusqueda.addEventListener('click', () => {
        if (searchQuery) searchQuery.value = '';
        if (resultados) resultados.innerHTML = '';
    });
}



