const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 9000;

console.log('🔀 Iniciando servidor proxy para múltiples aplicaciones...\n');

// Proxy para RECSOLOG (puerto 8080)
app.use('/recsolog', createProxyMiddleware({
  target: 'http://localhost:8080',
  changeOrigin: true,
  pathRewrite: {
    '^/recsolog': '', // Remueve /recsolog del path
  },
  onProxyReq: (proxyReq, req, res) => {
    console.log(`📡 RECSOLOG: ${req.method} ${req.url}`);
  },
  onError: (err, req, res) => {
    console.error('❌ Error en proxy RECSOLOG:', err.message);
    res.status(502).send('RECSOLOG no disponible. ¿Está corriendo en puerto 8080?');
  }
}));

// Proxy para inventario-app (puerto 3000)
app.use('/inventario', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true,
  pathRewrite: {
    '^/inventario': '', // Remueve /inventario del path
  },
  onProxyReq: (proxyReq, req, res) => {
    console.log(`📦 Inventario: ${req.method} ${req.originalUrl} -> ${req.url}`);
  },
  onProxyRes: (proxyRes, req, res) => {
    console.log(`📦 Inventario Response: ${proxyRes.statusCode} for ${req.originalUrl}`);
  },
  onError: (err, req, res) => {
    console.error('❌ Error en proxy Inventario:', err.message);
    res.status(502).send('Inventario-app no disponible. ¿Está corriendo en puerto 3000?');
  }
}));

// Página de inicio con enlaces a ambas apps
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Portal de Aplicaciones</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background: #f5f5f5;
        }
        .container {
          background: white;
          padding: 40px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
          color: #333;
          text-align: center;
          margin-bottom: 30px;
        }
        .apps {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-top: 30px;
        }
        .app-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 30px;
          border-radius: 8px;
          text-align: center;
          transition: transform 0.2s;
        }
        .app-card:hover {
          transform: translateY(-5px);
        }
        .app-card a {
          color: white;
          text-decoration: none;
          font-size: 20px;
          font-weight: bold;
        }
        .app-card p {
          color: rgba(255,255,255,0.9);
          margin-top: 10px;
          font-size: 14px;
        }
        .status {
          margin-top: 30px;
          padding: 15px;
          background: #e8f5e9;
          border-left: 4px solid #4caf50;
          border-radius: 4px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚀 Portal de Aplicaciones</h1>
        <div class="apps">
          <div class="app-card" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
            <a href="/recsolog">📦 RECSOLOG WMS</a>
            <p>Sistema de Gestión de Almacén</p>
          </div>
          <div class="app-card" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
            <a href="/inventario">📊 Inventario App</a>
            <p>Sistema de Inventarios</p>
          </div>
        </div>
        <div class="status">
          <strong>✅ Servidor Proxy Activo</strong><br>
          Puerto: ${PORT}<br>
          Ambas aplicaciones accesibles desde un solo túnel ngrok
        </div>
      </div>
    </body>
    </html>
  `);
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    proxy: true,
    apps: {
      recsolog: 'http://localhost:8080',
      inventario: 'http://localhost:3000'
    }
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('✅ Servidor proxy iniciado correctamente\n');
  console.log('📍 URLs de acceso:');
  console.log(`   Local:      http://localhost:${PORT}/`);
  console.log(`   RECSOLOG:   http://localhost:${PORT}/recsolog`);
  console.log(`   Inventario: http://localhost:${PORT}/inventario\n`);
  console.log('💡 Instrucciones:');
  console.log('   1. Asegúrate de que RECSOLOG esté corriendo en puerto 8080');
  console.log('   2. Asegúrate de que inventario-app esté corriendo en puerto 3000');
  console.log('   3. Expone este puerto 9000 con ngrok\n');
  console.log('🌐 Listo para túnel ngrok en puerto 9000');
});
