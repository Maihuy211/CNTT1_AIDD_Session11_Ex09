# S11 Bài 09 — Dọn máy chủ mà không đổi hành vi (`ex09/app`)

## 1. Hành vi các đường API chưa được bộ test ban đầu canh

Bộ test ban đầu tại commit `7182f07` (`tests/booking-basics.test.js`, 9 test — lưu tại [evidence/01-test-baseline.txt](evidence/01-test-baseline.txt)) còn bỏ trống nhiều hành vi quan trọng của các đường API trong `server/index.js`:

| Đường API | Hành vi hiện có trong `server/index.js` | Tình trạng canh trước khi tách |
|---|---|---|
| `GET /api/bookings` & `GET /api/bookings?owner=...` | Lọc theo `owner`, trả đủ `roomName`, `seriesId`, sắp xếp theo `date ASC, start_time ASC, id ASC`; không truyền `owner` trả toàn bộ lịch | **Chưa canh** (chỉ gọi `/api/bookings` không tham số để tìm bản ghi) |
| `POST /api/bookings` (kiểm tra `weeks`) | Khi `repeatWeekly = true`, từ chối `weeks < 2`, `weeks > 12`, hoặc không phải số nguyên với mã `400` và thông điệp `'Số tuần lặp phải là số nguyên từ 2 đến 12'` | **Chưa canh** |
| `POST /api/bookings` (`skipConflicts: true` & trùng toàn bộ tuần) | Trùng một phần + `skipConflicts: true` trả `201` (`{ok, createdCount, seriesId, dates}`) chỉ lưu tuần trống; trùng toàn bộ tuần trả `409` (`'Tất cả các tuần được chọn đều đã có lịch đặt'`, không có `partialConflict`) | **Chưa canh** |
| `POST /api/bookings` (kiểm tra đầu vào cơ bản) | Thiếu `title`, `roomId`, `owner` hoặc `date` không đúng `YYYY-MM-DD` trả `400` | Chỉ canh `endTime <= startTime` |
| `PATCH /api/bookings/:id/cancel` (`scope: 'following'`) | Hủy các buổi `date >= existing.date` chưa bắt đầu trong cùng `seriesId`, giữ buổi trước đó `booked`, trả `{ok, id, status, cancelledIds}`; nếu toàn bộ ứng viên đã qua trả `409` | **Chưa canh** (chỉ canh `scope: 'single'`) |
| `POST /api/bookings/:id/cancel` (không gửi body) | Hỗ trợ cả phương thức `POST` ngoài `PATCH`, mặc định `scope = 'single'` khi body rỗng | **Chưa canh** |
| `GET /api/rooms` & `GET /api/rooms?date=...` | Trả danh sách phòng kèm `bookedSlots` chỉ gồm lịch `status = 'booked'` (không gồm lịch `cancelled`), sắp xếp `start_time ASC` | **Chưa canh** |
| `/api/*` không tồn tại | Trả `404` `{error: 'Không tìm thấy'}` | **Chưa canh** |

### Kiểm chứng làm hỏng trước khi bổ sung test

- **Chỗ làm hỏng:** Trong `server/index.js`, đổi `const owner = url.searchParams.get('owner');` thành `const owner = null;` (làm hỏng hoàn toàn bộ lọc `?owner=...` của `GET /api/bookings`).
- **Kết quả `npm test`:** Vẫn **Xanh** (`tests 9, pass 9, fail 0`) — lưu tại [evidence/02-mutation-before-tests-owner-filter.txt](evidence/02-mutation-before-tests-owner-filter.txt). Sau đó trả `server/index.js` về nguyên trạng.

---

## 2. Bổ sung test giữ hành vi trước khi tách và thử làm hỏng từng chỗ

Đã bổ sung 4 test giữ hành vi (characterization tests) trong tệp mới `tests/bookings-characterization.test.js` **trước khi tách tệp** (commit `c1de2a8`), tổng bộ test nâng lên **13 test (13/13 xanh)** — lưu tại [evidence/03-test-with-characterization.txt](evidence/03-test-with-characterization.txt).

Vì các test giữ hành vi xanh ngay trên code hiện có, đã làm hỏng lần lượt từng chỗ trong `server/index.js` để xác minh mỗi test đều bắt lỗi được, sau đó khôi phục lại:

| Test giữ hành vi trong `tests/bookings-characterization.test.js` | Làm hỏng tạm thời trong `server/index.js` | Kết quả `npm test` khi làm hỏng | Bằng chứng |
|---|---|---|---|
| **Test 10:** `GET /api/bookings` lọc đúng `owner`, có `roomName` và sắp xếp tăng dần | Bỏ đọc `url.searchParams.get('owner')` (gán `owner = null`) | **Đỏ** (`tests 13, pass 12, fail 1` — `not ok 10`) | [evidence/04-mutation-verify-1-owner.txt](evidence/04-mutation-verify-1-owner.txt) |
| **Test 11:** `POST /api/bookings` từ chối `weeks` ngoài `2..12` hoặc không phải số nguyên | Vô hiệu hóa điều kiện `!Number.isInteger(weeks) \|\| weeks < 2 \|\| weeks > 12` | **Đỏ** (`tests 13, pass 12, fail 1` — `not ok 11`) | [evidence/05-mutation-verify-2-weeks.txt](evidence/05-mutation-verify-2-weeks.txt) |
| **Test 12:** `POST /api/bookings` xử lý `skipConflicts=true` và trả `409` khi trùng toàn bộ tuần | Bỏ `&& !skipConflicts` tại kiểm tra `conflictDates.length > 0` | **Đỏ** (`tests 13, pass 12, fail 1` — `not ok 12`) | [evidence/06-mutation-verify-3-skip-conflicts.txt](evidence/06-mutation-verify-3-skip-conflicts.txt) |
| **Test 13:** Hủy lịch `scope=following`, chặn chuỗi đã qua, hỗ trợ `POST` không body và khớp `/api/rooms?date` | Vô hiệu hóa nhánh `scope === 'following' && existing.seriesId` | **Đỏ** (`tests 13, pass 12, fail 1` — `not ok 13`) | [evidence/07-mutation-verify-4-following.txt](evidence/07-mutation-verify-4-following.txt) |

---

## 3. Tách `server/bookings.js` và kiểm tra giữ nguyên hành vi

- **Thay đổi cấu trúc (commit `4001843`):**
  - Tạo mới `server/bookings.js` chứa `getCurrentLocalDateTime`, `isBookingNotStarted`, `readRawBody`, `listBookings`, `createBooking`, `cancelBooking` và hàm điều phối `handleBookingRoutes(request, response, url, send)`.
  - Gọn lại `server/index.js` (giảm từ 256 dòng xuống 100 dòng): chỉ giữ HTTP server, `/api/health`, `/api/rooms`, ủy quyền các đường `/api/bookings*` sang `handleBookingRoutes`, và phục vụ static frontend.
  - Giữ nguyên tuyệt đối mọi mã trạng thái HTTP, cấu trúc JSON trả về, thông điệp tiếng Việt và câu lệnh SQL/transaction.
- **Kiểm tra ngay sau khi tách (không sửa bất kỳ tệp test nào):**
  - `npm test`: **Xanh 13/13** (`tests 13, pass 13, fail 0`) — lưu tại [evidence/08-test-after-refactor.txt](evidence/08-test-after-refactor.txt).
  - `git diff --stat -- tests`: **trống hoàn toàn** — lưu tại [evidence/09-git-status-and-diff-tests.txt](evidence/09-git-status-and-diff-tests.txt).
  - `git show --stat 4001843`: chỉ đúng 2 tệp `server/bookings.js` và `server/index.js` thay đổi.

---

## 4. Kiểm tra thực tế 3 màn hình trên web

Khởi chạy máy chủ API (`npm run server` cổng `5191`) và giao diện Vite (`npm run dev` cổng `5190`), truy cập `http://localhost:5190` và đi qua đủ 3 màn hình:

1. **Màn hình `Đặt phòng`** ([evidence/screen-1-dat-phong.png](evidence/screen-1-dat-phong.png)): Hiển thị thanh điều hướng màu `#b3121b`, form chọn phòng (`Phòng Sen`, `Phòng Trúc`, `Phòng Mai` tải từ `/api/rooms`), ngày định dạng `16/12/2026`, khung giờ, tùy chọn `Lặp hằng tuần` và nút `Đặt phòng`.
2. **Màn hình `Phòng họp`** ([evidence/screen-2-phong-hop.png](evidence/screen-2-phong-hop.png)): Bộ lọc `Ngày: 14/12/2026`, 3 thẻ phòng hiển thị sức chứa và khung giờ đã đặt (`09:00–10:00 đã đặt`, `13:30–14:30 đã đặt`, `Còn trống cả ngày`) cùng nút `Đặt phòng này`.
3. **Màn hình `Lịch của tôi`** ([evidence/screen-3-lich-cua-toi.png](evidence/screen-3-lich-cua-toi.png)): Gọi `GET /api/bookings?owner=Nam` qua `server/bookings.js` mới tách, hiển thị đúng 2 thẻ lịch của `Nam` (`Họp nhóm tuần`, `Demo cho khách`), định dạng `DD/MM/YYYY · HH:MM–HH:MM`, nhãn `Đã đặt` và nút `Hủy lịch`.
