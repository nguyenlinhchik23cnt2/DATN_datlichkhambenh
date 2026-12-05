
-- =============================================
-- 1. TAO CO SO DU LIEU
-- =============================================

CREATE DATABASE QuanLyPhongKham;
GO

USE QuanLyPhongKham;
GO

-- =============================================
-- 2. BANG TAI KHOAN
-- =============================================

CREATE TABLE TaiKhoan (
    MaTaiKhoan INT IDENTITY(1,1) PRIMARY KEY,
    TenDangNhap VARCHAR(50) NOT NULL UNIQUE,
    MatKhau VARCHAR(255) NOT NULL,
    HoTen NVARCHAR(100) NOT NULL,
    Email VARCHAR(100) NULL,
    SoDienThoai VARCHAR(15),
    VaiTro VARCHAR(20) NOT NULL,
    TrangThai BIT NOT NULL DEFAULT 1,
    NgayTao DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT CK_TaiKhoan_VaiTro
    CHECK (VaiTro IN ('Admin', 'BacSi', 'TiepTan', 'BenhNhan'))
);
GO

SELECT MaLich, GioBatDau, COUNT(*) AS SoLuong
FROM LichHen
WHERE TrangThai IN ('ChoDuyet', 'DaDuyet', 'HoanThanh')
GROUP BY MaLich, GioBatDau
HAVING COUNT(*) > 1;

SELECT lh.*
FROM LichHen lh
JOIN (
    SELECT MaLich, GioBatDau
    FROM LichHen
    WHERE TrangThai IN ('ChoDuyet', 'DaDuyet', 'HoanThanh')
    GROUP BY MaLich, GioBatDau
    HAVING COUNT(*) > 1
) d ON d.MaLich = lh.MaLich AND d.GioBatDau = lh.GioBatDau
WHERE lh.TrangThai IN ('ChoDuyet', 'DaDuyet', 'HoanThanh')
ORDER BY lh.MaLich, lh.GioBatDau, lh.NgayDat;

CREATE UNIQUE NONCLUSTERED INDEX UQ_LichHen_Slot
ON LichHen (MaLich, GioBatDau)
WHERE TrangThai IN ('ChoDuyet', 'DaDuyet', 'HoanThanh');


-- Email duoc phep NULL, nhung khong duoc trung neu co gia tri
CREATE UNIQUE INDEX UX_TaiKhoan_Email
ON TaiKhoan(Email)
WHERE Email IS NOT NULL;
GO

-- =============================================
-- 3. BANG BENH NHAN
-- =============================================

CREATE TABLE BenhNhan (
    MaBenhNhan INT IDENTITY(1,1) PRIMARY KEY,
    MaTaiKhoan INT NOT NULL UNIQUE,
    NgaySinh DATE,
    GioiTinh NVARCHAR(10),
    DiaChi NVARCHAR(255),

    CONSTRAINT FK_BenhNhan_TaiKhoan
    FOREIGN KEY (MaTaiKhoan)
    REFERENCES TaiKhoan(MaTaiKhoan),

    CONSTRAINT CK_BenhNhan_GioiTinh
    CHECK (GioiTinh IS NULL OR GioiTinh IN (N'Nam', N'Nữ', N'Khác'))
);
GO

-- =============================================
-- 4. BANG CHUYEN KHOA
-- =============================================

CREATE TABLE ChuyenKhoa (
    MaChuyenKhoa INT IDENTITY(1,1) PRIMARY KEY,
    TenChuyenKhoa NVARCHAR(100) NOT NULL,
    MoTa NVARCHAR(500),
    TrangThai BIT NOT NULL DEFAULT 1
);
GO

-- =============================================
-- 5. BANG BAC SI
-- =============================================

CREATE TABLE BacSi (
    MaBacSi INT IDENTITY(1,1) PRIMARY KEY,
    MaTaiKhoan INT NOT NULL UNIQUE,
    MaChuyenKhoa INT NOT NULL,
    HocVi NVARCHAR(50),
    KinhNghiem NVARCHAR(255),
    GioiThieu NVARCHAR(500),
    TrangThai BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_BacSi_TaiKhoan
    FOREIGN KEY (MaTaiKhoan)
    REFERENCES TaiKhoan(MaTaiKhoan),

    CONSTRAINT FK_BacSi_ChuyenKhoa
    FOREIGN KEY (MaChuyenKhoa)
    REFERENCES ChuyenKhoa(MaChuyenKhoa)
);
ALTER TABLE BacSi
ADD TenBacSi NVARCHAR(100);
GO
GO

-- =============================================
-- 6. BANG LICH LAM VIEC
-- Moi dong la mot ca lam viec cua bac si
-- =============================================

CREATE TABLE LichLamViec (
    MaLich INT IDENTITY(1,1) PRIMARY KEY,
    MaBacSi INT NOT NULL,
    NgayLamViec DATE NOT NULL,
    GioBatDau TIME NOT NULL,
    GioKetThuc TIME NOT NULL,
    TrangThai BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_LichLamViec_BacSi
    FOREIGN KEY (MaBacSi)
    REFERENCES BacSi(MaBacSi),

    CONSTRAINT CK_LichLamViec_Gio
    CHECK (GioBatDau < GioKetThuc),

    CONSTRAINT UQ_LichLamViec
    UNIQUE (MaBacSi, NgayLamViec, GioBatDau)
);

ALTER TABLE LichLamViec
ADD TenBacSi NVARCHAR(100);
GO

UPDATE LLV
SET LLV.TenBacSi = TK.HoTen
FROM LichLamViec LLV
JOIN BacSi BS ON LLV.MaBacSi = BS.MaBacSi
JOIN TaiKhoan TK ON BS.MaTaiKhoan = TK.MaTaiKhoan;
GO
GO

-- =============================================
-- 7. BANG LICH HEN
-- =============================================

CREATE TABLE LichHen (
    MaLichHen INT IDENTITY(1,1) PRIMARY KEY,
    MaDatLich VARCHAR(20) NOT NULL UNIQUE,
    MaBenhNhan INT NOT NULL,
    MaLich INT NOT NULL,
    GioBatDau TIME NOT NULL,
    GioKetThuc TIME NOT NULL,
    LyDoKham NVARCHAR(500),
    TrangThai NVARCHAR(20) NOT NULL DEFAULT N'ChoDuyet',
    NgayDat DATETIME NOT NULL DEFAULT GETDATE(),
    GhiChu NVARCHAR(500),

    CONSTRAINT FK_LichHen_BenhNhan
    FOREIGN KEY (MaBenhNhan)
    REFERENCES BenhNhan(MaBenhNhan),

    CONSTRAINT FK_LichHen_LichLamViec
    FOREIGN KEY (MaLich)
    REFERENCES LichLamViec(MaLich),

    CONSTRAINT CK_LichHen_ThoiGian
    CHECK (
        GioKetThuc > GioBatDau
        AND DATEDIFF(MINUTE, GioBatDau, GioKetThuc) = 30
    ),

    CONSTRAINT CK_LichHen_TrangThai
    CHECK (TrangThai IN (
        N'ChoDuyet',
        N'DaDuyet',
        N'DaHuy',
        N'HoanThanh'
    ))
);
ALTER TABLE LichHen
ADD TenBenhNhan NVARCHAR(100);
GO
UPDATE LH
SET LH.TenBenhNhan = TK.HoTen
FROM LichHen LH
JOIN BenhNhan BN
    ON LH.MaBenhNhan = BN.MaBenhNhan
JOIN TaiKhoan TK
    ON BN.MaTaiKhoan = TK.MaTaiKhoan;
GO
SELECT
    MaLichHen,
    MaDatLich,
    MaBenhNhan,
    TenBenhNhan,
    MaLich,
    GioBatDau,
    GioKetThuc,
    TrangThai
FROM LichHen;

GO

-- Khong cho phep trung gio bat dau tren cung ca lam viec
-- Chi ap dung voi lich cho duyet va da duyet
CREATE UNIQUE INDEX UX_LichHen_KhongTrung
ON LichHen(MaLich, GioBatDau)
WHERE TrangThai IN (N'ChoDuyet', N'DaDuyet');
GO

-- =============================================
-- 8. BANG KET QUA KHAM
-- =============================================

CREATE TABLE KetQuaKham (
    MaKetQua INT IDENTITY(1,1) PRIMARY KEY,
    MaLichHen INT NOT NULL UNIQUE,
    TrieuChung NVARCHAR(1000),
    ChanDoan NVARCHAR(1000),
    LoiDanBacSi NVARCHAR(1000),
    NgayKham DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_KetQuaKham_LichHen
    FOREIGN KEY (MaLichHen)
    REFERENCES LichHen(MaLichHen)
);
ALTER TABLE KetQuaKham
ADD TenBenhNhan NVARCHAR(100);
GO
UPDATE KQ
SET KQ.TenBenhNhan = TK.HoTen
FROM KetQuaKham KQ
JOIN LichHen LH
    ON KQ.MaLichHen = LH.MaLichHen
JOIN BenhNhan BN
    ON LH.MaBenhNhan = BN.MaBenhNhan
JOIN TaiKhoan TK
    ON BN.MaTaiKhoan = TK.MaTaiKhoan;
GO
SELECT
    MaKetQua,
    MaLichHen,
    TenBenhNhan,
    TrieuChung,
    ChanDoan,
    LoiDanBacSi,
    NgayKham
FROM KetQuaKham;
GO

-- =============================================
-- 9. BANG DON THUOC
-- =============================================

CREATE TABLE DonThuoc (
    MaDonThuoc INT IDENTITY(1,1) PRIMARY KEY,
    MaKetQua INT NOT NULL UNIQUE,
    NgayKeDon DATETIME NOT NULL DEFAULT GETDATE(),
    GhiChu NVARCHAR(500),

    CONSTRAINT FK_DonThuoc_KetQuaKham
    FOREIGN KEY (MaKetQua)
    REFERENCES KetQuaKham(MaKetQua)
);

ALTER TABLE DonThuoc
ADD TenBenhNhan NVARCHAR(100);
GO
UPDATE DT
SET DT.TenBenhNhan = TK.HoTen
FROM DonThuoc DT
JOIN KetQuaKham KQ
    ON DT.MaKetQua = KQ.MaKetQua
JOIN LichHen LH
    ON KQ.MaLichHen = LH.MaLichHen
JOIN BenhNhan BN
    ON LH.MaBenhNhan = BN.MaBenhNhan
JOIN TaiKhoan TK
    ON BN.MaTaiKhoan = TK.MaTaiKhoan;
GO
SELECT
    MaDonThuoc,
    MaKetQua,
    TenBenhNhan,
    NgayKeDon,
    GhiChu
FROM DonThuoc;
GO

-- =============================================
-- 10. BANG CHI TIET DON THUOC
-- =============================================

CREATE TABLE ChiTietDonThuoc (
    MaChiTiet INT IDENTITY(1,1) PRIMARY KEY,
    MaDonThuoc INT NOT NULL,
    TenThuoc NVARCHAR(150) NOT NULL,
    SoLuong INT NOT NULL,
    LieuDung NVARCHAR(255),
    CachDung NVARCHAR(500),

    CONSTRAINT FK_ChiTietDonThuoc_DonThuoc
    FOREIGN KEY (MaDonThuoc)
    REFERENCES DonThuoc(MaDonThuoc),

    CONSTRAINT CK_ChiTietDonThuoc_SoLuong
    CHECK (SoLuong > 0)
);
GO

-- =============================================
-- 11. BANG TU VAN AI
-- =============================================

CREATE TABLE TuVanAI (
    MaTuVan INT IDENTITY(1,1) PRIMARY KEY,
    MaBenhNhan INT NULL,
    NoiDungTrieuChung NVARCHAR(2000) NOT NULL,
    NhanDinhAI NVARCHAR(MAX),
    MaChuyenKhoaGoiY INT NULL,
    ThoiGianTuVan DATETIME NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_TuVanAI_BenhNhan
    FOREIGN KEY (MaBenhNhan)
    REFERENCES BenhNhan(MaBenhNhan),

    CONSTRAINT FK_TuVanAI_ChuyenKhoa
    FOREIGN KEY (MaChuyenKhoaGoiY)
    REFERENCES ChuyenKhoa(MaChuyenKhoa)
);
GO

-- =============================================
-- 12. TAO INDEX HO TRO TRUY VAN
-- =============================================

CREATE INDEX IX_LichHen_BenhNhan
ON LichHen(MaBenhNhan);
GO

CREATE INDEX IX_LichHen_MaLich
ON LichHen(MaLich);
GO

CREATE INDEX IX_LichLamViec_Ngay
ON LichLamViec(NgayLamViec);
GO

CREATE INDEX IX_TuVanAI_BenhNhan
ON TuVanAI(MaBenhNhan);
GO



USE QuanLyPhongKham;
GO

INSERT INTO TaiKhoan
(TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro)
VALUES
('admin01', 'HASH_MATKHAU_ADMIN', N'Nguyễn Văn Admin', 'admin@gmail.com', '0901000001', 'Admin'),
('letan01', 'HASH_MATKHAU_TIEPTAN', N'Trần Thị Tiếp Tân', 'letan@gmail.com', '0901000002', 'TiepTan'),

('bacsi01', 'HASH_MATKHAU_BS01', N'Nguyễn Văn An', 'bsan@gmail.com', '0901000003', 'BacSi'),
('bacsi02', 'HASH_MATKHAU_BS02', N'Trần Thị Bình', 'bsbinh@gmail.com', '0901000004', 'BacSi'),
('bacsi03', 'HASH_MATKHAU_BS03', N'Lê Văn Cường', 'bscuong@gmail.com', '0901000005', 'BacSi'),
('bacsi04', 'HASH_MATKHAU_BS04', N'Phạm Thị Dung', 'bsdung@gmail.com', '0901000006', 'BacSi'),
('bacsi05', 'HASH_MATKHAU_BS05', N'Hoàng Văn Em', 'bsem@gmail.com', '0901000007', 'BacSi'),

('benhnhan01', 'HASH_MATKHAU_BN01', N'Nguyễn Thị Hoa', 'hoa@gmail.com', '0902000001', 'BenhNhan'),
('benhnhan02', 'HASH_MATKHAU_BN02', N'Trần Văn Nam', 'nam@gmail.com', '0902000002', 'BenhNhan'),
('benhnhan03', 'HASH_MATKHAU_BN03', N'Lê Thị Lan', 'lan@gmail.com', '0902000003', 'BenhNhan'),
('benhnhan04', 'HASH_MATKHAU_BN04', N'Phạm Văn Minh', 'minh@gmail.com', '0902000004', 'BenhNhan'),
('benhnhan05', 'HASH_MATKHAU_BN05', N'Hoàng Thị Mai', 'mai@gmail.com', '0902000005', 'BenhNhan');
GO
SELECT
    MaTaiKhoan,
    TenDangNhap,
    MatKhau,
    HoTen,
    VaiTro,
    TrangThai
FROM TaiKhoan
WHERE TenDangNhap IN (
    'letan01',
    'bacsi01',
    'bacsi02',
    'bacsi03',
    'bacsi04',
    'bacsi05'
);

INSERT INTO BenhNhan
(MaTaiKhoan, NgaySinh, GioiTinh, DiaChi)
VALUES
(8, '1995-05-12', N'Nữ', N'Hà Nội'),
(9, '1990-08-20', N'Nam', N'Hà Nội'),
(10, '2000-03-15', N'Nữ', N'Bắc Ninh'),
(11, '1988-11-25', N'Nam', N'Hưng Yên'),
(12, '1998-07-10', N'Nữ', N'Hà Nội');
GO


INSERT INTO ChuyenKhoa
(TenChuyenKhoa, MoTa)
VALUES
(N'Nội tổng quát', N'Khám và điều trị các bệnh lý nội khoa thông thường'),
(N'Tai Mũi Họng', N'Khám và điều trị các bệnh về tai, mũi và họng'),
(N'Tim mạch', N'Khám và điều trị các bệnh lý tim mạch'),
(N'Hô hấp', N'Khám và điều trị các bệnh về đường hô hấp'),
(N'Da liễu', N'Khám và điều trị các bệnh về da');
GO


INSERT INTO BacSi
(MaTaiKhoan, MaChuyenKhoa, HocVi, KinhNghiem, GioiThieu)
VALUES
(3, 1, N'Thạc sĩ', N'10 năm kinh nghiệm', N'Bác sĩ chuyên khoa nội tổng quát'),
(4, 2, N'Tiến sĩ', N'8 năm kinh nghiệm', N'Bác sĩ chuyên khoa tai mũi họng'),
(5, 3, N'Thạc sĩ', N'12 năm kinh nghiệm', N'Bác sĩ chuyên khoa tim mạch'),
(6, 4, N'Thạc sĩ', N'7 năm kinh nghiệm', N'Bác sĩ chuyên khoa hô hấp'),
(7, 5, N'Bác sĩ', N'5 năm kinh nghiệm', N'Bác sĩ chuyên khoa da liễu');
GO

UPDATE BacSi
SET TenBacSi = N'Nguyễn Văn An'
WHERE MaBacSi = 1;

UPDATE BacSi
SET TenBacSi = N'Trần Thị Bình'
WHERE MaBacSi = 2;

UPDATE BacSi
SET TenBacSi = N'Lê Văn Cường'
WHERE MaBacSi = 3;

UPDATE BacSi
SET TenBacSi = N'Phạm Thị Dung'
WHERE MaBacSi = 4;

UPDATE BacSi
SET TenBacSi = N'Hoàng Văn Em'
WHERE MaBacSi = 5;
GO

INSERT INTO LichLamViec
(MaBacSi, NgayLamViec, GioBatDau, GioKetThuc)
VALUES
(1, '2026-10-20', '08:00', '12:00'),
(2, '2026-10-20', '08:00', '12:00'),
(3, '2026-10-20', '08:00', '12:00'),
(4, '2026-10-20', '08:00', '12:00'),
(5, '2026-10-20', '08:00', '12:00');
GO


INSERT INTO LichHen
(MaDatLich, MaBenhNhan, MaLich, GioBatDau, GioKetThuc,
 LyDoKham, TrangThai, GhiChu)
VALUES
('LH0001', 1, 1, '08:00', '08:30',
 N'Ho có đờm kéo dài', N'HoanThanh', N'Đã hoàn thành khám'),

('LH0002', 2, 2, '08:30', '09:00',
 N'Đau họng và khó nuốt', N'HoanThanh', N'Đã hoàn thành khám'),

('LH0003', 3, 3, '09:00', '09:30',
 N'Đau tức ngực', N'HoanThanh', N'Đã hoàn thành khám'),

('LH0004', 4, 4, '09:30', '10:00',
 N'Ho và khó thở', N'HoanThanh', N'Đã hoàn thành khám'),

('LH0005', 5, 5, '10:00', '10:30',
 N'Nổi mẩn ngứa trên da', N'HoanThanh', N'Đã hoàn thành khám');
GO


INSERT INTO KetQuaKham
(MaLichHen, TrieuChung, ChanDoan, LoiDanBacSi)
VALUES
(1, N'Ho có đờm kéo dài',
 N'Viêm đường hô hấp trên (ví dụ minh họa)',
 N'Uống đủ nước và tái khám nếu triệu chứng kéo dài'),

(2, N'Đau họng, khó nuốt',
 N'Viêm họng (ví dụ minh họa)',
 N'Nghỉ ngơi và giữ ấm cổ họng'),

(3, N'Đau tức ngực',
 N'Cần đánh giá thêm nguyên nhân đau ngực',
 N'Tái khám theo hướng dẫn của bác sĩ'),

(4, N'Ho và khó thở',
 N'Cần đánh giá thêm tình trạng hô hấp',
 N'Tuân thủ hướng dẫn điều trị của bác sĩ'),

(5, N'Nổi mẩn và ngứa da',
 N'Viêm da (ví dụ minh họa)',
 N'Tránh tiếp xúc với tác nhân gây kích ứng');
GO


INSERT INTO DonThuoc
(MaKetQua, GhiChu)
VALUES
(1, N'Đơn thuốc mẫu số 1'),
(2, N'Đơn thuốc mẫu số 2'),
(3, N'Đơn thuốc mẫu số 3'),
(4, N'Đơn thuốc mẫu số 4'),
(5, N'Đơn thuốc mẫu số 5');
GO


INSERT INTO ChiTietDonThuoc
(MaDonThuoc, TenThuoc, SoLuong, LieuDung, CachDung)
VALUES
(1, N'Thuốc mẫu A', 10, N'Theo chỉ định bác sĩ', N'Dùng theo hướng dẫn trên đơn'),
(2, N'Thuốc mẫu B', 10, N'Theo chỉ định bác sĩ', N'Dùng theo hướng dẫn trên đơn'),
(3, N'Thuốc mẫu C', 5, N'Theo chỉ định bác sĩ', N'Dùng theo hướng dẫn trên đơn'),
(4, N'Thuốc mẫu D', 10, N'Theo chỉ định bác sĩ', N'Dùng theo hướng dẫn trên đơn'),
(5, N'Thuốc mẫu E', 5, N'Theo chỉ định bác sĩ', N'Dùng theo hướng dẫn trên đơn');
GO


INSERT INTO TuVanAI
(MaBenhNhan, NoiDungTrieuChung, NhanDinhAI, MaChuyenKhoaGoiY)
VALUES
(1, N'Ho có đờm kéo dài kèm tức ngực',
 N'AI gợi ý người dùng nên được bác sĩ đánh giá về tình trạng hô hấp.',
 4),

(2, N'Đau họng và khó nuốt',
 N'AI gợi ý người dùng tham khảo chuyên khoa Tai Mũi Họng.',
 2),

(3, N'Đau tức ngực khi vận động',
 N'AI gợi ý cần được đánh giá chuyên môn về tim mạch.',
 3),

(4, N'Ho kéo dài và khó thở',
 N'AI gợi ý tham khảo chuyên khoa Hô hấp.',
 4),

(5, N'Nổi mẩn đỏ và ngứa trên da',
 N'AI gợi ý tham khảo chuyên khoa Da liễu.',
 5);
GO


SELECT * FROM TaiKhoan;
SELECT * FROM BenhNhan;
SELECT * FROM ChuyenKhoa;
SELECT * FROM BacSi;
SELECT * FROM LichLamViec;
SELECT * FROM LichHen;
SELECT * FROM KetQuaKham;
SELECT * FROM DonThuoc;
SELECT * FROM ChiTietDonThuoc;
SELECT * FROM TuVanAI;
GO

USE QuanLyPhongKham;
GO

-- Lay danh sach cot va kieu du lieu
SELECT
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE,
    CHARACTER_MAXIMUM_LENGTH,
    NUMERIC_PRECISION,
    NUMERIC_SCALE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME IN (
    'TaiKhoan',
    'BenhNhan',
    'ChuyenKhoa',
    'BacSi',
    'LichLamViec',
    'LichHen',
    'KetQuaKham',
    'DonThuoc',
    'ChiTietDonThuoc',
    'TuVanAI'
)
ORDER BY TABLE_NAME, ORDINAL_POSITION;

USE QuanLyPhongKham;
GO

SELECT
    TABLE_NAME,
    COLUMN_NAME,
    COLUMNPROPERTY(
        OBJECT_ID(TABLE_SCHEMA + '.' + TABLE_NAME),
        COLUMN_NAME,
        'IsIdentity'
    ) AS IsIdentity
FROM INFORMATION_SCHEMA.COLUMNS
WHERE COLUMN_NAME IN (
    'MaTaiKhoan', 'MaBenhNhan', 'MaChuyenKhoa',
    'MaBacSi', 'MaLich', 'MaLichHen',
    'MaKetQua', 'MaDonThuoc', 'MaChiTiet', 'MaTuVan'
)
ORDER BY TABLE_NAME;


USE QuanLyPhongKham;

SELECT
    TABLE_SCHEMA,
    TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_NAME = 'TaiKhoan';

SELECT DB_NAME() AS TenDB;

SELECT 'TaiKhoan' AS Bang, COUNT(*) AS SoDong FROM TaiKhoan
UNION ALL SELECT 'BacSi', COUNT(*) FROM BacSi
UNION ALL SELECT 'BenhNhan', COUNT(*) FROM BenhNhan
UNION ALL SELECT 'LichLamViec', COUNT(*) FROM LichLamViec
UNION ALL SELECT 'LichHen', COUNT(*) FROM LichHen;

SELECT TOP 20 MaTaiKhoan, TenDangNhap, VaiTro, TrangThai,
       LEN(MatKhau) AS DoDai, LEFT(MatKhau, 4) AS Dau
FROM TaiKhoan
ORDER BY MaTaiKhoan;


SELECT tk.MaTaiKhoan, tk.TenDangNhap, tk.HoTen, tk.VaiTro, bs.MaBacSi
FROM TaiKhoan tk
LEFT JOIN BacSi bs ON bs.MaTaiKhoan = tk.MaTaiKhoan
WHERE tk.VaiTro IN ('BacSi', 'TiepTan');

SELECT @@VERSION