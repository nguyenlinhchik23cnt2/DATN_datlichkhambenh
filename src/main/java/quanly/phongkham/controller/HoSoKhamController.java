package quanly.phongkham.controller;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import quanly.phongkham.config.NguoiDungHienTai;
import quanly.phongkham.dto.BenhNhanHoSoDTO;
import quanly.phongkham.service.HoSoKhamService;

import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/kham-benh")
@CrossOrigin(origins = "http://localhost:5173")
public class HoSoKhamController {

    private final HoSoKhamService hoSoKhamService;
    private final NguoiDungHienTai nguoiDung;

    public HoSoKhamController(HoSoKhamService hoSoKhamService, NguoiDungHienTai nguoiDung) {
        this.hoSoKhamService = hoSoKhamService;
        this.nguoiDung = nguoiDung;
    }

    // Danh sách hồ sơ khám do chính bác sĩ phụ trách
    @GetMapping("/bac-si-cua-toi")
    public ResponseEntity<?> hoSoCuaToi(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {

        if (!nguoiDung.laBacSi()) {
            return ResponseEntity.status(403)
                    .body(Map.of("message", "Chỉ bác sĩ mới được sử dụng chức năng này!"));
        }

        Integer maBacSi = nguoiDung.maBacSi().orElse(null);
        if (maBacSi == null) {
            return ResponseEntity.status(403)
                    .body(Map.of("message",
                            "Không tìm thấy hồ sơ bác sĩ của tài khoản đang đăng nhập!"));
        }

        LocalDate tu = (tuNgay != null) ? tuNgay : LocalDate.of(1900, 1, 1);
        LocalDate den = (denNgay != null) ? denNgay : LocalDate.of(9999, 12, 30);

        return ResponseEntity.ok(hoSoKhamService.layHoSoCuaBacSi(maBacSi, tu, den));
    }

    // Hồ sơ tổng hợp của một bệnh nhân (thông tin + toàn bộ lịch sử khám)
    @GetMapping("/benh-nhan/{maBenhNhan}/ho-so")
    public ResponseEntity<?> hoSoBenhNhan(@PathVariable Integer maBenhNhan) {

        if (!nguoiDung.laBacSi()) {
            return ResponseEntity.status(403)
                    .body(Map.of("message", "Chỉ bác sĩ mới được sử dụng chức năng này!"));
        }

        Integer maBacSi = nguoiDung.maBacSi().orElse(null);
        if (maBacSi == null) {
            return ResponseEntity.status(403)
                    .body(Map.of("message",
                            "Không tìm thấy hồ sơ bác sĩ của tài khoản đang đăng nhập!"));
        }

        // Chỉ xem được bệnh nhân đã có lịch (đã duyệt / đã khám) với chính mình
        if (!hoSoKhamService.coQuanHeDieuTri(maBacSi, maBenhNhan)) {
            return ResponseEntity.status(403)
                    .body(Map.of("message",
                            "Bạn chỉ được xem hồ sơ của bệnh nhân đã đặt lịch khám với mình!"));
        }

        Optional<BenhNhanHoSoDTO> hoSo = hoSoKhamService.layHoSoBenhNhan(maBenhNhan);
        if (hoSo.isEmpty()) {
            return ResponseEntity.status(404)
                    .body(Map.of("message", "Không tìm thấy bệnh nhân!"));
        }
        return ResponseEntity.ok(hoSo.get());
    }
}