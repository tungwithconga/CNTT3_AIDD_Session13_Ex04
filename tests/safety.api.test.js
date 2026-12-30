import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

const valid = {roomId: 1, owner: 'Nam', title: 'Họp thử', date: '2030-05-06', startTime: '09:00', endTime: '10:00'};

describe('Booking API safety', () => {
  let server;
  before(async () => {
    server = await startServer();
  });
  after(async () => {
    await server.stop();
  });

  const post = (body) => server.api('/api/bookings', {method: 'POST', body});

  it('answers 400 and stays alive on broken JSON', async () => {
    assert.equal((await post('{bad')).status, 400);
    assert.equal((await post('null')).status, 400);
    assert.equal((await server.api('/api/bookings/1/cancel', {method: 'PATCH', body: '{bad'})).status, 400);
    assert.equal((await server.api('/api/health')).status, 200);
  });

  it('rejects a title made of spaces only', async () => {
    assert.equal((await post(JSON.stringify({...valid, title: '   '}))).status, 400);
  });

  it('rejects a date that does not exist', async () => {
    assert.equal((await post(JSON.stringify({...valid, date: '2030-02-31'}))).status, 400);
  });

  it('rejects a room that does not exist', async () => {
    assert.equal((await post(JSON.stringify({...valid, roomId: 9999}))).status, 400);
  });

  it('moves a booking to a free time', async () => {
    assert.equal((await post(JSON.stringify({...valid, date: '2030-05-07'}))).status, 201);
    const list = (await server.api('/api/bookings')).body;
    const target = list.find((booking) => booking.date === '2030-05-07');
    const moved = await server.api(`/api/bookings/${target.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:30', endTime: '10:30'}),
    });
    assert.equal(moved.status, 200);
  });

  it('refuses to move a booking onto another one', async () => {
    await post(JSON.stringify({...valid, date: '2030-05-08'}));
    await post(JSON.stringify({...valid, date: '2030-05-08', startTime: '11:00', endTime: '12:00'}));
    const list = (await server.api('/api/bookings')).body;
    const second = list.find((booking) => booking.date === '2030-05-08' && booking.startTime === '11:00');
    const moved = await server.api(`/api/bookings/${second.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:30', endTime: '10:30'}),
    });
    assert.equal(moved.status, 409);
  });

  it('rejects oversized booking payloads with 413 without saving them', async () => {
    const oversized = JSON.stringify({...valid, date: '2030-06-01', title: 'A'.repeat(100 * 1024)});
    const res = await post(oversized);
    assert.equal(res.status, 413);
    assert.equal(typeof res.body.error, 'string');
    assert.ok(res.body.error.length > 0);
    const bookings = (await server.api('/api/bookings?owner=Nam')).body;
    assert.equal(bookings.some((booking) => booking.date === '2030-06-01'), false);
    assert.equal((await server.api('/api/health')).status, 200);
  });

  it('rejects oversized booking payloads sent without Content-Length header', async () => {
    const oversized = JSON.stringify({...valid, date: '2030-06-02', title: 'B'.repeat(100 * 1024)});
    const stream = new ReadableStream({
      start(controller) {
        const buf = Buffer.from(oversized, 'utf8');
        const chunkSize = 16 * 1024;
        for (let i = 0; i < buf.length; i += chunkSize) {
          controller.enqueue(buf.subarray(i, i + chunkSize));
        }
        controller.close();
      },
    });
    const res = await server.api('/api/bookings', {
      method: 'POST',
      body: stream,
      duplex: 'half',
    });
    assert.equal(res.status, 413);
    assert.equal(typeof res.body.error, 'string');
    const bookings = (await server.api('/api/bookings?owner=Nam')).body;
    assert.equal(bookings.some((booking) => booking.date === '2030-06-02'), false);
    assert.equal((await server.api('/api/health')).status, 200);
  });
});
