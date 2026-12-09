package quanly.phongkham.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
public class HoSoKhamDTO {

    @JsonIgnore
    private Integer maKetQua; // chỉ dùng nội bộ để ghép đơn thuốc

    private Integer maLichHen;
    private String maDatLich;
    private Integer maBenhNhan;
    private String tenBenhNhan;
    private LocalDateTime ngayKham;
    private String trieuChung;
    private String chanDoan;
    private String loiDanBacSi;
    private String tenBacSi;
    private String ghiChuDonThuoc;
    private List<ThuocDTO> danhSachThuoc = new ArrayList<>();

    // Constructor dùng cho JPQL "select new ..."
    public HoSoKhamDTO(Integer maKetQua, Integer maLichHen, String maDatLich,
                       Integer maBenhNhan, String tenBenhNhan, LocalDateTime ngayKham,
                       String trieuChung, String chanDoan, String loiDanBacSi,
                       String tenBacSi) {
        this.maKetQua = maKetQua;
        this.maLichHen = maLichHen;
        this.maDatLich = maDatLich;
        this.maBenhNhan = maBenhNhan;
        this.tenBenhNhan = tenBenhNhan;
        this.ngayKham = ngayKham;
        this.trieuChung = trieuChung;
        this.chanDoan = chanDoan;
        this.loiDanBacSi = loiDanBacSi;
        this.tenBacSi = tenBacSi;
    }

    @Getter
    @Setter
    public static class ThuocDTO {
        private String tenThuoc;
        private Integer soLuong;
        private String lieuDung;
        private String cachDung;
    }
}