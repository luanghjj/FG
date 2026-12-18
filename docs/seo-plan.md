# Kế hoạch nội dung SEO cho azubihub.tech

Ngày lập: 16/12/2026  
Cập nhật triển khai Giai đoạn 1 + phiên bản tiếng Đức `/de/`: 18/12/2026

## 1. Định vị

AzubiHub giúp Azubi Việt học Ausbildung tại Đức bằng tài liệu song ngữ Đức – Việt, tập trung trước hết vào Fachkraft für Gastronomie và luyện thi IHK.

Sáu cụm từ khóa gốc:

1. App học Ausbildung tại Đức
2. Website ôn thi IHK
3. Tài liệu học Fachkraft für Gastronomie
4. Học tiếng Đức chuyên ngành cho Azubi
5. Công cụ học song ngữ Đức – Việt
6. Luyện thi Zwischenprüfung và Abschlussprüfung

## 2. Nhận xét nhanh về trang hiện tại & hướng xử lý

Trang chủ ứng dụng (`index.html`) chứa đầy đủ nội dung học thật: Lernfelder BfK-1, BfK-2, WiKO, GK, lộ trình Abschluss GVW và Produktion und Service, Übungsklausuren và dịch DE→VI. Vì toàn bộ nằm trong một ứng dụng đơn trang sau cổng đăng nhập, Google khó lập chỉ mục và xếp hạng riêng cho từng nhu cầu tìm kiếm như Zwischenprüfung, Abschlussprüfung, HACCP, Allergene hay từ vựng Gastronomie.

Hướng xử lý: giữ nguyên app để học tương tác, đồng thời xuất bản các trang nội dung công khai có URL riêng (đọc tự do không cần đăng nhập), mỗi trang trả lời trọn vẹn một nhu cầu tìm kiếm và gắn nút deep-link dẫn thẳng vào bài học / Flashcards / Quick Drill / Prüfungs-Arena tương ứng trong app.

## 3. Bảng chốt URL, Title & Schema cho 7 trang trụ cột (Nhóm A)

| # | URL chính thức (`https://azubihub.tech`) | Từ khóa chính | Title đã chốt | Schema | Trạng thái |
|---|---|---|---|---|---|
| 1 | `/` | app học Ausbildung tại Đức | `AzubiHub · App học Ausbildung tại Đức & Ôn thi IHK DE–VI` | `WebSite`, `EducationalOrganization` | Đã cập nhật |
| 2 | `/fachkraft-fuer-gastronomie/` | tài liệu học Fachkraft für Gastronomie | `Fachkraft für Gastronomie \| Tài liệu học Ausbildung song ngữ Đức – Việt` | `Course`, `BreadcrumbList`, `FAQPage` | Đã xuất bản |
| 3 | `/ihk-pruefung/` | website ôn thi IHK | `Ôn thi IHK Gastronomie \| Zwischenprüfung & Abschlussprüfung DE–VI` | `Course`, `BreadcrumbList`, `FAQPage` | Kế hoạch |
| 4 | `/zwischenpruefung-fachkraft-gastronomie/` | Zwischenprüfung Fachkraft für Gastronomie | `Zwischenprüfung Fachkraft für Gastronomie \| Ôn thi song ngữ Đức – Việt` | `Course`, `BreadcrumbList`, `FAQPage` | Đã xuất bản |
| 5 | `/abschlusspruefung-fachkraft-gastronomie/` | Abschlussprüfung Fachkraft für Gastronomie | `Abschlussprüfung Fachkraft für Gastronomie \| GVW, Thực hành & Fachgespräch` | `Course`, `BreadcrumbList`, `FAQPage` | Kế hoạch (Tuần 4) |
| 6 | `/tieng-duc-chuyen-nganh-gastronomie/` | tiếng Đức chuyên ngành Gastronomie | `Tiếng Đức chuyên ngành Gastronomie \| Từ vựng & Mẫu câu cho Azubi` | `Course`, `BreadcrumbList`, `FAQPage` | Kế hoạch (Tuần 5) |
| 7 | `/hoc-song-ngu-duc-viet/` | học song ngữ Đức Việt cho Azubi | `Học song ngữ Đức – Việt cho Azubi \| Chạm từ tra nghĩa & Flashcards` | `WebPage`, `BreadcrumbList`, `FAQPage` | Kế hoạch |
| 8 | `/hoc-bang-lai-xe-o-duc/` | học bằng lái xe ở Đức tiếng Việt | `Học bằng lái xe ở Đức tiếng Việt (B & B197) \| Đề thi thử & Mẹo thi · AzubiHub` | `Course`, `BreadcrumbList`, `FAQPage` | Đã xuất bản |
| 9 | `/leben-in-deutschland/` | ôn thi Leben in Deutschland tiếng Việt | `Ôn thi Leben in Deutschland tiếng Việt (310 câu BAMF) \| Đề thi thử & Mẹo thi` | `Course`, `BreadcrumbList`, `FAQPage` | Đã xuất bản |

## 4. Trang chủ đề (Nhóm B) & phiên bản tiếng Đức (`/de/`)

### Phiên bản song ngữ Việt–Đức (Nhóm B)
1. `/zwischenpruefung/hygiene-haccp/` — Hygiene, HACCP, Sinnerscher Kreis, pH-Skala *(Đã xuất bản)*
2. `/zwischenpruefung/allergene/` — 14 Allergene và cách thông báo cho khách *(Đã xuất bản)*
3. `/zwischenpruefung/service-tisch-eindecken/` — Gedeckarten, Tisch eindecken, Servierarten *(Tuần 3)*
4. `/zwischenpruefung/warenannahme-lagerung/` — Warenannahme, Kühlkette, MHD, FIFO *(Tuần 3)*
5. `/fachkraft-gastronomie/fleischteile-rind/` — Fleischteile Rind song ngữ *(Tuần 6)*
6. `/fachkraft-gastronomie/fleischteile-schwein/` — Fleischteile Schwein song ngữ *(Tuần 6)*
7. `/fachkraft-gastronomie/naehrwertberechnung/` — Nährwertberechnung, kJ, kcal, Grundumsatz *(Tuần 7)*
8. `/fachkraft-gastronomie/eiercode/` — Eiercode, Haltungsform, Gewichtsklassen *(Tuần 7)*
9. `/abschlusspruefung/produktion-und-service/` — Quy trình thực hành và Fachgespräch *(Tuần 4)*
10. `/abschlusspruefung/gaeste-reklamation/` — Reklamation theo L-A-S-T, mẫu câu tiếng Đức *(Tuần 8)*

### Phiên bản thuần tiếng Đức (`/de/`) kèm `hreflang` hai chiều (`de` ↔ `vi` + `x-default`)
1. `/de/fachkraft-fuer-gastronomie/` ↔ `/fachkraft-fuer-gastronomie/` *(Đã xuất bản)*
2. `/de/zwischenpruefung-fachkraft-gastronomie/` ↔ `/zwischenpruefung-fachkraft-gastronomie/` *(Đã xuất bản)*
3. `/de/zwischenpruefung/hygiene-haccp/` ↔ `/zwischenpruefung/hygiene-haccp/` *(Đã xuất bản)*
4. `/de/zwischenpruefung/allergene/` ↔ `/zwischenpruefung/allergene/` *(Đã xuất bản)*
5. `/de/fuehrerschein-klasse-b-b197/` ↔ `/hoc-bang-lai-xe-o-duc/` *(Đã xuất bản)*
6. `/de/leben-in-deutschland/` ↔ `/leben-in-deutschland/` *(Đã xuất bản)*

## 5. Bài viết kéo tìm kiếm tiếng Việt (Nhóm C)

1. Ausbildung Fachkraft für Gastronomie là gì, học mấy năm, thi những gì?
2. Zwischenprüfung Fachkraft für Gastronomie gồm những phần nào?
3. Abschlussprüfung Fachkraft für Gastronomie: lý thuyết và thực hành ra sao?
4. 100 từ vựng tiếng Đức chuyên ngành nhà hàng khách sạn cho Azubi
5. 14 chất gây dị ứng trong Gastronomie và cách nói với khách bằng tiếng Đức
6. HACCP là gì? 7 bước HACCP giải thích tiếng Việt
7. Cách bày bàn ăn Grundgedeck và Menügedeck
8. Mẫu câu tiếng Đức khi khách phàn nàn món ăn
9. Cách tính Nährwert, kJ và kcal trong bài thi Gastronomie
10. Eiercode trên trứng ở Đức đọc thế nào?

## 6. Lịch xuất bản 8 tuần

| Tuần | Nội dung | Trạng thái |
|---|---|---|
| 1 | Trang trụ cột Fachkraft für Gastronomie; trang Zwischenprüfung | Hoàn thành |
| 2 | Hygiene và HACCP; 14 Allergene | Hoàn thành |
| 3 | Service và Tisch eindecken; Warenannahme và Lagerung | Tiếp theo |
| 4 | Trang Abschlussprüfung; Produktion und Service | Kế hoạch |
| 5 | Tiếng Đức chuyên ngành Gastronomie; 100 từ vựng nhà hàng | Kế hoạch |
| 6 | Fleischteile Rind; Fleischteile Schwein | Kế hoạch |
| 7 | Nährwertberechnung; Eiercode | Kế hoạch |
| 8 | Reklamation và mẫu câu với khách; bài tổng hợp lộ trình ôn thi IHK | Kế hoạch |

## 7. Checklist SEO kỹ thuật & Google Search Console

- [x] URL riêng dạng thư mục công khai cho từng trang nội dung, đọc tự do không cần đăng nhập.
- [x] Title, meta description (140–160 ký tự), canonical, Open Graph, Twitter Card riêng cho từng trang.
- [x] JSON-LD hợp lệ (`WebSite`, `EducationalOrganization`, `Course`, `Article`, `BreadcrumbList`, `FAQPage`).
- [x] `robots.txt` mở crawl trang học và chặn `admin.html` + thư mục nội bộ.
- [x] `sitemap.xml` liệt kê đầy đủ 18 URL công khai (6 trang VI, 6 trang DE `/de/` và 6 trang ứng dụng).
- [x] Gắn `hreflang` hai chiều (`vi`, `de`, `x-default`) và nút chuyển ngôn ngữ `DE / VI` trên thanh điều hướng & thanh nổi Cirrel.
- [x] Gắn nút deep-link từ mỗi trang SEO vào đúng bài học / Flashcards / Quiz / Arena trong app.
- [ ] Xác minh tài sản miền `azubihub.tech` trên Google Search Console (bản ghi DNS TXT tại nhà cung cấp tên miền hoặc thẻ meta xác minh trong `index.html`).
- [ ] Gửi sơ đồ trang web `https://azubihub.tech/sitemap.xml` trong Google Search Console và yêu cầu lập chỉ mục 12 URL SEO mới (6 VI + 6 DE).
- [ ] Sau 4 tuần: rà soát truy vấn có hiển thị (Impressions), CTR và vị trí trung bình để ưu tiên viết sâu hơn.
