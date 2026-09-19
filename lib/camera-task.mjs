export const CAMERA_TASKS = {
  neck: {
    id:'head-shoulder-observation-v1',title:'Head and shoulder alignment — observation only',
    purpose:'Observe visible ear and shoulder landmarks and the projected head-to-shoulder axis. This is not neck muscle or swallowing assessment.',
    setup:'Remain in a supported chair. Face the camera comfortably with your head, both ears and shoulders visible. Keep a caregiver nearby.',
    instructions:'Stay comfortably still for up to thirty seconds. Do not turn, stretch, tilt on command, eat, drink or perform a swallowing task.',
    measurement:'Head-to-shoulder axis tilt in the image plane, visibility and timestamps. Missing landmarks give no measurement.',
    stop:'Stop for discomfort, dizziness, breathing difficulty or new symptoms. Report swallowing concerns to the treating clinician.',
    interpretation:'Experimental visual alignment only. No swallowing safety, aspiration risk, cervical range of motion or diagnosis can be inferred.',
  },
  body: {
    id: 'seated-elbow-demo-v2', title: 'Seated arm movement — tracking practice',
    purpose: 'Check that the camera can follow both arms and measure their projected elbow angles as you move.',
    setup: 'Stay in a supported chair with your caregiver nearby. Keep the camera steady, facing you, with shoulders, elbows, wrists and hips in the picture.',
    instructions: 'Rest for five seconds. Gently bend your elbows for four seconds, then return comfortably for four seconds. Follow three cue cycles. Do not force a movement or chase the dots.',
    measurement: 'Visible joint positions, left and right image-plane elbow angles, timestamps and tracking quality. Cue completion is not a verified repetition count.',
    stop: 'Stop for pain, dizziness, unusual breathlessness or difficulty. Use Stop — I need help when you need assistance.',
    interpretation: 'Tracking practice only. No SARA score, diagnosis, clinical range of motion or treatment effect is calculated.',
  },
  face: {
    id: 'face-framing-v1', title: 'Face camera setup',
    purpose: 'Check that one face is clearly visible for a future clinician-assigned observation.',
    setup: 'Stay seated. Put the camera at face height in even light. Keep your entire face in the picture.',
    instructions: 'Look comfortably toward the camera for up to thirty seconds. No smiling, mouth exercise, swallowing or other movement is required.',
    measurement: 'Visible facial landmarks, framing quality and timestamps.',
    stop: 'Stop whenever you feel uncomfortable or need help.',
    interpretation: 'Landmarks are not an assessment of cognition, pain, speech or swallowing.',
  },
};
