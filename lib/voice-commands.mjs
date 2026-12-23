export const voiceCommands = {
  'load test plan': 'Load synthetic test plan',
  'start check in': 'Start my check-in',
  'about the same': 'About the same',
  'better today': 'Better today',
  'something feels worse': 'Something feels worse',
  'help answering': 'I need help answering',
  continue: 'Continue',
  'open camera': 'Open camera',
  'camera off': 'Turn camera off',
  'arm task': 'Arm movement task',
  'neck task': 'Head / shoulder observation',
  'track neck': 'Start head / shoulder observation',
  'face task': 'Face setup task',
  'body view': 'Face / MSK tracking',
  'hand view': 'Hand observation',
  'i am the patient': 'I am the patient',
  'caregiver mode': 'I am the caregiver',
  'track hand': 'Start local hand tracking',
  'pause demo': 'Pause demo',
  'resume demo': 'Resume demo',
  'repeat instruction': 'Repeat current instruction',
  'read task': 'Read task instructions',
  'track body': 'Start seated MSK tracking',
  'track face': 'Check face framing',
  'finish check in': 'Finish and view results',
  'flag for review': 'Finish and flag for review',
  'show results': 'See it in the provider demo',
  'patient view': 'Patient demo',
  'read instructions': 'Read this step',
  stop: 'Stop · I need help',
  'i need help': 'Stop · I need help',
};
export const spanishActions = {
  'iniciar registro': 'start check in',
  igual: 'about the same',
  mejor: 'better today',
  peor: 'something feels worse',
  'ayuda para responder': 'help answering',
  continuar: 'continue',
  'abrir camara': 'open camera',
  'cerrar camara': 'camera off',
  'leer instrucciones': 'read instructions',
  'leer tarea': 'read task',
  'seguir brazos': 'track body',
  'revisar cara': 'track face',
  pausar: 'pause demo',
  reanudar: 'resume demo',
  'marcar para revision': 'flag for review',
  'terminar registro': 'finish check in',
  'soy paciente': 'i am the patient',
  'soy cuidador': 'caregiver mode',
};
export const dailyWords = {
  en: ['unreported', 'no change', 'worse', 'unsure'],
  es: ['sin respuesta', 'sin cambios', 'peor', 'no se'],
};
export function parseVoiceCommand(text, language = 'en') {
  const normalized = String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f.!?,¡¿]/g, '')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const es = language === 'es';
  const field = normalized.match(
    es
      ? /^bienestar pregunta ([1-6]|uno|una|dos|tres|cuatro|cinco|seis) (.+)$/
      : /^wellness question ([1-6]|one|two|three|four|five|six) (.+)$/,
  );
  if (field) {
    const answer = dailyWords[es ? 'es' : 'en'].indexOf(field[2]);
    const words = es
      ? ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis']
      : ['one', 'two', 'three', 'four', 'five', 'six'];
    const question =
      Number(field[1]) ||
      1 + words.indexOf(field[1] === 'una' ? 'uno' : field[1]);
    return answer === -1 ? null : 'daily-' + question + '-' + answer;
  }
  if (es) {
    if (normalized === 'alto' || normalized === 'necesito ayuda') return 'stop';
    if (normalized === 'apagar voz') return 'voice off';
    if (['estoy listo', 'estoy lista'].includes(normalized))
      return 'i am ready';
    if (!normalized.startsWith('bienestar ')) return null;
    const action = normalized.slice(10);
    return Object.hasOwn(spanishActions, action)
      ? spanishActions[action]
      : null;
  }
  if (
    normalized === 'stop' ||
    normalized === 'i need help' ||
    normalized === 'voice off' ||
    normalized === 'i am ready'
  )
    return normalized;
  if (!normalized.startsWith('wellness ')) return null;
  const command = normalized.slice(9);
  return Object.hasOwn(voiceCommands, command) ? command : null;
}
