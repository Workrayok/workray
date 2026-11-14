// Las opciones de las preguntas de jerarquía y de campo, en castellano, catalán e inglés: paráfrasis en lenguaje llano
// de los títulos oficiales de la CIUO-08 (gran grupo y subgrupo principal) y los campos amplios de la ISCED-F 2013 que
// ESCO asigna a sus conocimientos. Aparte de textos.ts por su tamaño; textos.ts las reexporta.

import { type PorIdioma, t } from './por-idioma.ts';

/** Gran grupo de la CIUO-08 (1 cifra). */
export const NIVEL1: Readonly<Record<string, PorIdioma>> = {
  '0': t('Ejército (fuerzas armadas)', 'Exèrcit (forces armades)', 'The military (armed forces)'),
  '1': t(
    'Dirijo una empresa, un departamento o un equipo grande',
    'Dirigeixo una empresa, un departament o un equip gran',
    'I run a company, a department or a large team',
  ),
  '2': t(
    'Un trabajo de carrera universitaria (salud, enseñanza, derecho, ingeniería…)',
    'Una feina de carrera universitària (salut, ensenyament, dret, enginyeria…)',
    'A job that needs a university degree (health, teaching, law, engineering…)',
  ),
  '3': t(
    'Técnico o técnica de un área: sanidad, informática, laboratorio, gestión…',
    'Tècnic o tècnica d’una àrea: sanitat, informàtica, laboratori, gestió…',
    'Technician in a field: health, IT, laboratory, management…',
  ),
  '4': t(
    'Trabajo en oficina con papeles, datos o trámites',
    'Treballo en una oficina amb papers, dades o tràmits',
    'Office work with paperwork, data or procedures',
  ),
  '5': t(
    'Atiendo a personas: venta, hostelería, cuidados o seguridad',
    'Atenc persones: venda, hostaleria, cures o seguretat',
    'I serve people: sales, hospitality, care or security',
  ),
  '6': t(
    'Trabajo en el campo, con animales o en la pesca',
    'Treballo al camp, amb animals o a la pesca',
    'I work on the land, with animals or in fishing',
  ),
  '7': t(
    'Un oficio manual: construcción, electricidad, mecánica, alimentación…',
    'Un ofici manual: construcció, electricitat, mecànica, alimentació…',
    'A manual trade: construction, electrical work, mechanics, food…',
  ),
  '8': t(
    'Manejo máquinas, monto piezas o conduzco vehículos',
    'Faig anar màquines, munto peces o condueixo vehicles',
    'I operate machines, assemble parts or drive vehicles',
  ),
  '9': t(
    'Limpieza, carga, reparto u otras tareas de apoyo',
    'Neteja, càrrega, repartiment o altres tasques de suport',
    'Cleaning, loading, delivery or other support tasks',
  ),
};

/** Subgrupo principal de la CIUO-08 (2 cifras). */
export const NIVEL2: Readonly<Record<string, PorIdioma>> = {
  '01': t('Oficial del ejército', 'Oficial de l’exèrcit', 'Military officer'),
  '02': t('Suboficial del ejército', 'Suboficial de l’exèrcit', 'Non-commissioned officer'),
  '03': t('Tropa o marinería', 'Tropa o marineria', 'Enlisted soldier or sailor'),
  '11': t('Alta dirección o cargo político', 'Alta direcció o càrrec polític', 'Senior management or political office'),
  '12': t(
    'Dirección de administración, finanzas, personal o ventas',
    'Direcció d’administració, finances, personal o vendes',
    'Managing administration, finance, staff or sales',
  ),
  '13': t(
    'Dirección de producción, obras, logística o informática',
    'Direcció de producció, obres, logística o informàtica',
    'Managing production, construction, logistics or IT',
  ),
  '14': t(
    'Gerencia de un hotel, restaurante, tienda u otro servicio',
    'Gerència d’un hotel, restaurant, botiga o un altre servei',
    'Running a hotel, restaurant, shop or other service',
  ),
  '21': t(
    'Ciencias o ingeniería, con carrera',
    'Ciències o enginyeria, amb carrera',
    'Science or engineering, with a degree',
  ),
  '22': t(
    'Medicina, enfermería u otra profesión sanitaria con carrera',
    'Medicina, infermeria o una altra professió sanitària amb carrera',
    'Medicine, nursing or another health profession with a degree',
  ),
  '23': t('Enseñanza: maestro o profesora', 'Ensenyament: mestre o professora', 'Teaching: schoolteacher or lecturer'),
  '24': t(
    'Gestión de empresas o de la administración: economía, personal, marketing',
    'Gestió d’empreses o de l’administració: economia, personal, màrqueting',
    'Business or public administration: economics, staff, marketing',
  ),
  '25': t(
    'Informática y telecomunicaciones, con carrera',
    'Informàtica i telecomunicacions, amb carrera',
    'IT and telecommunications, with a degree',
  ),
  '26': t(
    'Derecho, ciencias sociales, cultura o comunicación',
    'Dret, ciències socials, cultura o comunicació',
    'Law, social sciences, culture or communication',
  ),
  '31': t(
    'Técnico de ciencias o ingeniería: laboratorio, obra, industria',
    'Tècnic de ciències o enginyeria: laboratori, obra, indústria',
    'Science or engineering technician: laboratory, construction site, industry',
  ),
  '32': t(
    'Técnico sanitario o de apoyo a la salud',
    'Tècnic sanitari o de suport a la salut',
    'Health technician or health support',
  ),
  '33': t(
    'Técnico de finanzas, ventas o administración: gestoría, comercial, secretaría',
    'Tècnic de finances, vendes o administració: gestoria, comercial, secretaria',
    'Finance, sales or administration technician: agency, sales, secretarial work',
  ),
  '34': t(
    'Técnico de servicios jurídicos, sociales, deportivos o culturales',
    'Tècnic de serveis jurídics, socials, esportius o culturals',
    'Technician in legal, social, sports or cultural services',
  ),
  '35': t(
    'Técnico de informática o telecomunicaciones',
    'Tècnic d’informàtica o telecomunicacions',
    'IT or telecommunications technician',
  ),
  '41': t(
    'Oficina en general: administrativo, secretaría, grabar datos',
    'Oficina en general: administratiu, secretaria, enregistrar dades',
    'General office work: clerical, secretarial, data entry',
  ),
  '42': t(
    'Atención directa al público: caja, recepción, información, teléfono',
    'Atenció directa al públic: caixa, recepció, informació, telèfon',
    'Dealing with the public: checkout, reception, information, phone',
  ),
  '43': t(
    'Contabilidad, nóminas o control de almacén',
    'Comptabilitat, nòmines o control de magatzem',
    'Bookkeeping, payroll or stock control',
  ),
  '44': t(
    'Otras tareas de oficina: correo, archivo, personal',
    'Altres tasques d’oficina: correu, arxiu, personal',
    'Other office tasks: mail, filing, staff records',
  ),
  '51': t(
    'Servicios a personas: hostelería, cocina, peluquería, viajes',
    'Serveis a persones: hostaleria, cuina, perruqueria, viatges',
    'Personal services: hospitality, cooking, hairdressing, travel',
  ),
  '52': t('Venta: tienda, mercado o caja', 'Venda: botiga, mercat o caixa', 'Sales: shop, market or checkout'),
  '53': t(
    'Cuidado de personas: niños, mayores o enfermos',
    'Cura de persones: infants, gent gran o malalts',
    'Caring for people: children, older people or the sick',
  ),
  '54': t(
    'Seguridad y protección: policía, bomberos, vigilancia',
    'Seguretat i protecció: policia, bombers, vigilància',
    'Security and protection: police, firefighters, guarding',
  ),
  '61': t('Agricultura o ganadería', 'Agricultura o ramaderia', 'Farming or livestock'),
  '62': t('Trabajo forestal, pesca o caza', 'Treball forestal, pesca o caça', 'Forestry, fishing or hunting'),
  '63': t(
    'Agricultura o pesca para el propio consumo',
    'Agricultura o pesca per al consum propi',
    'Farming or fishing for your own use',
  ),
  '71': t(
    'Construcción: albañilería, fontanería, pintura…',
    'Construcció: paleta, lampisteria, pintura…',
    'Construction: bricklaying, plumbing, painting…',
  ),
  '72': t(
    'Metal y mecánica: soldadura, taller de vehículos…',
    'Metall i mecànica: soldadura, taller de vehicles…',
    'Metalwork and mechanics: welding, vehicle repair…',
  ),
  '73': t('Artesanía o artes gráficas', 'Artesania o arts gràfiques', 'Crafts or printing'),
  '74': t('Electricidad y electrónica', 'Electricitat i electrònica', 'Electrical and electronics work'),
  '75': t(
    'Alimentación, confección, madera u otros oficios',
    'Alimentació, confecció, fusta o altres oficis',
    'Food, garments, woodwork or other trades',
  ),
  '81': t(
    'Manejar máquinas o instalaciones de una fábrica',
    'Fer anar màquines o instal·lacions d’una fàbrica',
    'Operating machines or equipment in a factory',
  ),
  '82': t('Montaje de productos', 'Muntatge de productes', 'Assembling products'),
  '83': t(
    'Conducción de vehículos o maquinaria pesada',
    'Conducció de vehicles o maquinària pesant',
    'Driving vehicles or heavy machinery',
  ),
  '91': t(
    'Limpieza o ayuda en casas, oficinas u hoteles',
    'Neteja o ajuda en cases, oficines o hotels',
    'Cleaning or helping in homes, offices or hotels',
  ),
  '92': t(
    'Peón del campo, de la pesca o forestal',
    'Peó del camp, de la pesca o forestal',
    'Laborer in farming, fishing or forestry',
  ),
  '93': t(
    'Peón de obra, de fábrica o de transporte (carga, almacén)',
    'Peó d’obra, de fàbrica o de transport (càrrega, magatzem)',
    'Laborer in construction, manufacturing or transport (loading, warehouse)',
  ),
  '94': t('Ayuda en cocina o comida rápida', 'Ajuda a la cuina o menjar ràpid', 'Kitchen help or fast food'),
  '95': t(
    'Venta ambulante o servicios en la calle',
    'Venda ambulant o serveis al carrer',
    'Street vending or street services',
  ),
  '96': t(
    'Recogida de residuos u otras tareas de apoyo',
    'Recollida de residus o altres tasques de suport',
    'Waste collection or other support tasks',
  ),
};

/** Campos amplios de la ISCED-F 2013 (los de los conocimientos de ESCO). */
export const CAMPOS: Readonly<Record<string, PorIdioma>> = {
  '01': t('Educación', 'Educació', 'Education'),
  '02': t('Arte, idiomas o humanidades', 'Art, idiomes o humanitats', 'Arts, languages or humanities'),
  '03': t(
    'Ciencias sociales, comunicación o documentación',
    'Ciències socials, comunicació o documentació',
    'Social sciences, communication or information',
  ),
  '04': t('Empresa, administración o derecho', 'Empresa, administració o dret', 'Business, administration or law'),
  '05': t('Ciencias, matemáticas o laboratorio', 'Ciències, matemàtiques o laboratori', 'Science, math or laboratory'),
  '06': t('Informática', 'Informàtica', 'Computing'),
  '07': t(
    'Ingeniería, industria o construcción',
    'Enginyeria, indústria o construcció',
    'Engineering, manufacturing or construction',
  ),
  '08': t('Campo, animales o pesca', 'Camp, animals o pesca', 'Farming, animals or fishing'),
  '09': t('Salud o servicios sociales', 'Salut o serveis socials', 'Health or social services'),
  '10': t(
    'Servicios: hostelería, transporte, seguridad, cuidado personal',
    'Serveis: hostaleria, transport, seguretat, cura personal',
    'Services: hospitality, transport, security, personal care',
  ),
};
