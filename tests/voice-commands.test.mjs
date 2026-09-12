import test from 'node:test';
import assert from 'node:assert/strict';
import {parseVoiceCommand} from '../lib/voice-commands.mjs';
test('voice commands require explicit prefix and exact allowlisted action',()=>{
 assert.equal(parseVoiceCommand('Wellness open camera.'),'open camera');
 assert.equal(parseVoiceCommand('open camera'),null);
 assert.equal(parseVoiceCommand('Wellness submit claim'),null);
 assert.equal(parseVoiceCommand('Do not stop'),null);
 assert.equal(parseVoiceCommand('Wellness better today'),'better today');
});
test('safety and mute commands work without wake prefix',()=>{
 for(const phrase of ['stop','I need help','voice off','I am ready'])assert.equal(parseVoiceCommand(phrase),phrase.toLowerCase());
});
