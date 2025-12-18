require('dotenv').config();
const sql = require('mssql');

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
  }
};

async function testQuery() {
  try {
    console.log('Conectando...');
    await sql.connect(config);
    console.log('✅ Conectado\n');
    
    const query = `
      SELECT
          c.idproducto,
          c.IDUbicacion,
          UB.idpasillo,
          UB.idlado,
          UB.posx,
          UB.posy,
          SUM(c.cantidad) AS CantidadTotal
      FROM
          CONJUNTO c
      INNER JOIN
          Producto u ON u.IDProducto = c.IDProducto AND c.idcompania IN ('1','2','5','8','9','10','11','15','19','21')
      INNER JOIN
          ubicacion UB ON c.IDUbicacion = UB.idubicacion
      INNER JOIN
          usoubicacion us ON UB.idusoubicacion = us.idUsoUbicacion
      INNER JOIN
          tipoubicacion tp ON UB.idtipoubicacion = tp.idtipoubicacion
      INNER JOIN
          estadoubicacion et ON UB.idestadoubicacion = et.idestadoubicacion
      WHERE
          c.IDBodega = '1'
          AND c.IDUbicacion IS NOT NULL
          AND ub.idusoubicacion = '2'
          AND c.idestadocalidad = 'A'
      GROUP BY
          c.idproducto,
          c.IDUbicacion,
          UB.idpasillo,
          UB.idlado,
          UB.posx,
          UB.posy
      ORDER BY
          c.IDUbicacion
    `;
    
    console.log('Ejecutando query de cantidades totales...\n');
    const result = await sql.query(query);
    
    console.log(`✅ Query exitoso - Filas encontradas: ${result.recordset.length}\n`);
    
    if (result.recordset.length > 0) {
      console.log('Primeras 5 filas:');
      result.recordset.slice(0, 5).forEach((row, i) => {
        console.log(`\n--- Fila ${i + 1} ---`);
        console.log(`IDProducto: [${row.idproducto}]`);
        console.log(`IDUbicacion: ${row.IDUbicacion}`);
        console.log(`Pasillo: ${row.idpasillo}, Lado: ${row.idlado}`);
        console.log(`Pos X: ${row.posx}, Pos Y: ${row.posy}`);
        console.log(`Cantidad Total: ${row.CantidadTotal}`);
      });
    }
    
    await sql.close();
    console.log('\n✅ Test completado');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nDetalles:', error);
    process.exit(1);
  }
}

testQuery();