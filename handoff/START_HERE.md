# CityMETER Luxury Brands — Developer Handoff

รุ่นเผยแพร่ 0.9 · 25 ธ.ค. 2569 · ข้อมูลตรวจ 21 ต.ค. และ 19 ธ.ค. 2569

เริ่มอ่าน `source/handoff/README.md` จากนั้น Product Statement (`source/PRODUCT_STATEMENT.md` + `source/handoff/product-statement.json`), Product Brief และ Implementation Plan ในโฟลเดอร์ `source/handoff` ทั้ง `.md` และ `.json` ใช้คู่กัน

เข้าโฟลเดอร์ `source` แล้วรัน `npm test` และ `npm start` เปิด http://127.0.0.1:4173/

ชุดนี้มี source code (ES modules อ่านง่าย มีคอมเมนต์สัญญาทุกโมดูล), datasets, verified assets, 218 unit tests, JSON Schema 1.3.0, acceptance criteria AC01–AC28, ตัวสร้างข้อมูล `scripts/build-outlets.py`, สคริปต์สร้าง manifest/bundle และตรวจ live bytes อ่าน `source/AGENTS.md` ก่อนแก้ไข

สถานะโลโก้สถานที่ในรุ่นนี้: ทะเบียนของชีต 50 ไฟล์ มีแล้ว 47 (33 ไฟล์จากชีต 14 ไฟล์จากเดโมอื่นที่ไบต์ตรงกัน) ยังรอ 3 ไฟล์ สถานที่ใหม่ 63 แห่งของเดือนธันวาคมมีโลโก้ 40 แห่ง อีก 23 แห่งแสดงชื่อ (`data/venue-logo-links.json → register.without`) งานต่อคือ plan N16 และ N17

เว็บจริง: https://montri-th.github.io/luxurybrands/
Repository: https://github.com/montri-th/luxurybrands

`RELEASE_RECEIPT.json` ผูกชุดส่งต่อกับ commit, ผล GitHub Pages และ live attestation ส่วน `evidence/` เป็นหลักฐานหน้าจอจริงและผลเทียบ hash ของไฟล์บนเว็บ แยกจาก source ที่ commit แล้ว
