export const DAILY_DOMAINS = [
  ['coordination', 'Balance or hand coordination'],
  ['falls', 'Falls or near-falls'],
  ['speech', 'Speech or swallowing concerns'],
  ['fatigue', 'Fatigue or activity tolerance'],
  ['function', 'Daily activities or help needed'],
  ['medication', 'Medication concerns or unwanted effects'],
];
export const DAILY_ANSWERS = ['Not reported', 'No new concern', 'New or worse concern', 'Unsure / need help'];
export function dailyNeedsReview(report) {
  return DAILY_DOMAINS.some(([key]) => ['New or worse concern', 'Unsure / need help'].includes(report[key]));
}

export function checkInNeedsReview(report, symptom, stopped=false) {
  return stopped || dailyNeedsReview(report) || ['Something feels worse', 'I need help answering'].includes(symptom);
}
