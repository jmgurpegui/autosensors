import type { Sensor } from '../types';

export const REFERENCE_VIDEO_URL = 'https://youtu.be/L307zJuKOnQ';
export const REFERENCE_VIDEO_TITLE = 'Every Sensor Used in Car — The Engineers Post';

export function getSensorVideoUrl(timestampSec: number): string {
  return `${REFERENCE_VIDEO_URL}?t=${Math.max(0, Math.floor(timestampSec))}`;
}

export function formatVideoTimestamp(timestampSec: number): string {
  const safe = Math.max(0, Math.floor(timestampSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const WORKSHOP_POSTERS = [
  {
    id: 'funcionamiento',
    title: 'Clasificación según principio físico de funcionamiento',
    subtitle: 'Temperatura, presión, electromagnéticos, capacitivos, posición, oxígeno, ultrasonidos, ópticos y RF',
    src: '/assets/aistudio/sensores_en_autmoci_n_seg_n_funcionamiento_4139e256.jpg',
  },
  {
    id: 'senales',
    title: 'Comparativa de señales eléctricas y comprobación',
    subtitle: 'Tensión analógica, alterna y digital: polímetro vs. osciloscopio',
    src: '/assets/aistudio/comparativa_tipos_de_se_ales_en_los_sensores_del_automovil_ecc236bf.png',
  },
  {
    id: 'multimetro',
    title: 'Medición de sensores clave con multímetro digital',
    subtitle: 'Valores típicos de referencia para TPS, MAP, ECT, IAT y CKP/CPS',
    src: '/assets/aistudio/sensores_12632967.jpeg',
  },
  {
    id: 'guia-tecnica',
    title: 'Guía técnica de señales automotrices en osciloscopio',
    subtitle: 'Formas de onda características para diagnóstico en taller',
    src: '/assets/aistudio/Gu_a_t_cnica_de_se_ales_automotrices_b70877d9.png',
  },
];

export const SENSORS: Sensor[] = [
  {
    id: 1,
    name: 'Sensor de Posición del Cigüeñal',
    acronym: 'CKP',
    category: 'Motor',
    subsystem: 'Sincronización y Encendido',
    signalKind: 'Alterna',
    principle: 'Reluctancia variable (inductivo pasivo) o Efecto Hall activo.',
    functionDesc:
      'Determina con precisión el ángulo de giro del cigüeñal y las RPM del motor para sincronizar la chispa de encendido y el inicio de la inyección de combustible.',
    location:
      'Frente a la polea del cigüeñal, en el piñón de distribución o en el cárter de embrague leyendo la corona fónica (típico 60-2 dientes).',
    protocol:
      'Corriente alterna senoidal (inductivo, amplitud de 1V a >50V según RPM) o digital onda cuadrada 0–5V/0–12V (Hall). Hueco de sincronización de 2 dientes faltantes para el PMS.',
    curveDesc:
      'Ejemplo inductivo con rueda 60−2. El intervalo alargado corresponde a los dos dientes ausentes. La amplitud depende del régimen y del entrehierro.',
    diagnosis:
      'El motor no arranca o se apaga repentinamente en caliente. Aceleración irregular, detonación y ralentí inestable.',
    dtcs: ['P0335', 'P0336', 'P0339'],
    workshopTip:
      'En inductivo (2 pines) mide resistencia entre 600 y 1200 Ω y verifica la amplitud AC con osciloscopio al girar el arranque.',
    imgSensor: '/src/assets/images/oem_ckp_sensor_1795790212866.jpg',
    imgDiagram: '/assets/aistudio/sensor_01_ckp_b95327d7.png',
    imgCurve: '/assets/curvas/ckp.svg',
    videoTimestampSec: 72,
  },
  {
    id: 2,
    name: 'Sensor de Fase del Árbol de Levas',
    acronym: 'CMP',
    category: 'Motor',
    subsystem: 'Sincronización y Fase',
    signalKind: 'Digital / Bus',
    principle: 'Efecto Hall activo o Magnetorresistivo diferencial.',
    functionDesc:
      'Identifica qué cilindro se encuentra en carrera de compresión frente a escape, permitiendo la inyección secuencial y la distribución variable (VVT / VANOS).',
    location:
      'En la culata o tapa de balancines, enfrentado a una ventana fonomecánica solidaria al árbol de levas de admisión o escape.',
    protocol:
      'Señal digital de onda cuadrada de 0–5V (colector abierto con pull-up en la ECU). Frecuencia igual a la mitad de las RPM del cigüeñal.',
    curveDesc:
      'Pulsos cuadrados asimétricos altos (5V) y bajos (0V) sincronizados en el tiempo con la señal CKP (correlación CKP-CMP). Escala: 2V/div, 10ms/div.',
    diagnosis:
      'Arranque prolongado (inyección semisecuencial), pérdida de potencia, ralentí tosco y fallo en distribución variable.',
    dtcs: ['P0340', 'P0341', 'P0342'],
    workshopTip:
      'Comprueba siempre alimentación de 5V o 12V, masa estable y compara la correlación de fase con el CKP usando doble canal en el osciloscopio.',
    imgSensor: '/src/assets/images/oem_cmp_sensor_1795790213833.jpg',
    imgDiagram: '/assets/aistudio/sensor_02_cmp_b0283950.png',
    imgCurve: '/assets/aistudio/curva_02_cmp_2ece4ed1.png',
    videoTimestampSec: 154,
  },
  {
    id: 3,
    name: 'Sensor de Posición de Mariposa y Pedal',
    acronym: 'TPS / APP',
    category: 'Motor',
    subsystem: 'Carga y Aceleración',
    signalKind: 'Analógica',
    principle: 'Doble potenciómetro resistivo cerámico o doble sensor Hall angular redundante.',
    functionDesc:
      'Mide el ángulo de apertura de la mariposa y la demanda sobre el pedal para calcular la carga del motor, dosificar combustible y gestionar el ESP.',
    location:
      'Solidario al eje del cuerpo de mariposa motorizado y en el conjunto del pedalier del acelerador.',
    protocol:
      'Ejemplo de pistas inversas en una mariposa (0,5–4,5 V y 4,5–0,5 V). En el pedal y otros diseños la correlación puede ser distinta.',
    curveDesc:
      'Ejemplo didáctico de mariposa con dos pistas inversas. Al abrir, sube la tensión de una y baja la de la otra.',
    diagnosis:
      'Respuesta errática o nula al acelerar, tirones bruscos, modo emergencia fijo a 1500 RPM (limp-home) y ralentí alterado.',
    dtcs: ['P0120', 'P0121', 'P0220', 'P2135'],
    workshopTip:
      'Identifica en la documentación del vehículo la correlación esperada. Con contacto dado y motor parado, comprueba que las pistas del pedal cambien de forma continua durante un barrido lento.',
    imgSensor: '/src/assets/images/oem_tps_sensor_1795790214615.jpg',
    imgDiagram: '/assets/aistudio/sensor_03_tps_bef38c79.png',
    imgCurve: '/assets/curvas/tps-app.svg',
    videoTimestampSec: 400,
  },
  {
    id: 4,
    name: 'Sensor de Masa de Aire',
    acronym: 'MAF / HFM',
    category: 'Motor',
    subsystem: 'Admisión y Flujo de Aire',
    signalKind: 'Analógica',
    principle: 'Termo-anemómetro de película caliente micromecanizada de platino (HFM).',
    functionDesc:
      'Cuantifica de forma directa la masa exacta de aire (kg/h o g/s) que entra al motor, compensando temperatura y altitud para calcular el caudal de combustible.',
    location:
      'En el manguito de admisión, inmediatamente después de la caja del filtro de aire y antes de la mariposa o turbocompresor.',
    protocol:
      'Tensión analógica continua no lineal (1,0V ralentí → 4,5V plena carga) o señal digital frecuencial FAS (1–15 kHz) / protocolo SENT.',
    curveDesc:
      'Curva exponencial creciente Ua [V] frente a masa de aire [kg/h]. En aceleración súbita debe superar 4,0V al instante. Escala: 1V/div, 200ms/div.',
    diagnosis:
      'Humo negro por mezcla rica, pérdida drástica de empuje del turbo, tirones a medio régimen y parada repentina.',
    dtcs: ['P0100', 'P0101', 'P0102', 'P0103'],
    workshopTip:
      'Verifica estanqueidad de manguitos tras el MAF antes de sustituirlo; una toma de aire parásita falsea la lectura sin estar dañado el sensor.',
    imgSensor: '/assets/aistudio/sensor_04_maf_e9293767.png',
    imgCurve: '/assets/aistudio/curva_04_maf_c06b6f55.png',
    videoTimestampSec: 256,
  },
  {
    id: 5,
    name: 'Caudalímetro por Paleta Volumétrica',
    acronym: 'AFM',
    category: 'Motor',
    subsystem: 'Admisión Clásica',
    signalKind: 'Analógica',
    principle: 'Aleta deflectora mecánica con resorte de retorno unida a potenciómetro cerámico.',
    functionDesc:
      'Estima el volumen de aire aspirado en motores con inyección electrónica clásica (Bosch L-Jetronic y Motronic M1).',
    location: 'Fijado a la carcasa del filtro de aire en el conducto de aspiración principal.',
    protocol: 'Tensión analógica continua proporcional a la deflexión de la paleta (de 0,2V a 4,8V).',
    curveDesc:
      'Rampa continua creciente sin escalones ni caídas a masa provocadas por desgaste en las pistas de grafito. Escala: 1V/div, 1s/div.',
    diagnosis:
      'Vacíos de potencia a regímenes concretos, ralentí inestable, consumo excesivo y fallos de combustión por mezcla incorrecta.',
    dtcs: ['P0101', 'P0102'],
    workshopTip:
      'Acciona la compuerta manualmente con contacto dado observando el osciloscopio: cualquier caída brusca a 0V delata pista desgastada.',
    imgSensor: '/src/assets/images/sensor_05_afm_oem_1795870930783.jpg',
    imgCurve: '/assets/aistudio/curva_05_afm_a63bb8d0.png',
  },
  {
    id: 6,
    name: 'Presión Absoluta del Colector',
    acronym: 'MAP',
    category: 'Motor',
    subsystem: 'Presión y Carga',
    signalKind: 'Analógica',
    principle: 'Celda piezorresistiva de silicio en puente de Wheatstone con cámara de vacío sellada.',
    functionDesc:
      'Mide la presión absoluta o depresión en el colector para calcular la carga (Speed-Density) y vigilar la presión de sobrealimentación (boost).',
    location: 'Atornillado directamente en el plenum del colector de admisión o unido por tubo de vacío.',
    protocol:
      'Tensión analógica lineal ratiométrica: ~0,4V en máxima retención (20 kPa), ~2,2V a presión atmosférica (100 kPa) y hasta 4,65V en plena sobrealimentación.',
    curveDesc:
      'Recta con pendiente positiva constante U_out [V] vs Presión absoluta [kPa]. Escala: 1V/div, 500ms/div.',
    diagnosis:
      'Falta acusada de empuje del turbo, mezcla rica o pobre, ralentí inestable y consumo muy elevado.',
    dtcs: ['P0105', 'P0106', 'P0107', 'P0108'],
    workshopTip:
      'Con motor parado y contacto dado debe marcar presión barométrica local (~100 kPa). Prueba con bomba de vacío manual y polímetro en V DC.',
    imgSensor: '/assets/aistudio/sensor_06_map_93a905e3.png',
    imgCurve: '/assets/aistudio/curva_06_map_6d7d07a7.png',
    videoTimestampSec: 334,
  },
  {
    id: 7,
    name: 'Sensor y Presostato de Aceite',
    acronym: 'OPS',
    category: 'Motor',
    subsystem: 'Lubricación y Protección',
    signalKind: 'Digital / Bus',
    principle: 'Transductor piezorresistivo cerámico (lineal) o contacto con resorte (manocontacto).',
    functionDesc:
      'Supervisa la presión del circuito de lubricación para proteger cojinetes de cigüeñal, árbol de levas y turbo frente a fricción en seco.',
    location: 'Roscado en la galería principal del bloque motor, junto al soporte del filtro o enfriador.',
    protocol:
      'Contacto normalmente cerrado que abre a masa al superar 0,3–0,5 bar, o señal analógica lineal de 0,5V a 4,5V para 0–10 bar.',
    curveDesc:
      'La gráfica muestra un ejemplo de transductor analógico. Un presostato cambia de estado al alcanzar su umbral de presión.',
    diagnosis:
      'Testigo rojo de presión de aceite encendido permanente, modo de protección o corte preventivo del motor.',
    dtcs: ['P0520', 'P0521', 'P0522', 'P0523'],
    workshopTip:
      'Ante testigo rojo encendido, verifica siempre la presión real con manómetro mecánico antes de culpar al sensor.',
    imgSensor: '/src/assets/images/oem_ops_sensor_1795790220764.jpg',
    imgCurve: '/assets/curvas/presion-aceite.svg',
    videoTimestampSec: 626,
  },
  {
    id: 8,
    name: 'Sensor de Presión de Combustible en Rampa',
    acronym: 'FPS / Rail',
    category: 'Motor',
    subsystem: 'Inyección de Alta Presión',
    signalKind: 'Analógica',
    principle: 'Membrana de acero inoxidable con galgas piezorresistivas de silicio soldadas.',
    functionDesc:
      'Informa a la ECU de la presión real en rampa (hasta 2500 bar en Common Rail diésel y 350 bar en GDI) para comandar válvulas reguladoras.',
    location: 'Roscado rígidamente en un extremo o centro de la rampa común (rail) distribuidora.',
    protocol:
      'Tensión analógica lineal de 0,5V (0 bar) a 4,5V (presión máxima). En ralentí diésel entrega aprox. 1,1V–1,3V (250–350 bar).',
    curveDesc:
      'Línea recta continua Tensión [V] vs Presión [bar] con respuesta ultrarrápida (<5 ms). Escala: 1V/div, 100ms/div.',
    diagnosis:
      'Motor no arranca por debajo de presión umbral (~180–250 bar), limitación severa de potencia y tirones.',
    dtcs: ['P0190', 'P0191', 'P0192', 'P0193'],
    workshopTip:
      'Seguridad crítica: nunca aflojes conexiones de alta presión con motor en marcha; comprueba tensión de 0,5V en reposo sin presión residual.',
    imgSensor: '/assets/aistudio/sensor_08_presion_combustible_ab90a819.png',
    imgCurve: '/assets/aistudio/curva_08_presion_combustible_f137ebc5.png',
    videoTimestampSec: 722,
  },
  {
    id: 9,
    name: 'Sensor de Temperatura del Aire de Admisión',
    acronym: 'IAT',
    category: 'Motor',
    subsystem: 'Admisión y Densidad',
    signalKind: 'Analógica',
    principle: 'Termistor semiconductor con Coeficiente de Temperatura Negativo (NTC).',
    functionDesc:
      'Mide la temperatura del aire entrante para corregir su densidad en oxígeno y evitar picado de bielas ajustando el avance de encendido.',
    location: 'Integrado en el cuerpo del MAF o roscado en el conducto de admisión previo a la mariposa.',
    protocol:
      'Tensión analógica decreciente en divisor resistivo a 5,0V (a -20°C: ~4,5V; a 20°C: ~3,0V; a 80°C: ~0,8V).',
    curveDesc:
      'Curva hiperbólica decreciente Resistencia [kΩ] y Tensión [V] frente a Temperatura [°C]. Escala: 1V/div, 10 kΩ/div.',
    diagnosis:
      'Calados intermitentes, ralentí inestable en frío, aceleraciones breves involuntarias y aumento de consumo.',
    dtcs: ['P0110', 'P0111', 'P0112', 'P0113'],
    workshopTip:
      'En frío con el motor a temperatura ambiente, la lectura del IAT en la máquina de diagnosis debe coincidir casi exactamente con el ECT y el ambiente.',
    imgSensor: '/assets/aistudio/sensor_09_iat_bb6b5b8c.png',
    curveShared: true,
    imgCurve: '/assets/aistudio/curva_09_iat_02a59d7b.png',
    videoTimestampSec: 478,
  },
  {
    id: 10,
    name: 'Sensor de Temperatura del Refrigerante',
    acronym: 'ECT',
    category: 'Motor',
    subsystem: 'Gestión Térmica y Refrigeración',
    signalKind: 'Analógica',
    principle: 'Termistor cerámico NTC encapsulado en cuerpo estanco de latón conductor.',
    functionDesc:
      'Parámetro clave de inyección: gobierna el enriquecimiento en frío, activa los electroventiladores y gestiona el climatizador.',
    location: 'En la caja de termostato, en la culata o en el manguito superior de salida de refrigerante.',
    protocol:
      'Tensión analógica sobre divisor resistivo (0°C: ~5,8 kΩ / 4,0V; 20°C: ~2,5 kΩ / 3,0V; 90°C: ~250 Ω / 0,6V).',
    curveDesc:
      'Curva exponencial NTC decreciente Resistencia (kΩ) vs Temperatura (°C) de -40°C a +130°C.',
    diagnosis:
      'Fijo en frío: humo negro, mezcla rica y alto consumo. Fijo en caliente: no arranca en frío y ventiladores al 100%.',
    dtcs: ['P0115', 'P0116', 'P0117', 'P0118'],
    workshopTip:
      'Una lectura de -40°C en diagnosis suele indicar circuito abierto o conector sulfatado; +140°C apunta a cortocircuito a masa.',
    imgSensor: '/assets/sensores/ect.webp',
    photoSource: { label: 'Bosch Motorsport · NTC M12', url: 'https://www.bosch-motorsport.com/products/sensors/temperature/temperature-sensor-ntc-m12/' },
    curveShared: true,
    imgCurve: '/assets/aistudio/curva_10_ect_02a59d7b.png',
    videoTimestampSec: 551,
  },
  {
    id: 11,
    name: 'Sensor de Temperatura de Combustible',
    acronym: 'FTS',
    category: 'Motor',
    subsystem: 'Inyección y Densidad',
    signalKind: 'Analógica',
    principle: 'Termistor NTC de inmersión directa en el flujo de carburante.',
    functionDesc:
      'Controla la temperatura del carburante para compensar cambios de densidad y viscosidad y proteger la bomba de alta presión.',
    location: 'En la línea de retorno de combustible, en el filtro de gasóleo o en la bomba de alta presión.',
    protocol: 'Tensión analógica NTC de 0,5V a 4,5V sobre circuito divisor de tensión de 5V.',
    curveDesc: 'Curva NTC de resistencia y tensión decrecientes con el aumento térmico (-10°C a +90°C).',
    diagnosis: 'Emisiones elevadas en ITV y pérdida de rendimiento con carburante muy caliente.',
    dtcs: ['P0180', 'P0181', 'P0182', 'P0183'],
    workshopTip:
      'Mide resistencia en ohmios con el conector desconectado y contrástala con la tabla temperatura-resistencia del fabricante.',
    imgSensor: '/assets/aistudio/sensor_11_temperatura_combustible_543232ad.png',
    curveShared: true,
    imgCurve: '/assets/aistudio/curva_11_temperatura_combustible_02a59d7b.png',
  },
  {
    id: 12,
    name: 'Sensor de Temperatura y Nivel de Aceite',
    acronym: 'OTS / TOG',
    category: 'Motor',
    subsystem: 'Lubricación y Desgaste',
    signalKind: 'Digital / Bus',
    principle: 'Termistor NTC combinado con filamento térmico pulsado o transductor ultrasónico.',
    functionDesc:
      'Calcula la degradación térmica del aceite para mantenimientos LongLife y limita potencia si el lubricante supera 140°C.',
    location: 'Roscado en la zona más baja del cárter de aceite motor.',
    protocol: 'Señal digital PWM o bus serie monohilo bit-síncrono / protocolo SENT.',
    curveDesc:
      'Onda cuadrada PWM con ciclo de trabajo proporcional a la temperatura (20%–80%) y periodo proporcional al nivel. Escala: 5V/div, 20ms/div.',
    diagnosis:
      'Aviso amarillo de nivel de aceite erróneo y limitación preventiva por sobrecalentamiento ficticio.',
    dtcs: ['P0195', 'P0196', 'P0197', 'P0198'],
    workshopTip:
      'Usa el osciloscopio para verificar si varía el duty cycle PWM; un polímetro convencional solo mostrará una tensión media difícil de interpretar.',
    imgSensor: '/assets/aistudio/sensor_12_temperatura_aceite_9ba82666.png',
    curveShared: true,
    imgCurve: '/assets/aistudio/curva_12_temperatura_aceite_02a59d7b.png',
    videoTimestampSec: 688,
  },
  {
    id: 13,
    name: 'Sonda Lambda / Sensor de Oxígeno',
    acronym: 'O2 / Lambda',
    category: 'Motor',
    subsystem: 'Emisiones y Mezcla',
    signalKind: 'Analógica',
    principle:
      'Cerámica de dióxido de circonio ZrO2 (banda estrecha LSF) o celda con bomba de oxígeno (banda ancha LSU).',
    functionDesc:
      'Mide el oxígeno residual en el escape para regular la mezcla estequiométrica (λ = 1,0) y evaluar la eficiencia del catalizador.',
    location: 'En el escape antes del catalizador (regulación) y después de este (diagnosis).',
    protocol:
      'Banda estrecha: oscilación de 0,1V (pobre) a 0,9V (rica) a 1–2 Hz. Banda ancha: corriente de bombeo Ip lineal (-2 a +2 mA).',
    curveDesc:
      'Curva sigmoidea con salto abrupto en λ = 1,0 (LSF) o recta proporcional Ip vs Lambda (LSU). Barrido: 1V/div, 1s/div.',
    diagnosis:
      'Consumo elevado, tirones, fallo en prueba de gases ITV y degradación prematura del catalizador.',
    dtcs: ['P0130', 'P0133', 'P0134', 'P0420'],
    workshopTip:
      'Comprueba primero la resistencia calefactora (2–15 Ω) y espera a que alcance >300°C para ver la conmutación limpia de 0,1V a 0,9V.',
    imgSensor: '/assets/aistudio/sensor_13_oxigeno_lambda_2271b078.png',
    imgCurve: '/assets/aistudio/curva_13_oxigeno_lambda_86051916.png',
    videoTimestampSec: 801,
  },
  {
    id: 14,
    name: 'Sensor de Temperatura de Gases de Escape',
    acronym: 'EGT / EGTS',
    category: 'Motor',
    subsystem: 'Sobrealimentación y DPF',
    signalKind: 'Analógica',
    principle: 'Termorresistencia de platino PT200 (PTC) o termopar en vaina de Inconel (hasta 1000°C).',
    functionDesc:
      'Protege la turbina del turbo contra sobretemperatura y controla el calor en el filtro de partículas (DPF) durante la regeneración (>600°C).',
    location: 'En el colector de escape antes del turbo y antes/después del filtro DPF.',
    protocol:
      'Resistencia PTC lineal creciente (~200 Ω a 0°C hasta ~1000 Ω a 1000°C) medida por puente resistivo.',
    curveDesc:
      'Recta continua Resistencia [Ω] vs Temperatura de escape [°C]. Escala: 100 Ω/div, 100°C/div.',
    diagnosis:
      'Regeneraciones DPF abortadas con obstrucción del filtro, modo limp sin turbo y alto consumo.',
    dtcs: ['P0544', 'P0545', 'P0546', 'P2031', 'P2033'],
    workshopTip:
      'A diferencia del ECT (NTC), el PT200 es PTC: su resistencia AUMENTA al subir la temperatura. En frío todos los EGT deben marcar temperatura ambiente.',
    imgSensor: '/src/assets/images/sensor_14_egt_oem_1795870932816.jpg',
    imgCurve: '/assets/aistudio/curva_14_egt_1342d786.png',
  },
  {
    id: 15,
    name: 'Sensor de Óxidos de Nitrógeno',
    acronym: 'NOx Sensor',
    category: 'Motor',
    subsystem: 'Post-tratamiento Diésel SCR',
    signalKind: 'Digital / Bus',
    principle: 'Celda amperométrica cerámica multicapa ZrO2 con unidad electrónica inteligente integrada.',
    functionDesc:
      'Mide en tiempo real la concentración de NO y NO2 en ppm para dosificar con precisión la urea (AdBlue) en el catalizador SCR.',
    location: 'En la línea de escape, antes y después del catalizador de reducción selectiva SCR.',
    protocol: 'Bus digital CAN de alta velocidad (250/500 kbps, J1939 o CAN de motor).',
    curveDesc:
      'Corriente de celda I2 [µA] lineal frente a ppm de NOx y tramas CAN cíclicas cada 50 ms.',
    diagnosis:
      'Cuenta atrás de bloqueo de arranque por fallo anticontaminación SCR y limitación de potencia.',
    dtcs: ['P2200', 'P2201', 'P2202', 'P229F'],
    workshopTip:
      'Comprueba alimentación de 12V, masa y resistencia de terminación CAN (60 Ω) en el conector de la centralita integrada antes de reemplazar la sonda.',
    imgSensor: '/assets/aistudio/sensor_15_nox_ed312885.png',
    imgCurve: '/assets/aistudio/curva_15_nox_bfb804a3.png',
  },
  {
    id: 16,
    name: 'Sensor de Detonación / Picado',
    acronym: 'KS / Knock',
    category: 'Motor',
    subsystem: 'Combustión y Encendido',
    signalKind: 'Alterna',
    principle: 'Cristal piezoeléctrico de titanato de zirconio (PZT) con masa sísmica calibrada.',
    functionDesc:
      'Capta las vibraciones de alta frecuencia (5–8 kHz) de la combustión detonante para retrasar al instante el avance de encendido.',
    location: 'Atornillado rígidamente en el bloque motor entre cilindros (par estricto de ~20 Nm).',
    protocol: 'Tensión alterna AC pasiva autogenerada sin alimentación externa (picos de 0,1V a 3,0V).',
    curveDesc:
      'Línea plana en reposo que estalla en oscilaciones amortiguadas al golpear o picar. Escala: 500 mV/div, 1 ms/div.',
    diagnosis:
      'Pérdida de potencia por retraso preventivo permanente del encendido y aumento de consumo.',
    dtcs: ['P0325', 'P0326', 'P0327', 'P0328'],
    workshopTip:
      'Respeta el par de apriete exacto con dinamométrica y superficie limpia: un apriete incorrecto altera su frecuencia de resonancia.',
    imgSensor: '/assets/aistudio/sensor_16_knock_05232379.png',
    imgCurve: '/assets/aistudio/curva_16_knock_883bda23.png',
    videoTimestampSec: 910,
  },
  {
    id: 17,
    name: 'Cámara Frontal Multifunción ADAS',
    acronym: 'MFC / FSC',
    category: 'ADAS',
    subsystem: 'Visión Artificial ADAS',
    signalKind: 'Digital / Bus',
    principle: 'Sensor óptico CMOS HDR con procesador embebido de visión artificial.',
    functionDesc:
      'Reconoce líneas de carril (LKA/LDW), peatones y vehículos (AEB), señales de tráfico (TSR) y cambio automático de luces largas.',
    location: 'En la parte superior central del parabrisas, tras el retrovisor interior.',
    protocol: 'Enlace serie diferencial de alta velocidad (FPD-Link III / GMSL / Automotive Ethernet) y CAN-FD.',
    curveDesc:
      'Diagrama de ojo digital (Eye Diagram) de alta velocidad y tramas Ethernet PAM-3. Escala: 100 mV/div, 1 ns/div.',
    diagnosis:
      'Aviso "Asistentes ADAS no disponibles", desactivación de frenada autónoma y centrado de carril.',
    dtcs: ['C1000', 'U0140', 'B1100'],
    workshopTip:
      'Tras sustituir un parabrisas o reparar geometría de ejes es obligatorio ejecutar calibración estática (panel) o dinámica con equipo de diagnosis.',
    imgSensor: '/assets/sensores/camara-frontal-adas.webp',
    photoSource: { label: 'Bosch Mobility · cámara frontal MPC4', url: 'https://www.bosch-mobility.com/en/solutions/camera/multi-purpose-camera/' },
    imgCurve: '/assets/aistudio/curva_17_camara_frontal_adas_a0db04d6.png',
    videoTimestampSec: 1480,
  },
  {
    id: 18,
    name: 'Radar Frontal de Largo Alcance (77 GHz)',
    acronym: 'LRR / MRR',
    category: 'ADAS',
    subsystem: 'Radar Frontal ACC/AEB',
    signalKind: 'Digital / Bus',
    principle: 'Emisor/receptor de ondas milimétricas con modulación FMCW y antena planar.',
    functionDesc:
      'Mide distancia, ángulo y velocidad relativa por efecto Doppler (hasta 250 m) para control de crucero adaptativo (ACC) y frenada AEB.',
    location: 'En la calandra delantera, tras el emblema o en la rejilla inferior del paragolpes.',
    protocol: 'Bus CAN-FD o Automotive Ethernet con listas de objetos y trayectorias predictivas.',
    curveDesc:
      'Rampa de modulación en diente de sierra (Chirp FMCW 76–77 GHz) mostrando batido Doppler Δf.',
    diagnosis:
      'Desconexión de ACC/FCW o frenadas fantasma por desalineación angular tras pequeños golpes frontales.',
    dtcs: ['C1A00', 'U0415'],
    workshopTip:
      'Inspecciona el soporte y el ángulo de desalineación en valores reales; pequeñas desviaciones >1° bloquean el ACC.',
    imgSensor: '/assets/sensores/radar-frontal.webp',
    photoSource: { label: 'Bosch Mobility · Radar Premium', url: 'https://www.bosch-mobility.com/en/solutions/sensors/radar-sensor/' },
    imgCurve: '/assets/aistudio/curva_18_radar_frontal_77ghz_24bf08f9.png',
    videoTimestampSec: 1480,
  },
  {
    id: 19,
    name: 'Radares de Esquina y Ángulo Muerto',
    acronym: 'BSD / BLIS',
    category: 'ADAS',
    subsystem: 'ADAS Perimétrico',
    signalKind: 'Digital / Bus',
    principle: 'Transceptores radar planares FMCW de corto alcance (24 / 77 GHz).',
    functionDesc:
      'Vigilan los ángulos muertos laterales y el tráfico cruzado trasero (RCTA) para alertar en retrovisores o frenar en maniobras.',
    location: 'Ocultos en las esquinas interiores de los paragolpes trasero y delantero.',
    protocol: 'Bus CAN (500 kbps) o CAN-FD conectado a módulos de puerta y cuadro.',
    curveDesc: 'Patrón polar azimutal (0°–150°) y rampa de barrido FMCW de corto alcance.',
    diagnosis: 'Falsos avisos en retrovisores o inhabilitación del detector de ángulo muerto.',
    dtcs: ['B1200', 'C1B00'],
    workshopTip:
      'Nunca apliques masilla ni capas gruesas de pintura metálica sobre la zona del paragolpes frente al radar de esquina.',
    imgSensor: '/assets/aistudio/sensor_19_radar_angulo_muerto_916f535e.png',
    imgCurve: '/assets/aistudio/curva_19_radar_angulo_muerto_644e29ae.png',
    videoTimestampSec: 1480,
  },
  {
    id: 20,
    name: 'Sensores de Ultrasonidos de Aparcamiento',
    acronym: 'PDC / USS',
    category: 'ADAS',
    subsystem: 'Aparcamiento Asistido',
    signalKind: 'Alterna',
    principle: 'Transductor electroacústico piezoeléctrico resonante (40–50 kHz).',
    functionDesc:
      'Calcula distancias cortas (0,15 m a 2,5 m) mediante tiempo de vuelo del eco ultrasónico para asistentes de aparcamiento.',
    location: 'Encastrados en los paragolpes delantero y trasero (4 a 12 cápsulas).',
    protocol: 'Bus LIN monocable maestro-esclavo o tren de pulsos directos hacia centralita PDC.',
    curveDesc:
      'Ráfaga de emisión (burst), zona ciega de amortiguamiento y pulso de eco reflejado. Escala: 5V/div, 1ms/div.',
    diagnosis:
      'Pitido continuo sin obstáculo o desconexión total del asistente por cápsula golpeada o repintada en exceso.',
    dtcs: ['B1B00', 'B1B01'],
    workshopTip:
      'Prueba rápida de taller: con marcha atrás puesta y contacto dado, acerca suavemente la yema del dedo; el sensor sano vibra con un chasquido fino.',
    imgSensor: '/src/assets/images/sensor_20_pdc_oem_1795870933836.jpg',
    imgCurve: '/assets/aistudio/curva_20_ultrasonidos_parktronic_83d2b39f.png',
    videoTimestampSec: 1560,
  },
  {
    id: 21,
    name: 'Sensor Óptico LIDAR 3D',
    acronym: 'LIDAR',
    category: 'ADAS',
    subsystem: 'Conducción Autónoma Nivel 3+',
    signalKind: 'Digital / Bus',
    principle: 'Diodos láser pulsados ToF (905/1550 nm) con receptores SPAD/APD y barrido MEMS.',
    functionDesc:
      'Construye una nube de puntos 3D milimétrica del entorno en tiempo real para conducción automatizada avanzada.',
    location: 'Centro de la calandra frontal, techo del vehículo o integrado en faros principales.',
    protocol: 'Automotive Ethernet Gigabit (1000BASE-T1) para caudal masivo de puntos 3D.',
    curveDesc:
      'Pulso óptico ultracorto ToF en nanosegundos (emisión vs retorno con Δt = 2d/c). Escala: 10ns/div.',
    diagnosis: 'Desconexión de guiado automatizado por suciedad en ventana óptica o fallo de comunicación.',
    dtcs: ['U3000', 'C2000'],
    workshopTip:
      'Verifica limpieza del cristal protector y sistema lava-sensor antes de diagnosticar fallos ópticos internos.',
    imgSensor: '/src/assets/images/sensor_21_lidar_oem_1795870935440.jpg',
    imgCurve: '/assets/aistudio/curva_21_lidar_3d_a906b563.png',
    videoTimestampSec: 1480,
  },
  {
    id: 22,
    name: 'Cámaras Perimétricas de Visión 360°',
    acronym: 'SVM / 360°',
    category: 'ADAS',
    subsystem: 'Maniobra y Visión Cenital',
    signalKind: 'Digital / Bus',
    principle: 'Microcámaras CMOS gran angular tipo ojo de pez (>190° FOV).',
    functionDesc:
      'Capturan las cuatro vistas perimetrales para componer la proyección cenital virtual durante el aparcamiento.',
    location: 'Bajo los retrovisores exteriores, parrilla delantera y portón trasero.',
    protocol: 'Enlace coaxial serializado de vídeo digital GMSL2 o FPD-Link III.',
    curveDesc:
      'Descorrección geométrica de lente convexa y tramas de sincronización de vídeo serie.',
    diagnosis:
      'Pantalla en negro, imagen cortada o desajuste de las costuras virtuales tras cambiar un espejo.',
    dtcs: ['B1000', 'U0264'],
    workshopTip:
      'Al sustituir un retrovisor exterior, recuerda realizar la calibración perimetral con tapetes de patrón sobre suelo nivelado.',
    imgSensor: '/src/assets/images/sensor_22_cam360_oem_1795870935148.jpg',
    imgCurve: '/assets/aistudio/curva_22_camaras_perimetricas_360_2d9538ab.png',
    videoTimestampSec: 1480,
  },
  {
    id: 23,
    name: 'Cámara de Monitorización del Conductor',
    acronym: 'DMS',
    category: 'ADAS',
    subsystem: 'Seguridad Activa en Cabina',
    signalKind: 'Digital / Bus',
    principle: 'Sensor óptico CMOS infrarrojo cercano (NIR) con proyectores LED IR de 850/940 nm.',
    functionDesc:
      'Analiza dirección de mirada, postura de cabeza y cierre de párpados (índice PERCLOS) para detectar fatiga o microsueños.',
    location: 'Sobre la columna de dirección o integrado en la visera del cuadro de instrumentos.',
    protocol: 'Enlace de vídeo interno y notificación de estados por CAN-FD.',
    curveDesc:
      'Seguimiento temporal del índice PERCLOS (%) con disparo de alerta al superar el 80% durante >2 s.',
    diagnosis:
      'Falsos avisos de fatiga continuos o bloqueo de asistentes de conducción manos libres.',
    dtcs: ['B1600', 'U0100'],
    workshopTip:
      'Puedes comprobar si los LED IR emiten observando el emisor a través de la cámara de un teléfono móvil en entorno oscuro.',
    imgSensor: '/assets/aistudio/sensor_23_camara_dms_fatiga_98fb0cfb.png',
    imgCurve: '/assets/aistudio/curva_23_camara_dms_fatiga_0c9dba8b.png',
  },
  {
    id: 24,
    name: 'Sensor Combinado de Lluvia y Luminosidad',
    acronym: 'RLS',
    category: 'ADAS',
    subsystem: 'Confort y Visibilidad',
    signalKind: 'Digital / Bus',
    principle: 'Reflexión total interna infrarroja en el vidrio + fotodiodos de silicio para luz ambiental.',
    functionDesc:
      'Detecta gotas sobre el parabrisas para regular el limpiaparabrisas y enciende las luces de cruce automáticamente en túneles.',
    location: 'Adherido mediante gel óptico de silicona en el parabrisas tras el espejo interior.',
    protocol: 'Bus LIN (1 hilo, 19,2 kbps) hacia la centralita de carrocería (BCM / BSI).',
    curveDesc:
      'Tensión de reflexión interna que desciende en escalones ante cada gota + curva logarítmica en Lux.',
    diagnosis:
      'Barrido a máxima velocidad en seco, luces encendidas a pleno sol o burbujas en la lámina de gel.',
    dtcs: ['B1003', 'B1004'],
    workshopTip:
      'Revisa siempre que la almohadilla de gel óptico no tenga burbujas de aire ni polvo tras un cambio de luna.',
    imgSensor: '/src/assets/images/oem_rls_sensor_1795790287081.jpg',
    imgCurve: '/assets/aistudio/curva_24_sensor_lluvia_luz_13302b1a.png',
  },
  {
    id: 25,
    name: 'Sensor de Velocidad de Rueda (ABS / ESP)',
    acronym: 'WSS',
    category: 'Chasis',
    subsystem: 'Frenos, Tracción y Estabilidad',
    signalKind: 'Digital / Bus',
    principle: 'Activo magnetorresistivo (AMR / Hall) leyendo anillo multipolar magnético en el rodamiento.',
    functionDesc:
      'Mide la velocidad exacta de cada rueda desde 0 km/h y el sentido de giro para ABS, ESP, control de tracción y TPMS indirecto.',
    location: 'Atornillado en la mangueta a escasos milímetros del rodamiento multipolar.',
    protocol: 'Interfaz activa bifilar en corriente modulada: 7 mA (bajo) y 14 mA (alto).',
    curveDesc:
      'Onda cuadrada de corriente 7/14 mA cuya frecuencia crece proporcionalmente con los km/h. Escala: 5 mA/div, 5 ms/div.',
    diagnosis:
      'Testigos ABS y ESP encendidos, anulación de antibloqueo y pulsaciones falsas en el pedal de freno.',
    dtcs: ['C0031', 'C0034', 'C0035'],
    workshopTip:
      'Nunca midas resistencia con óhmetro en un sensor ABS activo (puede dañarse); comprueba corriente 7/14 mA con pinza amperimétrica o resistencia en serie.',
    imgSensor: '/assets/sensores/velocidad-rueda.webp',
    photoSource: { label: 'Bosch Mobility · sensor activo de rueda', url: 'https://www.bosch-mobility.com/en/solutions/sensors/wheel-speed-sensor/' },
    imgCurve: '/assets/aistudio/curva_25_velocidad_rueda_wss_40385c8b.png',
    videoTimestampSec: 1100,
  },
  {
    id: 26,
    name: 'Sensor de Ángulo de Dirección',
    acronym: 'SAS',
    category: 'Chasis',
    subsystem: 'Dirección Eléctrica y Chasis',
    signalKind: 'Digital / Bus',
    principle: 'Barrera optoelectrónica diferencial o doble sensor magnetorresistivo vernier.',
    functionDesc:
      'Informa al ESP, dirección asistida eléctrica (EPS) y centrado de carril del ángulo exacto del volante (±720°) y su velocidad angular.',
    location: 'En la columna de dirección tras el anillo de airbag o integrado en la cremallera EPS.',
    protocol: 'Bus CAN de chasis (500 kbps) o LIN emitiendo tramas cada 10 ms.',
    curveDesc:
      'Señales dobles en cuadratura seno y coseno desfasadas 90° que determinan ángulo absoluto y sentido.',
    diagnosis:
      'Desconexión del ESP, pérdida de asistencia variable y descalibración del punto cero tras alinear.',
    dtcs: ['C0051', 'C1230'],
    workshopTip:
      'Con ruedas rectas el valor en diagnosis debe marcar 0,0° (±1°); tras desconectar batería o alinear, realiza calibración de punto cero.',
    imgSensor: '/assets/sensores/angulo-direccion.webp',
    photoSource: { label: 'Bosch Motorsport · LWS', url: 'https://www.bosch-motorsport.com/products/sensors/steering-wheel-angle/steering-wheel-angle-sensor-lws/' },
    imgCurve: '/assets/aistudio/curva_26_angulo_direccion_sas_7569a914.png',
    videoTimestampSec: 1308,
  },
  {
    id: 27,
    name: 'Sensor de Guiñada y Aceleración Lateral',
    acronym: 'YAW / IMU',
    category: 'Chasis',
    subsystem: 'Dinámica Vehicular y ESP',
    signalKind: 'Digital / Bus',
    principle: 'Estructuras MEMS de silicio (efecto Coriolis para giro y masas capacitivas para fuerzas G).',
    functionDesc:
      'Detecta derrapes, subvirajes y sobrevirajes comparando la rotación real del coche con la deseada por el conductor.',
    location: 'En el centro de gravedad: atornillado al túnel central o dentro de la centralita ESP.',
    protocol: 'Bus CAN de alta velocidad o bus SPI interno hacia el procesador del módulo ESP.',
    curveDesc:
      'En diagnosis, la velocidad de guiñada en reposo debe estar próxima a 0 °/s. El ejemplo Bosch MM7.10 transmite la medida por CAN.',
    diagnosis:
      'Intervenciones parásitas del ESP en recta, testigo de estabilidad fijo e inhabilitación del sistema.',
    dtcs: ['C1095', 'C1096', 'C1234'],
    workshopTip:
      'Comprueba que el soporte esté firme sin holguras; si se desmonta o sustituye, ejecuta calibración sobre suelo completamente horizontal.',
    imgSensor: '/assets/sensores/guinada.webp',
    imgDiagram: '/assets/aistudio/sensor_27_aceleracion_gui_ada_esp_5730276e.png',
    photoSource: { label: 'Bosch Motorsport · MM7.10', url: 'https://www.bosch-motorsport.com/products/sensors/vehicle-dynamics/inertial-measurement-unit-mm7-10/' },
    imgCurve: '',
    videoTimestampSec: 1339,
  },
  {
    id: 28,
    name: 'Sensor de Presión de Refrigerante de A/A',
    acronym: 'ACP',
    category: 'Clima',
    subsystem: 'Climatización y Confort',
    signalKind: 'Analógica',
    principle: 'Transductor piezorresistivo de silicio sobre membrana inoxidable para R134a / R1234yf.',
    functionDesc:
      'Mide la alta presión del circuito frigorífico para modular el compresor, activar electroventiladores y cortar por baja o sobrepresión.',
    location: 'Roscado en la tubería de alta presión entre el condensador y la válvula de expansión.',
    protocol:
      'Tensión analógica lineal (0,5V a 0 bar; ~1,2V reposo; hasta 4,2V a 28 bar) o PWM a 50 Hz.',
    curveDesc: 'Ejemplo de salida analógica lineal frente a presión manométrica. Los valores dependen del sensor y el vehículo.',
    diagnosis:
      'Compresor de A/A no acopla, falta de frío y electroventiladores funcionando al 100% sin parar.',
    dtcs: ['B1030', 'B1031'],
    workshopTip:
      'Si el compresor no arranca, compara la presión leída por el sensor en diagnosis con el manómetro de alta de la estación de carga.',
    imgSensor: '/src/assets/images/oem_acp_sensor_1795790245905.jpg',
    imgCurve: '/assets/curvas/presion-refrigerante.svg',
  },
  {
    id: 29,
    name: 'Sensor Solar y Temperatura de Habitáculo',
    acronym: 'Solar / Cabin',
    category: 'Clima',
    subsystem: 'Climatización Automática',
    signalKind: 'Analógica',
    principle: 'Fotodiodo dual con filtro de radiación + termistor NTC con micro-turbina de aspiración.',
    functionDesc:
      'Mide la radiación solar directa para anticipar el calentamiento en cabina y ajustar caudal y temperatura de impulsión.',
    location: 'Cúpula oscura en el salpicadero junto al parabrisas y rejilla del panel del climatizador.',
    protocol: 'Señal analógica doble o bus LIN hacia el módulo de climatización.',
    curveDesc:
      'Corriente de fotodiodo lineal creciente con radiación (W/m²) junto a curva NTC interior.',
    diagnosis:
      'Regulación térmica errática en días soleados y caudales de aire incoherentes.',
    dtcs: ['B1050', 'B1051'],
    workshopTip:
      'En diagnosis, ilumina la cúpula del salpicadero con una linterna potente y verifica que el valor en W/m² reaccione de inmediato.',
    imgSensor: '/src/assets/images/sensor_29_solar_oem_1795870936826.jpg',
    imgCurve: '/assets/aistudio/curva_29_sensor_solar_habitaculo_ed138eb6.png',
  },
  {
    id: 30,
    name: 'Sensores Satélite de Impacto (Airbag)',
    acronym: 'SIS / Crash',
    category: 'Seguridad',
    subsystem: 'Seguridad Pasiva (Airbag)',
    signalKind: 'Digital / Bus',
    principle: 'Acelerómetros MEMS capacitivos (±50g a ±250g) o sensores de presión rápida en puertas.',
    functionDesc:
      'Discriminan en menos de 10 ms una colisión real para autorizar el disparo de airbags y pretensores pirotécnicos.',
    location: 'Traviesa frontal del radiador, base de pilares B o interior de puertas.',
    protocol: 'Bus digital bifilar en corriente bajo protocolo PSI5 o DSI.',
    curveDesc:
      'Paquetes digitales Manchester (11 mA / 26 mA) a 125 kHz y pulso de desaceleración en g vs ms.',
    diagnosis: 'Testigo SRS/Airbag encendido permanente y deshabilitación del sistema pirotécnico.',
    dtcs: ['B0001', 'B0002', 'B1001'],
    workshopTip:
      'Norma PRL obligatoria (RA5): desconecta la batería y espera el tiempo de descarga de condensadores antes de manipular conectores amarillos SRS.',
    imgSensor: '/assets/sensores/impacto.webp',
    photoSource: { label: 'Bosch Mobility · PAS', url: 'https://www.bosch-mobility.com/en/solutions/sensors/peripheral-acceleration-sensor/' },
    imgCurve: '/assets/aistudio/curva_30_crash_sensor_airbag_bee2d82a.png',
    videoTimestampSec: 1447,
  },
  {
    id: 31,
    name: 'Esterilla de Ocupación de Asiento',
    acronym: 'SBR / ODS',
    category: 'Seguridad',
    subsystem: 'Seguridad Pasiva',
    signalKind: 'Analógica',
    principle: 'Malla resistiva sensible a la fuerza (FSR) o sensor capacitivo dieléctrico.',
    functionDesc:
      'Determina si la plaza del acompañante está libre, con silla infantil o con adulto para habilitar airbag y aviso de cinturón.',
    location: 'Integrada bajo el tapizado de la banqueta del asiento del acompañante.',
    protocol: 'Resistencia analógica escalonada leída por divisor de tensión en centralita de airbag.',
    curveDesc:
      'Resistencia frente a peso: vacío (>80 kΩ), silla infantil (10–30 kΩ) y adulto (<5 kΩ).',
    diagnosis:
      'Alarma de cinturón sin ocupante, testigo de airbag encendido o desactivación errónea del airbag.',
    dtcs: ['B00A0', 'B00A1'],
    workshopTip:
      'Nunca te arrodilles sobre la banqueta del copiloto durante reparaciones interiores: fractura las pistas conductoras de la esterilla FSR.',
    imgSensor: '/assets/sensores/ocupacion-asiento.webp',
    photoSource: { label: 'IEE · esterilla SBR', url: 'https://iee-sensing.com/automotive/safety-and-comfort/seat-belt-reminder/' },
    imgCurve: '/assets/aistudio/curva_31_ocupacion_asiento_sbr_d26ccc8f.png',
  },
  {
    id: 32,
    name: 'Sensor Inteligente de Batería',
    acronym: 'IBS / BMS',
    category: 'Seguridad',
    subsystem: 'Gestión Energética y Start-Stop',
    signalKind: 'Digital / Bus',
    principle: 'Resistencia shunt de manganina de precisión con ASIC, sensor Hall y sonda térmica.',
    functionDesc:
      'Mide corriente (mA en reposo hasta 1200 A en arranque), tensión y temperatura para calcular SoC y SoH de la batería.',
    location: 'Integrado en la abrazadera del borne negativo de la batería de 12V.',
    protocol: 'Bus LIN monocable comunicado con la ECU de motor o pasarela Gateway.',
    curveDesc:
      'Registro temporal multicanal de tensión [V] y corriente shunt [A] durante arranque y carga inteligente.',
    diagnosis:
      'Start-Stop desactivado permanentemente y corte preventivo de consumidores de confort.',
    dtcs: ['P0562', 'U1000', 'B1310'],
    workshopTip:
      'Al cargar la batería con cargador externo o pinzas, conecta la pinza negativa a masa de carrocería y nunca directamente al borne negativo saltándote el IBS.',
    imgSensor: '/assets/aistudio/sensor_32_sensor_bateria_ibs_7fd99dfd.png',
    imgCurve: '/assets/aistudio/curva_32_sensor_bateria_ibs_6992dcea.png',
  },
  {
    id: 33,
    name: 'Sensor de Presión de Neumáticos (TPMS)',
    acronym: 'TPMS',
    category: 'Seguridad',
    subsystem: 'Dinámica y Rodadura',
    signalKind: 'Alterna',
    principle: 'Sensor piezorresistivo estanco con pila de litio, acelerómetro centrífugo y emisor RF.',
    functionDesc:
      'Mide presión y temperatura en el interior de cada neumático y envía tramas de radiofrecuencia para alertar de pinchazos.',
    location: 'Roscado al cuerpo de la válvula de inflado en el interior de las cuatro llantas.',
    protocol: 'Radiofrecuencia inalámbrica (433,92 MHz en Europa / 315 MHz EE.UU.) modulada en FSK/ASK.',
    curveDesc:
      'Ráfaga digital FSK con preámbulo, ID único de 32 bits, presión, temperatura y CRC. Escala: 2 ms/div.',
    diagnosis:
      'Testigo de presión encendido, falta de lectura de una rueda o batería agotada (vida útil 5–8 años).',
    dtcs: ['C0750', 'C0755', 'C0760'],
    workshopTip:
      'Usa una herramienta activadora LF (125 kHz) para leer estado de batería e ID de cada válvula sin desmontar el neumático.',
    imgSensor: '/assets/aistudio/sensor_33_tpms_cc970dbf.png',
    imgCurve: '/assets/aistudio/curva_33_tpms_presion_neumaticos_1c5cd036.png',
    videoTimestampSec: 1172,
  },
  {
    id: 34,
    name: 'Sensor de Velocidad del Vehículo',
    acronym: 'VSS',
    category: 'Chasis',
    subsystem: 'Transmisión y Velocímetro',
    signalKind: 'Digital / Bus',
    principle: 'Efecto Hall activo o captador inductivo acoplado al eje de salida de la caja de cambios.',
    functionDesc:
      'Mide la velocidad de giro del eje secundario de la transmisión para el velocímetro, el cambio automático, el control de crucero y el corte en retención.',
    location:
      'Insertado en la carcasa de la caja de cambios o grupo diferencial, sellado mediante junta tórica.',
    protocol:
      'Onda cuadrada digital 0–5V / 0–12V (Hall de 3 pines) o señal alterna senoidal proporcional a los km/h (inductivo de 2 pines).',
    curveDesc:
      'Tren de pulsos cuadrados cuya frecuencia crece linealmente al aumentar la velocidad del vehículo. Escala: 2V/div, 10ms/div.',
    diagnosis:
      'Velocímetro a cero o con saltos, cambios automáticos bruscos, fallo del control de crucero y ralentí inestable al detenerse.',
    dtcs: ['P0500', 'P0501', 'P0502', 'P0503'],
    workshopTip:
      'Con el vehículo elevado y seguro, gira una rueda motriz observando los pulsos limpios de 0 a 5V en el osciloscopio o la lectura de km/h en diagnosis.',
    imgSensor: '/src/assets/images/sensor_34_vss_oem_1795870938221.jpg',
    imgCurve: '',
    videoTimestampSec: 1018,
  },
  {
    id: 35,
    name: 'Sensor de Presión de Frenos (ESP / ABS)',
    acronym: 'BPS',
    category: 'Chasis',
    subsystem: 'Hidráulica de Frenos y Estabilidad',
    signalKind: 'Analógica',
    principle: 'Transductor piezorresistivo de silicio sobre membrana de acero inoxidable para alta presión hidráulica.',
    functionDesc:
      'Mide la presión real del líquido de frenos (0–200 bar) generada por el conductor para modular el ESP, el asistente de arranque en pendiente (HSA) y el frenado regenerativo.',
    location:
      'Roscado en el cilindro maestro de frenos o integrado directamente en el bloque hidráulico ABS/ESP.',
    protocol:
      'Tensión analógica lineal ratiométrica: ~0,5V sin pisar el pedal (0 bar) hasta ~4,5V en frenada de emergencia (>160 bar).',
    curveDesc:
      'Recta lineal creciente Tensión [V] frente a Presión hidráulica [bar]. Escala recomendada: 1V/div, 200ms/div.',
    diagnosis:
      'Testigo ESP encendido, fallo en asistente de salida en cuesta, luces de freno incoherentes o intervención anómala del control de estabilidad.',
    dtcs: ['C0131', 'C1288', 'C1289'],
    workshopTip:
      'Con el pedal suelto debe marcar 0 bar (±0,5 bar) en datos en vivo; si marca presión en reposo, ejecuta el ajuste básico del punto cero tras purgar el circuito.',
    imgSensor: '/src/assets/images/sensor_35_bps_oem_1795870939843.jpg',
    imgCurve: '',
    videoTimestampSec: 1251,
  },
  {
    id: 36,
    name: 'Sensor de Cinturón de Seguridad (Hebilla / Tensión)',
    acronym: 'SBT',
    category: 'Seguridad',
    subsystem: 'Seguridad Pasiva y Retención',
    signalKind: 'Digital / Bus',
    principle: 'Sensor de efecto Hall sin contacto o microinterruptor con resistencias de diagnóstico integradas en la hebilla.',
    functionDesc:
      'Informa a la centralita SRS si el cinturón está abrochado para adaptar la estrategia de disparo de airbags/pretensores, activar el aviso acústico y liberar el freno de mano eléctrico.',
    location:
      'Integrado en el interior de la hebilla de anclaje junto a la consola central de cada asiento.',
    protocol:
      'Dos niveles de corriente o resistencia codificada (ej. ~100 Ω abrochado / ~400 Ω desabrochado) para que la centralita detecte circuito abierto o cortocircuito.',
    curveDesc:
      'Escalón limpio de corriente/tensión entre los dos estados lógicos vigilados por resistencia de diagnóstico. Escala: 2V/div, 500ms/div.',
    diagnosis:
      'Aviso acústico de cinturón con la hebilla cerrada, testigo SRS encendido o freno de estacionamiento eléctrico que no se libera automáticamente.',
    dtcs: ['B0050', 'B0052', 'B1420'],
    workshopTip:
      'Inspecciona primero el mazo bajo la banqueta deslizante del asiento: el movimiento continuo suele fatigar los cables antes de fallar el captador Hall interno.',
    imgSensor: '/src/assets/images/sensor_36_sbt_oem_1795870939714.jpg',
    imgCurve: '',
    videoTimestampSec: 1587,
  },
  {
    id: 37,
    name: 'Sensor de Presión Diferencial del DPF',
    acronym: 'DPF / DPS',
    category: 'Motor',
    subsystem: 'Post-tratamiento Diésel y GPF',
    signalKind: 'Analógica',
    principle: 'Diafragma piezorresistivo de silicio expuesto a dos tomas de presión (entrada y salida del filtro).',
    functionDesc:
      'Mide la diferencia de presión ΔP entre la entrada y la salida del filtro de partículas para calcular la carga de hollín y ordenar regeneraciones.',
    location:
      'Fijado al mamparo del vano motor o chasis, conectado mediante dos tubos rígidos/silicona antes y después del DPF.',
    protocol:
      'Tensión analógica lineal de 0,5V (0 mbar motor parado) a 4,5V (~1000 mbar filtro saturado). Al ralentí con filtro limpio entrega ~0,55V–0,7V (5–20 mbar).',
    curveDesc:
      'Rampa lineal proporcional ΔP [mbar] vs Tensión [V] que asciende bruscamente al acelerar si el monolito está colmatado. Escala: 1V/div, 500ms/div.',
    diagnosis:
      'Testigo de filtro de partículas y motor encendidos, modo emergencia, regeneraciones continuas fallidas y aumento del nivel de aceite por gasóleo.',
    dtcs: ['P2452', 'P2453', 'P2454', 'P2455'],
    workshopTip:
      'Con contacto dado y motor parado debe leer 0 mbar exactos. Revisa siempre que los tubos flexibles no estén rajados ni obstruidos por carbonilla y realiza adaptación al sustituirlo.',
    imgSensor: '/src/assets/images/sensor_37_dpf_oem_1795870963328.jpg',
    imgCurve: '',
  },
  {
    id: 38,
    name: 'Sensor de Posición de Válvula EGR',
    acronym: 'EGR-P',
    category: 'Motor',
    subsystem: 'Recirculación de Gases de Escape',
    signalKind: 'Analógica',
    principle: 'Potenciómetro de película gruesa o sensor Hall lineal integrado en la tapa del actuador EGR.',
    functionDesc:
      'Verifica en lazo cerrado la apertura exacta de la válvula EGR para reducir óxidos de nitrógeno (NOx) sin ahogar la combustión.',
    location:
      'Integrado en la cabeza electrónica de la válvula EGR eléctrica, montada entre el colector de escape y el de admisión.',
    protocol:
      'Tensión analógica continua de 0,7V (válvula cerrada 0%) hasta 4,2V (apertura máxima 100%) alimentada a 5,0V de referencia.',
    curveDesc:
      'Rampa lineal limpia al comandar apertura/cierre desde el test de actuadores. Escala: 1V/div, 200ms/div.',
    diagnosis:
      'Ralentí muy inestable o motor que se cala si queda abierta, humo negro, falta de potencia en bajas y fallo de emisiones NOx.',
    dtcs: ['P0401', 'P0403', 'P0404', 'P0405', 'P0406'],
    workshopTip:
      'Compara "posición consigna" frente a "posición real" en la máquina de diagnosis: si hay retraso o atasco, limpia o sustituye la EGR por acumulación de hollín y ejecuta aprendizaje de topes.',
    imgSensor: '/src/assets/images/sensor_38_egrp_oem_1795870965403.jpg',
    imgCurve: '',
  },
  {
    id: 39,
    name: 'Sensor de Nivel de Combustible (Aforador)',
    acronym: 'FLS',
    category: 'Motor',
    subsystem: 'Alimentación y Cuadro de Instrumentos',
    signalKind: 'Analógica',
    principle: 'Tarjeta cerámica resistiva de capa gruesa con cursor deslizante accionado por brazo y flotador.',
    functionDesc:
      'Informa del volumen exacto de carburante en el depósito al cuadro de instrumentos, al ordenador de autonomía y a la ECU para diagnóstico EVAP.',
    location:
      'Acoplado al módulo de la bomba de baja presión sumergido en el interior del depósito de combustible.',
    protocol:
      'Resistencia variable analógica (típico 40 Ω lleno a 280 Ω vacío, o inverso según fabricante) leída mediante divisor de tensión.',
    curveDesc:
      'Variación resistiva progresiva sin interrupciones al desplazar manualmente la boya de vacío a lleno. Escala: 1V/div, 1s/div.',
    diagnosis:
      'Aguja de combustible bloqueada, oscilaciones bruscas al tomar curvas o reserva errónea que impide monitorizar fugas EVAP.',
    dtcs: ['P0460', 'P0461', 'P0462', 'P0463'],
    workshopTip:
      'Mide la resistencia en los pines del aforador moviendo el brazo lentamente: los saltos a circuito abierto (OL) delatan sulfatación o pistas desgastadas por azufre.',
    imgSensor: '/src/assets/images/sensor_39_fls_oem_1795870966629.jpg',
    imgCurve: '',
  },
  {
    id: 40,
    name: 'Sensor de Nivel y Calidad de Aceite',
    acronym: 'OLS',
    category: 'Motor',
    subsystem: 'Lubricación Inteligente',
    signalKind: 'Digital / Bus',
    principle: 'Transductor ultrasónico vertical sumergido combinado con sonda NTC y medición dieléctrica.',
    functionDesc:
      'Mide de forma electrónica el nivel de aceite en el cárter (sustituyendo la varilla clásica) y evalúa dilución por carburante o degradación del lubricante.',
    location:
      'Atornillado desde la parte inferior en la base del cárter motor con brida triangular y junta de silicona.',
    protocol:
      'Bus LIN monocable o señal PWM codificada enviando altura en milímetros, temperatura y estado de calidad.',
    curveDesc:
      'Ráfaga ultrasónica con eco reflejado en la superficie del aceite y tramas digitales PWM/LIN hacia la ECU.',
    diagnosis:
      'Mensaje "Revisar nivel de aceite" incorrecto, imposibilidad de leer el nivel electrónico en el cuadro o aviso prematuro de servicio.',
    dtcs: ['P250A', 'P250B', 'P250C', 'P250D'],
    workshopTip:
      'Verifica alimentación de 12V, masa y actividad LIN con osciloscopio; recuerda que el interruptor de capó abierto reinicia el cálculo electrónico de nivel en muchos vehículos.',
    imgSensor: '/src/assets/images/sensor_40_ols_oem_1795870967449.jpg',
    imgCurve: '',
  },
  {
    id: 41,
    name: 'Sensor / Interruptor de Pedal de Freno',
    acronym: 'BLS',
    category: 'Seguridad',
    subsystem: 'Frenado, Luces de Stop y Gestión Motor',
    signalKind: 'Digital / Bus',
    principle: 'Doble contacto redundante invertido (NA + NC) o sensor Hall sin contacto accionado por el pedalier.',
    functionDesc:
      'Enciende las luces de freno, desactiva el control de crucero, autoriza el arranque (cambio automático/Start-Stop) y corta inyección si se pisa freno y acelerador a la vez.',
    location:
      'Sujeto con cierre de bayoneta en el soporte superior del pedal de freno, bajo el salpicadero.',
    protocol:
      'Dos señales digitales complementarias de 0V/12V (Señal Stop + Señal Test de plausibilidad en contrafase) hacia ECU y BCM.',
    curveDesc:
      'Dos ondas cuadradas inversas que conmutan simultáneamente al rozar el pedal para garantizar redundancia. Escala: 5V/div, 500ms/div.',
    diagnosis:
      'Luces de freno fijas o apagadas, testigo de calentadores/ESP parpadeando, palanca automática bloqueada en P y control de crucero inoperativo.',
    dtcs: ['P0504', 'P0571', 'C1014'],
    workshopTip:
      'Comprueba en valores reales que ambos interruptores (F y F47) cambien exactamente al mismo tiempo; al montar uno nuevo de bayoneta, ajusta su vástago sin forzar el trinquete.',
    imgSensor: '/src/assets/images/sensor_41_bls_oem_1795870968342.jpg',
    imgCurve: '',
  },
  {
    id: 42,
    name: 'Sensor de Par de Dirección Asistida (EPS)',
    acronym: 'STS',
    category: 'Chasis',
    subsystem: 'Dirección Asistida Eléctrica',
    signalKind: 'Analógica',
    principle: 'Barra de torsión calibrada con anillo magnético multipolar y doble sensor Hall / magnetorresistivo diferencial.',
    functionDesc:
      'Mide la fuerza (par en Nm) y el sentido con que el conductor gira el volante para regular instantáneamente la corriente del motor eléctrico EPS.',
    location:
      'En la columna de dirección o en la entrada del piñón de la cremallera de dirección asistida eléctrica.',
    protocol:
      'Doble señal analógica simétrica centrada en 2,50V (Tramo A sube hacia 4,5V y Tramo B baja hacia 0,5V al girar; A + B = 5,0V) o protocolo SENT.',
    curveDesc:
      'Dos curvas cruzadas simétricas alrededor de 2,5V proporcionales al esfuerzo aplicado sobre el volante. Escala: 1V/div, 500ms/div.',
    diagnosis:
      'Dirección completamente dura (sin asistencia), tirones hacia un lado al soltar el volante y testigo rojo/amarillo de dirección encendido.',
    dtcs: ['C0545', 'C1511', 'C1514'],
    workshopTip:
      'En reposo sin tocar el volante debe marcar 0,0 Nm y ~2,50V en ambos canales; si presenta deriva constante, realiza calibración de punto cero de par con el equipo de diagnosis.',
    imgSensor: '/src/assets/images/sensor_42_sts_oem_1795870969289.jpg',
    imgCurve: '',
  },
  {
    id: 43,
    name: 'Sensor de Temperatura de Aire Exterior',
    acronym: 'AAT',
    category: 'Clima',
    subsystem: 'Climatización y Protección Antihielo',
    signalKind: 'Analógica',
    principle: 'Termistor cerámico NTC encapsulado en cuerpo estanco resistente a agua, sal y suciedad.',
    functionDesc:
      'Mide la temperatura ambiente exterior para el climatizador automático, aviso de hielo en calzada (<4°C), inhibición del compresor de A/A y estrategias de emisiones.',
    location:
      'Clipado tras la rejilla inferior del paragolpes delantero o bajo el espejo retrovisor exterior, alejado del calor del radiador.',
    protocol:
      'Tensión analógica decreciente en divisor de 5V (ej. ~2,5 kΩ a 20°C; ~6 kΩ a 0°C) leída por la BCM o el cuadro.',
    curveDesc:
      'Curva exponencial NTC decreciente Resistencia [kΩ] frente a Temperatura ambiente [°C] de -40°C a +60°C.',
    diagnosis:
      'Lectura fija de -40°C o +50°C en el cuadro, compresor de aire acondicionado bloqueado en verano y calefacción descompensada.',
    dtcs: ['P0070', 'P0071', 'P0072', 'P0073'],
    workshopTip:
      'Tras un pequeño golpe frontal revisa primero el conector y cableado tras la rejilla: la humedad sulfata los terminales y dispara una lectura falsa de -40°C que bloquea el A/A.',
    imgSensor: '/src/assets/images/sensor_43_aat_oem_1795870970374.jpg',
    imgCurve: '',
  },
  {
    id: 44,
    name: 'Sensor de Nivel y Calidad de AdBlue (SCR)',
    acronym: 'SCR / AdBlue',
    category: 'Motor',
    subsystem: 'Post-tratamiento Euro 6 SCR',
    signalKind: 'Digital / Bus',
    principle: 'Sonda ultrasónica sumergida que mide tiempo de vuelo para el nivel y velocidad del sonido para la concentración de urea (32,5%).',
    functionDesc:
      'Controla el nivel, la temperatura (calefactor anticongelación a -11°C) y la pureza química del líquido AdBlue para evitar daños al catalizador SCR.',
    location:
      'Sumergido verticalmente dentro del depósito de AdBlue, normalmente integrado en la brida superior o módulo de bombeo.',
    protocol:
      'Bus CAN de post-tratamiento (250/500 kbps) o bus SENT/LIN hacia la unidad de dosificación DCU/ECU.',
    curveDesc:
      'Tramas digitales cíclicas con porcentaje de concentración de urea (32,5% nominal), nivel en litros y temperatura.',
    diagnosis:
      'Aviso de "Calidad de AdBlue incorrecta", nivel congelado tras rellenar y cuenta atrás de kilómetros hasta impedir el arranque.',
    dtcs: ['P203B', 'P203E', 'P207F', 'P206A'],
    workshopTip:
      'Verifica siempre la concentración real del depósito con un refractómetro óptico (32,5% urea): si alguien echó agua o gasóleo, el sensor marcará fallo de calidad con razón.',
    imgSensor: '/src/assets/images/sensor_44_scr_oem_1795871048390.jpg',
    imgCurve: '',
  },
  {
    id: 45,
    name: 'Sensor de Altura de Carrocería (Suspensión / Faros)',
    acronym: 'RHS',
    category: 'Chasis',
    subsystem: 'Suspensión Neumática y Faros Adaptativos',
    signalKind: 'Analógica',
    principle: 'Sensor rotativo de efecto Hall sin contacto acoplado mediante bieleta articulada al brazo de suspensión.',
    functionDesc:
      'Mide la compresión de los ejes delantero y trasero para nivelar automáticamente los faros LED/Xenón (evitando deslumbrar) y regular la suspensión neumática o amortiguación adaptativa.',
    location:
      'Fijado al subchasis y unido mediante una bieleta con rótulas al trapecio inferior o eje trasero.',
    protocol:
      'Tensión analógica lineal (0,5V–4,5V) o señal PWM de 10% a 90% de ciclo de trabajo proporcional al ángulo del brazo.',
    curveDesc:
      'Recta continua de tensión o variación lineal del duty-cycle PWM al cargar el maletero o elevar la carrocería. Escala: 1V/div, 500ms/div.',
    diagnosis:
      'Faros apuntando muy bajos en modo seguridad, carrocería desnivelada en suspensión neumática y fallo de luces adaptativas (AFS).',
    dtcs: ['C1036', 'C1104', 'B1485'],
    workshopTip:
      'Comprueba visualmente en el elevador que la pequeña bieleta metálica o de plástico no esté rota o invertida tras reparar amortiguadores; al cambiar el sensor, calibra la altura en suelo plano.',
    imgSensor: '/src/assets/images/sensor_45_rhs_oem_1795870971985.jpg',
    imgCurve: '',
  },
  {
    id: 46,
    name: "Sensor de partículas del escape",
    acronym: "PM",
    category: "Motor",
    subsystem: "Tratamiento de gases",
    signalKind: "Digital / Bus",
    principle: "Las partículas de hollín forman caminos conductores entre dos electrodos.",
    functionDesc: "Supervisa la presencia de partículas aguas abajo del filtro para evaluar su funcionamiento.",
    location: "En el escape, después del filtro de partículas.",
    protocol: "La electrónica evalúa la señal durante un ciclo de acumulación y regeneración del elemento.",
    curveDesc: "La conductividad aumenta con el depósito de hollín y cae tras la limpieza térmica.",
    diagnosis: "Un fallo del circuito puede impedir la supervisión del filtro.",
    dtcs: ["P24AE"],
    workshopTip: "En diagnosis, distingue el estado de regeneración del sensor de la regeneración del propio filtro.",
    imgSensor: "/assets/sensores/particulate-matter-sensor.webp",
    photoSource: {"label": "Bosch Mobility · PM", "url": "https://www.bosch-mobility.com/en/solutions/sensors/particulate-matter-sensor/"},
    imgCurve: "",
  },
  {
    id: 47,
    name: "Sensor de posición del rotor de tracción",
    acronym: "RPS",
    category: "Motor",
    subsystem: "Tracción eléctrica e híbrida",
    signalKind: "Analógica",
    principle: "Un elemento magnetorresistivo detecta el campo giratorio de un imán unido al rotor.",
    functionDesc: "Permite al inversor conocer la posición angular para controlar el par del motor eléctrico.",
    location: "En el extremo del eje del rotor, frente al imán codificador.",
    protocol: "El ejemplo Bosch entrega dos señales analógicas diferenciales, seno y coseno.",
    curveDesc: "Durante una vuelta, los canales completan un ciclo con un desfase de 90 grados.",
    diagnosis: "Una posición incoherente puede limitar el par o impedir la habilitación de la tracción.",
    dtcs: ["P0A3F"],
    workshopTip: "En un banco didáctico, usa los dos canales para distinguir posiciones que producen el mismo valor en uno solo.",
    imgSensor: "/assets/sensores/rotor-position-sensor.webp",
    photoSource: {"label": "Bosch Mobility · RPS", "url": "https://www.bosch-mobility.com/en/solutions/sensors/rotor-position-sensor/"},
    imgCurve: "",
  },
];

export const SENSORS_BY_ID: Record<number, Sensor> = Object.fromEntries(
  SENSORS.map((sensor) => [sensor.id, sensor])
);
