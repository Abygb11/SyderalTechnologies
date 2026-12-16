/* Datos del plan: Informe del Dashboard HOMY (Syderal Technologies, 15/12/2026).
   Cambiar DATA_VERSION reemplaza los datos guardados (localStorage y Vercel Blob) por estos. */
export const DATA_VERSION='homy-informe-2026-12-15';
export const DEFAULT_COMPANY='HOMY';
export const DEFAULT_CANVAS_TITLE='Diagnóstico operativo';

export const REPORT_META={
  eyebrow:'Informe · Dashboard en Databricks',
  preparedBy:'Syderal Technologies',
  period:'2 de noviembre – 4 de diciembre de 2026 (solicitudes de clientes reales)',
  classification:'Confidencial. Solo resultados agregados.',
  fx:445.11,
  fxNote:'Los montos en dólares usan el USD al tipo de cambio de venta BCCR del 15/12/2026 (₡445,11). El colón es la cifra principal.',
  intro:'Este informe acompaña al dashboard «HOMY · Diagnóstico operativo · Syderal», publicado en Databricks. Todas las cifras provienen de consultas ejecutadas sobre la base de datos de HOMY el 15 de diciembre de 2026. Se excluyen las cuentas de prueba e internas, de modo que cada número refleja solo a clientes reales.',
  summary:[
    'Los clientes pidieron servicios por <b>₡552.070</b> (US$1.240). Solo se completó uno, por <b>₡35.640</b> (US$80), y no se pagó dentro de la app. El resto, <b>₡516.430</b> (US$1.160), se perdió: ₡229.358 (US$515) en 10 solicitudes canceladas y ₡287.072 (US$645) en 11 solicitudes que siguen abiertas sin atención.',
    'El proceso no falla por falta de técnicos ni por la inteligencia artificial. La IA calculó un precio para las 22 solicitudes y en 9 de las 10 canceladas encontró técnico. El quiebre ocurre después: <b>el monto cotizado no se guarda en ninguna solicitud (0 de 22)</b> y solo 4 de 22 generaron un aviso. Sin aviso, el técnico no se entera, y el cliente espera hasta rendirse.'
  ],
  kpis:[
    {value:'22',label:'solicitudes de clientes reales'},
    {value:'1',label:'servicio completado'},
    {value:'₡516.430',label:'perdidos en canceladas y estancadas (93,5 %) · US$1.160'},
    {value:'351 d 19 h',label:'de espera acumulada de clientes'}
  ],
  message:'<b>Mensaje central.</b> HOMY ya genera demanda real, pero deja escapar el 93,5 % por una falla operativa concreta y medible entre el cálculo del precio y el aviso al técnico. Corregir ese tramo es la palanca de mayor impacto antes de cualquier inversión en crecimiento.',
  method:[
    '<b>Plata:</b> precio que calculó la IA para cada solicitud, en colones. Es lo que el cliente iba a pagar al técnico, no el ingreso de HOMY. El ingreso de HOMY sería esa cifra multiplicada por su comisión.',
    '<b>Tiempo perdido:</b> en las solicitudes estancadas, desde su creación hasta el último registro del sistema. En las canceladas, desde su creación hasta el aviso de cancelación, que solo existe en 3 de las 10.',
    '<b>Clientes reales:</b> se excluyen los usuarios marcados como prueba o internos en la tabla de clasificación.'
  ]
};

export const DEF=[
 {t:'Problema',q:'¿Qué le duele al cliente hoy?',
  items:[
   '<b>HOMY perdió el 93,5 % de su demanda real:</b> ₡516.430 de ₡552.070 pedidos entre el 2 de noviembre y el 4 de diciembre de 2026 (10 solicitudes canceladas y 11 estancadas).',
   'El quiebre está entre el precio de la IA y el aviso al técnico: la IA calcula precio en 22 de 22 solicitudes, el monto cotizado se guarda en 0 y el aviso sale solo en 4.',
   'Los clientes esperaron 351 d 19 h en conjunto (25 d 3 h por solicitud medida). Las estancadas llevan en promedio 29 d 9 h abiertas sin respuesta.',
   'HOMY no sabe por qué cancelan sus clientes: el motivo está vacío en las 10 canceladas, y 9 de 10 cancelan en menos de 10 minutos (mediana: 36 seg).',
   '<b>Implicación para HOMY.</b> El problema es acotado y técnico, no de mercado. Persistir el precio de la IA y asegurar el aviso a los técnicos son las correcciones con mayor retorno.'
  ],
  stats:[{label:'Plata perdida · US$1.160',value:'₡516.430'},{label:'De la demanda perdida',value:'93,5 %'},{label:'Espera acumulada',value:'351 d 19 h'}],
  charts:[{type:'bar',title:'Dónde se rompe el proceso (solicitudes)',labels:['Creada','IA calculó','Aviso técnico','Oferta','Asignado','Llegada','Completado','Pagado app'],values:[22,22,4,1,1,1,1,0]}]},
 {t:'Segmentos',q:'¿Para quién resolvemos el problema?',
  items:[
   'Hogares que necesitan un técnico: 16 clientes reales hicieron 22 solicitudes en 13 especialidades de 9 categorías.',
   'La demanda se concentra en el Gran Área Metropolitana: San José (12) y Cartago (5) suman 17 de las 22 solicitudes.',
   'Del otro lado, técnicos independientes: 87 registrados (no de prueba) y 63 disponibles. San José, Alajuela, Cartago y Heredia suman 73 técnicos, 54 de ellos disponibles.',
   'Hay demanda que insiste: 4 clientes volvieron a pedir pese a no recibir respuesta (3 pidieron dos veces y 1 pidió cuatro).',
   '<b>Implicación para HOMY.</b> No hace falta reclutar más técnicos para la demanda actual: cada provincia con demanda tiene al menos 2 técnicos disponibles por solicitud.'
  ],
  stats:[{label:'Solicitudes de clientes reales',value:'22'},{label:'Clientes reales',value:'16'},{label:'Técnicos disponibles',value:'63'}],
  charts:[{type:'bar',title:'Solicitudes por provincia',labels:['San José','Cartago','Puntarenas','Alajuela','Heredia','Guanacaste','Limón'],values:[12,5,2,1,1,1,0]}]},
 {t:'Propuesta',q:'¿Por qué nos eligen a nosotros?',
  items:[
   'Un técnico y un precio justo en minutos: la IA calcula el precio de cada solicitud en menos de un minuto (22 de 22) y sin errores registrados.',
   'Precios coherentes y estables: la mitad central está entre ₡17.722 y ₡23.864, con mediana de ₡21.407 y promedio de ₡25.094 (US$56).',
   'Cuando el aviso sale, la promesa se cumple: la solicitud completada recibió su primer aviso en 36 seg y se cerró en 1 h 43 min.',
   '<b>Implicación para HOMY.</b> La propuesta funciona; lo que falla es que llegue al técnico. Antes de ajustar la fórmula de precios conviene corregir el proceso y medir de nuevo con más volumen.'
  ],
  stats:[{label:'Precio promedio de la IA · US$56',value:'₡25.094'},{label:'Respuesta de la IA',value:'< 1 min'}],
  charts:[{type:'bar',title:'Solicitudes por rango de precio de la IA',labels:['< ₡15 mil','₡15–20 mil','₡20–25 mil','₡25–35 mil','≥ ₡35 mil'],values:[3,4,11,1,3]}]},
 {t:'Solución',q:'¿Qué hacemos para resolverlo?',
  items:[
   '<b>Asignación automática con respaldo:</b> si en 10 minutos ningún técnico respondió, avisar a más técnicos o a la zona vecina y alertar al equipo de HOMY. Cubriría 18 de los 22 casos.',
   '<b>Precio cerrado desde el inicio:</b> guardar el precio que calcula la IA y mostrarlo al cliente y al técnico, para que el técnico acepte o rechace en un toque en lugar de negociar.',
   '<b>Pagos obligatorios para trabajar:</b> incluir la cuenta de pagos en la verificación del técnico como requisito para recibir solicitudes. Hoy solo 2 de 87 la tienen.',
   '<b>Motivo de cancelación obligatorio y cierre automático:</b> pedir el motivo al cancelar y cerrar las solicitudes antiguas con un mensaje al cliente, para que ninguna quede abierta semanas.',
   '<b>Implicación para HOMY.</b> La corrección no exige rediseñar la app: exige que cada solicitud con precio dispare el aviso y quede con su precio guardado.'
  ],
  stats:[{label:'Casos cubiertos por una alerta a los 10 min',value:'18 de 22'}],
  charts:[{type:'bar',title:'Camino que siguió cada solicitud',labels:['Quedó tras IA','Cancelada tras IA','Aceptó y canceló','Quedó en oferta','Completada'],values:[10,8,2,1,1]}]},
 {t:'Canales',q:'¿Cómo llegamos al cliente?',
  items:[
   'La app conecta al cliente con el técnico mediante avisos, y cuando llegan, los técnicos los leen: 19 de 21 avisos de «nueva solicitud disponible» (90 %).',
   'El canal casi no se usa: de 63 técnicos disponibles, 54 (86 %) nunca recibieron un aviso, y solo 3 de las 22 solicitudes generaron un aviso de «nueva solicitud».',
   'El pago se va fuera de la app: el 68,2 % de las solicitudes eligió SINPE Móvil (₡405.377, US$911) y el resto efectivo (₡146.693, US$330).',
   '<b>Implicación para HOMY.</b> Ampliar los avisos a todos los técnicos disponibles de la zona es una corrección de bajo costo y alto impacto.'
  ],
  stats:[{label:'Avisos de trabajo leídos',value:'90 %'},{label:'Disponibles que nunca recibieron aviso',value:'54 de 63'},{label:'Solicitudes con SINPE Móvil',value:'68,2 %'}],
  charts:[{type:'bar',title:'Respuesta de técnicos',labels:['Registrados','Disponibles','Recibieron aviso','Leyeron aviso','Ofertaron'],values:[87,63,12,11,0]}]},
 {t:'Ingresos',q:'¿De dónde viene la plata?',
  items:[
   'HOMY gana una comisión sobre lo que el cliente paga al técnico. En el periodo, los clientes pidieron ₡552.070 (US$1.240) y solo se completó ₡35.640 (US$80).',
   'Hoy HOMY no cobra ninguna transacción real en la app: el único servicio completado se pagó fuera y los 20 pagos registrados son de cuentas de prueba.',
   'Potencial inmediato: cerrar la mitad de la plata pedida equivale a ₡276.035 al mes (US$620). Con una comisión supuesta del 20 %, HOMY recibiría ₡55.207 (US$124).',
   '<b>Proteger la comisión:</b> cobrar un adelanto o una tarifa de reserva en la app, o dar beneficios (garantía, soporte) al cliente que paga ahí.',
   '<b>Implicación para HOMY.</b> Para cerrar el business case, HOMY debe confirmar su comisión real (en 5 pagos de prueba la parte de HOMY fue del 29,8 %) y su costo de adquisición de clientes.'
  ],
  stats:[{label:'Plata pedida · US$1.240',value:'₡552.070'},{label:'Plata completada · US$80',value:'₡35.640'},{label:'Cobrado dentro de la app',value:'₡0'}],
  charts:[{type:'bar',title:'Ingreso mensual con comisión supuesta del 20 % (₡)',labels:['Actual','Cierre 30 %','Cierre 50 %','Cierre 80 %'],values:[7128,33124,55207,88331]}]},
 {t:'Costos',q:'¿En qué se va la plata?',
  items:[
   'Las solicitudes perdidas suman ₡516.430: ₡229.358 (US$515) en 10 canceladas y ₡287.072 (US$645) en 11 estancadas.',
   'Cada solicitud estancada es un cliente que pidió ayuda y esperó semanas sin respuesta: además del ingreso perdido, hay un daño de reputación difícil de recuperar.',
   'La demanda inicial no se convirtió y luego bajó: 12 solicitudes la primera semana (₡304.092) y entre 1 y 4 en las siguientes.',
   'Invertir hoy en publicidad sería un costo perdido: con el proceso actual, más del 95 % de los clientes nuevos se pierde.',
   '<b>Implicación para HOMY.</b> Primero se corrige el proceso; después se atrae demanda.'
  ],
  stats:[{label:'10 canceladas · US$515',value:'₡229.358'},{label:'11 estancadas · US$645',value:'₡287.072'}],
  charts:[{type:'pie',title:'Plata pedida por estado (₡)',labels:['Estancada','Cancelada','Completada'],values:[287072,229358,35640]}]},
 {t:'Métricas',q:'¿Qué miramos cada mes?',
  items:[
   'Conversión: 1 de 22 solicitudes completada (4,5 %), y 0 % si solo se cuentan los servicios pagados en la app.',
   'Embudo semanal con metas claras, por ejemplo que el 80 % de las solicitudes tenga técnico en 30 minutos. Este es el papel de la plataforma Rosetta de Syderal.',
   'Tiempo hasta el primer aviso: cuando existe, sale en uno o dos minutos (36 seg en la completada; mediana de 1 min 6 seg en las canceladas con aviso).',
   'Separar las pruebas de producción: de 134 solicitudes en la base, 110 (82 %) son pruebas o cuentas internas.',
   '<b>Implicación para HOMY.</b> Medir la plata pedida y cerrada cada semana permite ver de inmediato si una corrección funciona.'
  ],
  stats:[{label:'Conversión actual',value:'4,5 %'},{label:'Meta: técnico en 30 minutos',value:'80 %'},{label:'De los datos son pruebas',value:'82 %'}],
  charts:[{type:'line',title:'Plata pedida por semana (miles de ₡)',labels:['2 nov','9 nov','16 nov','23 nov','30 nov'],values:[304,58,24,63,104]}]},
 {t:'Ventaja',q:'¿Qué es difícil de copiar?',
  items:[
   'Una IA de precios que ya funciona: calcula precio en el 100 % de las solicitudes, en menos de un minuto, y en 9 de 10 canceladas encontró un técnico adecuado.',
   'Una red de técnicos atentos donde está la demanda: 63 disponibles, al menos 2 por solicitud en cada provincia con demanda, que leen el 90 % de los avisos.',
   'Datos propios para decidir: el diagnóstico de Syderal en Databricks mide cada paso del embudo, solicitud por solicitud.',
   '<b>Siguiente paso.</b> Con la comisión real por servicio y el costo de adquisición de clientes, Syderal completará el business case con escenarios de recuperación y periodo de retorno de la inversión.'
  ],
  stats:[{label:'Solicitudes con precio de la IA',value:'22 de 22'},{label:'Técnicos disponibles por solicitud',value:'≥ 2'}],
  charts:[{type:'bar',title:'Técnicos disponibles por provincia',labels:['San José','Alajuela','Cartago','Heredia','Puntarenas','Guanacaste','Limón'],values:[27,11,10,6,4,3,1]}]}
];
