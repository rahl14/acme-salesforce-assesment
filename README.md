# Acme Services – Prueba Técnica Salesforce
**Autor:** Richard Huallpa Lizarme  
**Org:** Developer Edition — `riahua2001.3ad3a977346d@agentforce.com`

---

## ¿Qué se construyó?

Una solución para gestionar **Engagements** y sus actividades relacionadas dentro de Salesforce, que incluye un modelo de datos personalizado, interfaz Lightning, automatización y reportes.

---

## Ítems construidos y cómo probarlos

### 3) Actividades
Las actividades se registran directamente desde cualquier registro de Engagement u Opportunity.

- **Tarea (Llamada):** Abrir un registro → Panel de actividades → botón "Log a Call".
- **Email:** Abrir un registro → Panel de actividades → botón "Email".
- **Evento:** Abrir un registro → Panel de actividades → botón "New Event".

Todas las actividades aparecen en el **Activity Timeline** en el lado derecho del registro.

**Screenshot:**  
![Actividades en el Activity Timeline](screenshots/03_activities.png)

---

### 4) Lightning App Builder – Página de registro y pestaña
Se construyó una Lightning Record Page personalizada para el objeto **Engagement** con:
- Panel de aspectos destacados (Highlights Panel)
- Listas relacionadas (incluyendo Actividades)
- El LWC personalizado `engagementSummary`

**Para probar:** Ir a **Sales App → pestaña Engagements** → abrir cualquier registro de Engagement. Se debe ver el layout personalizado y el LWC.

**Screenshot:**  
![Página de registro del Engagement con LWC](screenshots/04_record_page.png)

---

### 5) Vistas de lista (List Views)
Se crearon dos vistas de lista para el objeto **Engagement**:

| Nombre | Descripción |
|---|---|
| **My Open Engagements** | Status ≠ Completed, propietario = usuario actual |
| **Q Engagements by Account** | Todos los Engagements con gráfico Donut (Suma de Budget por Account) |

**Para probar:** Ir a **Sales App → pestaña Engagements** → usar el selector de vistas de lista.

**Screenshot:**  
![Vistas de lista con gráfico](screenshots/05_list_views.png)

---

### 6) LWC + Apex

**Componente:** `engagementSummary`  
**Clase Apex:** `EngagementSummaryController`

**Rutas de los archivos:**
```
force-app/main/default/lwc/engagementSummary/
force-app/main/default/classes/EngagementSummaryController.cls
```

El componente se muestra en la página del registro de Engagement y presenta:
- **Monto** de la Opportunity relacionada
- Conteo de **Tareas completadas** del Engagement
- Conteo de **Eventos próximos** del Engagement
- Botón **"Quick Follow-Up Call"** que crea una Tarea (Type = Call, fecha = mañana)

**Para probar:**
1. Abrir cualquier registro de Engagement.
2. Verificar que la tarjeta "Engagement Summary" sea visible.
3. Hacer clic en **"Quick Follow-Up Call"** → debe aparecer un toast verde de éxito.
4. Revisar el Activity Timeline → debe aparecer una nueva tarea de tipo Call con fecha de mañana.

**Decisiones técnicas:**
- Apex se usa para todas las consultas de datos (tareas, eventos, monto de la Opportunity) mediante `@wire`.
- La creación de la tarea usa un método `@AuraEnabled` en Apex para demostrar competencia en Apex.

**Screenshot:**  
![LWC engagementSummary en el registro](screenshots/06_lwc.png)

---

### 7) Automatización con Flow

**Nombre del Flow:** `Opportunity Stage to Engagement Task`  
**Tipo:** Record-Triggered Flow sobre el objeto **Opportunity**

**Lógica:**
1. Se dispara cuando el campo **Stage** de una Opportunity cambia a `Negotiation/Review`.
2. Consulta el Engagement relacionado a través del campo `Related_Opportunity__c`.
3. Si se encuentra un Engagement → crea una **Tarea** en ese Engagement:
   - Subject: `Prepare proposal`
   - Due Date: hoy + 2 días
   - Priority: High
   - Owner: propietario de la Opportunity
4. **Fault path:** Si la creación de la tarea falla, se registra una tarea de error con subject `FLOW ERROR: Failed to create proposal task`.

**Para probar:**
1. Abrir cualquier Opportunity que tenga un Engagement relacionado.
2. Editar el campo **Stage** → cambiarlo a `Negotiation/Review` → Guardar.
3. Ir al Engagement relacionado → el Activity Timeline debe mostrar una nueva tarea: **"Prepare proposal"**.

**Supuestos:**
- "2 días hábiles" se implementó como `TODAY() + 2` mediante un recurso Formula en el Flow (sin IDs ni fechas hardcodeadas).


**Screenshot del diagrama del Flow:**  
![Diagrama del Flow](screenshots/07_flow_diagram.png)

**Screenshot del Flow disparado y tarea creada:**  
![Tarea Prepare Proposal creada](screenshots/07_flow.png)

---

### 8) Reportes

**Custom Report Type:** `Engagements with Opportunities`  
- Objeto primario: Opportunity  
- Objeto relacionado: Engagement__c

**Nombre del reporte:** `Engagement Pipeline`  
**Columnas:** Status, Opportunity Name, Engagement Name, Account Name, Amount, Start Date, End Date  
**Agrupación:** Por Status  
**Gráfico:** Barra horizontal — Suma de Amount por Status

**Para probar:** Ir a **Sales App → Reports → Engagement Pipeline**. El reporte debe mostrar los Engagements agrupados por Status con un gráfico de barras.

**Screenshot:**  
![Reporte Engagement Pipeline con gráfico](screenshots/08_report.png)

---

## Supuestos generales y notas

- Todos los labels de UI y valores de campos están en **inglés** según los requisitos.
- El campo `Related_Opportunity__c` en Engagement es un Lookup hacia Opportunity.
- Se usa `WhatId` en Task para relacionar actividades al registro de Engagement (se habilitó "Allow Activities" en el objeto).
- El Flow no utiliza IDs hardcodeados; todas las referencias usan variables de registro dinámicas.
