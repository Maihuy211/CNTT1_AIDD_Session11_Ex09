# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Không sửa code hay test. Đọc `server/index.js` và `tests/booking-basics.test.js`, liệt kê tất cả hành vi của các đường API chưa được bộ test hiện tại canh; sau đó làm hỏng thử 1 chỗ để chứng minh `npm test` vẫn xanh rồi trả code về nguyên trạng. | Liệt kê các hành vi bỏ trống trên `GET /api/bookings?owner`, `POST /api/bookings` (`weeks`, `skipConflicts`, trùng toàn bộ tuần), `PATCH/POST /api/bookings/:id/cancel` (`scope: 'following'`, `POST` không body), `GET /api/rooms?date`. Thử bỏ lọc `owner` trong `GET /api/bookings`, `npm test` vẫn xanh `9/9`, sau đó khôi phục `server/index.js`. | Đọc trực tiếp `server/index.js` và `evidence/02-mutation-before-tests-owner-filter.txt`, xác nhận `npm test` xanh `9/9` dù lọc `owner` đã hỏng. Chọn 4 nhóm hành vi chính của `/api/bookings*` để viết test giữ hành vi trước khi tách. |
| 2 | Viết thêm test giữ hành vi trong tệp mới `tests/bookings-characterization.test.js` cho 4 nhóm hành vi chưa được canh của các đường `/api/bookings*`, chưa tách tệp và không sửa code ứng dụng. Chạy `npm test` (phải xanh), sau đó làm hỏng từng chỗ một để chắc chắn từng test đều đỏ rồi trả code về nguyên trạng và commit tệp test. | Tạo `tests/bookings-characterization.test.js` với 4 test mới; `npm test` xanh `13/13`; làm hỏng lần lượt 4 chỗ thì lần lượt test 10, 11, 12, 13 bị đỏ (`pass 12, fail 1`); trả `server/index.js` về sạch và commit `c1de2a8`. | Mở kiểm tra 4 tệp log đỏ `evidence/04-...` đến `07-...`, thấy đúng từng test mới bắt trúng từng lỗi. Xác nhận `tests/bookings-characterization.test.js` đã được commit riêng trước khi refactor. |
| 3 | Tách toàn bộ phần xử lý lịch đặt (`/api/bookings` và `/api/bookings/:id/cancel`) từ `server/index.js` sang `server/bookings.js`, không thay đổi mã trả về, nội dung JSON hay dữ liệu lưu. Tuyệt đối không sửa bất kỳ tệp nào trong `tests/`. Tách xong thì dừng để chạy `npm test`, kiểm `git status` và `git diff --stat -- tests`. | Tạo `server/bookings.js` (183 dòng) xuất `handleBookingRoutes`, rút gọn `server/index.js` (còn 100 dòng). Chạy `npm test` đạt `13/13` xanh, `git diff --stat -- tests` trống hoàn toàn. | Kiểm tra `evidence/08-test-after-refactor.txt` (`13/13` pass), `evidence/09-git-status-and-diff-tests.txt` (`git diff --stat -- tests` rỗng), đọc đối chiếu từng nhánh giữa `server/bookings.js` và bản cũ. Commit refactor `4001843`. |
| 4 | Khởi chạy `npm run server` và `npm run dev`, mở web tại `http://localhost:5190`, đi qua đủ 3 màn hình (`Đặt phòng`, `Phòng họp`, `Lịch của tôi`) và chụp ảnh màn hình lưu vào `evidence/`. | Khởi chạy server cổng 5191 và Vite cổng 5190, đi qua 3 màn hình, kiểm tra dữ liệu tải đúng từ API (không có lỗi ứng dụng), lưu 3 ảnh `screen-1-dat-phong.png`, `screen-2-phong-hop.png`, `screen-3-lich-cua-toi.png` và dọn tệp DB tạm. | Mở xem trực tiếp cả 3 ảnh PNG trong `evidence/`: giao diện đúng `AGENTS.md` (màu `#b3121b`, ngày `DD/MM/YYYY`, dạng thẻ, `Lịch của tôi` chỉ hiện lịch của `Nam`). Commit tài liệu và bằng chứng. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 9`, `pass 9`, `fail 0` | Không có lỗi (nhưng bỏ lọc `owner` vẫn xanh `9/9`) | `7182f07` |
| Đỏ (thử làm hỏng 4 chỗ sau khi thêm test) | `npm test` (4 lần làm hỏng) | Mỗi lần: `tests 13`, `pass 12`, `fail 1` | Lần 1–4 làm đỏ lần lượt test 10 (`owner`), test 11 (`weeks`), test 12 (`skipConflicts`), test 13 (`following`) | `c1de2a8` (tạm sửa `server/index.js` rồi khôi phục) |
| Xanh (sau khi tách `server/bookings.js`) | `npm test` | `tests 13`, `pass 13`, `fail 0` | Không có lỗi; `git diff --stat -- tests` trống | `4001843` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| `server/index.js` — bỏ lọc `owner` (`owner = null`) **trước** khi thêm test | **Xanh** (`tests 9, pass 9, fail 0`) | Khôi phục code, ghi nhận bằng chứng lỗ hổng `evidence/02-...` và viết test giữ hành vi cho `GET /api/bookings?owner=...`. |
| `server/index.js` — bỏ lọc `owner` **sau** khi thêm test | **Đỏ** (`tests 13, pass 12, fail 1` — test 10 trượt) | Khôi phục code, lưu `evidence/04-mutation-verify-1-owner.txt`. |
| `server/index.js` — bỏ kiểm tra `weeks` ngoài `2..12` | **Đỏ** (`tests 13, pass 12, fail 1` — test 11 trượt) | Khôi phục code, lưu `evidence/05-mutation-verify-2-weeks.txt`. |
| `server/index.js` — bỏ điều kiện `!skipConflicts` | **Đỏ** (`tests 13, pass 12, fail 1` — test 12 trượt) | Khôi phục code, lưu `evidence/06-mutation-verify-3-skip-conflicts.txt`. |
| `server/index.js` — vô hiệu hóa nhánh `scope === 'following'` | **Đỏ** (`tests 13, pass 12, fail 1` — test 13 trượt) | Khôi phục code, lưu `evidence/07-mutation-verify-4-following.txt`, rồi commit test (`c1de2a8`) trước khi tách tệp. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không có chỗ lệch hành vi hay sửa nhầm tệp test nào trong quá trình tách tệp. Trong lúc mở web kiểm tra ở `http://localhost:5190`, console ghi nhận 1 cảnh báo `404` cho `/favicon.ico` (có sẵn từ dự án gốc vì chưa có biểu tượng favicon, không liên quan đến phần tách `server/bookings.js`).
- Phát hiện bằng cách nào: Kiểm tra `git diff --stat -- tests` (rỗng), `git show --stat 4001843` (chỉ có `server/bookings.js` và `server/index.js`), chạy lại toàn bộ `npm test` (`13/13` xanh), đọc log console trình duyệt và xem trực tiếp 3 ảnh chụp màn hình.
- Đã xử lý và kiểm lại ra sao: Giữ nguyên không thêm thay đổi ngoài phạm vi (không đụng `index.html` hay `tests/`), xác nhận mọi API (`/api/rooms`, `/api/bookings?owner=Nam`, `/api/bookings`, `/api/bookings/:id/cancel`) hoạt động chính xác cả qua test tự động lẫn trên 3 màn hình web.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - Test 10 (`tests/bookings-characterization.test.js:9`): tạo lịch cho hai người dùng `Lan` và `Minh` ở hai phòng và khung giờ khác nhau, gửi `GET /api/bookings?owner=Lan`; mong nhận `200`, chỉ gồm lịch của `Lan` kèm `roomName` và sắp xếp theo giờ tăng dần, trong khi `GET /api/bookings` không tham số vẫn trả cả `Lan` và `Minh`.
  - Test 11 (`tests/bookings-characterization.test.js:29`): gửi `POST /api/bookings` với `repeatWeekly: true` và `weeks` lần lượt là `1`, `13`, `2.5`; mong nhận `400` cùng đúng thông điệp lỗi và không lưu bản ghi nào.
  - Test 12 (`tests/bookings-characterization.test.js:44`): đặt sẵn lịch chặn tuần 2, rồi gửi `POST /api/bookings` lặp 3 tuần kèm `skipConflicts: true` — mong nhận `201`, `createdCount: 2`, `dates` chỉ gồm tuần 1 và tuần 3 gắn chung `seriesId`; sau đó gửi lại đúng chuỗi lặp 3 tuần đã kín hết — mong nhận `409` với thông điệp trùng toàn bộ và không có `partialConflict`.
  - Test 13 (`tests/bookings-characterization.test.js:73`): tạo chuỗi 3 tuần tương lai, hủy từ tuần 2 bằng `PATCH` + `{scope: 'following'}` (mong `200`, `cancelledIds` chứa tuần 2 & 3 và `GET /api/rooms?date=...` trả `bookedSlots: []`); hủy tiếp tuần 1 bằng `POST` không gửi body (mong `200`, mặc định `single`); và hủy `scope: 'following'` trên chuỗi năm `2020` đã qua (mong `409` với thông điệp không thể hủy lịch đã qua).
- **Bộ test còn chưa canh điều gì?**
  - Chưa canh trường hợp gửi JSON sai cú pháp (malformed JSON body) lên `POST /api/bookings` hoặc `/cancel`.
  - Chưa canh chuỗi lặp có nửa đầu đã qua và nửa sau ở tương lai khi hủy `scope: 'following'` (hiện mới canh chuỗi hoàn toàn tương lai và chuỗi hoàn toàn đã qua).
  - Chưa canh phản hồi `404` cho đường dẫn `/api/...` không tồn tại và chưa có kiểm thử E2E tự động cho thao tác bấm hộp thoại hủy trên trình duyệt.
