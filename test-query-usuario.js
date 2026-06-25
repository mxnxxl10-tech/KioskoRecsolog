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
      SELECT DISTINCT
          c.idconjunto,
          c.idbodega,
          c.idcompania,
          c.idproducto,
          u.Nombre,
          r.nombre,
          u.Variedad,
          c.idestadocalidad,
          c.fechacaducidad,
          c.loteproveedor,
          c.cantidad,
          c.IDUbicacion,
          UB.idpasillo,
          UB.idlado,
          UB.posx,
          UB.posy,
          UB.idusoubicacion,
          us.nombre AS NombreUsoUbicacion,
          u.especie,
          u.categoria
      FROM
          CONJUNTO c
      INNER JOIN
          Producto u ON u.IDProducto = c.IDProducto AND c.idcompania in ('15','19','21')
      INNER JOIN
          ubicacion UB ON c.IDUbicacion = UB.idubicacion
      INNER JOIN
          usoubicacion us ON UB.idusoubicacion = us.idUsoUbicacion 
      INNER JOIN 
          tipoubicacion tp ON UB.idtipoubicacion = tp.idtipoubicacion
      INNER JOIN
          estadoubicacion et on UB.idestadoubicacion = et.idestadoubicacion
          INNER JOIN
	      rotacionabc r on u.idrotacionabc = r.idrotacionabc
      WHERE
          c.IDBodega = '1' AND c.IDUbicacion IS NOT NULL and ub.idusoubicacion = '2' and c.idestadocalidad = 'A'
    `;
    
    console.log('Ejecutando query...\n');
    const result = await sql.query(query);
    
    console.log(`✅ Query exitoso - Filas encontradas: ${result.recordset.length}\n`);
    
    if (result.recordset.length > 0) {
      console.log('Primeras 3 filas:');
      result.recordset.slice(0, 3).forEach((row, i) => {
        console.log(`\n--- Fila ${i + 1} ---`);
        console.log(`IDConjunto: ${row.idconjunto}`);
        console.log(`IDBodega: ${row.idbodega}`);
        console.log(`IDCompania: ${row.idcompania}`);
        console.log(`IDProducto: [${row.idproducto}]`);
        console.log(`Nombre: ${row.Nombre}`);
        console.log(`Variedad: ${row.Variedad}`);
        console.log(`Subsegmento: ${row.categoria || 'N/A'}`);
        console.log(`Cantidad: ${row.cantidad}`);
        console.log(`IDUbicacion: ${row.IDUbicacion}`);
        console.log(`Pasillo: ${row.idpasillo}, Lado: ${row.idlado}`);
        console.log(`Pos X: ${row.posx}, Pos Y: ${row.posy}`);
        console.log(`IDUsoUbicacion: ${row.idusoubicacion}`);
        console.log(`NombreUsoUbicacion: ${row.NombreUsoUbicacion}`);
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
