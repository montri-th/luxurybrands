# Data and method

**Dataset:** CityMETER Luxury Brands Thailand  
**Rounds read:** 2026-10-21 (349 rows) and 2026-12-19 (498 rows), Asia/Bangkok; research sheet exported 2026-12-24  
**Record grain:** one brand–point-of-sale observation  
**Release level:** exploratory public demo; not a complete market census


> หน่วยข้อมูล: หนึ่งรายการ = หนึ่ง brand–point-of-sale observation — บนหน้าจอเรียกว่า “สาขา” (ร้าน เคาน์เตอร์ หรือ shop-in-shop ของแบรนด์หนึ่งในสถานที่หนึ่ง) ไม่ใช่จำนวนสาขาทั้งประเทศของแบรนด์

## หน่วยข้อมูลและขอบเขต

หนึ่งรายการคือแบรนด์–สาขา อาจเป็น boutique, beauty counter, department store, multibrand retailer, duty-free, outlet, pop-up หรือร้าน standalone หลายแบรนด์อาจใช้หน้าร้านและพิกัดเดียวกัน ขณะที่แบรนด์เดียวอาจมีหลายแถวในศูนย์เดียวกัน จึงรายงาน **แบรนด์ไม่ซ้ำ** และ **สาขา** แยกกัน ไม่เรียกจำนวนแถวว่า “จำนวนหน้าร้านอิสระ”

Research refresh มี 847 รายการจากสองรอบ (349 รายการตรวจ 21 ต.ค. 2569 และ 498 รายการตรวจ 19 ธ.ค. 2569) รวม 149 แบรนด์ใน 39 จังหวัด และรักษาต้นฉบับ 352 แถวสำหรับ legacy reconciliation ไม่ลบแถวที่ตรวจพบปิดถาวร เว็บไซต์มี 1,063 research records: 847 refresh และ 216 รายการเดิม ในจำนวนนี้ 57 รายการเดิมจับคู่กับรายการ refresh ได้แล้ว จึงไม่นับเป็นอีกหนึ่งสาขา เหลือ 1,006 รายการที่ไม่ซ้ำกัน ทั้งหมดนี้ไม่ใช่จำนวนร้านที่เปิดอยู่ รายละเอียดจำนวนล่าสุดและ coverage อยู่ใน `data/luxury.json` → `meta`; ตารางบนหน้าเว็บแสดงจำนวนตามตัวกรองจริง

ครอบคลุม luxury designers, fine jewellery, watches, upscale streetwear, Thai designers และ curated retailers (กลุ่มหลัก) โดยแยก beauty/fragrance และ accessible premium เป็นกลุ่มขยาย การจัดกลุ่มเป็น research taxonomy ไม่ใช่การรับรองระดับแบรนด์จากหน่วยงานทางการ ค่าเริ่มต้นนับทุกกลุ่ม และหน้าแรกบอกข้อค้นพบของสองฝั่งแยกกันเสมอ เพราะรอบเดือนธันวาคมทำให้กลุ่มขยายเพิ่มจาก 27% เป็น 44% ของสาขา (373 จาก 843) ปุ่ม “ไม่รวมบิวตี้และพรีเมียม” หรือตัวกรอง `segment=main` เหลือเฉพาะกลุ่มหลัก

## รอบอ่าน 19 ธันวาคม 2569

ตั้งแต่รุ่น 0.9.0 ไฟล์ข้อมูลสร้างจากชีตวิจัยด้วย `scripts/build-outlets.py` ใน repo นี้ ชีตฉบับส่งออก 24 ธ.ค. 2569 (SHA-256 `063d3e7c21e0fe3952c71ed37ec60875f559de4b7e234401991505b369dd3ba3`) ให้ `data/luxury.json` รายชื่อสาขาในอาคารของ `data/venue-buildings.geojson` และใบรับ `data/build-report.json` คำสั่งเดียวกันเมื่อเติม `--check` เทียบผลกับไฟล์ที่เผยแพร่ทีละไบต์โดยไม่เขียนอะไร

- **สาขาใหม่ 498 แถว:** ทุกแถวหมายความว่า “แหล่งข้อมูลระบุว่ามี” ในวันที่ตรวจ 19 ธ.ค. 2569 (`source_listed`) ไม่ใช่การยืนยันว่าร้านเปิดอยู่ แหล่งคือตัวค้นหาสาขาของแบรนด์ 424 แถว directory ของศูนย์การค้า 47 แถว และผู้ประกอบการหรือผู้แทนจำหน่าย 27 แถว แบรนด์ในค่าเริ่มต้นเพิ่มจาก 113 เป็น 149 และจังหวัดจาก 9 เป็น 39
- **แถวเดือนตุลาคม:** 565 แถวและ 39 ศูนย์ที่เผยแพร่ไว้ออกมาเหมือนเดิมทุกไบต์ ยกเว้นการแก้ที่มีหลักฐานซึ่งใบรับระบุทีละรายการพร้อมค่าเดิม ได้แก่ (1) จุดอ้างอิงของ 5 ศูนย์ (จังซีลอน One Bangkok EmSphere EmQuartier Central Westville) ย้ายเข้าไปอยู่ในรอยอาคารของ OpenStreetMap ตามทะเบียน มีผลกับ 35 แถว (ตรวจซ้ำกับรอยอาคารในไฟล์นี้ได้ 4 ศูนย์ ส่วน One Bangkok ยังไม่มีรอยในไฟล์นี้) (2) BOYY Central Embassy เป็น “ปิดชั่วคราว” ตามหน้าสาขาของแบรนด์ (3) 19 แถวที่เดิมยังไม่มีสถานที่ได้สถานที่ เพราะทะเบียนยืนยันป้ายเดียวกันในจังหวัดเดียวกันแล้ว (Central Phuket Floresta 17 แถว MAYA 1 แถว Central Rangsit 1 แถว)
- **สถานที่:** 448 จาก 498 แถวมีรหัสสถานที่ที่ทะเบียนยืนยัน (325 แถวอยู่ใน 39 ศูนย์เดิม 123 แถวอยู่ในสถานที่ใหม่ 63 แห่ง) เปิดแล้วเห็นอาคารทั้งไซต์เมื่อมีไซต์ที่ตรวจแล้ว อีก 50 แถวทะเบียนยังไม่ชี้ขาดว่าอยู่ในสถานที่ใด จึงไม่ผูกกับสถานที่และไม่เดาจากชื่อ การ์ดของสาขาในศูนย์ ห้าง หรือสนามบินบอกว่ายังไม่จับคู่ King Power Phuket และ Think Park Chiang Mai มีรหัสแต่ยังไม่อยู่ในทะเบียนสาธารณะ จึงใช้ชื่อและจุดจากชีต รหัสของโครงการ Dusit Central Park อ่านเป็นศูนย์การค้า Central Park ในโครงการนั้น
- **พิกัด จังหวัด และย่าน:** จุดของทุกแถวใหม่อยู่ในจังหวัดที่แถวระบุ ย่านมาจาก point-in-polygon ของจุดเท่านั้น 41 แถวไม่มีจุด จึงนับในรายการ แบรนด์ และจังหวัด แต่ไม่มีหมุดและไม่มีย่าน
- **รายการเดิมที่จับคู่แล้ว 57 แถว:** ทะเบียนจับคู่รายการเดิมกับสาขาที่อ่านใหม่ (`matchedTo`) มุมมอง “ทั้งหมด รวมประวัติเดิม” แบรนด์ สถานที่ และจังหวัดจึงไม่นับซ้ำ (1,006 จาก 1,063 รายการ) หลักฐาน วันที่ และสถานะเดิมยังอยู่ครบ ดูได้บนการ์ดของสาขาที่จับคู่ (“รายการเดิม”) และในมุมมองประวัติเดิม อีก 159 รายการเดิมยังไม่จับคู่
- **สิ่งที่ไม่เผยแพร่:** ที่อยู่ เลขที่และเลขยูนิต หมายเหตุของผู้วิจัย เบอร์โทรศัพท์ อีเมล หน้า LINE และลิงก์ของพื้นที่ทำงานภายใน แหล่งพิกัดที่เป็นลิงก์ภายในเขียนเป็นคำว่า “CityMETER shopping centre record”
- **ตรวจ:** `tests/outlets.test.js` ถอดการแก้ในใบรับออกแล้วเทียบ SHA-256 ของแถวเดือนตุลาคม ตรวจจุดกับกรอบจังหวัดและขอบเขตย่าน ตรวจว่าสถานที่ทุกแห่งเปิดได้ และตรวจว่าไม่มีรายการเดิมนับซ้ำ

```sh
python3 -I scripts/build-outlets.py --master <ชีตที่ส่งออกเป็น .xlsx> --master-sha256 <sha256> --read-on 2026-12-24 \
  --shoppingcenter <checkout ของ montri-th/shoppingcenter> --check
```

## สถานะสาขาและประวัติ

- `permanently closed`: พบหลักฐานปิดถาวรของสถานที่นั้น เก็บรายการและลิงก์หลักฐานไว้ ค่าเริ่มต้นแยกออกจากรายการ refresh ที่ใช้สำรวจ presence
- `temporarily closed`: สถานะพัก/ปิดชั่วคราวจากแหล่งข้อมูล ไม่เปลี่ยนเป็นปิดถาวร
- `closure_conflict_review`: official listing ที่เพิ่งตรวจยังแสดงรายการ แต่แผนที่เดิมระบุปิดถาวร จึงคงหลักฐานทั้งสองชุดและพักจาก presence ค่าเริ่มต้น ไม่เลือกหลักฐานฝ่ายใดเป็นข้อยุติ
- พบใน official locator หรือ directory: ยืนยันว่ามีรายการอยู่ในแหล่งที่ตรวจ ไม่ใช่การยืนยันเปิดจริงด้วยการลงพื้นที่
- `legacy_unmatched`: แถวจากประวัติที่ยังจับคู่หรือยืนยันใหม่ไม่ได้ การไม่พบใน locator เพียงอย่างเดียวไม่เพียงพอให้ตัดสินปิดถาวร
- `matchedTo`: แถวจากประวัติที่ทะเบียนจับคู่กับรายการ refresh แล้ว ดูหัวข้อ “รอบอ่าน 19 ธันวาคม 2569”

ไฟล์นี้เก็บข้อสังเกต `permanently closed` จากประวัติ 21 แถว และ `temporarily closed` 2 แถว (ประวัติ 1 แถว และ BOYY Central Embassy ที่หน้าสาขาของแบรนด์ระบุปิดชั่วคราวเมื่อตรวจ 19 ธ.ค. 2569) สาขาที่ปิดชั่วคราวยังอยู่ในค่าเริ่มต้นพร้อมป้ายสถานะ มี closure conflicts 4 รายการที่สัมพันธ์กับแถวเดิม 52, 229, 324 และ 329 จึงแสดง refresh ตามค่าเริ่มต้น 843 จาก 847 รายการ รายการ conflict ยังดูได้ใน “ทั้งหมด รวมประวัติเดิม” พร้อมแหล่งข้อมูลและสถานะรอตรวจ

เมื่อหลักฐานขัดกัน ให้คงข้อขัดแย้งและวันที่ตรวจไว้ “Closed now” ตามเวลาทำการไม่ใช่ “permanently closed” และการย้ายร้านควรตรวจสถานที่เดิมกับสถานที่ใหม่แยกกัน

## พิกัดและการจับคู่ Shopping Center

พิกัดรักษาแหล่งที่มาและบทบาท (`geometryRole`, `geometryStatus`, `coordinateSource`) การกู้พิกัดจากลิงก์แผนที่เดิมยืนยันเพียงตำแหน่งที่ลิงก์นั้นชี้ ไม่ยืนยันว่าร้านยังเปิดอยู่ พิกัดจาก official locator ยังคงเป็นข้อสังเกตจากแหล่งข้อมูล พิกัดศูนย์การค้าหรืออาคารต้องอ่านเป็น **host-complex / building representative point** ไม่ใช่ประตูร้านหรือชั้นที่ร้านตั้งอยู่

refresh มีพิกัด 806/847 รายการ: จุดร้านที่แหล่งข้อมูลเผยแพร่เอง 240 แถว และตัวแทนศูนย์/อาคาร 566 แถว อีก 41 แถวของเดือนธันวาคมยังไม่มีพิกัด ไม่อ้างว่า 240 จุดแรกผ่านการสำรวจหน้าร้านแล้ว ประวัติ 348/352 แถวมีพิกัดที่ใช้ได้ อีก 4 แถว (41, 132, 315, 342) พัก geometry เดิมไว้เพื่อทบทวนตัวตน/host การใช้จุด host ใหม่ใน refresh ไม่ใช่การยอมรับพิกัดเดิมที่ถูกพัก

หากไม่มีพิกัดที่รองรับ ให้คงค่า missing และเก็บรายการในตาราง ไม่ใช้จุดกึ่งกลางย่าน จังหวัด หรือร้านข้างเคียงแทน การ์ดของสาขาแบบนี้บอกว่ายังระบุย่านไม่ได้ (ไม่ใช่ “อยู่นอกย่าน”) และแผนที่แสดงทั้งจังหวัดแทนหมุด จุดอ้างอิงผู้เช่ารายอื่นในอาคารเดียวกันต้องติดป้ายว่าเป็นตัวแทนอาคาร และมีหลักฐานยืนยัน host เดียวกันก่อนใช้

บริบท Shopping Center ใช้ **102 ศูนย์และสถานที่**: 39 แห่งของเดือนตุลาคมจาก CityMETER production กับ crosswalk 48 ชื่อสถานที่จาก research workbook และ 63 แห่งใหม่จากทะเบียนสถานที่สาธารณะของ CityMETER · Shopping Center (รหัส `SC-` และ `VN-`) การจับคู่เป็นชื่อเดียวกันหลัง normalize หรือ alias ที่ระบุ parent complex เดียวกัน เช่น Siam Takashimaya → ICONSIAM และ One Bangkok / Parade → One Bangkok ไม่มีการจับคู่ด้วย “ศูนย์ที่ใกล้ที่สุด”

ศูนย์ 39 แห่งของเดือนตุลาคมเก็บ UUID ของ CityMETER, external ID, ชื่อ และ latitude/longitude ของระเบียนศูนย์การค้าของ CityMETER ตรง ๆ ศูนย์ที่เพิ่มในเดือนธันวาคมใช้รหัสของทะเบียนสาธารณะเป็นทั้ง `id` และ `externalId` โดยไม่เพิ่ม UUID ของ production ไม่ใช้พิกัดที่ลดความละเอียดจาก map tile เป็นพิกัดร้าน ไม่บังคับจับคู่ชื่อที่ยังแยกตัวตนไม่ได้ เช่น Gaysorn Tower กับ record ของผู้เช่าภายในศูนย์ (MAYA และ Central Phuket Floresta ที่ค้างอยู่ในเดือนตุลาคม ทะเบียนยืนยันได้แล้วในรอบธันวาคม)

**Production source:** <https://landometer.com/v3/citymeter?d=shoppingCenter>  
**แหล่งที่บันทึกในไฟล์:** “CityMETER shopping centre record” (ที่อยู่ของบริการข้อมูลไม่เผยแพร่)  
**Retrieval date:** 2026-10-21 (39 ศูนย์) · ทะเบียนสถานที่สาธารณะอ่านจาก [CityMETER · Shopping Center](https://montri-th.github.io/shoppingcenter/) `data/venues.json` ฉบับ 14 ธ.ค. 2569 (63 แห่ง)

หน้าจอ production ระบุช่วงข้อมูลต้นทาง Google Places API **2026-05-28**, OpenStreetMap และ Longdo Map **2026-07-20**, ประมวลผล **2026-07-20** วันที่ดึงข้อมูลในเดือนตุลาคมจึงไม่ใช่วันที่ทุก attribute ได้รับการสำรวจใหม่

GLA/GFA มีทั้งค่ารายงาน ค่ารวบรวม และค่าคำนวณ ให้คง source/confidence ประกอบทุกครั้ง ตัวอย่างเช่น GFA บางแห่งคำนวณจาก GLA÷0.7 และ GLA บางแห่งประมาณจาก OSM ไม่สรุปรวมเป็นขนาดตลาดที่วัดยืนยันแล้ว จำนวน Longdo POIs ใกล้เคียงไม่ใช่จำนวนสัญญาเช่าหรือผู้เช่าที่เปิดจริง; demo ไม่ใช้จำนวนดังกล่าวแทนจำนวน luxury brands

## หมุดรายร้านและการจัดวางบนจอ

แต่ละสาขาที่มีพิกัดมี feature และหมุดของตัวเอง แม้หลายรายการจะใช้ชื่อแบรนด์หรือพิกัดต้นทางเดียวกัน ไม่มีการรวมหมุดตามระดับซูมหรือรวมตามอาคาร หน่วยนับยังเป็น brand–POS observation ไม่รับรองว่าหนึ่งหมุดเป็นหนึ่งหน้าร้านอิสระที่ผ่านการตรวจตัวตนครบแล้ว ประวัติที่เลือกแสดงเป็นข้อสังเกตเดิม ไม่ใช่จำนวนร้านใหม่เพิ่ม

เมื่อหมุดซ้อนกัน ระบบจัดตำแหน่งใน screen space ให้แต่ละหมุดเลือกได้ และวาดเส้นกลับพิกัดต้นทาง การจัดนี้คำนวณใหม่เมื่อเลื่อนหรือซูม ไม่เขียน latitude/longitude ใหม่ในข้อมูล แหล่ง GeoJSON คงตำแหน่งต้นทาง หมุดที่ใช้จุดตัวแทนศูนย์ยังคงบทบาทดังกล่าว

เมื่อดูระดับภูมิภาคหรือประเทศ เครื่องหมายรายร้านจะย่อขนาดลงเพื่อไม่ให้การจัดแยกกระจายร้านกรุงเทพฯ ไปทั่วแผนที่ ยังมีหนึ่งเครื่องหมายต่อหนึ่งรายการโดยไม่แทนด้วยตัวเลขรวม ซูมเข้าเพื่อดูหมุดรายร้านและอาคารสามมิติ

## กราฟและขอบเขตย่าน

กราฟและแผนที่ย่านใช้ **ขอบเขตตัวกรองก่อนการเลือกย่าน** (`scopeRows`) ส่วนหมุด ตัวเลขรวม และตารางใช้รายการหลังการเลือกย่าน/focus (`rows`) เพื่อให้การเทียบย่านยังเห็นทุกย่านในตัวกรองและ “แบรนด์เฉพาะย่าน” ไม่กลายเป็น 100% เมื่อเลือกย่านเดียว หน้าจอบอกความต่างนี้ด้วยคำอธิบายกำกับ แบรนด์ไม่ซ้ำนับเป็น Set ของชื่อแบรนด์ต่อย่าน; ย่าน × กลุ่มแบรนด์ แสดงเป็นตารางตัวเลขที่ระบายสีด้วย LDS `count` family; แบรนด์เฉพาะ/ร่วม เทียบทุกย่านที่มีสาขาใน `scopeRows` ก่อนตัดอันดับ ไม่แปลงเป็นยอดขายหรืออุปสงค์

แผนที่ภาพรวมระบายสีย่านตามแบรนด์ไม่ซ้ำด้วย `count` family (จำนวนรวม ไม่ใช่ความหนาแน่น) ครบทั้ง 41 ตัวอย่างสีของสเกล เรียงตามอันดับของค่า ค่าที่เท่ากันได้สีเดียวกัน คำอธิบายเป็นแถบต่อเนื่องที่เขียนค่าจริงกำกับบางจุด ใช้ HEX เดียวกันทั้งธีมสว่างและมืด (ถึงรุ่น 0.8 ใช้ 5 ระดับเท่าช่วง ซึ่งเมื่อกรุงเทพฯ มี 149 แบรนด์จะทำให้อีก 38 จังหวัดเหลือเพียงสองสี) ย่านที่นิยามไว้แต่ไม่พบแบรนด์ในตัวกรองแสดงเป็นศูนย์ที่สำรวจแล้ว (fill ต่ำสุด + เส้นขอบศูนย์) พื้นที่นอกย่านไม่ระบายสี ที่ zoom ≥ 14.5 สีย่านปิดเพื่อให้หมุดและอาคารอ่านได้ เมื่อเลือกย่านหรือสำรวจ 3 ย่าน เฉพาะย่านเหล่านั้นคงสีและรายละเอียด ย่านอื่นเหลือเส้นขอบบาง และรายการนอก focus เป็นจุดบริบทสีเทาที่ยังคงหนึ่งจุดต่อหนึ่งรายการ

ย่านใช้ polygon ที่นิยามคงที่จากหลักฐานชื่อพื้นที่และแนวถนน/แม่น้ำ แทนการเชื่อมจุดตามรัศมี รูปทรงจึงไม่เปลี่ยนเมื่อเลือกแบรนด์หรือสถานะ ใช้ point-in-polygon จากพิกัดต้นทาง; หากทับเส้นร่วมให้ใช้ priority และ ID คงที่เพื่อกำหนดสมาชิกหนึ่งย่านโดยไม่เปลี่ยนตามตัวกรอง

ขอบเขตเป็น **ข้อเสนอวิเคราะห์ที่ต้องตรวจเพิ่ม** ไม่ใช่เขตปกครอง ผลสำรวจผู้บริโภค หรือ catchment ที่ยืนยันแล้ว ข้อมูลที่อยู่นอกขอบเขตยังแสดงอยู่และไม่ถูกบังคับเข้าเขตใกล้สุด ชื่อย่านในข้อมูลเดิมเก็บไว้แยกจากการกำหนดย่านเชิงพื้นที่ อ่านรายละเอียด แหล่งอ้างอิง และแนวขอบใน [NEIGHBORHOOD_METHOD.md](docs/NEIGHBORHOOD_METHOD.md)

## อาคารสามมิติ

อาคารเป็นบริบทของสาขา ใช้รูปทรง footprint หรือ building parts จากแหล่งข้อมูล พร้อมเก็บ source identity และวิธีจับคู่ ไม่สร้างสี่เหลี่ยมหรือวงกลมจากพิกัดร้านเพื่ออ้างเป็นรูปทรงอาคาร ไม่เลือกอาคารที่ใกล้ที่สุดแทนการยืนยันตัวตนหรือ point containment

การแสดงความสูงแยกค่าที่แหล่งข้อมูลระบุ ค่าประมาณ และไม่ทราบ หากไม่ทราบให้คงค่า height ว่างและใช้ความสูงแสดงผล 3 เมตรเพื่อให้เห็นรูปทรงตามแนวทาง CityMETER Building ซึ่งไม่ใช่ความสูงที่วัดได้ พิกัดร้านภายใน host complex ไม่ยืนยันห้อง ชั้น หรือ footprint ของส่วนอาคารที่ร้านใช้จริง

ไฟล์นี้มี 60 host footprints และ 53 building parts จาก 9 hosts รองรับ 659/847 รายการ refresh สาขาของศูนย์ที่ยังไม่มีรอยอาคารในไฟล์นี้ใช้อาคารทั้งไซต์ของ CityMETER · Shopping Center (หัวข้อ “อาคารทั้งไซต์ของศูนย์”) ความสูงแบบจำลองของ 4 อาคารในทรงวาด (OSM ways 1053924942, 1053924944, 1491142739, 1053934669) อยู่ระหว่าง 45.44–74.60 เมตรและยังไม่มีความสูง/จำนวนชั้นจาก OSM รองรับ จึงเก็บ `height_m` ต้นทางไว้ แต่ตั้ง `height_status=model_height_review` และใช้ `display_height_m=3` เพื่อแสดงรูปทรงระหว่างรอตรวจ ไม่แก้ค่าต้นทางเป็นความสูงที่เดาขึ้นใหม่

## สิทธิ์และความพร้อม

ผู้ใช้อนุญาตให้นำบริบท Shopping Center ของ CityMETER มาใช้ใน demo นี้ สิทธิ์ของ underlying providers ยังคงแยกตามแหล่ง จึงเก็บ provenance และหลีกเลี่ยงการเผยแพร่ raw nearby-tenant lists, credentials หรือข้อมูลส่วนบุคคลที่ไม่จำเป็น แบรนด์และเครื่องหมายการค้าเป็นของเจ้าของตามกฎหมาย

แผนที่ใช้ vector tiles ของ [OpenFreeMap](https://openfreemap.org/) (OpenMapTiles schema, ข้อมูล OpenStreetMap) ผ่าน style ที่สร้างเองใน `js/map-style.js` ตั้งแต่รุ่น 0.3 แทน style สำเร็จรูป Positron/Dark พร้อม attribution ของ OpenFreeMap, OpenMapTiles และ OpenStreetMap ตามผู้ให้บริการ ไม่มี offline download หรือ bulk tile prefetch (ชั้นมวลอาคารโฟกัสดึง tile ซ้ำเฉพาะ ≤ 9 tiles ที่แตะย่านโฟกัส จาก URL เดียวกับที่ MapLibre โหลด) กราฟวาดภายในโปรเจกต์โดยไม่มีไลบรารีภายนอก การโหลด CDN หรือการเปิด demo สำเร็จไม่ใช่หลักฐานว่าสาขาทั้งหมดผ่าน field validation

## มวลอาคารเมือง (บริบท ไม่ใช่ข้อมูลของชุดนี้)

ตั้งแต่รุ่น 0.3 แผนที่แสดงอาคารทั้งเมืองจาก `building` source-layer ของ OpenFreeMap (ที่มา OpenStreetMap) สองชั้น:

- **ชั้นเมือง (quiet):** fill-extrusion จาก tile โดยตรง ใช้ `render_height` / `render_min_height` ที่ OpenMapTiles คำนวณจาก tag `height`, `building:levels` หรือค่า default เมื่อไม่มี tag อาคารที่ tile ระบุ `hide_3d` ไม่แสดง สีโทนเงียบจาก `--basemap-massing-quiet`
- **ชั้นโฟกัส:** อาคารที่ซ้อนทับ polygon ของย่านที่โฟกัส ถอดจาก tile เดียวกันด้วย `js/mvt.js` แล้ว **ขยายออกเล็กน้อยและลบมุมโค้ง** (`js/geometry.js`) ให้รูปทรงใหม่ล้อมต้นฉบับทั้งก้อน ยกความสูงขึ้น 0.35 เมตร เป็นการแสดงผลแบบโมเดลเมืองเท่านั้น (คำตอบต่อ maplibre-style-spec #1047 ที่ยังไม่รองรับใน MapLibre) ไม่เปลี่ยน footprint หรือความสูงต้นทางในข้อมูลใด
- อาคารจาก OSM ที่ซ้อนกับ **อาคารที่ตั้งร้าน** ใน `data/venue-buildings.geojson` ถูกตัดออกจากชั้นโฟกัสและซ่อนในชั้นเมืองด้วย feature id เพื่อให้อาคารที่ตั้ง (สี `map.activeLayer`) เป็นชั้นเดียวที่ถือข้อมูลของชุดนี้

ความสูงและรูปทรงจาก OSM เป็นบริบทที่ความครอบคลุมต่างกันรายพื้นที่ (OpenFreeMap รวมอาคารความสูงเดียวกันเป็น MultiPolygon เดียว) ห้ามนำไปอ้างเป็นความสูงจริง จำนวนชั้น หรือข้อเท็จจริงของร้าน รายการตรวจความครอบคลุมรายย่านอยู่ใน backlog N09

## กรอบจังหวัด (บริบทสำหรับมุมมองทั้งประเทศ)

`data/provinces.geojson` เก็บกรอบของ 39 จังหวัดที่มีสาขาในชุดข้อมูล (9 จังหวัดตั้งแต่รุ่น 0.4 และอีก 30 จังหวัดตั้งแต่รุ่น 0.9.0 ซึ่งคัดจากไฟล์ 77 จังหวัดของ CityMETER · Camera Shops ที่ทำจากต้นทางและ commit เดียวกัน กรอบเดิม 9 จังหวัดไม่เปลี่ยน) ที่มาคือ `provinces.geojson` ของ [OpenGISData-Thailand](https://github.com/chingchai/OpenGISData-Thailand) (ผู้เผยแพร่ระบุว่าขอบเขตการปกครองอ้างอิงกรมการปกครอง; สัญญาอนุญาต CC BY 4.0) ดึงเมื่อ 22 ต.ค. 2569 ที่ commit `fafcea179cda88b689f5697c3866a449e79cd298` (sha256 ของไฟล์ต้นทาง `310c3adf…011c0`) ด้วย `scripts/extract-provinces.mjs`: เลือกเฉพาะจังหวัดใน `js/model.js#PROVINCES` (จับคู่ด้วยชื่อไทย) ปัดพิกัดเป็น 5 ตำแหน่ง ไม่ simplify, id = รหัสจังหวัดของ production, `dopaCode` = รหัส 2 หลักของ DOPA (กรุงเทพมหานคร 10, ภูเก็ต 83 …) กรอบใช้เป็นบริบทและทางเดิน (ระบายสีตามจำนวนแบรนด์ไม่ซ้ำต่อจังหวัดต่ำกว่า zoom 9, กดเพื่อเจาะลง) ไม่ใช่การยืนยันขอบเขตการปกครอง และอาจต่างจากขอบเขตที่ CityMETER production ใช้ (backlog N13) attribution แสดงใน control ของแผนที่

## รหัสจังหวัดและ breadcrumb

ย่านทั้ง 10 มี `provinceCode` / `provinceName` ใน `data/neighborhoods.geojson` (metadata.version 2026-10-22-r2; geometry ไม่เปลี่ยน) รหัสตรงกับ path ของ CityMETER production ที่สังเกตเมื่อ 22 ต.ค. 2569 (`/v3/citymeter/BKK`, `/PKT`, `/CMI`, `/SPK`, `/NBI`, `/CBI`, `/PTE`, `/UDN`, `/NMA`) รหัสของอีก 30 จังหวัดเป็นชุดเดียวกับที่เดโมอื่นของ CityMETER ใช้ ยังไม่ได้เปิดหน้า production ทีละจังหวัด ระดับที่สามของ production เข้ารหัสชนิดใน path (`/L/{locale uuid}`, `/M/{dopa code}`) ย่านของชุดนี้ยังไม่ใช่ Locale จึงเสนอ `/N/{neighborhood id}` เป็นทางเลือกระหว่างรอลงทะเบียน (Inference — ยังไม่ได้ทำใน production) ระดับที่สี่คือสถานที่: ศูนย์การค้าที่จับคู่แล้วใช้ `centers[].id` ซึ่งเป็น Shopping Center id ของ CityMETER (`externalId` SC-…) จึงเสนอ `/V/{center id}` ต่อท้าย; สถานที่ที่ไม่มี id ใช้ป้ายชื่อ venue ตามข้อมูล ระดับย่านของสถานที่ตัดสินด้วย point-in-polygon ของจุดตัวแทนสถานที่ (พิกัดศูนย์ หรือแถวแรกที่มีพิกัด) ไม่ใช่ชื่อ สถานที่นอกย่านทั้ง 10 จึงไม่มีระดับย่าน

ก่อนเป็น production dataset ต้องกำหนดผู้รับผิดชอบ รอบตรวจสถานะ การทบทวน duplicate/physical-site identity การตรวจพิกัดภาคสนาม และสิทธิ์เผยแพร่ระดับข้อมูลให้ครบ

## โลโก้สถานที่ (venue)

ตั้งแต่รุ่น 0.5 แผงสถานที่ รายการสถานที่ และรายละเอียดร้านแสดงโลโก้ของสถานที่ (ศูนย์การค้า/ห้าง/โครงการ) จากทะเบียน `data/venue-logos.json` และไฟล์ใน `assets/venue-logos/` ที่มาคือแท็บ `10_VENUE_LOGOS` ของชีต research (CityMETER Luxury Brands Thailand — Market Refresh 2026-10-21) ตรวจเมื่อ 22 ต.ค. 2569: ชื่อ venue 96 รูปแบบ → 81 ชื่อเชื่อมโลโก้ได้จากไฟล์จริง 50 ไฟล์ (ใช้ร่วมเมื่อเป็นชื่อสะกดต่าง โซนในโครงการ หรือแบนเนอร์เครือ โดยระบุ `logo_role` ทุกแถว), 14 ชื่อไม่มีโลโก้ venue แยก (ถนน ย่าน อาคารเดี่ยว), ยังไม่พบ 1 (The Mall Ramkhamhaeng); ศูนย์การค้า 39 แห่งใน `07_SHOPPING_CENTERS` เชื่อมครบ สถานะรุ่น 0.5.0: ส่งไฟล์เข้าชุดติดตั้งและตรวจ sha256 ผ่านแล้ว 33 จาก 50 ไฟล์ (57 ชื่อ venue และ 29 ศูนย์การค้ามีโลโก้) อีก 17 ไฟล์ประกาศไว้ใน `meta.pending` ของทะเบียนพร้อม sha256 ตามชีต สถานที่เหล่านั้นแสดงชื่ออย่างเดียวจนกว่าไฟล์ที่ตรวจแล้วจะเข้ามา (ไม่มีรูปเสียหรือตัวแทน) `scripts/build-venue-logos.py` ตรวจ sha256 ของทุกไฟล์กับ manifest ก่อนคัดลอก (bytes ไม่เปลี่ยน) และกำหนดสีพื้นรองจากงานศิลป์ (โปร่งใส → stone `#E5E9E6`, โปร่งใสสีอ่อน → `#182327`, ไฟล์ทึบ → ขาว) การค้นหาใช้ Shopping Center id ก่อน แล้วจึงชื่อ venue ตรงตัว ไม่ fuzzy-match; ชื่อสถานที่ยังเป็นตัวระบุหลัก โลโก้ไม่เปลี่ยนแถว พิกัด หรือสถานะใด แหล่งที่มาต่อไฟล์ (หน้าทางการ/asset URL) อยู่ใน `assets/venue-logos-manifest.json` ไม่มีลิงก์ Drive ในทะเบียนสาธารณะ การรวบรวมไฟล์ไม่ใช่ใบอนุญาตเครื่องหมายการค้า สิทธิ์ยังเป็นของเจ้าของ แสดงเพื่อระบุสถานที่ของสาขาที่สังเกตได้เท่านั้น

**ไฟล์ที่รอโอน (รุ่น 0.8.0, 24 พ.ย. 2569):** ตามคำขอของเจ้าของ 24 พ.ย. 2569 (ที่ CityMETER · Shopping Center) · ทะเบียนบันทึก 17 ไฟล์ว่า “รอโอน” ตั้งแต่ 22 ต.ค. 2569 พร้อม SHA-256 ที่ชีตบันทึก · ชุดกลาง `scripts/logo-kit/` (citymeter-logos 1.1.0, `VenuePool.by_sha`) หาไฟล์ที่ไบต์ตรง SHA-256 นั้นในเดโมอื่นของ CityMETER: พบ 14 ไฟล์ (Camera Shops · Grocery · Restaurants · Fitness · Shopping Center) ไม่ใช้ชื่อจับคู่ · `python3 -I scripts/attach-family-venue-logos.py --family <โฟลเดอร์ checkout> --checked-on 2026-11-24` → `data/venue-logo-links.json` (เติมเฉพาะป้ายสถานที่และศูนย์ที่ทะเบียนผูกกับ logo key นั้นและยังว่าง: 21 ป้าย · 10 ศูนย์ เช่น Central Ladprao · ICONSIAM · Siam Center · Fashion Island) และ `assets/venue-logos-family/` · ทะเบียน `data/venue-logos.json` ไม่เปลี่ยน · ยังรอ 3 ไฟล์ที่ไม่มีในเดโมใด (roast8ry.jpeg · siam-takashimaya.png · siam-kempinski.svg) · ไฟล์ลิงก์เป็นไฟล์เสริม (`PARTIAL`)

**สถานที่ที่เพิ่มในเดือนธันวาคม (รุ่น 0.9.0, 25 ธ.ค. 2569):** ทะเบียนข้างต้นมีเฉพาะ 39 ศูนย์ของเดือนตุลาคม สถานที่ใหม่ 63 แห่งใช้โลโก้ที่เดโมอื่นของ CityMETER แสดงให้รหัสสถานที่เดียวกัน (`VenuePool.resolve`: งานศิลป์เดียวและบทบาทเดียวเท่านั้น ไม่ใช้ชื่อหรือระยะทาง) ได้ 40 แห่งจากไฟล์ใหม่ 27 ไฟล์ ซึ่งเก็บไบต์เดิมไว้เป็นสัญลักษณ์ใน `assets/venue-logos-register.svg` ไฟล์เดียว อีก 23 แห่งยังไม่มีไฟล์ในเดโมใด รายชื่อรหัสอยู่ใน `data/venue-logo-links.json` → `register.without` และหน้าเว็บแสดงชื่อ (MAYA แสดงโลโก้จากป้ายชื่อในทะเบียนเดิม)

## โลโก้และการระบุตัวตนแบรนด์

ใช้ทะเบียนโลโก้ 168 อัตลักษณ์จากแหล่งสาธารณะทางการ 155 และ retailer 13 ไฟล์ภายในเว็บครอบคลุมชื่อแบรนด์ทั้งปัจจุบันและประวัติใน snapshot นี้ การสะกดต่างกันเชื่อมด้วย alias ที่ตรวจแล้ว ไม่จับคู่ชื่อแบบคล้ายกันโดยอัตโนมัติ กรณีชื่อเดิม PRONTO & CO. เชื่อมกับ Amétora เฉพาะ identity ที่เจ้าของงานอนุมัติ ไม่แก้ชื่อในแถวประวัติ

เก็บ source URL, SHA-256, MIME, ขนาดต้นฉบับ และ viewport crop ของพื้นที่ว่างใน [manifest](assets/brand-logos-manifest.json) ไม่เปลี่ยนสี รูปทรง หรือสัดส่วนโลโก้ ใช้พื้นรองกลางตามสีหมึกจริง โลโก้มีหน้าที่ระบุแบรนด์เท่านั้น ไม่ใช้ขนาดหรือสีโลโก้เป็นตัววัดมูลค่า ความนิยม หรือสถานะเปิดร้าน ชื่อข้อความยังแสดงในตาราง รายละเอียด และ accessible label ของหมุดทุกจุด โดยชื่อยังใช้งานได้หากไฟล์ภาพโหลดไม่สำเร็จ

โลโก้ที่มีพื้นหลังโปร่งใสใช้พื้นรองเทาหินตาม LDS (#E5E9E6) ลดแสงจ้าของป้าย ส่วนภาพที่มีพื้นขาวติดมากับต้นฉบับยังคงพื้นเดิม การจัดกรอบให้กระชับเป็นการตัดพื้นที่ว่างรอบโลโก้ในชั้นนำเสนอ ไม่เปลี่ยนสี รูปทรง หรือ bytes ของภาพต้นฉบับ

## อาคารทั้งไซต์ของศูนย์

- **สิ่งที่แสดง:** เมื่อเปิดร้านหรือสถานที่ในศูนย์ที่มีไซต์ตรวจแล้ว แผนที่วาดอาคารทุกหลังของไซต์นั้นเป็น 3 มิติในสีเดียวกัน ไม่ใช่เฉพาะหลังที่จุดของร้านตั้งอยู่
- **แหล่ง:** จุดภายในอาคารละหนึ่งจุดจาก CityMETER · Shopping Center (`data/venue-sites.json` · 394 ไซต์ 5,764 จุด · ชีตวิจัยส่งออก 16 ธ.ค. 2569) จับกับอาคาร OpenStreetMap ของแผนที่ฐาน และอาคารของ CityMETER เฉพาะที่ OpenStreetMap ไม่มี
- **กติกา:** ร้านผูกกับศูนย์ด้วยรหัสสถานที่ในข้อมูล ศูนย์ที่มีรอยอาคารตรวจแล้วคงรอยเดิมไว้ แล้วเติมเฉพาะอาคารอื่นของไซต์ · ไม่จับคู่ด้วยชื่อหรือด้วยอาคารที่ใกล้ที่สุด · อาคารที่จุดของสถานที่อื่นตั้งอยู่ไม่ถูกนับเป็นของไซต์
- **ขอบเขต:** ศูนย์ที่ยังไม่มีไซต์ตรวจแล้วแสดงเฉพาะอาคารที่จุดของศูนย์หรือของร้านตั้งอยู่ · ความสูงเป็นค่าของแผนที่ฐานหรือแบบจำลอง ใช้ดูภาพ ไม่ใช่ค่าที่วัด · ตำแหน่งยูนิตของร้านในศูนย์ไม่ได้วาด · ถ้าไฟล์ไซต์โหลดไม่ได้ หน้านี้ยังทำงานและแสดงอาคารเท่าที่มีเหมือนเดิม
- **ร้านที่ไม่ได้ผูกกับศูนย์:** เมื่อเปิดร้าน แผนที่แสดงอาคารที่หมุดตั้งอยู่ (ยอมให้หมุดอยู่นอกผนังได้ไม่เกิน 3 ม.) ถ้าใต้หมุดไม่มีอาคาร ใช้อาคารที่ใกล้ที่สุดภายใน 25 ม. มีเส้นประรอบอาคารบนพื้น ระยะ และคำว่ายังไม่ยืนยัน · เป็นการอ่านจากตำแหน่ง ไม่ใช่หลักฐานว่าร้านอยู่ในอาคารนั้น
- **โค้ด:** `js/shell/venue-campus.js` (ชุดกลาง citymeter-shell 0.7.8 ไบต์เดียวกันทุกเดโม)

## ป้ายจังหวัดที่เป็นศูนย์

จังหวัดที่ตัวกรองปัจจุบันให้ค่า 0 ไม่มีป้ายบนแผนที่ แต่ยังมีสีของค่า 0 บนแผนที่ ในคำอธิบายสัญลักษณ์ และในตาราง จังหวัดที่เลือกอยู่ยังมีป้ายเสมอ (`js/map-layers.js` · `labelledAreas`)

## ข้อมูลติดต่อและที่อยู่ของบริการข้อมูล

- **ไม่มีข้อมูลติดต่อในไฟล์ที่เผยแพร่:** ไม่มีเบอร์โทรศัพท์ อีเมล บัญชี LINE หรือบัญชีผู้ใช้ ทั้งในข้อความและในตัวลิงก์ (`scripts/contact_rule.py` ถอดรหัสลิงก์แบบที่แถบที่อยู่แสดงก่อนตรวจ) ลิงก์ที่มีข้อมูลเหล่านี้ไม่เผยแพร่ แต่แถว สถานะ และวันที่ตรวจยังอยู่ครบ หน้าเว็บแสดงชื่อเว็บไซต์ของแหล่งกับเหตุผล (`sourceSite`, `sourceWithheld`)
- **รุ่น 0.8.17:** ไม่แสดงลิงก์ของ 4 สาขา (หน้า LINE) และลิงก์ที่มาของโลโก้แบรนด์ 3 กับโลโก้สถานที่ 3 (LINE) โลโก้ยังแสดงตามเดิม · ตัดเบอร์โทรออกจากหมายเหตุของ 5 สาขา ข้อความที่เหลือคงเดิม
- **ที่อยู่ของบริการข้อมูล CityMETER ไม่อยู่ในไฟล์:** ศูนย์ 39 แห่ง พิกัดของ 156 สาขา และรูปอาคารในไฟล์อาคารบอกแหล่งเป็นคำ (“CityMETER shopping centre record”, “CityMETER production building layer”) รหัส `id` ของศูนย์ยังเป็นรหัสของ CityMETER เพราะเป็นที่อยู่ของหน้าศูนย์ในเดโมนี้และเป็นลิงก์จาก CityMETER · Shopping Center
- **วิธีทำ:** ไฟล์ข้อมูลของ snapshot 21 ต.ค. 2569 สร้างนอก repo นี้ `scripts/publication_filter.py` จึงเป็นขั้นสุดท้ายก่อน commit ทุกครั้งที่นำไฟล์ใหม่เข้า และตัวสร้างใน repo เรียกขั้นนี้เอง สั่งด้วย `python3 -I scripts/publication_filter.py` (`--check` ตรวจอย่างเดียว) ใบรับที่ผูกกับไฟล์ได้ SHA-256 ของไฟล์ที่เผยแพร่ และเก็บค่าเดิมใน `builtFrom` ไม่มีแถว จุด หรือจำนวนใดเปลี่ยน
- **ตรวจ:** `tests/publication-contact.test.js` อ่านทุกไฟล์ใน repo และไม่ผ่านเมื่อข้อมูลติดต่อหรือที่อยู่ของบริการกลับมา

## ตำบลและแขวง

อำเภอหรือเขตที่เปิดแบ่งเป็นตำบลหรือแขวง ที่อยู่ของหน้าเป็น `at=BKK/S/103902` รหัส ชื่อ และขอบเขตเป็นชุดที่ CityMETER · Administrative Area เผยแพร่ (`../administrativearea/data/subdistricts/<CODE>.json` รูปแบบ `citymeter-subdistricts/1`) อ่านทีละจังหวัดด้วย URL สัมพัทธ์ ไม่คัดลอกมาเก็บ ขอบเขตใช้สำหรับนำทางและนับ ไม่ใช่เอกสารรับรองเขตปกครอง

- **รายการอยู่ที่ไหน:** สาขาอยู่ในเขตและแขวงที่จุดของสาขานั้นตั้งอยู่ สาขาที่ไม่มีจุดอยู่ในยอดของจังหวัดเท่านั้น ไม่จัดด้วยชื่อสถานที่หรือที่อยู่ และไม่ย้ายรายการไปอำเภออื่น
- **รุ่นนี้:** 934 จาก 990 สาขาระบุตำบลหรือแขวงได้ (94.3%) ที่เหลือ: ไม่มีจุดที่ใช้ได้ 43 · จุดอยู่นอกขอบเขตของจังหวัด 13
- **ผลรวม:** ตำบลหรือแขวงทั้งหมดของอำเภอ รวมกับ “ไม่ระบุตำบล/แขวง” เท่ากับตัวเลขที่หน้านี้แสดงของอำเภอนั้น (`tests/sublevel.test.js`)
- **ไม่ทราบไม่ใช่ศูนย์:** ตำบลที่ไม่มีรายการอ่านเป็นศูนย์เฉพาะเมื่อทุกรายการของอำเภอระบุตำบลได้ ถ้ายังมีรายการที่ระบุไม่ได้ ตำบลนั้นเป็นลายขีด เพราะรายการนั้นอาจอยู่ที่นี่
- **ตัวชี้วัด:** ทุกระดับนับสาขา แบรนด์ไม่ถูกบวกข้ามพื้นที่
- **สี:** สเกลจำนวนของหน้านี้เองตามค่าของพื้นที่ในระดับที่เปิด และบอกจำนวนต่อตารางกิโลเมตรของขอบเขตในรายการ (`js/area-level.js`)

## Names, links, buildings and people round a point (release 0.9.8)

- **A name typed.** The list under the search box is made in the browser from the data of this page (`js/find.js`) and from the names of provinces, districts and subdistricts of CityMETER · Administrative Area (`data/market/names.json`). A name written another way, on the other keyboard layout or with a word one or two keys off is still found; a guess stands apart under its own heading. A press opens the view the name means, and nothing in the data changes.
- **The building of a pin.** While nothing is open, a close view colours the building each point stands in, else the nearest one within 25 m. Footprints are OpenStreetMap, or CityMETER Building V4 where the unit rules say so. It does not confirm that the place occupies that building. CityMETER’s buildings are waited for 2.5 seconds at most; until they come, or when the service does not answer, OpenStreetMap’s are drawn in their place.
- **Companies behind brands.** `data/brand-groups.json` says which company runs 49 of the brands here, as the research sheet had it on 30 December 2026. Each line keeps the page it came from. Two readers opened the pages, one after the other, and a line stands only where the page says it; no company has confirmed it. A brand without a line has no company named, which does not mean it stands alone.
- **Where this kind of business gathers.** The market section names the neighbourhoods of this kind, what they stand with and the places that look the same and have none, from `data/market/zones/luxurybrands.json` of CityMETER · Administrative Area (its DATA_METHOD, section 28). They are drawn from the points of this page and are no administrative area. Standing near is an observation, not a cause.
- **All the places of one brand or one company.** A view about one of them shows every place it has here and says first how they stand by province. It counts what this page holds under the filters that are on; it is not the whole network of the brand.
- **People round a point.** About how many people live within a distance of a point comes from CityMETER · Resident: the registered people of November 2026, shared over the buildings that should be homes, in squares of about 180 m. It is an estimate, rounded to two figures. It says nothing about who passes by, who buys, or tenants and workers registered elsewhere.
- **Kept places.** A place kept with «เก็บ» stays in the reader's own browser; which place it is, is never sent.

## Counting the use of the page (release 0.9.9)

When the page is left, one line of numbers goes to citymeter.pages.dev itself: which page, its language, a small or a wide screen, opened from another page of the site, by a link or by itself, first time, again or often, the seconds it was on screen, and how many times something was opened, found by typing, shared, kept, compared or followed (`js/shell/tally.js` holds the whole list). There is no name of a place in it, no words typed, no address, no code for a reader or a device, and no cookie; nothing ties one line to another. The lines are kept for up to three months, and totals after that. A line under the answer says so and turns it off for that browser; a browser that asks not to be tracked is not counted, and neither is a copy of the page on another site.

## What stands round them, and what customers say (release 0.9.10)

- **What stands round them** (`why` in `data/market/zones/luxurybrands.json` of CityMETER · Administrative Area; its DATA_METHOD, section 28): up to 900 places of this kind, each set against two businesses of another kind in the same district, like it inside or outside a shopping centre. Only what differs clearly is said, with the middle value of either side: people living near, students, markets, a main road and so on. It says what is there, not why they came.
- **What customers told those who asked** (`asked`): surveys, studies and interviews, each with its page, year, country and who was asked. An answer from another country says so. It is what those people said there and then, not the customers of every shop.
- **Registered people to December 2030** on the card of a neighbourhood are the middle of the projection. Until the release before this one the card gave the low end of its range, about 3 percentage points lower.

## How the published page receives the register (release 0.9.11)

- **The whole country first.** Every record with what a view of the country needs: its name, its area, its figures, and its point rounded to two decimals of a degree (about 1 km). Counts, lists, searches and shared links read this file alone.
- **The rest by province.** The exact point and what only the record's own panel says (its sources and links) come when a reader opens a record, a province or a district, or moves the map close enough for a kilometre to be seen (zoom 9). A record opens on its exact point; subdistricts are counted on exact points.
- **Nothing is dropped.** The file in this repository is whole. Where the site is put together it is divided and proved to make the same register again; a part of another release is never mixed in.
