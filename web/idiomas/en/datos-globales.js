// Texts for "Global data · Catalonia" and "Global data · European Union" in English: cover, color key, question
// index, "The essentials", chapters, figures, readings and technical notes. They are merged into the en.js
// dictionary. Figures do not live here: they arrive as values ({cifra}, {anio}) calculated from the data.
// What the three pages share (tabs, status, "The world" and the globe charts) stays in en/paginas.js.

/** @type {Record<string, string>} */
export const TEXTOS_DATOS_GLOBALES = {
  // ---------- "Catalonia" cover ----------
  'datos-globales.antetitulo': 'Global data · AI at work',
  'datos-globales.titulo-principal': 'Catalonia compared with Europe',
  'datos-globales.entradilla':
    'How many companies use artificial intelligence and how many people use generative AI, according to official statistics. Catalonia, compared with Spain, Germany, France and Italy, with the EU average as a reference.',
  'datos-globales.prudencia.titulo': 'These figures describe territories, not people.',
  'datos-globales.prudencia.texto':
    'They describe whole populations and say nothing about the reader’s own job. Using AI, or being exposed to it, does not mean losing your job.',
  'datos-globales.clave-colores.nombre': 'How the territories are shown in the charts',
  'datos-globales.clave-colores.cataluna': 'Catalonia',
  'datos-globales.clave-colores.ue': 'EU-27 average, as a reference',
  'datos-globales.clave-colores.resto': 'Spain, Germany, France and Italy',
  'datos-globales.clave-colores.nota':
    'They can be compared because they come from harmonized European surveys: the same questions, the same ages and the same year. But Spain includes Catalonia, and the EU average includes Spain: they serve as references, not rivals.',
  'datos-globales.indice.titulo': 'The questions in this report',
  'datos-globales.resumen.titulo': 'The essentials',
  'datos-globales.margen':
    'The Catalan sample is smaller than a country’s: differences of one or two points may not be real.',
  'datos-globales.margen.encuesta': 'This is a sample survey: differences of one or two points may not be real.',

  // ---------- Shared pieces ----------
  // "Previous" and "Next" in the pagination controls (scripts/pasos-de-pagina.js), including the Library ones.
  'comun.paginas.anterior': 'Previous',
  'comun.paginas.siguiente': 'Next',
  'comun.paginas.anterior.nombre': 'Previous page',
  'comun.paginas.siguiente.nombre': 'Next page',
  'datos-globales.pagina': 'Page {numero} of {total}',
  'datos-globales.paginas.nombre': 'Chapter pages',
  'datos-globales.volver': 'Back to the questions',
  'datos-globales.lectura.nombre': 'Reading the figures',
  'datos-globales.fuente': 'Source: {fuente}',
  'datos-globales.dos-frases': '{a} {b}',
  'datos-globales.punto-y-coma': '{a}; {b}',
  'datos-globales.paneles.misma-escala': 'Both panels use the same scale.',
  'datos-globales.media-ue': 'EU average: {cifra}',
  'datos-globales.nombre.ue': 'EU-27',
  'datos-globales.nombre.ue-media': 'EU-27 (average)',
  'datos-globales.nombre.espana': 'Spain (including Catalonia)',
  'datos-globales.nombre.con-cataluna': '(including Catalonia)',
  'datos-globales.alternativa.cifra': '{territorio}: {cifra}.',
  'datos-globales.alternativa.media': 'EU average: {cifra}.',
  'datos-globales.cabecera.corta': 'Diff.',
  'datos-globales.anual.titulo': 'Year by year, in every territory',
  'datos-globales.anual.territorio': 'Territory',
  'datos-globales.anual.sin-dato': 'No comparable data',
  'datos-globales.anual.nota': '—: no comparable data for that year; not shown.',
  'datos-globales.no-comparable.todos': '{anio}, in every territory with data',
  'datos-globales.no-comparable.algunos': '{anio}, in {territorios}',
  'datos-globales.no-comparable.nota': 'No comparable data: {lista}. Not shown.',
  'datos-globales.no-comparable.ficha':
    '{lista}. The source flags these figures as not comparable (a different definition or a break in the series): they are not shown and are left out of every calculation.',
  'datos-globales.no-comparable.ninguno': 'None: every figure from the source is comparable.',
  'datos-globales.sin-cifra.nota': '{territorios}: no figure published for {anio}.',
  'datos-globales.lectura.espana.mas': 'Higher than in Spain',
  'datos-globales.lectura.espana.parecido': 'Similar to Spain',
  'datos-globales.lectura.espana.menos': 'Lower than in Spain',
  'datos-globales.lectura.ue.mas': 'Above the EU average',
  'datos-globales.lectura.ue.parecido': 'Close to the EU average',
  'datos-globales.lectura.ue.menos': 'Below the EU average',
  'datos-globales.lectura.ue.titulo': 'The EU average',
  'datos-globales.lectura.desde.mas': 'Higher than in {desde}',
  'datos-globales.lectura.desde.parecido': 'Similar to {desde}',
  'datos-globales.lectura.desde.menos': 'Lower than in {desde}',
  'datos-globales.ranking.delante.titulo': '{territorios} ahead',
  'datos-globales.ranking.delante.uno':
    'It is the only one of the five territories ahead of Catalonia by one point or more: {cifra} out of every 100, compared with {propia}.',
  'datos-globales.ranking.delante.varios':
    'These are the territories ahead of Catalonia by one point or more. Catalonia: {propia} out of every 100.',
  'datos-globales.ranking.primera.titulo': 'The highest figure of the five',
  'datos-globales.ranking.primera':
    'Catalonia is ahead of the other territories by one point or more. Next comes {segundo}, with {cifra} out of every 100.',
  'datos-globales.ranking.empate.titulo': 'No clear first place',
  'datos-globales.ranking.empate':
    'No territory is one point or more ahead of all the others: with these samples, it is not possible to say which one leads.',

  // ---------- Technical note: method only ----------
  'datos-globales.ficha.resumen': 'Technical note: what it measures and where it comes from',
  'datos-globales.ficha.que-mide': 'What it measures',
  'datos-globales.ficha.unidad': 'Unit',
  'datos-globales.ficha.base': 'Same basis',
  'datos-globales.ficha.no-se-muestran': 'Data not shown',
  'datos-globales.ficha.margen': 'Margin of error',
  'datos-globales.ficha.calculos': 'Calculations',
  'datos-globales.ficha.calculos.texto':
    'Differences (in points) and ratios (in times) are calculated from the unrounded figures.',
  'datos-globales.ficha.fuente': 'Source',
  'datos-globales.ficha.tipo': 'Type',
  'datos-globales.ficha.no-sabe': '“Does not know how to use it”',
  'datos-globales.ficha.diferencia': 'Difference',
  'datos-globales.ficha.veces': 'Times',
  'datos-globales.ficha.grupos': 'Groups',
  'datos-globales.ficha.francia': 'France',
  'datos-globales.ficha.anio': 'Year',
  'datos-globales.ficha.comparacion': 'Why it is not compared',
  'datos-globales.ficha.preguntas': 'Questions',
  'datos-globales.ficha.encuesta': 'Survey',
  'datos-globales.ficha.cifras': 'Figures',
  'datos-globales.ficha.cataluna': 'Catalonia',

  // ---------- The essentials ----------
  'datos-globales.esencial.empresas.tema': 'Companies · {anio}',
  'datos-globales.esencial.empresas':
    'In other words, {cifra} out of every 100 Catalan companies with 10 or more people use some AI technology.',
  'datos-globales.esencial.empresas.comparacion': 'Out of every 100 companies, how many use it:',
  'datos-globales.esencial.personas.tema': 'People · {anio}',
  'datos-globales.esencial.personas':
    'In other words, {cifra} out of every 100 internet users in Catalonia used generative AI in the last three months.',
  'datos-globales.esencial.personas.comparacion': 'Out of every 100 internet users aged 16 to 74:',
  'datos-globales.esencial.trabajo.tema': 'For work · {anio}',
  'datos-globales.esencial.trabajo':
    'In other words, {cifra} out of every 100 internet users in Catalonia used generative AI for their work.',
  'datos-globales.esencial.trabajo.comparacion': 'Out of every 100 internet users aged 16 to 74:',
  'datos-globales.esencial.genero.tema': 'Women and men · {anio}',
  'datos-globales.esencial.genero':
    'apart in Catalonia: {hombres} out of every 100 men and {mujeres} out of every 100 women who use the internet use generative AI.',
  'datos-globales.esencial.genero.comparacion': 'The same gap, in points:',
  'datos-globales.esencial.genero.pie':
    'Points: the difference between the two figures out of every 100 ({hombres} − {mujeres} ≈ {puntos}).',
  'datos-globales.esencial.fuente.eurostat': 'Source: Eurostat',
  'datos-globales.esencial.fuente.idescat': 'Source: Idescat and Eurostat',

  // ---------- 01 · Companies ----------
  'datos-globales.empresas.tema': 'Companies · trend',
  'datos-globales.empresas.pregunta': 'How many companies use AI?',
  'datos-globales.empresas.titular.cuarto-doble':
    'Almost 1 in 4 Catalan companies already use AI: more than twice as many as in {desde}',
  'datos-globales.empresas.titular.cuarto': 'Almost 1 in 4 Catalan companies already use AI',
  'datos-globales.empresas.titular.cifra-doble':
    '{cifra} out of every 100 Catalan companies use AI: more than twice as many as in {desde}',
  'datos-globales.empresas.titular.cifra': '{cifra} out of every 100 Catalan companies use AI',
  'datos-globales.empresas.titular.neutro': 'Companies that use AI, in Catalonia and in Europe',
  'datos-globales.empresas.entradilla':
    'In {desde}, {inicio} out of every 100 Catalan companies with 10 or more people used AI; in {hasta}, {fin}.',
  'datos-globales.empresas.entradilla.un-anio':
    'In {hasta}, {fin} out of every 100 Catalan companies with 10 or more people use AI.',
  'datos-globales.empresas.entradilla.comparacion':
    'In Spain (including Catalonia), {espana} out of every 100; in the EU average, {ue}.',
  'datos-globales.empresas.figura': 'Out of every 100 companies, how many use at least one AI technology',
  'datos-globales.empresas.figura.sub':
    'Companies with 10 or more people (excluding agriculture, mining and finance), the same in every territory. {desde}–{hasta}.',
  'datos-globales.empresas.fuente': 'Eurostat (isoc_eb_ai; Catalonia: isoc_r_eb_ain2)',
  'datos-globales.empresas.anual.leyenda': 'Companies that use AI, out of every 100, by year and territory',
  'datos-globales.empresas.anual.sub':
    'Out of every 100 companies with 10 or more people, how many use AI. The bar in each cell runs from 0 to {maximo}.',
  'datos-globales.empresas.lectura.doble-dos': 'More than doubled in two years',
  'datos-globales.empresas.lectura.doble': 'More than doubled since {desde}',
  'datos-globales.empresas.lectura.evolucion':
    'In {desde}, {inicio} out of every 100 Catalan companies used AI; in {hasta}, {fin}.',
  'datos-globales.empresas.lectura.territorios':
    'In {anio}: Catalonia, {cataluna} out of every 100 companies; Spain (including Catalonia), {espana}; EU average, {ue}.',
  'datos-globales.empresas.ficha.que-mide':
    'Companies with 10 or more people that use at least one of eight AI technologies: text analysis, speech recognition, language or code generation, image recognition, machine learning, task automation, autonomous robots, and image, video or audio generation.',
  'datos-globales.empresas.ficha.desde':
    'The figures start in {desde}: before that, the survey asked about fewer technologies and the results are not comparable.',
  'datos-globales.empresas.ficha.unidad':
    'Percentage of companies: out of every 100 companies with 10 or more people, how many.',
  'datos-globales.empresas.ficha.base':
    'The same European survey, the same definition, the same type of company (industry and services, excluding agriculture, mining and finance) and the same year in every territory. Spain includes Catalonia, and the EU average includes Spain.',
  'datos-globales.empresas.ficha.veces':
    'For example, {fin} ÷ {inicio} = {veces}: in {hasta}, the figure for Catalonia is {veces} times the figure for {desde}.',
  'datos-globales.empresas.ficha.fuente':
    'Eurostat, European survey on ICT usage in enterprises: isoc_eb_ai (countries and EU-27) and isoc_r_eb_ain2 (Catalonia, region ES51); indicator E_AI_TANY, unit PC_ENT.',

  // ---------- 02 · People ----------
  'datos-globales.personas.tema': 'People · comparison',
  'datos-globales.personas.pregunta': 'How many people use generative AI?',
  'datos-globales.personas.titular.mitad': 'Almost half of internet users in Catalonia already use generative AI',
  'datos-globales.personas.titular.cifra': '{cifra} out of every 100 internet users in Catalonia use generative AI',
  'datos-globales.personas.titular.neutro': 'Generative AI among internet users, in Catalonia and in Europe',
  'datos-globales.personas.entradilla':
    'In {anio}, {cifra} out of every 100 internet users aged 16 to 74 in Catalonia used it, and {trabajo} out of every 100 used it for their work.',
  'datos-globales.personas.entradilla.primera':
    'Both are the highest figures of the five territories, by one point or more.',
  'datos-globales.personas.figura':
    'Out of every 100 internet users, how many used generative AI in the last three months',
  'datos-globales.personas.figura.sub': 'Internet users aged 16 to 74, the same in every territory. {anio}.',
  'datos-globales.personas.panel.cualquier': 'For any purpose',
  'datos-globales.personas.panel.trabajo': 'For their work',
  'datos-globales.personas.fuente':
    'Idescat, based on the INE TIC-H survey (Catalonia, ticll25); Eurostat, isoc_ai_iaiu (countries and EU-27)',
  'datos-globales.personas.nota':
    'Generative AI: assistants that write texts, answer questions or create images from what you ask them.',
  'datos-globales.personas.lectura.espana':
    '{cataluna} out of every 100 internet users in Catalonia use it, and {espana} out of every 100 in Spain (including Catalonia).',
  'datos-globales.personas.lectura.ue':
    'In the EU average, {ue} out of every 100 use it. For work: {cataluna} in Catalonia and {ueTrabajo} in the EU.',
  'datos-globales.personas.lectura.no-sabe.titulo': 'Why they do not use it',
  'datos-globales.personas.lectura.no-sabe':
    'Out of every 100 internet users in Catalonia who do not use generative AI, {cifra} say they do not know how. Only Catalonia has this figure, so it is not compared.',
  'datos-globales.personas.ficha.que-mide':
    'People aged 16 to 74 who used a generative AI tool in the three months before the survey, for any purpose and for their work.',
  'datos-globales.personas.ficha.unidad':
    'Percentage of people: out of every 100 people aged 16 to 74 who used the internet in the previous three months, how many.',
  'datos-globales.personas.ficha.base':
    'The same harmonized European survey (in Catalonia, the INE survey, which is part of it), the same ages, the same basis and the same year in every territory. The figures count internet users because that is how Idescat publishes the figure for Catalonia. On the “European Union” page the basis is the whole population aged 16 to 74, which is why the figures there are somewhat lower.',
  'datos-globales.personas.ficha.no-sabe':
    'Among people who used the internet but not generative AI, those who give not knowing how to use it as the reason. Only Idescat publishes it, for Catalonia, so it is not compared.',
  'datos-globales.personas.ficha.fuente':
    'Catalonia: Idescat, based on the INE TIC-H survey (tables 3.4.1 and 3.4.2 of ticll25). Others: Eurostat, isoc_ai_iaiu (indicators I_IUAI and I_IUAIWP, unit PC_IND_IU3). It is the same European survey.',

  // ---------- 03 · Women and men ----------
  'datos-globales.genero.tema': 'Women and men',
  'datos-globales.genero.pregunta': 'Are there differences between women and men?',
  'datos-globales.genero.titular.hombres':
    'Yes: in Catalonia, {hombres} out of every 100 men use it, and {mujeres} out of every 100 women',
  'datos-globales.genero.titular.mujeres':
    'Yes: in Catalonia, {mujeres} out of every 100 women use it, and {hombres} out of every 100 men',
  'datos-globales.genero.titular.parecido':
    'In Catalonia, women and men use it to a similar extent: {mujeres} and {hombres} out of every 100',
  'datos-globales.genero.titular.neutro': 'Women, men and generative AI',
  'datos-globales.genero.entradilla.todos':
    'Men use generative AI more than women in every territory compared and in the EU average.',
  'datos-globales.genero.entradilla':
    'The gap between women and men does not run in the same direction in every territory.',
  'datos-globales.genero.entradilla.trabajo': 'For work, the gap in Catalonia is smaller.',
  'datos-globales.genero.figura':
    'Out of every 100 women and every 100 men who use the internet, how many used generative AI',
  'datos-globales.genero.figura.sub':
    'Internet users aged 16 to 74, in the last three months. {anio}. On the right, the gap in points: the figure for men minus the figure for women.',
  'datos-globales.genero.interruptor': 'Which use the chart shows',
  'datos-globales.genero.nota':
    'Circle: women. Square: men. The line between them is the gap. Both uses share the same scale.',
  'datos-globales.genero.alternativa': '{territorio}: women, {a}; men, {b}; gap, {puntos} points.',
  'datos-globales.genero.lectura.cataluna.titulo': 'A gap of {puntos} points in Catalonia',
  'datos-globales.genero.lectura.cataluna':
    '{hombres} out of every 100 men and {mujeres} out of every 100 women who use the internet use it.',
  'datos-globales.genero.lectura.mayor': 'It is the largest gap of the five territories, by one point or more.',
  'datos-globales.genero.lectura.trabajo.menor': 'For work, the gap is smaller',
  'datos-globales.genero.lectura.trabajo.titulo': 'For work',
  'datos-globales.genero.lectura.trabajo':
    '{hombres} out of every 100 men and {mujeres} out of every 100 women use it for their work: a gap of {puntos} points.',
  'datos-globales.genero.lectura.ue.titulo': '{puntos} points in the EU average',
  'datos-globales.genero.lectura.ue':
    '{hombres} out of every 100 men and {mujeres} out of every 100 women who use the internet use it.',
  'datos-globales.genero.ficha.que-mide':
    'Women and men aged 16 to 74 who used a generative AI tool in the previous three months: for any purpose and for their work.',
  'datos-globales.genero.ficha.diferencia':
    'Points: the figure for men minus the figure for women, both out of every 100, calculated from the unrounded figures. It is not a percentage of people.',
  'datos-globales.genero.ficha.base':
    'People who used the internet in the previous three months, with the same ages and the same year in every territory.',
  'datos-globales.genero.ficha.fuente':
    'Idescat, ticll25 (Catalonia); Eurostat, isoc_ai_iaiu, groups F_Y16_74 and M_Y16_74, unit PC_IND_IU3 (others).',

  // ---------- 04 · Type of work ----------
  'datos-globales.ocupacion.tema': 'Type of work',
  'datos-globales.ocupacion.pregunta': 'Does it change with the type of work?',
  'datos-globales.ocupacion.titular.mucho-mas':
    'Yes: in Catalonia, {noManual} out of every 100 in non-manual jobs and {manual} out of every 100 in manual jobs',
  'datos-globales.ocupacion.titular.mas':
    'Yes: in Catalonia, {noManual} out of every 100 in non-manual jobs and {manual} out of every 100 in manual jobs',
  'datos-globales.ocupacion.titular.menos':
    'Yes: in Catalonia, {manual} out of every 100 in manual jobs and {noManual} out of every 100 in non-manual jobs',
  'datos-globales.ocupacion.titular.parecido':
    'In Catalonia, people in manual and non-manual jobs use it for work to a similar extent',
  'datos-globales.ocupacion.titular.neutro': 'Generative AI at work, by occupation',
  'datos-globales.ocupacion.entradilla.todos':
    'For work, people in non-manual jobs use generative AI at least twice as much as people in manual jobs, in every territory with data and in the EU average.',
  'datos-globales.ocupacion.entradilla':
    'For work, people in non-manual jobs and people in manual jobs do not use generative AI to the same extent.',
  'datos-globales.ocupacion.grupos.breve':
    'Manual: agriculture, trades, machine operators, driving and cleaning. Non-manual: management, professionals, technicians, office work, retail, hospitality and care.',
  'datos-globales.ocupacion.figura':
    'Out of every 100 people in each type of work, how many used generative AI for their work',
  'datos-globales.ocupacion.figura.sub':
    'Working internet users aged 16 to 74, in the last three months. {anio}. On the right, how many times more it is used in non-manual jobs.',
  'datos-globales.ocupacion.manual': 'Manual work',
  'datos-globales.ocupacion.no-manual': 'Non-manual work',
  'datos-globales.ocupacion.cabecera': 'Times',
  'datos-globales.ocupacion.nota':
    'Circle: manual work. Square: non-manual work. Times: the figure for non-manual work divided by the figure for manual work.',
  'datos-globales.ocupacion.francia': 'France does not publish this figure for {anio} (it did until {anterior}).',
  'datos-globales.ocupacion.alternativa': '{territorio}: manual work, {a}; non-manual work, {b}; {veces} times.',
  'datos-globales.ocupacion.lectura.cataluna.mucho-mas': 'Much higher in non-manual jobs',
  'datos-globales.ocupacion.lectura.cataluna.mas': 'Higher in non-manual jobs',
  'datos-globales.ocupacion.lectura.cataluna.parecido': 'Similar in both types of work',
  'datos-globales.ocupacion.lectura.cataluna.menos': 'Higher in manual jobs',
  'datos-globales.ocupacion.lectura.cataluna':
    'In Catalonia, {noManual} out of every 100 people in non-manual jobs and {manual} out of every 100 in manual jobs use it for their work: the non-manual figure is {veces} times the manual one.',
  'datos-globales.ocupacion.tic': 'IT professionals',
  'datos-globales.ocupacion.lectura.tic':
    'In Spain (including Catalonia), {cifra} out of every 100 IT and telecommunications professionals use it for their work.',
  'datos-globales.ocupacion.lectura.ue':
    '{noManual} out of every 100 people in non-manual jobs and {manual} out of every 100 in manual jobs use it for their work.',
  'datos-globales.ocupacion.ficha.que-mide':
    'People who used generative AI for their work in the previous three months, by occupation.',
  'datos-globales.ocupacion.ficha.grupos':
    'Non-manual: major groups 0 to 5 (managers, professionals, technicians, clerical support, services and sales). Manual: major groups 6 to 9 (agriculture, trades, machine operators and elementary occupations). Eurostat (ISCO-08) and Idescat (CNO, which has the same major groups) use the same split.',
  'datos-globales.ocupacion.ficha.veces':
    'The figure for non-manual work divided by the figure for manual work, using the unrounded figures. In Catalonia: {noManual} ÷ {manual} = {veces}.',
  'datos-globales.ocupacion.ficha.base':
    'People who used the internet in the previous three months, with the same major occupation groups, the same ages and the same year in every territory.',
  'datos-globales.ocupacion.ficha.francia':
    'In {anio}, it is the only EU country that does not publish the manual / non-manual split in any table of this survey, either in Eurostat or at INSEE (it did publish it until {anterior}). Its figures by socio-professional category are not equivalent to this split.',
  'datos-globales.ocupacion.ficha.fuente':
    'Catalonia: Idescat, ticll25, table 3.4.1 (definitions in its methodology). Others: Eurostat, isoc_ai_iaiu, indicator I_IUAIWP (groups ISCO0_5 and ISCO6_9), unit PC_IND_IU3.',

  // ---------- 05 · Training ----------
  'datos-globales.formacion.tema': 'Training',
  'datos-globales.formacion.pregunta': 'How many adults are in training?',
  'datos-globales.formacion.titular.primera':
    'Of the five territories, Catalonia has the most adults in training: {cifra} out of every 100',
  'datos-globales.formacion.titular.cifra':
    '{cifra} out of every 100 adults in Catalonia took a course in the last month',
  'datos-globales.formacion.titular.neutro': 'Adult training, in Catalonia and in Europe',
  'datos-globales.formacion.entradilla':
    'In {anio}, out of every 100 people aged 25 to 64, {cataluna} took part in training in Catalonia, {espana} in Spain (including Catalonia) and {ue} in the EU average.',
  'datos-globales.formacion.cualquiera': 'Any kind of training counts, not only training about AI.',
  'datos-globales.formacion.figura':
    'Out of every 100 people aged 25 to 64, how many took a course or training in the previous four weeks',
  'datos-globales.formacion.figura.sub':
    'Any training, formal or non-formal, the same in every territory. {desde}–{hasta}.',
  'datos-globales.formacion.fuente': 'Eurostat, Labour Force Survey (trng_lfse_04; Catalonia: region ES51)',
  'datos-globales.formacion.anual.leyenda': 'Adults in training, out of every 100, by year and territory',
  'datos-globales.formacion.anual.sub':
    'Out of every 100 people aged 25 to 64, how many took part in training in the last month. The bar in each cell runs from 0 to {maximo}.',
  'datos-globales.formacion.lectura.espana':
    '{cataluna} out of every 100 adults took part in training in Catalonia, and {espana} in Spain (including Catalonia).',
  'datos-globales.formacion.lectura.ue': 'In the EU average, {ue} out of every 100.',
  'datos-globales.formacion.lectura.evolucion':
    'In {desde}, {inicio} out of every 100 adults in Catalonia were in training; in {hasta}, {fin}.',
  'datos-globales.formacion.ficha.que-mide':
    'People aged 25 to 64 who took part in some education or training activity, formal or non-formal, in the four weeks before the survey.',
  'datos-globales.formacion.ficha.unidad': 'Percentage of people: out of every 100 people aged 25 to 64, how many.',
  'datos-globales.formacion.ficha.base':
    'The same European survey (the Labour Force Survey), the same question, the same ages and the same year in every territory.',
  'datos-globales.formacion.ficha.fuente':
    'Eurostat, Labour Force Survey: trng_lfse_04 (countries, EU-27 and region ES51), unit PC.',

  // ---------- 06 · Opinion ----------
  'datos-globales.opinion.tema': 'Opinion',
  'datos-globales.opinion.pregunta': 'What do people think about AI at work?',
  'datos-globales.opinion.titular.hallazgo':
    'Most people view AI at work positively and, at the same time, believe more jobs will be lost than created',
  'datos-globales.opinion.titular.neutro': 'What people think about robots and AI at work',
  'datos-globales.opinion.entradilla':
    'What people in Spain, Germany, France and Italy think, according to a European Commission survey from {anio}. It is opinion, not a measurement: it shows what people believe, not what happens in their jobs.',
  'datos-globales.opinion.figura': 'Out of every 100 people aged 15 or over, how many agree with each statement',
  'datos-globales.opinion.figura.sub': 'Special Eurobarometer 554, April and May {anio}. Whole numbers, as published.',
  'datos-globales.opinion.panel.positiva': 'View the use of robots and AI at work positively',
  'datos-globales.opinion.panel.destruira': 'Believe more jobs will disappear than will be created',
  'datos-globales.opinion.fuente': 'European Commission, Special Eurobarometer 554 (questions QB5 and QB6.1)',
  'datos-globales.opinion.sin-pregunta': 'The Eurobarometer gives no figure for Catalonia.',
  'datos-globales.opinion.nota.ceo':
    'Catalonia: a different survey (the CEO survey) asks a different question, on a different scale. {cifra} out of every 100 people think it likely (7 or more out of 10) that machines, software or AI will outperform or replace people in most jobs. That is why it is not shown next to the countries.',
  'datos-globales.opinion.lectura.positiva.mayoria': 'Most view it positively',
  'datos-globales.opinion.lectura.positiva.dividida': 'Divided opinions',
  'datos-globales.opinion.lectura.positiva':
    'Between {minimo} and {maximo} out of every 100 people view it positively, depending on the country; in the EU average, {ue}.',
  'datos-globales.opinion.lectura.positiva.sin-ue':
    'Between {minimo} and {maximo} out of every 100 people view it positively, depending on the country.',
  'datos-globales.opinion.lectura.destruira.mayoria': 'And most worry about jobs',
  'datos-globales.opinion.lectura.destruira.dividida': 'Divided opinions about jobs',
  'datos-globales.opinion.lectura.destruira':
    'Between {minimo} and {maximo} out of every 100 people believe more jobs will be lost than created, depending on the country; in the EU average, {ue}.',
  'datos-globales.opinion.lectura.destruira.sin-ue':
    'Between {minimo} and {maximo} out of every 100 people believe more jobs will be lost than created, depending on the country.',
  'datos-globales.opinion.ficha.preguntas':
    'QB5: “To what extent do you have a positive or negative view of the use of robots and artificial intelligence in the workplace?” Sum of “very” and “fairly positive”. QB6.1: “Due to the use of robots and artificial intelligence, more jobs will disappear than new jobs will be created.” Sum of “totally agree” and “tend to agree”.',
  'datos-globales.opinion.ficha.encuesta':
    'European Commission, Special Eurobarometer 554, “Artificial Intelligence and the future of work” (wave 101.4). Interviews from April 25 to May 22, 2024 with people aged 15 or over: 1,000 in Spain, 1,603 in Germany, 1,002 in France and 1,037 in Italy. Published in 2025.',
  'datos-globales.opinion.ficha.cifras':
    'The Eurobarometer publishes whole-number percentages (volume A, tables QB5 and QB6.1, column for each country and for the EU-27); they are shown without decimals.',
  'datos-globales.opinion.ficha.cataluna':
    '{fuente}, question P26, scale from 0 (“gens probable”) to 10 (“totalment probable”). {cifra} of the weighted online responses are between 7 and 10.',
  'datos-globales.opinion.ficha.margen':
    'About 1,000 interviews per country: differences of two or three points may not be real.',

  // ---------- 07 · Inside Catalan companies ----------
  'datos-globales.dentro.tema': 'Catalonia only',
  'datos-globales.dentro.pregunta': 'In which roles is AI used inside Catalan companies?',
  'datos-globales.dentro.titular.cualificado':
    'It is used most by skilled staff: in {cifra} out of every 100 establishments',
  'datos-globales.dentro.titular.poco': 'It is used most by low-skilled staff',
  'datos-globales.dentro.titular.parecido':
    'In Catalan establishments, AI is used to a similar extent across different roles',
  'datos-globales.dentro.titular.neutro': 'Who uses AI in Catalan establishments',
  'datos-globales.dentro.entradilla':
    'An Idescat survey of establishments in Catalonia (each workplace of a company), from the second quarter of {anio}. It is a different survey, of establishments rather than companies, which is why it is not compared with Europe.',
  'datos-globales.dentro.figura': 'Out of every 100 establishments, in how many each group of workers uses AI',
  'datos-globales.dentro.figura.sub':
    'Establishments in Catalonia. Second quarter of {anio}. Only Catalonia has this data.',
  'datos-globales.dentro.fuente': 'Idescat, Business Climate Indicators, “Artificial intelligence” module',
  'datos-globales.dentro.cualificado': 'Skilled staff',
  'datos-globales.dentro.directivos': 'Management',
  'datos-globales.dentro.poco-cualificado': 'Low-skilled staff',
  'datos-globales.dentro.lectura.puestos.mas': 'Higher among skilled staff',
  'datos-globales.dentro.lectura.puestos.parecido': 'Similar across different roles',
  'datos-globales.dentro.lectura.puestos.menos': 'Higher among low-skilled staff',
  'datos-globales.dentro.lectura.puestos':
    'In {cualificado} out of every 100 establishments, skilled staff use it; in {poco}, low-skilled staff do.',
  'datos-globales.dentro.lectura.direccion.titulo': 'Management',
  'datos-globales.dentro.lectura.direccion': 'In {cifra} out of every 100 establishments, management uses it.',
  'datos-globales.dentro.contratar': 'When hiring',
  'datos-globales.dentro.lectura.contratar':
    '{cifra} out of every 100 establishments give great importance to digital skills, including AI, when they hire (at the end of {anio}).',
  'datos-globales.dentro.nota':
    'It is a different survey, of establishments rather than companies, which is why it is not compared with Europe.',
  'datos-globales.dentro.ficha.que-mide': 'Establishments in Catalonia where each group of workers uses some AI tool.',
  'datos-globales.dentro.ficha.unidad': 'Percentage of establishments: out of every 100, in how many.',
  'datos-globales.dentro.ficha.anio':
    'Second quarter of {anio} (a one-off question); skills when hiring, fourth quarter of {competencias}.',
  'datos-globales.dentro.ficha.fuente':
    'Idescat, Business Climate Indicators, “Artificial intelligence” (table 18162) and “Training and occupational needs” modules.',

  // ---------- 08 · Summary table ----------
  'datos-globales.cuadro.tema': 'Summary table',
  'datos-globales.cuadro.pregunta': 'All the figures in one table',
  'datos-globales.cuadro.titular': 'The figures in this report, territory by territory',
  'datos-globales.cuadro.texto':
    'Out of every 100 in each group, how many. Spain includes Catalonia, and the EU average includes Spain: they are shown as references.',
  'datos-globales.cuadro.leyenda': 'Main indicators: out of every 100, how many',
  'datos-globales.cuadro.territorio': 'Territory',
  'datos-globales.cuadro.empresas': 'Companies that use AI',
  'datos-globales.cuadro.empresas.detalle': 'with 10 or more people · {anio}',
  'datos-globales.cuadro.personas': 'People who use generative AI',
  'datos-globales.cuadro.personas.detalle': 'internet users aged 16–74 · {anio}',
  'datos-globales.cuadro.trabajo': '… for their work',
  'datos-globales.cuadro.trabajo.detalle': 'internet users aged 16–74 · {anio}',
  'datos-globales.cuadro.formacion': 'Adults in training',
  'datos-globales.cuadro.formacion.detalle': 'aged 25–64 · last month · {anio}',
  'datos-globales.cuadro.sin-cifra': '¹ No comparable official figure published: we do not estimate it.',
  'datos-globales.cuadro.nota':
    'Sources: Eurostat (isoc_eb_ai, isoc_r_eb_ain2, isoc_ai_iaiu and trng_lfse_04) and Idescat (ticll25, for people in Catalonia), accessed on {fecha}.',

  // ---------- Method ----------
  'datos-globales.metodo.titulo': 'How we compare',
  'datos-globales.metodo.misma.titulo': 'Like with like.',
  'datos-globales.metodo.misma.texto':
    'The same question, the same ages, the same basis and the same year in every comparison. What is not measured the same way is not compared, and we say so. That is why the United States is not included.',
  'datos-globales.metodo.comparable.titulo': 'Only what is comparable.',
  'datos-globales.metodo.comparable.texto':
    'A figure that the source flags as not comparable (a different definition or a break in the series) is not shown and is left out of every calculation. That is why the company series does not include 2021: the survey asked about fewer technologies then. Each technical note says what is left out.',
  'datos-globales.metodo.orden.titulo': 'From highest to lowest.',
  'datos-globales.metodo.orden.texto':
    'In each chart, the territories run from the highest figure to the lowest. In the tables, always in the same order: Catalonia, Spain (including Catalonia), Germany, France and Italy, with the EU average last.',
  'datos-globales.metodo.ue.titulo': 'The EU average, as a reference.',
  'datos-globales.metodo.ue.texto':
    'It is the figure for all 27 countries together and includes Spain, Germany, France and Italy. That is why it appears in orange with a dashed line, never as one more country. Its own chapters are on the “European Union” page.',
  'datos-globales.metodo.base.titulo': 'People: each page has its own basis.',
  'datos-globales.metodo.base.texto':
    'Here, the figures for people count internet users; on the “European Union” page, the whole population aged 16 to 74. Each chart says so in its subtitle.',
  'datos-globales.metodo.margen.titulo': 'One point, at least.',
  'datos-globales.metodo.margen.texto':
    'The Catalan sample is smaller than a country’s. We do not say a territory is ahead unless it leads the next one by at least one point.',
  'datos-globales.metodo.sin-cifra.titulo': 'No official data, no figure.',
  'datos-globales.metodo.sin-cifra.texto': 'We say so; we do not estimate it.',
  'datos-globales.metodo.medido.titulo': '{0} Measured',
  'datos-globales.metodo.medido.texto': 'means it comes from an official survey.',
  'datos-globales.metodo.medido.todas':
    'Every figure in this report is measured, except those in the opinion chapters, marked “{0} Opinion survey”: they show what people believe, not what happens. The EU figure for ICT specialists comes from the Labour Force Survey and Eurostat flags it as estimated (“e”); its technical note says so.',
  'datos-globales.metodo.no-dicen.titulo': 'What these data do not say',
  'datos-globales.metodo.no-dicen.texto':
    'They describe territories. They say nothing about any individual person, their job or what will happen to them. Using AI, or being exposed to it, does not mean losing your job.',

  // ---------- "European Union" page ----------
  'datos-globales.ue.antetitulo': 'Global data · European Union',
  'datos-globales.ue.titulo': 'The European Union',
  'datos-globales.ue.entradilla':
    'The same questions for the EU as a whole: how many companies use AI, how many people use generative AI and how far the EU is from the digital targets it set for 2030.',
  'datos-globales.ue.prudencia.titulo': 'It is an average of 27 countries.',
  'datos-globales.ue.prudencia.texto':
    'It includes Spain, Germany, France and Italy, which is why it is not compared with them here. These figures describe territories, not people: they say nothing about the reader’s own job.',
  'datos-globales.ue.clave-colores.nombre': 'How to read the charts on this page',
  'datos-globales.ue.clave-colores.ue': 'The EU-27, the focus of this page',
  'datos-globales.ue.clave-colores.grupos': 'Groups within the EU: size, age, occupation…',
  'datos-globales.ue.clave-colores.meta': '2030 target',
  'datos-globales.ue.esencial.nota':
    'Figures for all 27 countries together. The figures for people count the whole population aged 16 to 74, not only internet users as on the “Catalonia” page, which is why the two are not combined.',
  'datos-globales.ue.margen':
    'The EU-wide sample is very large: the margin of error is small, but differences of a few tenths of a point may not be real.',
  'datos-globales.ue.no-comparable': '{anio}',
  'datos-globales.ue.esencial.empresas':
    'In other words, {cifra} out of every 100 EU companies with 10 or more people use some AI technology.',
  'datos-globales.ue.esencial.empresas.comparacion': 'Out of every 100 companies, how many used it each year:',
  'datos-globales.ue.esencial.empresas.pie':
    'Since {desde}: before that, the survey asked about fewer technologies. Source: Eurostat',
  'datos-globales.ue.esencial.personas':
    'In other words, {cifra} out of every 100 people aged 16 to 74 used generative AI in the last three months.',
  'datos-globales.ue.esencial.personas.comparacion': 'Out of every 100 people in each age group:',
  'datos-globales.ue.esencial.personas.pie':
    'Across the whole population, whether or not they use the internet. Source: Eurostat',
  'datos-globales.ue.esencial.capacidades.tema': 'Skills · {anio}',
  'datos-globales.ue.esencial.capacidades':
    'In other words, {cifra} out of every 100 people aged 16 to 74 have at least basic digital skills. The target for {anio} is {meta} out of every 100.',
  'datos-globales.ue.esencial.capacidades.comparacion': 'Out of every 100 people, each year:',
  'datos-globales.ue.esencial.especialistas.tema': 'ICT specialists · {anio}',
  'datos-globales.ue.esencial.millones': 'million',
  'datos-globales.ue.esencial.especialistas':
    'information and communication technology (ICT) specialists work in the EU. The target for {anio} is {meta} million.',
  'datos-globales.ue.esencial.especialistas.comparacion': 'Millions of specialists, today and the target:',
  'datos-globales.ue.esencial.meta': '{anio} target',
  'datos-globales.ue.esencial.especialistas.pie': 'Eurostat estimate. Out of every 100, {mujeres} are women.',
  'datos-globales.numero.0': 'zero',
  'datos-globales.numero.1': 'one',
  'datos-globales.numero.2': 'two',
  'datos-globales.numero.3': 'three',
  'datos-globales.numero.4': 'four',
  'datos-globales.numero.5': 'five',
  'datos-globales.numero.6': 'six',
  'datos-globales.numero.7': 'seven',
  'datos-globales.numero.8': 'eight',
  'datos-globales.numero.9': 'nine',
  'datos-globales.numero.10': 'ten',

  // 01 · Companies (EU)
  'datos-globales.ue.empresas.pregunta': 'How many EU companies use AI?',
  'datos-globales.ue.empresas.titular.quinto-doble':
    '1 in 5 EU companies already use AI: more than twice as many as in {desde}',
  'datos-globales.ue.empresas.titular.quinto': '1 in 5 EU companies already use AI',
  'datos-globales.ue.empresas.titular.cifra-doble':
    '{cifra} out of every 100 EU companies use AI: more than twice as many as in {desde}',
  'datos-globales.ue.empresas.titular.cifra': '{cifra} out of every 100 EU companies use AI',
  'datos-globales.ue.empresas.entradilla':
    'In {desde}, {inicio} out of every 100 EU companies with 10 or more people used AI; in {hasta}, {fin}.',
  'datos-globales.ue.empresas.figura.evolucion':
    'Out of every 100 EU companies, how many use at least one AI technology',
  'datos-globales.ue.empresas.figura.evolucion.sub':
    'Companies with 10 or more people (excluding agriculture, mining and finance). EU-27, {desde}–{hasta}.',
  'datos-globales.ue.empresas.fuente': 'Eurostat (isoc_eb_ai)',
  'datos-globales.ue.empresas.figura.tamano': 'By company size',
  'datos-globales.ue.empresas.figura.tamano.sub':
    'Out of every 100 companies of each size, how many use AI. EU-27, {anio}.',
  'datos-globales.ue.empresas.lectura.evolucion':
    'In {desde}, {inicio} out of every 100 EU companies used AI; in {hasta}, {fin}.',
  'datos-globales.ue.empresas.lectura.tamano.mucho': 'Large companies, much more',
  'datos-globales.ue.empresas.lectura.tamano.mas': 'Large companies, more',
  'datos-globales.ue.empresas.lectura.tamano':
    '{grandes} out of every 100 companies with 250 or more people use it, and {pequenas} out of every 100 of those with 10 to 49.',
  'datos-globales.ue.empresas.lectura.medianas.titulo': 'Medium-sized companies',
  'datos-globales.ue.empresas.lectura.medianas': 'Among those with 50 to 249 people, {cifra} out of every 100 use it.',
  'datos-globales.ue.empresas.ficha.anios':
    'From {desde} to {hasta}. In 2022 the survey did not ask about AI, and the 2021 figure was measured with fewer technologies.',

  // 02 · Technologies (EU)
  'datos-globales.ue.tecnologias.pregunta': 'What kind of AI do companies use?',
  'datos-globales.ue.tecnologias.titular.primera':
    'The AI that EU companies use most is the kind used to {tecnologia}: {cifra} out of every 100',
  'datos-globales.ue.tecnologias.entradilla':
    'What kinds of task EU companies use AI for, and in which part of their business. A company can use several kinds, which is why the figures do not add up to the total.',
  'datos-globales.ue.tecnologias.figura': 'Out of every 100 EU companies, how many use each kind of AI, and where',
  'datos-globales.ue.tecnologias.figura.sub': 'Companies with 10 or more people. EU-27, {anio}.',
  'datos-globales.ue.tecnologias.panel.tipos': 'For what kind of task',
  'datos-globales.ue.tecnologias.panel.usos': 'In which part of the business',
  'datos-globales.ue.tecnologias.texto.frase': 'analyze text',
  'datos-globales.ue.tecnologias.imagen-video-sonido.frase': 'create images or sound',
  'datos-globales.ue.tecnologias.lenguaje.frase': 'write text or code',
  'datos-globales.ue.tecnologias.voz.frase': 'understand speech',
  'datos-globales.ue.tecnologias.automatizacion.frase': 'automate tasks',
  'datos-globales.ue.tecnologias.aprendizaje-automatico.frase': 'learn from data',
  'datos-globales.ue.tecnologias.reconocimiento-imagenes.frase': 'recognize images',
  'datos-globales.ue.tecnologias.robots.frase': 'move autonomous robots',
  'datos-globales.ue.tecnologias.lectura.primera.titulo': '{tecnologia}, in first place',
  'datos-globales.ue.tecnologias.lectura.primera': '{cifra} out of every 100 EU companies use it.',
  'datos-globales.ue.tecnologias.lectura.sectores':
    '{j} out of every 100 information and communication companies use AI, and {f} out of every 100 construction companies.',
  'datos-globales.ue.tecnologias.lectura.frena':
    '{cifra} out of every 100 companies considered using AI but do not use it because they lack the expertise: it is the most common reason.',

  // 03 · People (EU)
  'datos-globales.ue.personas.pregunta': 'How many people use generative AI?',
  'datos-globales.ue.personas.titular.tercio': 'Almost 1 in 3 people in the EU used generative AI',
  'datos-globales.ue.personas.titular.cifra': '{cifra} out of every 100 people in the EU used generative AI',
  'datos-globales.ue.personas.entradilla':
    'In {anio}, {cifra} out of every 100 people aged 16 to 74 in the EU used it, whether or not they use the internet.',
  'datos-globales.ue.personas.figura':
    'Out of every 100 people in the EU, how many used generative AI in the last three months',
  'datos-globales.ue.personas.figura.sub':
    'The whole population aged 16 to 74, whether or not they use the internet. EU-27, {anio}.',
  'datos-globales.ue.personas.panel.para-que': 'What they used it for',
  'datos-globales.ue.personas.panel.edad': 'By age',
  'datos-globales.ue.personas.fuente': 'Eurostat (isoc_ai_iaiu)',
  'datos-globales.ue.personas.lectura.edades.mucho': 'Young people, much more',
  'datos-globales.ue.personas.lectura.edades.titulo': 'Young and older people',
  'datos-globales.ue.personas.lectura.edades':
    '{jovenes} out of every 100 young people aged 16 to 24 used it, and {mayores} out of every 100 people aged 65 to 74.',
  'datos-globales.ue.personas.lectura.por-que':
    'Out of every 100 people who did not use it, {necesita} say they do not need it and {sabe} say they do not know how to use it.',
  'datos-globales.ue.personas.lectura.base.titulo': 'A different basis from Catalonia',
  'datos-globales.ue.personas.lectura.base':
    'Here the whole population aged 16 to 74 is counted. Counting only internet users, as on the “Catalonia” page, {internet} out of every 100 used it.',

  // 04 · Women and men (EU)
  'datos-globales.ue.genero.pregunta': 'Are there differences between women and men?',
  'datos-globales.ue.genero.titular.hombres':
    'Yes: in the EU, {hombres} out of every 100 men use it, and {mujeres} out of every 100 women',
  'datos-globales.ue.genero.titular.mujeres':
    'Yes: in the EU, {mujeres} out of every 100 women use it, and {hombres} out of every 100 men',
  'datos-globales.ue.genero.titular.parecido':
    'In the EU, women and men use it to a similar extent: {mujeres} and {hombres} out of every 100',
  'datos-globales.ue.genero.entradilla.todos': 'Men use it more than women for every purpose the survey asks about.',
  'datos-globales.ue.genero.entradilla.mixta':
    'The gap is not the same for every use: for some, women and men use it to a similar extent.',
  'datos-globales.ue.genero.figura':
    'Out of every 100 women and every 100 men in the EU, how many used generative AI, by purpose',
  'datos-globales.ue.genero.figura.sub':
    'The whole population aged 16 to 74. EU-27, {anio}. On the right, the gap in points: the figure for men minus the figure for women.',
  'datos-globales.ue.genero.nota': 'Circle: women. Square: men. The line between them is the gap.',
  'datos-globales.ue.genero.lectura.cualquier.titulo': 'A gap of {puntos} points',
  'datos-globales.ue.genero.lectura.cualquier':
    '{hombres} out of every 100 men and {mujeres} out of every 100 women aged 16 to 74 used generative AI.',
  'datos-globales.ue.genero.lectura.estudios.mas': 'For studying, more men',
  'datos-globales.ue.genero.lectura.estudios.parecido': 'For studying, the same',
  'datos-globales.ue.genero.lectura.estudios.menos': 'For studying, more women',
  'datos-globales.ue.genero.lectura.estudios':
    '{mujeres} out of every 100 women and {hombres} out of every 100 men used it for their studies.',
  'datos-globales.ue.genero.lectura.capacidades':
    '{mujeres} out of every 100 women and {hombres} out of every 100 men have at least basic digital skills.',

  // 05 · Work (EU)
  'datos-globales.ue.trabajo.pregunta': 'How many people use it for work?',
  'datos-globales.ue.trabajo.titular.cifra': '{cifra} out of every 100 people who work in the EU use it for their work',
  'datos-globales.ue.trabajo.entradilla':
    'How much generative AI is used for work, by occupation and level of education. EU-27, {anio}.',
  'datos-globales.ue.trabajo.figura':
    'Out of every 100 people in each group, how many used generative AI for their work',
  'datos-globales.ue.trabajo.figura.sub': 'EU-27, {anio}. Each panel states its basis.',
  'datos-globales.ue.trabajo.panel.ocupacion': 'By occupation (out of every 100 people in work)',
  'datos-globales.ue.trabajo.panel.estudios': 'By level of education (out of every 100 people aged 16 to 74)',
  'datos-globales.ue.trabajo.lectura.ocupacion':
    '{noManual} out of every 100 people in non-manual jobs and {manual} out of every 100 in manual jobs use it for their work.',
  'datos-globales.ue.trabajo.lectura.tic':
    '{cifra} out of every 100 people who work in IT and telecommunications use it for their work.',
  'datos-globales.ue.trabajo.lectura.estudios.titulo': 'By level of education',
  'datos-globales.ue.trabajo.lectura.estudios':
    '{superiores} out of every 100 people with higher education and {bajos} out of every 100 with low or no formal education use it for their work.',

  // 06 · Skills (EU)
  'datos-globales.ue.capacidades.pregunta': 'How many people can find their way around digital tools?',
  'datos-globales.ue.capacidades.titular.seis': '6 in 10 people in the EU have at least basic digital skills',
  'datos-globales.ue.capacidades.titular.cifra':
    '{cifra} out of every 100 people in the EU have at least basic digital skills',
  'datos-globales.ue.capacidades.entradilla':
    'In {desde}, {inicio} out of every 100 people aged 16 to 74 had them; in {hasta}, {fin}.',
  'datos-globales.ue.capacidades.entradilla.meta': 'The EU target for {anio} is {meta} out of every 100.',
  'datos-globales.ue.capacidades.figura.evolucion':
    'Out of every 100 people, how many have at least basic digital skills',
  'datos-globales.ue.capacidades.figura.evolucion.sub':
    'The whole population aged 16 to 74. Measured every two years. EU-27, {desde}–{hasta}.',
  'datos-globales.ue.capacidades.fuente': 'Eurostat (isoc_sk_dskl_i21)',
  'datos-globales.ue.capacidades.figura': 'Levels and areas of digital skills',
  'datos-globales.ue.capacidades.figura.sub': 'Out of every 100 people aged 16 to 74. EU-27, {anio}.',
  'datos-globales.ue.capacidades.panel.niveles': 'Skill level',
  'datos-globales.ue.capacidades.panel.areas': 'At least basic in each area',
  'datos-globales.ue.capacidades.lectura.evolucion':
    'In {desde}, {inicio} out of every 100 people had at least basic skills; in {hasta}, {fin}: a difference of {puntos} points (one figure minus the other).',
  'datos-globales.ue.capacidades.lectura.avanzadas':
    '{cifra} out of every 100 people have above-basic skills; in {desde}, {inicio}.',
  'datos-globales.ue.capacidades.lectura.dificil':
    '{cifra} out of every 100 people have at least basic skills for {area}: it is the area the fewest people master. For {otra}, {otraCifra} out of every 100.',

  // 07 · 2030 targets (EU)
  'datos-globales.ue.metas.pregunta': 'How far is the EU from its 2030 targets?',
  'datos-globales.ue.metas.titular.ninguna':
    'With {faltan} years to go until {anio}, the EU has not reached any of its {numero} digital targets',
  'datos-globales.ue.metas.entradilla':
    'The furthest away is {lejana}: {valorLejana} against {metaLejana}. The closest is {cercana}: {valorCercana} against {metaCercana}.',
  'datos-globales.ue.metas.corto.meta-capacidades-digitales': 'digital skills',
  'datos-globales.ue.metas.corto.meta-especialistas-tic': 'ICT specialists',
  'datos-globales.ue.metas.corto.meta-empresas-nube-datos-ia': 'companies using cloud, data analytics or AI',
  'datos-globales.ue.metas.corto.meta-pymes-intensidad-digital': 'SMEs with at least basic digital intensity',
  'datos-globales.ue.metas.figura': 'Latest EU-27 figure against each target for {anio}',
  'datos-globales.ue.metas.figura.sub':
    'Each bar on its real scale: from 0 to 100 %, or in millions of people for specialists. The vertical line is the target.',
  'datos-globales.ue.metas.fuente.figura':
    'Eurostat (isoc_sk_dskl_i21, isoc_sks_itspt, isoc_eb_ai and isoc_e_dii). Targets: Decision (EU) 2022/2481, Article 4',
  'datos-globales.ue.metas.nota': 'A target is not a forecast: the chart does not say whether it will be reached.',
  'datos-globales.ue.metas.rotulo.valor': '{anio}: {valor}',
  'datos-globales.ue.metas.rotulo.meta': '{anio} target: {meta}',
  'datos-globales.ue.metas.rotulo.meta.mas': '{anio} target: over {meta}',
  'datos-globales.ue.metas.alcanzada': 'Target reached',
  'datos-globales.ue.metas.anteriores': 'Thin lines inside the bar: {lista}.',
  'datos-globales.ue.metas.anterior': '{anio}, {valor}',
  'datos-globales.ue.metas.alternativa': '{nombre}: {valor} in {anio}; target for {anioMeta}, {meta}.',
  'datos-globales.ue.metas.lectura.capacidades-digitales.titulo': '{faltan} points short on digital skills',
  'datos-globales.ue.metas.lectura.capacidades-digitales':
    'Today {cifra} out of every 100 people aged 16 to 74 have at least basic digital skills; the target is {meta} out of every 100. Points: one figure minus the other.',
  'datos-globales.ue.metas.lectura.especialistas-tic.titulo': '{faltan} million specialists short',
  'datos-globales.ue.metas.lectura.especialistas-tic':
    'Today {cifra} million information technology specialists work in the EU; the target is {meta} million. Out of every 100, {mujeres} are women.',
  'datos-globales.ue.metas.lectura.empresas-nube-datos-ia.titulo': '{faltan} points short for companies',
  'datos-globales.ue.metas.lectura.empresas-nube-datos-ia':
    'Today {cifra} out of every 100 companies use cloud, data analytics or AI; the target is {meta} out of every 100.',

  // 08 · Specialists (EU)
  'datos-globales.ue.especialistas.pregunta': 'How many technology specialists work in the EU?',
  'datos-globales.ue.especialistas.titular.cifra': '{cifra} million ICT specialists work in the EU',
  'datos-globales.ue.especialistas.titular.cifra-mitad':
    '{cifra} million ICT specialists work in the EU, and more than half of the companies looking for them find it hard to hire them',
  'datos-globales.ue.especialistas.entradilla':
    'They are people who work mainly in computing: {empleo} out of every 100 people in employment, according to a Eurostat estimate. Out of every 100 specialists, {mujeres} are women.',
  'datos-globales.ue.especialistas.figura': 'EU companies and ICT specialists',
  'datos-globales.ue.especialistas.figura.sub':
    'Companies with 10 or more people. EU-27, {anio}. Each panel states its basis.',
  'datos-globales.ue.especialistas.panel.empresas': 'Out of every 100 companies, how many…',
  'datos-globales.ue.especialistas.panel.motivos':
    'Out of every 100 that recruited, how many had hard-to-fill vacancies, and why',
  'datos-globales.ue.especialistas.fuente': 'Eurostat (isoc_ske_itspen2 and isoc_ske_itrcrn2)',
  'datos-globales.ue.especialistas.nota': 'A company can give several reasons: they do not add up to 100.',
  'datos-globales.ue.especialistas.lectura.vacantes.titulo': 'Hard-to-fill vacancies',
  'datos-globales.ue.especialistas.lectura.vacantes':
    'Out of every 100 companies that recruited ICT specialists, {cifra} had vacancies that were hard to fill. In {anio}, {anterior}.',
  'datos-globales.ue.especialistas.lectura.vacantes.sola':
    'Out of every 100 companies that recruited ICT specialists, {cifra} had vacancies that were hard to fill.',
  'datos-globales.ue.especialistas.lectura.quien':
    '{cifra} out of every 100 companies with 10 or more people employ ICT specialists.',

  // 09 · Training (EU)
  'datos-globales.ue.formacion.pregunta': 'How many adults are in training?',
  'datos-globales.ue.formacion.titular.sube':
    'More adults in the EU take part in training each year: {cifra} out of every 100 in {anio}',
  'datos-globales.ue.formacion.titular.cifra':
    '{cifra} out of every 100 adults in the EU took a course in the last month',
  'datos-globales.ue.formacion.entradilla':
    'People aged 25 to 64 who took a course or training in the previous four weeks. Any kind of training counts, not only training about AI.',
  'datos-globales.ue.formacion.figura.evolucion':
    'Out of every 100 adults aged 25 to 64, how many took part in training in the last month',
  'datos-globales.ue.formacion.figura.evolucion.sub': 'Labour Force Survey. EU-27, {desde}–{hasta}.',
  'datos-globales.ue.formacion.fuente': 'Eurostat (trng_lfse_04)',
  'datos-globales.ue.formacion.figura': 'Out of every 100 EU companies, how many trained their staff in IT',
  'datos-globales.ue.formacion.figura.sub': 'Companies with 10 or more people. EU-27, {anio}.',
  'datos-globales.ue.formacion.fuente.empresas': 'Eurostat (isoc_ske_ittn2)',
  'datos-globales.ue.formacion.lectura.evolucion':
    'In {desde}, {inicio} out of every 100 adults in the EU were in training; in {hasta}, {fin}.',
  'datos-globales.ue.formacion.lectura.sexo':
    '{mujeres} out of every 100 women and {hombres} out of every 100 men aged 25 to 64 took part in training.',
  'datos-globales.ue.formacion.lectura.empresas.titulo': 'In companies',
  'datos-globales.ue.formacion.lectura.empresas':
    '{cifra} out of every 100 companies trained their staff in IT in {anio}.',

  // 10 · Opinion (EU)
  'datos-globales.ue.opinion.pregunta': 'What do people think about AI at work?',
  'datos-globales.ue.opinion.entradilla':
    'What people in the 27 countries think, according to a European Commission survey from {anio}. It is opinion, not a measurement: it shows what people believe, not what happens in their jobs.',
  'datos-globales.ue.opinion.figura':
    'Out of every 100 people aged 15 or over in the EU, how many agree with each statement or consider each rule important',
  'datos-globales.ue.opinion.figura.sub':
    'Special Eurobarometer 554, April and May {anio}. Whole numbers, as published.',
  'datos-globales.ue.opinion.panel.frases': 'Robots and AI at work',
  'datos-globales.ue.opinion.panel.reglas': 'Rules for AI at work',
  'datos-globales.ue.opinion.fuente': 'European Commission, Special Eurobarometer 554 ({preguntas})',
  'datos-globales.ue.opinion.lectura.positiva':
    '{cifra} out of every 100 people in the EU view the use of robots and AI at work positively.',
  'datos-globales.ue.opinion.lectura.destruira':
    '{cifra} out of every 100 believe more jobs will disappear than will be created.',
  'datos-globales.ue.opinion.lectura.herramientas':
    'Out of every 100 people who work for a company or an employer, {cifra} say they are given the tools or the training to work with AI.',
  'datos-globales.ue.opinion.lectura.trabajo': '{pregunta}: {cifra} out of every 100.',
  'datos-globales.ue.opinion.lectura.reglas.titulo': 'And they want rules',
  'datos-globales.ue.opinion.lectura.reglas':
    'Between {minimo} and {maximo} out of every 100 people consider each rule important.',
  'datos-globales.ue.opinion.ficha.margen': 'More than 26,000 interviews across the EU: the margin of error is small.',
  // ---------- "The world" notes (scripts/globo/ficha.js): figures from the same system ----------
  'globo.ficha.anio-grafico': '{anio}.',
  'globo.ficha.anios-grafico': 'From {desde} to {hasta}, with the years spaced in proportion.',
  'globo.ficha.no-comparable':
    'No comparable data for {anios}: the source flags it as not comparable (a different definition or a break in the series). Not shown.',
  'globo.ficha.genero.nota':
    'Circle: women. Square: men. On the right, the gap in points: the figure for men minus the figure for women.',
};
