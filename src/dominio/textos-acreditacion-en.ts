// Los textos del bloque «Acreditar lo que ya sabes hacer» en inglés: los mismos que textos-acreditacion.ts, con la
// misma estructura y los mismos criterios (Lightkeeper orienta y no decide sobre la persona). Los nombres de los
// trámites, organismos y normas (Agència FP.CAT, SOC, Real Decreto…) se quedan como los publica la fuente.

import { listaEn, numeroEn } from './formato-en-idioma.ts';
import { EDAD_MINIMA_NIVEL_1, EDAD_MINIMA_NIVELES_2_Y_3, type TextosAcreditacion } from './textos-acreditacion.ts';

/** «at level 1», «at levels 2 and 3»: los niveles de una lista de requisitos. */
function enLosNiveles(niveles: number[]): string {
  return `${niveles.length === 1 ? 'at level' : 'at levels'} ${listaEn('en', niveles.map(String))}`;
}

/** «It has 1 unit of competence, which is accredited on its own.» o «It has 4 units…; each one…». */
function unidadesEn(cuantas: number): string {
  return cuantas === 1
    ? 'It has 1 unit of competence, which is accredited on its own.'
    : `It has ${cuantas} units of competence; each one is accredited separately.`;
}

/** Los textos del bloque de acreditación en inglés. */
export const TEXTOS_ACREDITACION_EN: TextosAcreditacion = {
  titulo: 'Get recognition for what you already know how to do',
  existe: {
    ocupacion:
      'Skills accreditation exists for your occupation. It is a public procedure of the Generalitat de Catalunya that ' +
      'officially recognizes what people learn on the job, without needing any qualification.',
    grupo:
      'Skills accreditation exists for your occupation group. It is a public procedure of the Generalitat de ' +
      'Catalunya that officially recognizes what people learn on the job, without needing any qualification.',
  },
  sanidad:
    'The skills of your occupation are tied to a regulated health profession: the Agència FP.CAT does not accredit ' +
    'them this way, because the body that regulates the profession does not provide for it (Real Decreto 659/2023, ' +
    'art. 175.2). At an information and guidance point they can explain what options there are.',
  soloSepe:
    'The SEPE links some professional certificates to your occupation, but Lightkeeper has not checked that link in ' +
    'the royal decree of each certificate. At an information and guidance point they can explain the skills ' +
    'accreditation procedure.',
  sinRelacion:
    'Lightkeeper has no official link between your occupation and a professional certificate. At an information ' +
    'and guidance point they can explain the skills accreditation procedure.',
  certificado: ({ nombre, codigo, nivel, unidades, relacion }) =>
    `The professional certificate ${nombre} (${codigo}, level ${nivel}) ` +
    (relacion === 'ocupacion'
      ? 'includes your occupation among its related occupations. '
      : 'includes occupations from your group among its related occupations. ') +
    unidadesEn(unidades),
  etiquetaGrupo: 'Related to your occupation group',
  sepe: {
    titulo: 'Other certificates that the SEPE links to your occupation',
    nota: (perfil, anio) =>
      `This comes from the Spanish Public Employment Service (SEPE), in its professional profile for “${perfil}” ` +
      `(${anio}). Lightkeeper has not checked these links one by one.`,
    certificado: ({ nombre, codigo, nivel, unidades }) =>
      `The professional certificate ${nombre} (${codigo}, level ${nivel}). ${unidadesEn(unidades)}`,
    notaInforme:
      'The Spanish Public Employment Service (SEPE) links these certificates to the training your occupation needs. ' +
      'Lightkeeper has not checked these links one by one.',
    certificadoDelInforme: ({ nombre, codigo, nivel, unidades }, nombradas) =>
      `The professional certificate ${nombre} (${codigo}, level ${nivel}). ` +
      (nombradas.length === 0
        ? unidadesEn(unidades)
        : `The SEPE links it to your occupation through ${nombradas.length === 1 ? 'this unit' : 'these units'}: ` +
          `${listaEn(
            'en',
            nombradas.map((unidad) => `“${unidad}”`),
          )}.`),
  },
  equivalencia: (actuales) => `Today it is equivalent to ${actuales} (Real Decreto 151/2022).`,
  comprueba: (fecha) =>
    'Check whether you meet the requirements. Lightkeeper does not check them or ask you for this information: the ' +
    `Agència FP.CAT reviews it when you register. These requirements were checked on the official pages on ${fecha}; ` +
    'confirm them on the procedure page before you register.',
  requisitosTitulo: (niveles) =>
    `Requirements to register ${enLosNiveles(niveles)} (national rules; confirm the figures on the procedure page)`,
  requisitos: {
    documentacion:
      'Spanish nationality, an EU citizen registration certificate, an EU citizen family member card, a valid residence (or residence and work) permit, or an application for international protection.',
    edad: (nivel1) =>
      `Be ${nivel1 ? EDAD_MINIMA_NIVEL_1 : EDAD_MINIMA_NIVELES_2_Y_3} or older at the time you register.`,
    experiencia: (nivel1, horasNivel1) => {
      if (!nivel1) {
        return (
          'In the last 15 years, at least 3 years of related work experience, traineeship, or volunteering, with a ' +
          'minimum of 2,000 hours; or, in the last 10 years, at least 300 hours of related training.'
        );
      }
      const horas =
        horasNivel1 === null
          ? 'with the minimum number of hours stated on the procedure page'
          : `with a minimum of ${numeroEn('en', horasNivel1)} hours`;
      return (
        `In the last 15 years, at least 2 years of related work experience, traineeship, or volunteering, ${horas}; ` +
        'or, in the last 10 years, at least 200 hours of related training.'
      );
    },
    justificar:
      'Being able to prove it: your employment history report and a contract or employer certificate; if you are ' +
      'self-employed, your employment history and a description of the activity. If you are over 25 and have no ' +
      'documents to prove it, provisional registration is available.',
    identificacion: 'DNI or NIE and a digital ID (idCAT Mòbil, Cl@ve, or another) to complete the procedure online.',
  },
  comoFunciona:
    'Registration is open all year and is free; you register once for each professional qualification. An advisor ' +
    'reviews your history and an assessor checks your competence, usually with an interview about your work. For ' +
    'each unit you demonstrate, an official accreditation is issued that counts toward the professional certificate ' +
    'and toward exemptions from modules of a vocational training (FP) qualification. The rules set 6 months for a ' +
    'decision; in practice it takes about 9–11 months on average (Sindicatura de Comptes, report 15/2026).',
  cornella: (telefono) =>
    "In Cornellà, the Servei Local d'Ocupació is the information and guidance point for accreditation: at Can " +
    `Mercader, by appointment${telefono ? ` (phone ${telefono})` : ''}. Registration is open all year.`,
  escala: ({ personas, pendientes, puntos, desde, hasta, pagina }) =>
    `Across Catalonia, from ${desde} to ${hasta}, ${personas} people accredited a complete professional ` +
    `qualification; ${pendientes} applications were still pending, and there are ${puntos} information and guidance ` +
    `points (Agència FP.CAT, Memòria del Sistema FPCAT 2025, p. ${pagina}).`,
  expedicion:
    'With all the units of the certificate, through accreditation or training, you request the professional certificate from the SOC; the procedure has no fees.',
  modulos: (codigo) =>
    'Module-based training for the same certificate: each unit of competence has its own training module. These ' +
    `courses teach modules of ${codigo}:`,
  enlaces: {
    tramite: 'Registration and requirements: Acreditació de competències professionals (Tràmits gencat)',
    agencia: 'Information from the Agència FP.CAT: Em vull acreditar',
    orientacion: 'Information and guidance points: they help you register',
    expedicion: 'Request the professional certificate from the SOC',
  },
  fuente: (fecha) =>
    'Sources: the royal decree of each certificate, Real Decreto 659/2023 and Ley Orgánica 3/2022 (based on data from ' +
    'the Agencia Estatal Boletín Oficial del Estado; consolidated texts for information only), INE, SOC, Agència ' +
    `FP.CAT, and Sindicatura de Comptes. Checked on ${fecha}.`,
};
