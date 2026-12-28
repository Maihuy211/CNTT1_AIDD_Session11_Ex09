import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('GET /api/bookings lọc đúng theo owner, có roomName và sắp xếp tăng dần theo ngày giờ', async () => {
  assert.equal((await app.book({roomId: 2, owner: 'Lan', title: 'Buổi chiều Lan', date: '2099-08-05', startTime: '14:00', endTime: '15:00'})).status, 201);
  assert.equal((await app.book({roomId: 1, owner: 'Lan', title: 'Buổi sáng Lan', date: '2099-08-05', startTime: '08:00', endTime: '09:00'})).status, 201);
  assert.equal((await app.book({roomId: 3, owner: 'Minh', title: 'Lịch của Minh', date: '2099-08-05', startTime: '10:00', endTime: '11:00'})).status, 201);

  const lanRes = await app.api('/api/bookings?owner=Lan');
  assert.equal(lanRes.status, 200);
  assert.deepEqual(
    lanRes.body.map((item) => ({title: item.title, owner: item.owner, roomName: item.roomName, startTime: item.startTime})),
    [
      {title: 'Buổi sáng Lan', owner: 'Lan', roomName: 'Phòng Sen', startTime: '08:00'},
      {title: 'Buổi chiều Lan', owner: 'Lan', roomName: 'Phòng Trúc', startTime: '14:00'},
    ],
  );

  const allRes = await app.api('/api/bookings');
  assert.equal(allRes.status, 200);
  assert.ok(allRes.body.some((item) => item.owner === 'Minh'));
  assert.ok(allRes.body.some((item) => item.owner === 'Lan'));
});

test('POST /api/bookings từ chối số tuần lặp ngoài khoảng 2..12 hoặc không phải số nguyên', async () => {
  for (const invalidWeeks of [1, 13, 2.5]) {
    const res = await app.book({
      date: '2099-08-10',
      title: `Tuần không hợp lệ ${invalidWeeks}`,
      repeatWeekly: true,
      weeks: invalidWeeks,
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Số tuần lặp phải là số nguyên từ 2 đến 12');
  }

  const saved = (await app.listBookings()).filter((item) => item.title.startsWith('Tuần không hợp lệ'));
  assert.equal(saved.length, 0);
});

test('POST /api/bookings xử lý skipConflicts=true khi trùng một phần và trả 409 khi trùng toàn bộ tuần', async () => {
  assert.equal((await app.book({date: '2099-09-14', startTime: '13:00', endTime: '14:00', title: 'Lịch chặn tuần 2'})).status, 201);

  const partialSkip = await app.book({
    date: '2099-09-07',
    startTime: '13:00',
    endTime: '14:00',
    title: 'Chuỗi bỏ tuần trùng',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(partialSkip.status, 201);
  assert.equal(partialSkip.body.ok, true);
  assert.equal(partialSkip.body.createdCount, 2);
  assert.ok(partialSkip.body.seriesId);
  assert.deepEqual(partialSkip.body.dates, ['2099-09-07', '2099-09-21']);

  const allBlocked = await app.book({
    date: '2099-09-07',
    startTime: '13:00',
    endTime: '14:00',
    title: 'Chuỗi trùng toàn bộ',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(allBlocked.status, 409);
  assert.equal(allBlocked.body.error, 'Tất cả các tuần được chọn đều đã có lịch đặt');
  assert.equal(allBlocked.body.partialConflict, undefined);
});

test('hủy lịch hỗ trợ scope=following, chặn chuỗi đã qua, hỗ trợ POST không body và cập nhật GET /api/rooms?date', async () => {
  const created = await app.book({
    roomId: 2,
    date: '2099-10-05',
    startTime: '15:00',
    endTime: '16:00',
    title: 'Chuỗi sẽ hủy following',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings())
    .filter((item) => item.seriesId === created.body.seriesId)
    .sort((a, b) => a.date.localeCompare(b.date));
  assert.equal(series.length, 3);

  const followRes = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(followRes.status, 200);
  assert.deepEqual(followRes.body, {
    ok: true,
    id: series[1].id,
    status: 'cancelled',
    cancelledIds: [series[1].id, series[2].id],
  });

  const roomsOnWeek2 = await app.api('/api/rooms?date=2099-10-12');
  assert.equal(roomsOnWeek2.status, 200);
  const room2 = roomsOnWeek2.body.find((room) => room.id === 2);
  assert.deepEqual(room2.bookedSlots, []);

  const postNoBodyRes = await app.api(`/api/bookings/${series[0].id}/cancel`, 'POST');
  assert.equal(postNoBodyRes.status, 200);
  assert.deepEqual(postNoBodyRes.body.cancelledIds, [series[0].id]);

  const pastSeries = await app.book({
    roomId: 2,
    date: '2020-05-04',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi đã qua',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(pastSeries.status, 201);
  const pastItems = (await app.listBookings())
    .filter((item) => item.seriesId === pastSeries.body.seriesId)
    .sort((a, b) => a.date.localeCompare(b.date));
  const cancelPastFollow = await app.api(`/api/bookings/${pastItems[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelPastFollow.status, 409);
  assert.equal(cancelPastFollow.body.error, 'Không thể hủy lịch đã bắt đầu hoặc đã qua');
});
