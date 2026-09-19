export const voiceCommands = {
  'load test plan': 'Load synthetic test plan',
  'start check in': 'Start my check-in',
  'about the same': 'About the same',
  'better today': 'Better today',
  'something feels worse': 'Something feels worse',
  'help answering': 'I need help answering',
  'continue': 'Continue',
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
  'show results': 'See it in the provider demo',
  'patient view': 'Patient demo',
  'read instructions': 'Read this step',
  'stop': 'Stop · I need help',
  'i need help': 'Stop · I need help',
};
export function parseVoiceCommand(text) {
  const normalized = String(text).toLowerCase().replace(/[.!?,]/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  if (normalized === 'stop' || normalized === 'i need help' || normalized === 'voice off' || normalized === 'i am ready') return normalized;
  if (!normalized.startsWith('wellness ')) return null;
  const command = normalized.slice(9);
  return Object.hasOwn(voiceCommands, command) ? command : null;
}
