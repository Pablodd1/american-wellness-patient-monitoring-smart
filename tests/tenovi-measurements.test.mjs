import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeTenoviSandbox as decode} from '../lib/tenovi-measurements.mjs';
const assignment={synthetic:true,organizationId:'demo-clinic',patientId:'demo-jordan',externalPatientId:'test-external',hwiDeviceId:'test-bpm'};
const received='2026-09-21T14:01:00Z';
const bp={metric:'blood_pressure',hwi_device_id:'test-bpm',patient_id:'test-external',timestamp:'2026-09-21T14:00:00.000000Z',created:'2026-09-21T14:00:05Z',timezone_offset:-4,estimated_timestamp:false,value_1:'128.00',value_2:'78.00',filter_params:{measurement_index:15}};
test('BP alone preserves units and does not invent a pulse',()=>{
 const r=decode(bp,assignment,received)[0]; assert.equal(r.values.length,2); assert.equal(r.values[0].value,128); assert.equal(r.values[1].loinc,'8462-4'); assert.equal(r.billingEligibility,'not-established');
});
test('array and separate pulse deliveries retain distinct deduplication keys and matching group',()=>{
 const pulse={...bp,metric:'pulse',value_1:'70.00',value_2:'0.00'};
 const [a,b]=decode([bp,pulse],assignment,received); assert.equal(a.correlationKey,b.correlationKey); assert.notEqual(a.eventKey,b.eventKey); assert.deepEqual(decode(pulse,assignment,received)[0],b); assert.equal(decode(bp,assignment,received)[0].eventKey,a.eventKey);
});
test('different timestamps and indexes never collapse into one event',()=>{
 const key=decode(bp,assignment,received)[0].eventKey;
 for(const row of [{...bp,timestamp:'2026-09-21T14:00:01Z'},{...bp,filter_params:{measurement_index:16}}]) assert.notEqual(decode(row,assignment,received)[0].eventKey,key);
});
test('rejects crossed assignments, malformed numbers, unsupported metrics and real-data mode',()=>{
 for(const row of [{...bp,patient_id:'other'},{...bp,hwi_device_id:'other'},{...bp,value_1:''},{...bp,value_1:'NaN'},{...bp,value_1:'0'},{...bp,metric:'weight'},{...bp,timestamp:'invalid'},{...bp,estimated_timestamp:undefined}]) assert.throws(()=>decode(row,assignment,received));
 assert.throws(()=>decode(bp,{...assignment,synthetic:false},received));
});
test('estimated timestamps and missing index remain explicit',()=>{
 const row=decode({...bp,estimated_timestamp:true,filter_params:{}},assignment,received)[0]; assert.equal(row.estimatedTimestamp,true); assert.equal(row.sourceObservedAt,bp.timestamp);
});
