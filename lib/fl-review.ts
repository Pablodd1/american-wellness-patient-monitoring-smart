export const programs = [
  'Clinical only',
  'RPM',
  'MSK RTM',
  'Telehealth',
  'Chronic care',
] as const;
export const payers = [
  'Unverified',
  'Medicare FFS',
  'Medicare Advantage',
  'Florida Medicaid FFS',
  'Florida Medicaid managed care',
  'Dual eligibility',
] as const;
export const settings = [
  'Unverified',
  'Office',
  'Home',
  'Assisted living',
  'Skilled nursing',
  'Home health',
  'Other facility',
] as const;
export type Policy = {
  payer: string;
  program: string;
  setting: string;
  date: string;
  plan: string;
};
export const sources = [
  [
    'CMS monitoring codes',
    'https://www.cms.gov/medicare/payment/fee-schedules/physician-fee-schedule/care-management/transitional-care-management-services',
  ],
  [
    'CMS monitoring limits',
    'https://www.cms.gov/files/document/mln901705-telehealth-remote-monitoring.pdf',
  ],
  [
    'First Coast RPM checklist',
    'https://medicare.fcso.com/medical-review/checklist-remote-physiological-monitoring-rpm',
  ],
  [
    'CMS 2027 change',
    'https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule',
  ],
  [
    'ICD-10 date files',
    'https://www.cms.gov/medicare/coding-billing/icd-10-codes',
  ],
  [
    'AHCA fee schedules',
    'https://ahca.myflorida.com/medicaid/rules/rule-59g-4.002-provider-reimbursement-schedules-and-billing-codes.html',
  ],
  [
    'Florida Medicaid telemedicine',
    'https://flrules.org/gateway/RuleNo.asp?ID=59G-1.057&title=GENERAL+MEDICAID',
  ],
  [
    'CMS therapy policy',
    'https://www.cms.gov/files/document/mm14250-therapy-code-list-2026-annual-update.pdf',
  ],
];
export function floridaReview(p: Policy) {
  const rpm = p.program === 'RPM',
    rtm = p.program === 'MSK RTM';
  const federal = p.payer === 'Medicare FFS';
  const year = p.date.slice(0, 4);
  const scope =
    federal &&
    year === '2026' &&
    (rpm || rtm) &&
    ['Office', 'Home'].includes(p.setting);
  const checks = [
    'Verify member eligibility, payer order, exact service dates and rendering practitioner enrollment.',
    'Review medical necessity, consent, diagnosis and ICD-10-CM edition for the encounter date.',
    'Confirm place of service, facility payment arrangements, modifiers and any prior authorization.',
    'Require signed, dated documentation, duplicate-service edits and coding-owner approval.',
  ];
  if (p.setting === 'Unverified')
    checks.push(
      'Confirm the actual care setting independently of camera location.',
    );
  if (!['Office', 'Home', 'Unverified'].includes(p.setting))
    checks.push(
      'Review institutional billing, covered stay, consolidated billing and applicable contractor before selecting codes.',
    );
  if (!federal)
    checks.push(
      'No Medicare fee-for-service crosswalk. Confirm the plan, benefit, provider contract, frequency limits and authorization.',
    );
  if (p.payer.includes('Medicaid') || p.payer === 'Dual eligibility') {
    checks.push(
      'Florida AHCA • check the service-specific policy, Rule 59G-4.002 schedule, provider type and date. Verify telemedicine under 59G-1.057 where applicable.',
    );
    if (p.payer !== 'Florida Medicaid FFS')
      checks.push(
        'Require the exact plan and contract, network status, payer coordination and cost-sharing protections.',
      );
  }
  if (federal && (rpm || rtm)) {
    checks.push(
      'Review device qualification, setup and education, unique transmission dates, clinical use and practitioner supervision.',
    );
    checks.push(
      'Require real-time interactive contact for management, practitioner time without overlap, and review of competing RPM / RTM services.',
    );
    if (rpm)
      checks.push(
        'Check established relationship, automatic digital upload and First Coast documentation including applicable ABN review.',
      );
    if (rtm)
      checks.push(
        'Verify therapeutic target, eligible device and applicable therapy plan, practitioner and supervision requirements.',
      );
    if (year === '2027')
      checks.push(
        '2027 review • established relationship and separately reportable initiating visit at monitoring onset. Revalidate the code set and local edits.',
      );
  }
  if (p.program === 'Telehealth')
    checks.push(
      'Confirm the covered visit, modality, patient location, clinician authority, privacy and applicable telehealth list.',
    );
  if (p.program === 'Chronic care')
    checks.push(
      'Confirm qualifying conditions, comprehensive plan, consent, availability and separate time log.',
    );
  return {
    rule: 'FL-demo-2026.12.23',
    asOf: p.date,
    claimEnabled: false,
    checks,
    codes: scope
      ? [
          [rpm ? '99453' : '98975', 'Setup and education'],
          [rpm ? '99445' : '98985', '2–15 eligible days per 30 days'],
          [rpm ? '99454' : '98977', '16–30 eligible days per 30 days'],
          [rpm ? '99470' : '98979', 'First 10 minutes in the calendar month'],
          [rpm ? '99457' : '98980', 'First 20 minutes in the calendar month'],
          [
            rpm ? '99458' : '98981',
            'Additional 20 minutes after the 20-minute base',
          ],
        ]
      : [],
    sources,
  };
}
