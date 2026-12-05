# Hệ Thống Quản Lý Phòng Khám (PhongKham)

Ứng dụng quản lý phòng khám gồm **backend Spring Boot (Java, Maven)** và **frontend React + Vite + Tailwind CSS**.

>  **Lưu ý:** Các mục có dấu `<...>` là giá trị giữ chỗ, cần thay bằng thông tin thực tế của dự án trước khi commit.

---

## Mục lục

1. [Công nghệ sử dụng](#1-công-nghệ-sử-dụng)
2. [Yêu cầu hệ thống](#2-yêu-cầu-hệ-thống)
3. [Cài đặt](#3-cài-đặt)
4. [Cấu hình môi trường](#4-cấu-hình-môi-trường)
5. [Chạy dự án](#5-chạy-dự-án)
6. [Tài khoản đăng nhập thử nghiệm](#6-tài-khoản-đăng-nhập-thử-nghiệm)
7. [Cấu trúc thư mục](#7-cấu-trúc-thư-mục)
8. [Xử lý sự cố thường gặp](#8-xử-lý-sự-cố-thường-gặp)

---

## 1. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Backend | Java, Spring Boot, Maven |
| Frontend | React, Vite, Tailwind CSS, React Router, lucide-react (bộ icon) |
| Cơ sở dữ liệu | Microsoft SQL Server |
| AI | Google Gemini API (model `gemini-3.1-flash-lite`, dự phòng `gemini-3.5-flash`) |

---

## 2. Yêu cầu hệ thống

| Công cụ | Phiên bản khuyến nghị | Kiểm tra |
|---|---|---|
| Git | >= 2.30 | `git --version` |
| JDK | 21 | `java -version` |
| Maven | >= 3.9 (hoặc dùng `mvnw` có sẵn trong dự án) | `mvn -v` |
| Node.js | >= 18 | `node -v` |
| npm | >= 9 | `npm -v` |
| Microsoft SQL Server | 2019 trở lên (bật TCP/IP, cổng mặc định `1433`) | Mở SSMS hoặc Azure Data Studio để kết nối thử |
| Gemini API Key | Lấy tại [Google AI Studio](https://aistudio.google.com/apikey) | — |
---

## 3. Cài đặt

### Bước 1: Tải mã nguồn

```bash
git clone <URL_REPOSITORY>
cd phongkham
```

### Bước 2: Tạo cơ sở dữ liệu SQL Server

Mở SSMS (hoặc Azure Data Studio) và tạo database trống:

```sql
CREATE DATABASE <ten_database>;
```

### Bước 3: Tạo bảng và dữ liệu ban đầu

Dự án đặt `spring.jpa.hibernate.ddl-auto=none`, nghĩa là **Hibernate không tự tạo bảng**. Bạn phải chạy script SQL thủ công trên database vừa tạo:

1. Mở file `<duong-dan-file-script.sql>` trong SSMS.
2. Chọn đúng database `<ten_database>`.
3. Nhấn **Execute** để tạo bảng và nạp dữ liệu mẫu (gồm các tài khoản thử nghiệm ở mục 6).

### Bước 4: Cấu hình môi trường

Xem mục [4. Cấu hình môi trường](#4-cấu-hình-môi-trường).

### Bước 5: Cài đặt thư viện backend

```bash
# Windows
mvnw.cmd clean install -DskipTests

# macOS / Linux
./mvnw clean install -DskipTests
```

### Bước 6: Cài đặt thư viện frontend

```bash
cd frontend
npm install
cd ..
```

---

## 4. Cấu hình môi trường

### 4.1. File `.env` (thư mục gốc dự án)

Backend tự nạp file `.env` ở thư mục gốc (cùng cấp với `pom.xml`) thông qua `spring.config.import=optional:file:.env[.properties]`. Vì vậy file `.env` viết theo định dạng `key=value` giống file properties:

```properties
# Kết nối SQL Server
spring.datasource.url=jdbc:sqlserver://localhost:1433;databaseName=<ten_database>;encrypt=true;trustServerCertificate=true
spring.datasource.username=<ten_dang_nhap_sql_server>
spring.datasource.password=<mat_khau>

# Khoá API của Google Gemini
GEMINI_API_KEY=<gemini_api_key>
```

> Nếu thông tin kết nối database của bạn đã được khai báo ở file khác (ví dụ `application-dev.properties`), chỉ cần đặt `GEMINI_API_KEY` trong `.env`.
> Biến `GEMINI_API_KEY` là bắt buộc. Thiếu biến này, backend sẽ không khởi động được hoặc tính năng AI không hoạt động.

### 4.2. Cấu hình trong `application.properties`

| Cấu hình | Giá trị | Ý nghĩa |
|---|---|---|
| `spring.jpa.hibernate.ddl-auto` | `none` | Không tự tạo hoặc sửa bảng, phải chạy script SQL |
| `spring.jpa.show-sql` | `true` | In câu lệnh SQL ra console (tiện khi phát triển) |
| `spring.jpa.properties.hibernate.dialect` | `SQLServerDialect` | Dùng SQL Server |
| `gemini.model` | `gemini-3.1-flash-lite` | Model Gemini chính |
| `gemini.fallback-model` | `gemini-3.5-flash` | Model dự phòng khi model chính lỗi |
| `spring.web.error.*` | `never` / `false` | Ẩn thông tin nội bộ khi API trả lỗi |

> **Bảo mật:** Không commit file `.env` chứa mật khẩu và API key thật lên Git. Hãy chắc chắn `.env` nằm trong `.gitignore`.

---

## 5. Chạy dự án

Cần mở **2 cửa sổ terminal**: một cho backend, một cho frontend.

### Terminal 1: Chạy backend (Spring Boot)

```bash
# Windows
mvnw.cmd spring-boot:run

# macOS / Linux
./mvnw spring-boot:run
```

Backend chạy tại: http://localhost:8080

### Terminal 2: Chạy frontend (Vite)

```bash
cd frontend
npm run dev
```

Frontend chạy tại: http://localhost:5173

> Cổng có thể khác tuỳ cấu hình trong `vite.config.js` và `application.properties`. Hãy xem địa chỉ hiển thị trong terminal sau khi chạy.

### Build production

```bash
# Build frontend (kết quả nằm trong frontend/dist)
cd frontend
npm run build
cd ..

# Đóng gói backend thành file .jar
./mvnw clean package -DskipTests

# Chạy file jar
java -jar target/<ten-file>.jar
```

### Kiểm tra dự án đã chạy đúng

1. Mở frontend trên trình duyệt.
2. Đăng nhập bằng một tài khoản ở mục 6.
3. Vào được trang chủ theo đúng vai trò là cài đặt đã thành công.

---

## 6. Tài khoản đăng nhập thử nghiệm

>  **Chỉ dùng cho môi trường phát triển và thử nghiệm.** Phải xoá hoặc đổi mật khẩu các tài khoản này trước khi triển khai thật.

| STT | Vai trò | Tên đăng nhập / Email | Mật khẩu | Quyền chính |
|---|---|---|---|---|
| 1 | Quản trị viên (Admin) | `admin01 | 123456 | Toàn quyền hệ thống, quản lý tài khoản |
| 2 | Bác sĩ | `<bacsi01>` | `123456` | Khám bệnh, kê đơn, xem hồ sơ bệnh nhân |
| 3 | Lễ tân | `<letan01>` | `<mat_khau>` | Tiếp nhận bệnh nhân, đặt lịch khám |
| 4| Bệnh nhân | `<linh chi >` | `123456` | Xem lịch khám và hồ sơ cá nhân |

> Danh sách vai trò trên là **dự kiến**. Hãy thay bằng các vai trò và tài khoản thật được tạo trong script SQL (xem thêm `DatabaseController.java`).

---

## 7. Cấu trúc thư mục

```
phongkham/
├── frontend/                       # Giao diện (React + Vite + Tailwind CSS)
│   ├── src/                        # Mã nguồn React (pages, api, ...)
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── vite.config.js
├── src/
│   ├── main/
│   │   ├── java/quanly/phongkham/
│   │   │   ├── config/             # Cấu hình (bảo mật, CORS, ...)
│   │   │   ├── controller/         # REST controller
│   │   │   ├── dto/                # Đối tượng truyền dữ liệu
│   │   │   ├── entity/             # Thực thể ánh xạ database
│   │   │   ├── repository/         # Truy vấn dữ liệu
│   │   │   ├── service/            # Xử lý nghiệp vụ
│   │   │   ├── DatabaseController.java
│   │   │   └── PhongkhamApplication.java   # Điểm khởi chạy
│   │   └── resources/              # Cấu hình ứng dụng
│   └── test/java/quanly/phongkham/ # Kiểm thử
├── .env                            # Biến môi trường (không commit)
├── pom.xml
└── README.md
```

---

## 8. Xử lý sự cố thường gặp

| Sự cố | Nguyên nhân thường gặp | Cách khắc phục |
|---|---|---|
| `Port 8080 was already in use` | Cổng bị chương trình khác chiếm | Đổi `server.port` trong `application.properties` hoặc tắt chương trình đang dùng cổng |
| Không kết nối được SQL Server | Sai thông tin trong `.env`, dịch vụ SQL Server chưa chạy hoặc chưa bật TCP/IP | Kiểm tra `spring.datasource.*`, bật dịch vụ SQL Server và bật TCP/IP cổng `1433` trong SQL Server Configuration Manager |
| `Invalid object name '...'` | Chưa chạy script tạo bảng (do `ddl-auto=none`) | Chạy script SQL ở Bước 3 mục Cài đặt |
| Lỗi SSL khi kết nối SQL Server | Chứng chỉ SQL Server không được tin cậy | Thêm `encrypt=true;trustServerCertificate=true` vào `spring.datasource.url` |
| Tính năng AI không trả lời / lỗi 401, 403 | Thiếu hoặc sai `GEMINI_API_KEY` | Kiểm tra lại khoá trong `.env` và khởi động lại backend |
| `JAVA_HOME is not set` / sai phiên bản Java | Chưa cài JDK hoặc dùng sai phiên bản | Cài JDK đúng phiên bản, đặt biến `JAVA_HOME` |
| Frontend không gọi được API (lỗi CORS) | Chưa cấu hình CORS hoặc sai địa chỉ backend | Kiểm tra lớp cấu hình trong `config/` và địa chỉ API trong `frontend/src/api/client` |
| `Cannot find module` khi chạy frontend | Chưa cài thư viện | Chạy lại `npm install` trong thư mục `frontend` |
| Không đăng nhập được bằng tài khoản thử | Dữ liệu mẫu chưa được nạp | Chạy lại script SQL ở Bước 3 mục Cài đặt |

---

## Đóng góp

1. Tạo nhánh mới: `git checkout -b feature/ten-tinh-nang`
2. Commit thay đổi: `git commit -m "Mô tả thay đổi"`
3. Đẩy nhánh lên: `git push origin feature/ten-tinh-nang`
4. Tạo Pull Request




