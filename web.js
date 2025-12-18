// Elementos de la interfaz
const mainNav = document.getElementById('mainNav');
const loginSection = document.getElementById('loginSection');
const loginForm = document.getElementById('loginForm');
const adminControls = document.getElementById('adminControls');
const btnInicio = document.getElementById('btnInicio');
const btnBuscar = document.getElementById('btnBuscar');
const btnRegistro = document.getElementById('btnRegistro');
const btnModificar = document.getElementById('btnModificar');
const btnEliminar = document.getElementById('btnEliminar');
const btnCerrarSesion = document.getElementById('btnCerrarSesion');
const contenido = document.getElementById('contenido');
const registroProducto = document.getElementById('registroProducto');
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
        compania: ['1','2','5','8','9','10','11','15','19','21']
    },
    // Usuarios administradores
    {
        username: 'adminOD',
        password: 'ODELLA',
        role: 'admin',
        nombre: 'Administrador Odella',
        compania: ['15','19','21']
    },
    {
        username: 'adminMC',
        password: 'multiadmin',
        role: 'admin', 
        nombre: 'Administrador MultiCuentas',
        compania: ['1','2','5','8','9','10','11']
    },
    // Usuarios normales
    {
        username: 'odusuario',
        password: '123',
        role: 'user',
        nombre: 'Usuario Odella',
        compania: ['15','19','21']
    },
    {
        username: 'mcusuario',
        password: 'multiusuario',
        role: 'user',
        nombre: 'Usuario MultiCuentas',
        compania: ['1','2','5','8','9','10','11']
    }
];
const formProducto = document.getElementById('formProducto');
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
        return ['1', '2', '5', '8', '9', '10', '11', '15', '19', '21'];
    }
    
    // Usuarios ODELLA (admin y usuario normal)
    if (userLogin === 'adminOD' || userLogin === 'odusuario') {
        console.log('✅ Usuario ODELLA detectado - Compañías: 15, 19, 21');
        return ['15', '19', '21'];
    }
    
    // Usuarios MultiCuentas (admin y usuario normal)
    if (userLogin === 'adminMC' || userLogin === 'mcusuario') {
        console.log('✅ Usuario MultiCuentas detectado - Compañías: 1,2,5,8,9,10,11');
        return ['1', '2', '5', '8', '9', '10', '11'];
    }
    
    console.log('❌ Usuario no reconocido - Sin permisos. Usuario recibido:', `"${userLogin}"`);
    console.log('❌ Comparaciones realizadas:');
    console.log('  - supervisor:', userLogin === 'supervisor');
    console.log('  - adminOD:', userLogin === 'adminOD');
    console.log('  - odusuario:', userLogin === 'odusuario');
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
    registroProducto.style.display = 'none';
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
    mostrarInterfazSegunRol();//muestra inicio según rol
    registroProducto.style.display = 'none';
    buscarProducto.style.display = 'none';
});
btnBuscar.addEventListener('click', () => {
    // Mostrar sección de búsqueda
    contenido.style.display = 'none';
    registroProducto.style.display = 'none';
    buscarProducto.style.display = 'block';
    // limpiar búsqueda anterior
    if (searchQuery) searchQuery.value = '';
    if (resultados) resultados.innerHTML = '';
});

// Función para mostrar el formulario de registro
btnRegistro.addEventListener('click', () => {
    limpiarFormulario();
    contenido.style.display = 'none';
    buscarProducto.style.display ='none';
    registroProducto.style.display = 'block';
});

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

function renderProducto(p) {
    const userRole = localStorage.getItem('userRole');
    const isAdmin = (userRole === 'admin' || userRole === 'supervisor');
    // Mostrar 'Variedad' como Compañía; usar fallback si no viene
   // const segmento = p.especie || 'N/A';
    const compania = p.variedad || p.compania || p.companiaId || 'N/A';
    const ubicacion = p.ubicacion || '';
    const imgUrl = p.imagenUrl || (p.claveProducto ? `/imagenes/${encodeURIComponent(p.claveProducto)}` : '');

    return `
        <div class="producto-card" style="display:flex; gap:12px; border:1px solid #ddd;padding:12px;margin-bottom:12px;border-radius:6px;align-items:flex-start;">
            <div class="zoom-wrap" style="width:350px;min-width:350px;height:650px;overflow:hidden;border:1px solid #eee;border-radius:4px;background:#fff;display:flex;align-items:center;justify-content:center;"> 
                ${imgUrl ? `<img class="zoom-img" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(p.claveProducto || '')}" style="width:100%;height:100%;object-fit:contain;transition:transform 0.06s ease-out;" onerror="this.style.display='none'">` : ''}
            </div>
            <div style="flex:1;">
                <h3 style="margin:0 0 6px;">${escapeHtml(p.claveProducto || '')}</h3>
                <p><strong>SKU:</strong> ${escapeHtml(p.claveProducto || '')}</p>
                ${p.codigoBarras && p.codigoBarras !== 'N/A' ? `
                <div style="margin:8px 0;padding:8px;background:#f8f9fa;border-radius:4px;border-left:3px solid #f8f9fa;">
                    <p style="margin:0 0 8px;font-weight:bold;font-size:12px;color:#666;">CÓDIGO DE BARRAS - PRODUCTO</p>
                    <svg class="barcode-producto" data-codigo="${escapeHtml(p.codigoBarras)}"></svg>
                </div>
                ` : ''}
                <p><strong>Código barras:</strong> ${escapeHtml(p.codigoBarras || 'N/A')}</p>
                <p><strong>Descripción:</strong> ${escapeHtml(p.descripcion || '')}</p>
                <p><strong>ABC:</strong> ${escapeHtml(p.clasificacionABC || 'N/A')} | <strong>Segmento:</strong> ${escapeHtml(p.segmento || 'N/A')} | <strong>Compañía:</strong> ${escapeHtml(compania)}</p>
                <p><strong>Subsegmento:</strong> ${escapeHtml(p.subsegmento || 'N/A')}</p>
                <p><strong>Cantidad:</strong> ${escapeHtml(p.cantidad != null ? p.cantidad : 'N/A')} | <strong>Lote Proveedor:</strong> ${escapeHtml(p.loteProveedor || 'N/A')}</p>
                <p><strong>Fecha caducidad:</strong> ${escapeHtml(p.fechaCaducidad || 'N/A')}</p>
                <p><strong>Ubicación:</strong> ${escapeHtml(ubicacion || 'N/A')} | <strong>Pasillo:</strong> ${escapeHtml(p.pasillo || 'N/A')} | <strong>Lado:</strong> ${escapeHtml(p.lado || 'N/A')}</p>
                <p><strong>Posición X:</strong> ${escapeHtml(p.posX || 'N/A')} | <strong>Posición Y:</strong> ${escapeHtml(p.posY || 'N/A')}</p>
                <p><strong>Tipo de Almacenaje:</strong> ${escapeHtml(p.tipoUbicacion || 'No definido')}</p>
                ${ubicacion && ubicacion !== 'N/A' ? `
                <div style="margin-top:10px;padding:10px;background:#f8f9fa;border-radius:4px;">
                    <p style="margin:0 0 8px;font-weight:bold;font-size:12px;color:#666;">CÓDIGO DE BARRAS - UBICACIÓN</p>
                    <svg class="barcode-ubicacion" data-ubicacion="${escapeHtml(ubicacion)}"></svg>
                </div>
                ` : ''}
                ${isAdmin ? `
                    <div style="margin-top:10px;">
                        <button onclick="editarProducto('${escapeHtml(p.claveProducto)}')" class="btn-editar">Editar</button>
                        <button onclick="eliminarProducto('${escapeHtml(p.claveProducto)}')" class="btn-eliminar">Eliminar</button>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}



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
    
    try {
        resultados.innerHTML = '<p>Buscando...</p>';
        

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
        resultados.innerHTML = data.length ? data.map(renderProducto).join('') : '<p>No se encontraron productos para tu perfil de usuario.</p>';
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

// Funciones de administración de productos
async function editarProducto(clave) {
    try {
        const response = await fetch(`${API_BASE}/productos/${encodeURIComponent(clave)}`);
        if (!response.ok) throw new Error('Producto no encontrado');
        
        const producto = await response.json();

        // Rellenar el formulario con los datos del producto
        document.getElementById('claveProducto').value = producto.claveProducto || '';
        document.getElementById('claveProducto').disabled = true; // No permitir cambiar la clave
        document.getElementById('descripcionProducto').value = producto.descripcion || '';
        document.getElementById('CodigodeBarras').value = producto.codigoBarras || '';
        document.getElementById('ClasificacionABC').value = producto.clasificacionABC || '';
        document.getElementById('Pasillo').value = producto.pasillo || '';
        document.getElementById('Lado').value = producto.lado || '';
        document.getElementById('Segmento').value = producto.segmento || '';
        document.getElementById('Compania').value = producto.compania || '';
        document.getElementById('PosicionX').value = producto.posX || '';
        document.getElementById('PosicionY').value = producto.posY || '';
        document.getElementById('UsoUbicacion').value = producto.nombreUsoUbicacion || '';

        // Mostrar el formulario
        contenido.style.display = 'none';
        buscarProducto.style.display = 'none';
        registroProducto.style.display = 'block';
    } catch (error) {
        console.error('Error al cargar producto:', error);
        alert('Error al cargar el producto para edición');
    }
}

function limpiarFormulario() {
    document.getElementById('formProducto').reset();
    document.getElementById('claveProducto').disabled = false;
}

async function eliminarProducto(clave) {
    if (!confirm('¿Está seguro de que desea eliminar este producto?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/productos/${encodeURIComponent(clave)}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Error al eliminar producto');
        
        const result = await response.json();
        alert(result.message || 'Producto eliminado exitosamente');
        ejecutarBusqueda(); // Actualiza la lista después de eliminar
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        alert('Error al eliminar el producto. Verifica la conexión con el servidor.');
    }
}

// Manejar el envío del formulario
formProducto.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const producto = {
        claveProducto: document.getElementById('claveProducto').value,
        descripcion: document.getElementById('descripcionProducto').value,
        codigoBarras: document.getElementById('CodigodeBarras').value,
        clasificacionABC: document.getElementById('ClasificacionABC').value,
        pasillo: document.getElementById('Pasillo').value,
        lado: document.getElementById('Lado').value,
        segmento: document.getElementById('Segmento').value,
        compania: document.getElementById('Compania').value,
        posX: document.getElementById('PosicionX').value,
        posY: document.getElementById('PosicionY').value,
        nombreUsoUbicacion: document.getElementById('UsoUbicacion').value
    };

    try {
        // Verificar si el producto ya existe
        const checkResponse = await fetch(`${API_BASE}/productos/${encodeURIComponent(producto.claveProducto)}`);
        const existe = checkResponse.ok;
        
        let response;
        if (existe) {
            // Actualizar producto existente
            response = await fetch(`${API_BASE}/productos/${encodeURIComponent(producto.claveProducto)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(producto)
            });
        } else {
            // Crear nuevo producto
            response = await fetch(`${API_BASE}/productos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/lock.json' },
                body: JSON.stringify(producto)
            });
        }
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Error al guardar producto');
        }
        
        const result = await response.json();
        alert(result.message || (existe ? 'Producto actualizado exitosamente' : 'Producto registrado exitosamente'));
        
        // Limpiar formulario
        limpiarFormulario();

        // Si estamos en la pantalla de búsqueda, refrescar resultados
        if (buscarProducto && buscarProducto.style.display === 'block' && searchQuery && searchQuery.value.trim() !== '') {
            ejecutarBusqueda();
        }
    } catch (error) {
        console.error('Error al guardar producto:', error);
        alert('Error al guardar el producto: ' + error.message);
    }
});
