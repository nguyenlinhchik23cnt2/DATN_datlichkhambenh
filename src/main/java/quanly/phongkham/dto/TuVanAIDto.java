package quanly.phongkham.dto;

import java.time.LocalDateTime;
import java.util.List;

public final class TuVanAIDto {

    private TuVanAIDto() {}

  
    public record PhanTichRequest(String noiDungTrieuChung) {}

    
    public record PhanTichResponse(
        String nhanDinhAI,
        Integer maChuyenKhoaGoiY,
        String tenChuyenKhoaGoiY,
        List<BacSiGoiY> bacSiGoiY, 
        boolean canCapCuu
) {}
 
    public record BacSiGoiY(
            Integer maBacSi,
            String tenBacSi,
            String hocVi,
            List<KhungGio> khungGio
    ) {}

    
    public record KhungGio(Integer maLich, String ngay, String gio, String gioKetThuc) {}

    
    public record LichSuItem(
            Integer maTuVan,
            String noiDungTrieuChung,
            String nhanDinhAI,
            Integer maChuyenKhoaGoiY,
            LocalDateTime thoiGianTuVan
    ) {}
    
}