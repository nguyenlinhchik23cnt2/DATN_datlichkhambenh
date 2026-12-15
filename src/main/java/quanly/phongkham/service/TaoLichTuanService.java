package quanly.phongkham.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

/** Tự tạo ca làm việc cho hôm nay và 7 ngày tới, cho mọi bác sĩ đang hoạt động. */
@Slf4j
@Configuration
@EnableScheduling
public class TaoLichTuanService {

    // Sửa giờ làm của phòng khám tại đây
    private static final LocalTime[][] CA = {
            { LocalTime.of(8, 0), LocalTime.of(11, 30) },
            { LocalTime.of(13, 30), LocalTime.of(17, 0) }
    };

    // Bỏ qua nếu bác sĩ đã có ca trùng giờ (kể cả ca đã tắt, để không tạo lại ngày nghỉ)
    private static final String SQL = """
            INSERT INTO LichLamViec (MaBacSi, NgayLamViec, GioBatDau, GioKetThuc, TrangThai, TenBacSi)
            SELECT b.MaBacSi, :ngay, :batDau, :ketThuc, 1, b.TenBacSi
            FROM BacSi b
            WHERE b.TrangThai = 1
              AND NOT EXISTS (
                  SELECT 1 FROM LichLamViec l
                  WHERE l.MaBacSi = b.MaBacSi
                    AND l.NgayLamViec = :ngay
                    AND l.GioBatDau < :ketThuc
                    AND l.GioKetThuc > :batDau)
            """;

    private final JdbcClient jdbc;

    public TaoLichTuanService(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // Chạy khi khởi động và lúc 00:05 hằng ngày
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Ho_Chi_Minh")
    public void taoLich() {
        LocalDate homNay = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        int tong = 0;
        for (int i = 0; i <= 7; i++) {
            for (LocalTime[] ca : CA) {
                tong += jdbc.sql(SQL)
                        .param("ngay", homNay.plusDays(i))
                        .param("batDau", ca[0])
                        .param("ketThuc", ca[1])
                        .update();
            }
        }
        log.info("Da tao them {} ca lam viec", tong);
    }
}