import test from 'node:test';
import assert from 'node:assert/strict';
import {NOTE_CASES,SECTIONS} from './fixtures/jev-note-cases.mjs';
import {LABELS,stateFor,ruleBaseline,decisions,score,evaluate,main} from '../scripts/jev-note-eval.mjs';
import {DEFAULT_JEV_MODEL} from '../scripts/jev-audit.mjs';
function response(values={missing_sections:0.01,contradiction:0.01,unsupported_claim:0.01}){return {model:DEFAULT_JEV_MODEL,answers:Object.fromEntries(LABELS.map(k=>[k,{noul:values[k]}])),usage:{input_tokens:100}};}
test('only fixed synthetic sections cross the provider boundary; no answer keys or case hints',()=>{
 assert.equal(NOTE_CASES.length,12);
 for(const item of NOTE_CASES){
  const state=stateFor(item);assert.deepEqual(Object.keys(state),['fictional_evaluation','required_sections','reference_sections','draft_sections']);
  assert.equal(state.expected,undefined);assert.equal(state.id,undefined);assert.equal(state.patientId,undefined);
  assert.deepEqual(Object.keys(state.reference_sections),SECTIONS);assert.ok(Object.isFrozen(item.reference));
  assert.equal(ruleBaseline(item).missing_sections,item.expected.missing_sections);
 }
});
test('uncertain, missing and invalid probabilities cannot become confident flags',()=>{
 assert.deepEqual(decisions({missing_sections:0.1,contradiction:0.9,unsupported_claim:0.5}),{missing_sections:false,contradiction:true,unsupported_claim:null});
 for(const bad of [-0.01,1.01,NaN,Infinity,'0.9',undefined])assert.throws(()=>decisions({missing_sections:bad,contradiction:0,unsupported_claim:0}),/probability/);
});
test('scoring distinguishes missed issues, false alarms, abstention and selective coverage',()=>{
 const expected={missing_sections:true,contradiction:false,unsupported_claim:true};
 const result=score([{expected,prediction:{missing_sections:false,contradiction:true,unsupported_claim:null}}]);
 assert.equal(result.byLabel.missing_sections.falseNegative,1);assert.equal(result.byLabel.contradiction.falsePositive,1);
 assert.equal(result.byLabel.unsupported_claim.abstainedPositive,1);assert.equal(result.accuracyOnDecided,0);assert.equal(result.coverage,2/3);
 assert.equal(score([]).coverage,null);assert.equal(score([{expected,prediction:null}]).accuracyOnDecided,null);
});
test('default offline and missing-key live modes never instantiate a provider',async()=>{
 let calls=0;const clientFactory=()=>{calls++;throw Error('must not initialize');};
 const offline=await evaluate({apiKey:'synthetic-only',clientFactory});assert.equal(offline.provider.status,'not-requested');
 assert.equal(offline.provider.metrics,null);assert.equal(offline.baseline.decided,12);assert.equal(offline.baseline.abstained,24);
 const blocked=await evaluate({live:true,clientFactory});assert.equal(blocked.provider.status,'blocked-missing-key');
 assert.equal(blocked.adoptionEligible,false);assert.equal(calls,0);
 assert.ok(offline.limitations.length);assert.deepEqual(blocked.limitations,offline.limitations);
});
test('blinded provider request is pinned, bounded, retry-free, and cannot approve clinical actions',async()=>{
 let calls=0;
 const result=await evaluate({live:true,apiKey:'synthetic-only',clientFactory:config=>{
  assert.equal(config.baseURL,'https://api.typesafe.ai');assert.equal(config.logLevel,'off');assert.equal(config.retry.maxRetries,0);assert.equal(config.timeout,5000);
  return {async systemOne(request){calls++;assert.equal(request.model,DEFAULT_JEV_MODEL);assert.equal(request.state.expected,undefined);assert.equal(request.state.id,undefined);assert.equal(Object.keys(request.questions).length,3);return response();}};
 }});
 assert.equal(calls,12);assert.equal(result.provider.status,'simulated');assert.equal(result.provider.observedInputTokens,1200);
 assert.ok(result.provider.metrics.byLabel.contradiction.falseNegative>0);assert.equal(result.adoptionEligible,false);assert.equal(result.clinicalActionsEnabled,false);
 assert.equal(result.results.find(r=>r.caseId==='missing-followup').reviewState,'pilot-flags-found');
 assert.ok(result.results.every(r=>r.humanReviewRequired));assert.equal(JSON.stringify(result).includes('synthetic-only'),false);
});
test('provider failure stops the batch, hides exception data and preserves review holds',async()=>{
 let calls=0;
 const result=await evaluate({live:true,apiKey:'synthetic-only',clientFactory:()=>({async systemOne(){calls++;throw Error('SECRET_ERROR_BODY');}})});
 assert.equal(calls,1);assert.equal(result.provider.completed,0);assert.equal(result.provider.unavailable,12);
 assert.equal(result.provider.totalCostKnown,false);assert.equal(result.provider.estimatedUSDForReportedSuccessfulUsage,null);
 assert.equal(result.provider.metrics.abstained,36);assert.equal(JSON.stringify(result).includes('SECRET_ERROR_BODY'),false);
 assert.ok(result.results.every(r=>r.humanReviewRequired));
});
test('wrong model or malformed probabilities are unavailable, never an all-clear',async()=>{
 for(const malformed of [{...response(),model:'unreviewed-alias'},response({missing_sections:0,contradiction:2,unsupported_claim:0})]){
  const result=await evaluate({live:true,apiKey:'synthetic-only',clientFactory:()=>({async systemOne(){return malformed;}})});
  assert.equal(result.provider.completed,0);assert.equal(result.provider.syntheticFixtureCheck,'needs-review');assert.equal(result.adoptionEligible,false);
 }
});
test('missing token usage is unknown cost rather than zero cost',async()=>{
 const result=await evaluate({live:true,apiKey:'synthetic-only',clientFactory:()=>({async systemOne(){const r=response();delete r.usage;return r;}})});
 assert.equal(result.provider.observedInputTokens,null);assert.equal(result.provider.estimatedUSDForReportedSuccessfulUsage,null);assert.equal(result.provider.totalCostKnown,false);
});
test('custom record paths and unsupported arguments are rejected before any provider initialization',async()=>{
 for(const args of [['--file','patient.json'],['--endpoint=https://other.invalid'],['--live','patient.json']])await assert.rejects(()=>main(args,{}));
});
