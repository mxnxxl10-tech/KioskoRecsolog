# Sistema de Permisos por Compañías - RECSOLOG WMS

## 📋 Configuración de Permisos

El sistema ahora filtra los productos mostrados según el perfil del usuario y las compañías a las que tiene acceso.

### 👑 **Supervisor**
- **Usuario:** `supervisor`
- **Acceso:** **TODAS LAS COMPAÑÍAS**
- **Compañías:** `['1', '2', '5', '8', '9', '10', '11', '15', '19', '21']`
- **Descripción:** Acceso completo a todos los productos de todas las compañías

---

### 🏢 **Usuarios ODELLA**

#### Administrador ODELLA
- **Usuario:** `adminOD` 
- **Compañías:** `['15', '19', '21']`
- **Permisos:** Admin completo para productos ODELLA

#### Usuario ODELLA
- **Usuario:** `odusuario`
- **Compañías:** `['15', '19', '21']` 
- **Permisos:** Solo lectura para productos ODELLA

---

### 🏬 **Usuarios MultiCuentas**

#### Administrador MultiCuentas
- **Usuario:** `adminMC`
- **Compañías:** `['1', '2', '5', '8', '9', '10', '11']`
- **Permisos:** Admin completo para productos MultiCuentas

#### Usuario MultiCuentas  
- **Usuario:** `mcusuario`
- **Compañías:** `['1', '2', '5', '8', '9', '10', '11']`
- **Permisos:** Solo lectura para productos MultiCuentas

---

## ⚙️ **Cómo Funciona el Filtro**

1. **Al realizar una búsqueda:** El sistema consulta todos los productos que coincidan con el criterio
2. **Filtro por compañía:** Se aplica automáticamente según el usuario logueado
3. **Resultado:** Solo se muestran productos de las compañías permitidas para ese usuario

### Campos verificados para filtrar:
- `producto.variedad` (campo principal)
- `producto.compania` (campo alternativo)  
- `producto.companiaId` (campo de respaldo)

## 🔒 **Seguridad**

- Los permisos se almacenan en el frontend por simplicidad (uso interno)
- Cada usuario solo ve productos de sus compañías asignadas
- El supervisor mantiene acceso completo para supervisión general
- Si un usuario no tiene permisos asignados, no verá ningún producto

## 📝 **Mensajes del Sistema**

- **Con resultados:** Se muestran los productos filtrados normalmente
- **Sin resultados:** `"No se encontraron productos para tu perfil de usuario."`
- **Error de búsqueda:** Mensaje de error estándar

---

## 🛠️ **Modificación de Permisos**

Para cambiar los permisos de compañías, editar la función `obtenerCompaniasPermitidas()` en `web.js`:

```javascript
// Ejemplo: Agregar nueva compañía '22' a ODELLA
if (userLogin === 'adminOD' || userLogin === 'odusuario') {
    return ['15', '19', '21', '22']; // Agregar '22'
}
```