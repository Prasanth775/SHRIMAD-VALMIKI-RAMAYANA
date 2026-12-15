import { extractIntentProfile, isHardNegative } from '../lib/nlp/intent-profile';

// Q12 test
const p12 = extractIntentProfile('naaku bhayam ga undhi exam lo fail avutaano');
console.log('Q12:', JSON.stringify({fineProblemId: p12.fineProblemId, secondary: p12.secondaryFineProblemIds}));

// Q15 test
const p15 = extractIntentProfile('I cannot find a job despite trying for 2 years');
console.log('Q15 profile:', JSON.stringify({fineProblemId: p15.fineProblemId}));
const isHN15 = isHardNegative('CAT_041', p15);
console.log('Q15 isHardNegative CAT_041:', isHN15);

// intent-profile test
const pi = extractIntentProfile('my friends got jobs but I did not');
console.log('social comparison:', JSON.stringify({fineProblemId: pi.fineProblemId, secondary: pi.secondaryFineProblemIds}));
