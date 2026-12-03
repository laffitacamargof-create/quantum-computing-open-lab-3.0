'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('quolab-nexus-quantum-notebook.html', 'utf8');
const start = html.indexOf('const NB_GATE_DEFS={');
const end = html.indexOf('function visualCircuitCode(data){', start);
assert(start >= 0 && end > start, 'Notebook import parser source must exist');
const source = html.slice(start, end) + '\nglobalThis.parseQiskitCircuitCode = parseQiskitCircuitCode;';
const context = {};
vm.runInNewContext(source, context, { timeout: 1000 });
const parse = context.parseQiskitCircuitCode;
function expectGate(code, id, q) {
  const result = parse('from qiskit import QuantumCircuit\\nqc = QuantumCircuit(4,4)\\n' + code);
  const gate = result.circuitData.gates.find(g => g.id === id);
  assert(gate, 'Expected ' + id + ' from: ' + code);
  assert.equal(gate.q, q);
  return result;
}
expectGate('qc.ry(np.pi/4, 0)', 'RY', 0);
expectGate('qc.ry(theta, q[0])', 'RY', 0);
expectGate('qc.rx(theta, qr[1])', 'RX', 1);
expectGate('qc.rz(theta, qreg[2])', 'RZ', 2);
const cx = parse('qc = QuantumCircuit(4,4)\\nqc.cx(q[0], qr[1])').circuitData.gates[0];
assert.equal(cx.id, 'CX'); assert.equal(cx.q, 0); assert.equal(cx.q2, 1);
const custom = parse('qc = QuantumCircuit(4,4)\\nqc.custom_gate(q[1], q[3])').circuitData.gates[0];
assert.equal(custom.id, 'BLK'); assert.equal(custom.q, 1); assert.equal(custom.q2, 3);
assert.equal(custom.block.label, 'custom_gate');
console.log('PASS: RX/RY/RZ numeric and indexed-register imports; multi-qubit and opaque custom gate preservation');
