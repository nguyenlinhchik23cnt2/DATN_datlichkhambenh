package quanly.phongkham.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Hồ sơ tổng hợp của một bệnh nhân, dành cho bác sĩ đang điều trị. */
@Getter
@Setter
public class BenhNhanHoSoDTO {
    private Integer maBenhNhan;
    private String tenBenhNhan;
    private LocalDate ngaySinh;
    private Integer tuoi;
    private String gioiTinh;
    private String diaChi;
    private int tongSoLanKham;
    private List<HoSoKhamDTO> lichSu = new ArrayList<>(); // mới nhất trước
}