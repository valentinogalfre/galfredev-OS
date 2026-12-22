import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEAD_MS, PING_MS, pulse } from './pulse.ts';

/** Lo que la sala espera antes de cortar a un celular callado: `SOCKET_IDLE_MS` en RemoteServer.kt. */
const IDLE_MS = 12000;

test('contrato - un celular quieto avisa que sigue ahí mucho antes de que la sala lo corte', () => {
  assert.equal(pulse(1000, 0, 0), null);
  assert.equal(pulse(PING_MS, 0, PING_MS), 'ping');
  assert.ok(PING_MS * 3 < IDLE_MS);
});

test('contrato - el que juega sin parar también pregunta si le contestan', () => {
  assert.equal(pulse(5000, 4990, 1000), 'ping');
});

test('contrato - una conexión que no contesta se da por muerta y no espera minutos', () => {
  assert.equal(pulse(DEAD_MS, DEAD_MS, 0), 'dead');
  assert.equal(pulse(DEAD_MS, 0, DEAD_MS - 1), 'ping');
});
