package quanly.phongkham.dto;

import java.time.LocalDateTime;
import java.util.List;

public final class TuVanAIDto {

    private TuVanAIDto() {}

    /** Body frontend gửi lên: { "noiDungTrieuChung": "..." } */
    public record PhanTichRequest(String noiDungTrieuChung) {}

    /** Body trả về cho widget chat. */
    public record PhanTichResponse(
            String nhanDinhAI,
            Integer maChuyenKhoaGoiY,
            String tenChuyenKhoaGoiY,
            List<BacSiGoiY> bacSiGoiY   // rỗng nếu chưa có lịch trống
    ) {}

    /** Bác sĩ thuộc chuyên khoa được gợi ý, kèm các khung giờ trống gần nhất. */
    public record BacSiGoiY(
            Integer maBacSi,
            String tenBacSi,
            String hocVi,
            List<KhungGio> khungGio
    ) {}

    /**
     * Một khung giờ trống. maLich = LichLamViec.MaLich (để tạo LichHen).
     * ngay: yyyy-MM-dd, gio / gioKetThuc: HH:mm (chuỗi để frontend không phải xử lý múi giờ).
     */
    public record KhungGio(Integer maLich, String ngay, String gio, String gioKetThuc) {}

    /** Một dòng lịch sử tư vấn của bệnh nhân. */
    public record LichSuItem(
            Integer maTuVan,
            String noiDungTrieuChung,
            String nhanDinhAI,
            Integer maChuyenKhoaGoiY,
            LocalDateTime thoiGianTuVan
    ) {}
}