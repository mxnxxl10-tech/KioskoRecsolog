const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const path = require('path');
const os = require('os');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '.')));
// Servir archivos estáticos de la carpeta Imagenes
app.use('/Imagenes', express.static(path.join(__dirname, 'Imagenes')));

// Configuración de SQL Server
const config = {
  server: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 1433,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectTimeout: 30000,
    requestTimeout: 30000
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool = null;

// Conectar a la base de datos
async function initDatabase() {
  try {
    console.log('📊 Conectando a SQL Server...');
    pool = await sql.connect(config);
    console.log('✅ Conectado a SQL Server\n');
    
    // Verificar tabla Producto
    const checkTable = await pool.request().query(`
      SELECT COUNT(*) as count 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'Producto'
    `);
    
    if (checkTable.recordset[0].count > 0) {
      console.log('✅ Tabla "Producto" encontrada en la base de datos WMS');
      console.log('📋 Usando estructura real de la base de datos\n');
    }
  } catch (error) {
    console.error('❌ Error al conectar:', error.message);
    console.warn('⚠️  Continuando en modo offline: la base de datos no está disponible.');
    pool = null;
    // No salimos del proceso; el servidor seguirá sirviendo archivos estáticos y /health
    return;
  }
}

// Función helper para mapear de la estructura WMS a nuestra estructura
function mapWmsToApp(wmsProduct) {
  const cleanStr = (val) => (val || '').toString().trim();

  const fmtDate = (d) => {
    if (!d) return '';
    if (d instanceof Date && !isNaN(d)) {
      const year = d.getUTCFullYear();
      const month = (d.getUTCMonth() + 1).toString().padStart(2, '0');
      const day = d.getUTCDate().toString().padStart(2, '0');
      return `${day}-${month}-${year}`;
    }
    const dateStr = d.toString().split(' ')[0].split('T')[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-');
      return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
    }
    return '';
  };

  return {
    claveProducto: cleanStr(wmsProduct.IDProducto),
    descripcion: cleanStr(wmsProduct.Nombre),
    codigoBarras: cleanStr(wmsProduct.EAN13 || wmsProduct.UPC128),
    clasificacionABC: cleanStr(wmsProduct.ClasificacionABC) || cleanStr(wmsProduct.Calibre) || 'N/A',
    compania: cleanStr(wmsProduct.Variedad),
    segmento: cleanStr(wmsProduct.Categoria),
    pasillo: cleanStr(wmsProduct.Nota1),
    posX: cleanStr(wmsProduct.Nota2),
    posY: cleanStr(wmsProduct.Observacion),
    tipoUbicacion: 'No disponible en búsqueda general',
    origen: cleanStr(wmsProduct.Origen),
    activo: cleanStr(wmsProduct.ProductoActivo) || 'SI',
    fechacaducidad: fmtDate(wmsProduct.fechacaducidad)
  };
}

// ============ RUTAS API ============

// GET todos los productos
app.get('/api/productos', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }
    
    const result = await pool.request().query(`
      SELECT
        IDProducto,
        Nombre,
        EAN13,
        UPC128,
        Categoria,
            -- No incluir fechacaducidad en Producto
        Calibre,
        Variedad,
        Nota1,
        Nota2,
        Observacion,
        Peso,
        Largo,
        Ancho,
        Alto,
        Origen,
        ProductoActivo
      FROM Producto
      WHERE ProductoActivo = 'SI' 
        AND IDProducto IS NOT NULL 
        AND LTRIM(RTRIM(IDProducto)) <> ''
      ORDER BY IDProducto
    `);
    
    result.recordset.forEach(r => console.error('DEBUG fechacaducidad SQL (mapWmsToApp):', r.fechacaducidad, typeof r.fechacaducidad));
    const productos = result.recordset.map(mapWmsToApp);
    res.json(productos);
  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ error: 'Error al obtener productos', details: error.message });
  }
});

// Búsqueda simple directa.
// Soporta:
//   by=clave        -> busca por IDProducto en Producto
//   by=descripcion  -> busca por Nombre en Producto
//   by=ubicacion    -> busca por IDUbicacion / componentes (pasillo, lado, posx, posy) en Conjunto+Ubicacion
// Parámetros: ?q=texto&by=clave|descripcion|ubicacion&limit=1000
app.get('/api/productos-busqueda-simple', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    const q = (req.query.q || '').toString().trim();
    const by = (req.query.by || 'clave').toString();
    const limit = Math.max(1, Math.min(parseInt(req.query.limit || '500', 10), 2000));

    if (!q) return res.json([]);

    const request = pool.request();
    request.input('q', sql.VarChar, q);
    request.input('limit', sql.Int, limit);
    request.input('by', sql.VarChar, by);

    if (by === 'ubicacion') {
      const queryUbicacion = `
        SELECT TOP (@limit)
          c.IDProducto,
          u.Nombre,
          u.EAN13,
          u.UPC128,
          u.Categoria,
          u.Calibre,
          c.fechacaducidad,
          u.Variedad,
          u.Nota1,
          u.Nota2,
          u.Observacion,
          u.Peso,
          u.Largo,
          u.Ancho,
          u.Alto,
          u.Origen,
          u.ProductoActivo,
          c.IDUbicacion,
          c.Cantidad,
          UB.idpasillo,
          UB.idlado,
          UB.posx,
          UB.posy,
          r.Nmonico AS ClasificacionABC,
          UB.IDUsoUbicacion,
          ISNULL(UU.Nombre, 'Sin clasificar') AS TipoUbicacion
        FROM Conjunto c
        INNER JOIN Producto u ON u.IDProducto = c.IDProducto AND u.ProductoActivo = 'SI'
        LEFT JOIN Ubicacion UB ON c.IDUbicacion = UB.IDUbicacion
        LEFT JOIN UsoUbicacion UU ON UB.IDUsoUbicacion = UU.IDUsoUbicacion
        LEFT JOIN rotacionabc r ON u.IDRotacionABC = r.IDRotacionABC
        WHERE c.IDUbicacion IS NOT NULL
          AND LTRIM(RTRIM(c.IDUbicacion)) = @q
        ORDER BY c.IDProducto`;
      const resultU = await request.query(queryUbicacion);
      const cleanStr = v => (v == null ? '' : String(v).trim());
      // Log global: imprimir cada objeto recibido del SQL
      resultU.recordset.forEach(r => console.error('DEBUG OBJETO SQL:', JSON.stringify(r)));
      const productos = resultU.recordset.map(r => {
        return {
          claveProducto: cleanStr(r.IDProducto),
          descripcion: cleanStr(r.Nombre),
          codigoBarras: cleanStr(r.EAN13 || r.UPC128),
          clasificacionABC: cleanStr(r.ClasificacionABC) || cleanStr(r.Calibre) || 'N/A',
          compania: cleanStr(r.Variedad),
          segmento: cleanStr(r.Categoria),
          ubicacion: r.IDUbicacion != null ? String(r.IDUbicacion) : '',
          cantidad: r.Cantidad != null ? parseFloat(r.Cantidad) : null,
          fechacaducidad: (() => {
            let d = cleanStr(r.fechacaducidad);
            let dateStr = typeof d === 'string' ? d.split(' ')[0] : d;
            if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
              const [year, month, day] = dateStr.split('-');
              return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
            }
            if (d instanceof Date && !isNaN(d)) {
              const dayStr = d.getDate().toString().padStart(2, '0');
              const monthStr = (d.getMonth() + 1).toString().padStart(2, '0');
              const yearStr = d.getFullYear();
              return `${dayStr}-${monthStr}-${yearStr}`;
            }
            return '';
          })(),
          pasillo: cleanStr(r.idpasillo),
          lado: cleanStr(r.idlado),
          posX: cleanStr(r.posx),
          posY: cleanStr(r.posy),
          tipoUbicacion: cleanStr(r.TipoUbicacion) || 'Tipo de almacenaje no definido',
          imagenUrl: `/imagenes/${encodeURIComponent(cleanStr(r.IDProducto))}`
        };
      });
      return res.json(productos);
      console.error('DEBUG productos enviados:', JSON.stringify(productos));
      console.error('DEBUG productos enviados:', JSON.stringify(productos));
      console.error('DEBUG productos enviados:', JSON.stringify(productos));
    } else {
      const query = `
        SELECT TOP (@limit)
          p.IDProducto,
          p.Nombre,
          p.EAN13,
          p.UPC128,
          p.Categoria,
          p.Calibre,
          p.Variedad,
          p.Nota1,
          p.Nota2,
          p.Observacion,
          p.Peso,
          p.Largo,
          p.Ancho,
          p.Alto,
          p.Origen,
          p.ProductoActivo,
          r.Nmonico AS ClasificacionABC
        FROM Producto p
        LEFT JOIN rotacionabc r ON p.IDRotacionABC = r.IDRotacionABC
        WHERE p.ProductoActivo = 'SI'
          AND p.IDProducto IS NOT NULL 
          AND LTRIM(RTRIM(p.IDProducto)) <> ''
          AND (
            (@by = 'clave' AND LTRIM(RTRIM(p.IDProducto)) LIKE '%' + @q + '%') OR
            (@by = 'descripcion' AND p.Nombre LIKE '%' + @q + '%')
          )
        ORDER BY p.IDProducto`;
      const result = await request.query(query);
      const productos = result.recordset.map(mapWmsToApp);
      return res.json(productos);
    }
  } catch (error) {
    console.error('Error en productos-busqueda-simple:', error);
    res.status(500).json({ error: 'Error en búsqueda simple de productos', details: error.message });
  }
});

// GET búsqueda de productos con ubicación real (JOIN Conjunto + Ubicacion)
// Parámetros: ?q=texto&by=clave|descripcion&limit=50
app.get('/api/productos-busqueda', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    const q = (req.query.q || '').toString().trim();
    const by = (req.query.by || 'clave').toString();
    const limit = Math.max(1, Math.min(parseInt(req.query.limit || '500', 10), 2000));

    if (!q) return res.json([]);
    const request = pool.request();
    request.input('q', sql.VarChar, q);
    request.input('limit', sql.Int, limit);
    request.input('by', sql.VarChar, by);

    const query = `
      WITH ProductosCandidatos AS (
        SELECT DISTINCT TOP (@limit)
            c.idproducto
        FROM
            CONJUNTO c
    INNER JOIN
      Producto u ON u.IDProducto = c.IDProducto AND c.idcompania in ('1','2','5','8','9','10','11','39')
        INNER JOIN
            ubicacion UB ON c.IDUbicacion = UB.idubicacion
        WHERE
            c.IDUbicacion IS NOT NULL 
            AND c.idestadocalidad = 'A'
            AND LTRIM(RTRIM(UB.idpasillo)) <> 'AN'
            AND (
              (@by = 'clave' AND LTRIM(RTRIM(c.idproducto)) LIKE '%' + @q + '%') OR
              (@by = 'descripcion' AND u.Nombre LIKE '%' + @q + '%') OR
              (@by = 'ubicacion' AND LTRIM(RTRIM(c.IDUbicacion)) = @q)
            )
      ),
      ProductosBase AS (
        SELECT
            pc.idproducto,
            MAX(u.Nombre) AS Nombre,
            MAX(u.Variedad) AS Variedad,
            MAX(u.EAN13) AS EAN13,
            MAX(u.Especie) AS Especie,
            MAX(u.Categoria) AS Categoria,
            MAX(u.IDCompania) AS IDCompania,
            MAX(co.nombre) AS NombreCompania,
            MAX(r.Nmonico) AS ClasificacionABC
        FROM ProductosCandidatos pc
  INNER JOIN Producto u ON u.IDProducto = pc.idproducto AND u.IDCompania IN ('1','2','5','8','9','10','11','39')
        LEFT JOIN compania co ON CAST(u.IDCompania AS varchar) = CAST(co.idcompania AS varchar)
        LEFT JOIN rotacionabc r ON u.IDRotacionABC = r.IDRotacionABC
        GROUP BY pc.idproducto
    ),
    CantidadesPorUbicacion AS (
    SELECT
      c.idproducto,
      c.loteproveedor AS LoteProveedor,
      UU.Nombre AS TipoAlmacenaje,
      SUM(c.cantidad) AS CantidadTotal,
      MIN(c.fechacaducidad) AS FechaCaducidadMin,
      MIN(c.IDUbicacion) AS IDUbicacion,
      MIN(UB.idpasillo) AS idpasillo,
      MIN(UB.idlado) AS idlado,
      MIN(UB.posx) AS posx,
      MIN(UB.posy) AS posy
    FROM
      CONJUNTO c
    INNER JOIN
      ubicacion UB ON c.IDUbicacion = UB.idubicacion
    LEFT JOIN
      UsoUbicacion UU ON UB.IDUsoUbicacion = UU.IDUsoUbicacion
    INNER JOIN
      ProductosCandidatos pc ON c.idproducto = pc.idproducto
    WHERE
 c.IDBodega = '1'
AND c.IDUbicacion IS NOT NULL
AND c.idestadocalidad = 'A'
AND c.idcompania IN ('1','2','5','8','9','10','11','39')
AND (@by <> 'ubicacion' OR LTRIM(RTRIM(c.IDUbicacion)) = @q)
AND LTRIM(RTRIM(UB.idpasillo)) <> 'AN'
    GROUP BY
      c.idproducto,
      c.loteproveedor,
      UU.Nombre
    )
    SELECT
      pb.idproducto,
      pb.Nombre,
      pb.Variedad,
      pb.EAN13,
      pb.Especie,
      pb.Categoria,
      pb.IDCompania,
      pb.NombreCompania,
      pb.ClasificacionABC,
      cpu.LoteProveedor,
      cpu.CantidadTotal,
      cpu.FechaCaducidadMin,
      cpu.IDUbicacion,
      cpu.idpasillo,
      cpu.idlado,
      cpu.posx,
      cpu.posy,
      cpu.TipoAlmacenaje
    FROM ProductosBase pb
    LEFT JOIN CantidadesPorUbicacion cpu ON pb.idproducto = cpu.idproducto
      AND (@by <> 'ubicacion' OR LTRIM(RTRIM(cpu.IDUbicacion)) = @q)
    ORDER BY pb.idproducto, cpu.TipoAlmacenaje, cpu.LoteProveedor
    `;

    const result = await request.query(query);

    const cleanStr = (v) => (v == null ? '' : String(v).trim());
    const fmtDate = (d) => {
      if (!d) return '';
      // Si es un objeto Date, usa UTC
      if (d instanceof Date && !isNaN(d)) {
        const year = d.getUTCFullYear();
        const month = (d.getUTCMonth() + 1).toString().padStart(2, '0');
        const day = d.getUTCDate().toString().padStart(2, '0');
        return `${day}-${month}-${year}`;
      }
      // Si es string tipo yyyy-mm-dd
      let dateStr = d.toString().split(' ')[0].split('T')[0];
      if (/^\\d{4}-\\d{2}-\\d{2}$/.test(dateStr)) {
        const [year, month, day] = dateStr.split('-');
        return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
      }
      return '';
    };
    const payload = result.recordset.map(r => ({
      claveProducto: cleanStr(r.idproducto),
      descripcion: cleanStr(r.Nombre),
      codigoBarras: cleanStr(r.EAN13),
      clasificacionABC: cleanStr(r.ClasificacionABC) || 'N/A',
      segmento: cleanStr(r.Especie) || 'N/A',
      subsegmento: cleanStr(r.Categoria) || 'N/A',
      compania: cleanStr(r.NombreCompania) || 'N/A',
      loteProveedor: cleanStr(r.LoteProveedor),
      fechaCaducidad: fmtDate(r.FechaCaducidadMin),
      // Información por ubicación (agregado por ubicación)
      ubicacion: r.IDUbicacion != null ? String(r.IDUbicacion) : '',
      cantidad: r.CantidadTotal != null ? parseFloat(r.CantidadTotal) : 0,
      pasillo: cleanStr(r.idpasillo),
      lado: cleanStr(r.idlado),
      posX: cleanStr(r.posx),
      posY: cleanStr(r.posy),
      tipoUbicacion: cleanStr(r.TipoAlmacenaje) || 'No definido',
      // ruta de imagen relativa; se sirve por /imagenes/:clave
      imagenUrl: `/imagenes/${encodeURIComponent(cleanStr(r.idproducto))}`
    }));

    res.json(payload);
    console.error('DEBUG productos enviados:', JSON.stringify(payload));
  } catch (error) {
    console.error('Error en productos-busqueda:', error);
    res.status(500).json({ error: 'Error en búsqueda de productos', details: error.message });
  }
});

// GET un producto por clave
app.get('/api/productos/:clave', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }
    
    const result = await pool.request()
      .input('clave', sql.VarChar, req.params.clave)
      .query(`
        SELECT 
          p.IDProducto,
          p.Nombre,
          p.EAN13,
          p.UPC128,
          p.Categoria,
          p.Calibre,
          p.Variedad,
          p.Nota1,
          p.Nota2,
          p.Observacion,
          p.Peso,
          p.Largo,
          p.Ancho,
          p.Alto,
          p.Origen,
          p.ProductoActivo,
          r.Nmonico AS ClasificacionABC,
          p.Nota1 AS NombreUsoUbicacion
        FROM Producto p
        LEFT JOIN rotacionabc r ON p.IDRotacionABC = r.IDRotacionABC
        WHERE p.IDProducto = @clave AND p.IDCompania = 1
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    
    const producto = mapWmsToApp(result.recordset[0]);
    res.json(producto);
  } catch (error) {
    console.error('Error al obtener producto:', error);
    res.status(500).json({ error: 'Error al obtener producto', details: error.message });
  }
});

// POST crear nuevo producto (adaptado a estructura WMS)
app.post('/api/productos', async (req, res) => {
  const {
    claveProducto,
    descripcion,
    codigoBarras,
    clasificacionABC,
    compania,
    segmento,
    pasillo,
    posX,
    posY,
    nombreUsoUbicacion
  } = req.body;

  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    // Verificar si el producto ya existe
    const existing = await pool.request()
      .input('clave', sql.VarChar, claveProducto)
      .query('SELECT IDProducto FROM Producto WHERE IDProducto = @clave AND IDCompania = 1');

    if (existing.recordset.length > 0) {
      return res.status(409).json({ error: 'El producto ya existe', claveProducto });
    }

    // Insertar nuevo producto con estructura WMS
    // Usamos campos disponibles para guardar la info de ubicación:
    // - Calibre para ABC
    // - Variedad para Compañía
    // - Nota1 para Pasillo
    // - Nota2 para PosX
    // - Observacion para PosY
    await pool.request()
      .input('IDCompania', sql.Numeric, 1)
      .input('IDProducto', sql.VarChar, claveProducto)
      .input('IDTipoProducto', sql.Numeric, 1)
      .input('IDLineaVenta', sql.Numeric, 1)
      .input('IDUnidadProducto', sql.Numeric, 1)
      .input('IDDefinicionAlmacenaje', sql.Numeric, 1)
      .input('IDCaducidad', sql.Numeric, -1)
      .input('IDUnidadCubicacion', sql.Numeric, 1)
      .input('Nombre', sql.VarChar, descripcion)
      .input('EAN13', sql.VarChar, codigoBarras || null)
      .input('SeEmpaca', sql.VarChar, 'SI')
      .input('Etiqueta', sql.VarChar, 'SI')
      .input('Categoria', sql.VarChar, segmento || null)
      .input('Calibre', sql.VarChar, clasificacionABC || null)
      .input('Variedad', sql.VarChar, compania || null)
      .input('Nota1', sql.VarChar, pasillo || null)
      .input('Nota2', sql.VarChar, posX || null)
      .input('Observacion', sql.VarChar, posY || null)
      .input('ProductoActivo', sql.VarChar, 'SI')
      .input('IDProductoMascara', sql.VarChar, claveProducto)
      .input('NombreMascara', sql.VarChar, descripcion)
      .input('ValidaPesoAltura', sql.VarChar, 'NO')
      .input('NombreUsoUbicacion', sql.VarChar, nombreUsoUbicacion || null)
      .query(`
        INSERT INTO Producto (
          IDCompania, IDProducto, IDTipoProducto, IDLineaVenta, IDUnidadProducto,
          IDDefinicionAlmacenaje, IDCaducidad, IDUnidadCubicacion, Nombre, EAN13,
          SeEmpaca, Etiqueta, Categoria, Calibre, Variedad, Nota1, Nota2, Observacion,
          ProductoActivo, IDProductoMascara, NombreMascara, ValidaPesoAltura, NombreUsoUbicacion
        ) VALUES (
          @IDCompania, @IDProducto, @IDTipoProducto, @IDLineaVenta, @IDUnidadProducto,
          @IDDefinicionAlmacenaje, @IDCaducidad, @IDUnidadCubicacion, @Nombre, @EAN13,
          @SeEmpaca, @Etiqueta, @Categoria, @Calibre, @Variedad, @Nota1, @Nota2, @Observacion,
          @ProductoActivo, @IDProductoMascara, @NombreMascara, @ValidaPesoAltura, @NombreUsoUbicacion
        )
      `);

    res.status(201).json({ 
      success: true, 
      message: 'Producto creado exitosamente en la base de datos WMS', 
      claveProducto 
    });
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ error: 'Error al crear producto', details: error.message });
  }
});

// PUT actualizar producto existente
app.put('/api/productos/:clave', async (req, res) => {
  const {
    descripcion,
    codigoBarras,
    clasificacionABC,
    compania,
    segmento,
    pasillo,
    posX,
    posY,
    nombreUsoUbicacion
  } = req.body;

  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    const result = await pool.request()
      .input('clave', sql.VarChar, req.params.clave)
      .input('Nombre', sql.VarChar, descripcion)
      .input('EAN13', sql.VarChar, codigoBarras || null)
      .input('Categoria', sql.VarChar, segmento || null)
      .input('Calibre', sql.VarChar, clasificacionABC || null)
      .input('Variedad', sql.VarChar, compania || null)
      .input('Nota1', sql.VarChar, pasillo || null)
      .input('Nota2', sql.VarChar, posX || null)
      .input('Observacion', sql.VarChar, posY || null)
      .input('NombreUsoUbicacion', sql.VarChar, nombreUsoUbicacion || null)
      .query(`
        UPDATE Producto 
        SET 
          Nombre = @Nombre,
          EAN13 = @EAN13,
          Categoria = @Categoria,
          Calibre = @Calibre,
          Variedad = @Variedad,
          Nota1 = @Nota1,
          Nota2 = @Nota2,
          Observacion = @Observacion
        WHERE IDProducto = @clave AND IDCompania = 1
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({ 
      success: true, 
      message: 'Producto actualizado exitosamente', 
      affectedRows: result.rowsAffected[0] 
    });
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ error: 'Error al actualizar producto', details: error.message });
  }
});

// DELETE eliminar producto (marcar como inactivo)
app.delete('/api/productos/:clave', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    // En vez de eliminar, marcamos como inactivo
    const result = await pool.request()
      .input('clave', sql.VarChar, req.params.clave)
      .query(`
        UPDATE Producto 
        SET ProductoActivo = 'NO'
        WHERE IDProducto = @clave AND IDCompania = 1
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json({ 
      success: true, 
      message: 'Producto marcado como inactivo exitosamente', 
      affectedRows: result.rowsAffected[0] 
    });
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ error: 'Error al eliminar producto', details: error.message });
  }
});

// Healthcheck
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    dbConnected: !!pool, 
    mode: 'database',
    dbInfo: {
      server: config.server,
      database: config.database
    }
  });
});

// GET Conjuntos con datos de producto y ubicación
// Soporta filtros opcionales por querystring:
//   ?bodega=1&estado=A&uso=2&companias=15,19,21&limit=100
app.get('/api/conjuntos', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    // Parámetros opcionales
    const limit = Math.max(1, Math.min(parseInt(req.query.limit || '100', 10), 500));
    const bodega = req.query.bodega ? String(req.query.bodega) : null;
    const estado = req.query.estado ? String(req.query.estado) : null; // e.g. 'A'
    const uso = req.query.uso ? String(req.query.uso) : null; // e.g. '2'
    const companias = req.query.companias
      ? String(req.query.companias).split(',').map(s => s.trim()).filter(Boolean)
      : [];

    // Construcción dinámica de filtros con parámetros
    const reqSql = pool.request();
    reqSql.input('limit', sql.Int, limit);
    let where = 'WHERE 1=1';

    if (bodega) {
      reqSql.input('bodega', sql.VarChar, bodega);
      where += ' AND c.IDBodega = @bodega';
    }
    if (estado) {
      reqSql.input('estado', sql.VarChar, estado);
      where += ' AND c.IDEstadoCalidad = @estado';
    }
    if (uso) {
      reqSql.input('uso', sql.VarChar, uso);
      where += ' AND UB.IDUsoUbicacion = @uso';
    }
    if (companias.length) {
      // Crear parámetros para IN
      const params = companias.map((_, i) => `@comp${i}`).join(',');
      companias.forEach((val, i) => reqSql.input(`comp${i}`, sql.VarChar, val));
      where += ` AND c.IDCompania IN (${params})`;
    }

    const query = `
      SELECT TOP (@limit)
        c.IDConjunto,
        c.IDBodega,
        c.IDCompania,
        c.IDProducto,
        u.Nombre,
        u.Variedad,
        c.IDEstadoCalidad,
        c.Cantidad,
        c.IDUbicacion,
        UB.IDPasillo,
        UB.IDLado,
        UB.PosX,
        UB.PosY,
        UB.IDUsoUbicacion,
        us.Nombre AS NombreUsoUbicacion
      FROM Conjunto c
      INNER JOIN Producto u 
        ON u.IDProducto = c.IDProducto AND u.IDCompania = c.IDCompania
      LEFT JOIN Ubicacion UB 
        ON c.IDUbicacion = UB.IDUbicacion
      LEFT JOIN UsoUbicacion us 
        ON UB.IDUsoUbicacion = us.IDUsoUbicacion
      ${where}
      ORDER BY c.IDConjunto DESC`;

    const result = await reqSql.query(query);
    res.json(result.recordset);
  } catch (error) {
    console.error('Error al obtener conjuntos:', error);
    res.status(500).json({ error: 'Error al obtener conjuntos', details: error.message });
  }
});

// GET resumen de KPIs para el dashboard
app.get('/api/dashboard-kpis', async (req, res) => {
  try {
    if (!pool) {
      return res.status(503).json({ error: 'Base de datos no conectada' });
    }

    const result = await pool.request().query(`
      SET NOCOUNT ON;
      SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;

      SELECT
        COALESCE(SUM(ISNULL(CAST(c.Cantidad AS float), 0)), 0) AS inventarioTotal,
        COALESCE(COUNT(DISTINCT CASE WHEN LTRIM(RTRIM(ISNULL(c.IDUbicacion, ''))) <> '' THEN LTRIM(RTRIM(c.IDUbicacion)) END), 0) AS ubicaciones,
        COALESCE(COUNT(DISTINCT CASE
          WHEN ISDATE(c.fechacaducidad) = 1
           AND CONVERT(date, c.fechacaducidad) >= CAST(GETDATE() AS date)
           AND CONVERT(date, c.fechacaducidad) < DATEADD(DAY, 30, CAST(GETDATE() AS date))
          THEN c.IDProducto
        END), 0) AS productosPorVencer
      FROM Conjunto c
      WHERE c.IDBodega = '1'
        AND c.IDEstadoCalidad = 'A'
        AND c.IDCompania IN ('1','2','5','8','9','10','11','39')
        AND c.IDUbicacion IS NOT NULL
    `);

    const kpis = result.recordset[0] || {};
    res.json({
      inventarioTotal: Number(kpis.inventarioTotal || 0),
      ubicaciones: Number(kpis.ubicaciones || 0),
      productosPorVencer: Number(kpis.productosPorVencer || 0)
    });
  } catch (error) {
    console.error('Error al obtener KPIs del dashboard:', error);
    res.status(500).json({ error: 'Error al obtener KPIs del dashboard', details: error.message });
  }
});

// ========= SERVIR IMÁGENES POR CLAVE DE PRODUCTO =========
// Busca archivos con nombre igual a la clave (extensiones comunes) en carpetas conocidas
const fs = require('fs');
function tryFiles(paths) {
  for (const p of paths) {
    try { if (fs.existsSync(p)) return p; } catch {}
  }
  return null;
}
// Ruta para servir imágenes
app.get('/imagenes/:clave', (req, res) => {
  const clave = (req.params.clave || '').toString().trim();
  console.log(`🖼️ Solicitud de imagen para clave: "${clave}"`);
  
  if (!clave) return res.status(400).send('Clave requerida');
 
  const exts = ['.jpg', '.jpeg', '.png', '.jfif', '.avif', '.webp'];
  const bases = [
    path.join(__dirname, 'Imagenes'),
    path.join(__dirname, 'Imagenes', 'MONTANA'),
    path.join(__dirname, 'Imagenes', 'glexico'),
    path.join(__dirname, 'ImagenesMateriales'),
    path.join(__dirname, 'ImagenesMateriales', 'PLV SVR'),
    path.join(__dirname, 'ImagenesMateriales', 'Cuarto frio'),
    path.join(__dirname, 'Slotting Mayo 2025', 'ImagenesMateriales', 'Base de datos SVR'),
  ];
  
  console.log(`📁 Directorios de búsqueda:`);
  bases.forEach((base, i) => console.log(`   ${i + 1}. ${base}`));

  const candidates = [];
  for (const b of bases) {
    for (const ext of exts) {
      candidates.push(path.join(b, `${clave}${ext}`));
      candidates.push(path.join(b, `${clave.toUpperCase()}${ext}`));

  // Función helper para mapear de la estructura WMS a nuestra estructura
  function mapWmsToApp(wmsProduct) {
    // Helper para limpiar strings (trim y manejar NULL)
    const cleanStr = (val) => (val || '').toString().trim();
  
    // Formatear fecha de caducidad correctamente
    const fmtDate = (d) => {
      if (!d) return '';
      // Si es un objeto Date, usa UTC
      if (d instanceof Date && !isNaN(d)) {
        const year = d.getUTCFullYear();
        const month = (d.getUTCMonth() + 1).toString().padStart(2, '0');
        const day = d.getUTCDate().toString().padStart(2, '0');
        return `${day}-${month}-${year}`;
      }
      // Si es string tipo yyyy-mm-dd
      let dateStr = d.toString().split(' ')[0].split('T')[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        const [year, month, day] = dateStr.split('-');
        return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${year}`;
      }
      return '';
    };
    return {
      claveProducto: cleanStr(wmsProduct.IDProducto),
      descripcion: cleanStr(wmsProduct.Nombre),
      codigoBarras: cleanStr(wmsProduct.EAN13 || wmsProduct.UPC128),
      clasificacionABC: cleanStr(wmsProduct.ClasificacionABC) || cleanStr(wmsProduct.Calibre) || 'N/A',
      compania: cleanStr(wmsProduct.Variedad), // Usamos Variedad para Compañía
      segmento: cleanStr(wmsProduct.Categoria),
      // Ubicación: usamos campos de notas
      pasillo: cleanStr(wmsProduct.Nota1),
      posX: cleanStr(wmsProduct.Nota2),
      posY: cleanStr(wmsProduct.Observacion),
      tipoUbicacion: 'No disponible en búsqueda general', // No hay info de ubicación en consulta simple
      // Campos adicionales del WMS
      // peso: wmsProduct.Peso || 0,
      // largo: wmsProduct.Largo || 0,
      // ancho: wmsProduct.Ancho || 0,
      // alto: wmsProduct.Alto || 0,
      origen: cleanStr(wmsProduct.Origen),
      activo: cleanStr(wmsProduct.ProductoActivo) || 'SI',
      fechacaducidad: fmtDate(wmsProduct.fechacaducidad)
    };
  }

      candidates.push(path.join(b, `${clave.toLowerCase()}${ext}`));
    
    }
  }

  console.log(`🔍 Buscando entre ${candidates.length} candidatos...`);
  
  const found = tryFiles(candidates);
  if (found) {
    console.log(`✅ Imagen encontrada: ${found}`);
    return res.sendFile(found);
  }
  
  console.log(`❌ Imagen no encontrada para clave: "${clave}"`);
  console.log(`🔍 Primeros 10 candidatos verificados:`);
  candidates.slice(0, 10).forEach((candidate, i) => {
    console.log(`   ${i + 1}. ${candidate}`);
  });
  
  return res.status(404).send('Imagen no encontrada');
});

// Ruta principal para servir el HTML
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Manejar cierre graceful
process.on('SIGINT', async () => {
  console.log('\n🛑 Cerrando conexiones...');
  if (pool) {
    await pool.close();
  }
  process.exit(0);
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;

// Iniciar servidor primero y conectar a la base de datos en segundo plano
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor RECSOLOG (WMS) iniciado`);
  console.log(`📡 API REST escuchando en puerto ${PORT}`);
  console.log(`📁 Sirviendo archivos desde: ${__dirname}\n`);

  // Listar direcciones IP de la red local
  const nets = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push(net.address);
      }
    }
  }

  if (addresses.length) {
    console.log('🌐 Acceso desde la red local:');
    addresses.forEach(a => console.log(`   http://${a}:${PORT}/`));
  }
  console.log(`\n💾 Base de datos: ${config.server}:${config.port}/${config.database}`);
  console.log('📊 Intentando conectar a SQL Server en segundo plano...');

  // Intentar conectar ahora y reintentar cada 30s si falla
  (async function connectWithRetry() {
    await initDatabase();
    if (!pool) {
      console.warn('⏳ Reintentando conexión a BD en 30s...');
      setTimeout(connectWithRetry, 30000);
    } else {
      console.log('🟢 Conectado a SQL Server (Base de datos WMS real)');
    }
  })();
});
