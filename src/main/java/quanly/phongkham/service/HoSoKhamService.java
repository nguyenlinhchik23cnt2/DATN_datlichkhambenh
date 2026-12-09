package quanly.phongkham.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import quanly.phongkham.dto.BenhNhanHoSoDTO;
import quanly.phongkham.dto.HoSoKhamDTO;
import quanly.phongkham.entity.BenhNhan;
import quanly.phongkham.entity.ChiTietDonThuoc;
import quanly.phongkham.entity.DonThuoc;

import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class HoSoKhamService {

    // Chỉ lịch đã duyệt / đã khám mới tính là có quan hệ điều trị
    private static final List<String> TRANG_THAI_DIEU_TRI = List.of("DaDuyet", "HoanThanh");

    @PersistenceContext
    private EntityManager em;

    // =====================================================
    // 1. Hồ sơ khám do CHÍNH bác sĩ này khám (tab Hồ Sơ Khám)
    // =====================================================
    @Transactional(readOnly = true)
    public List<HoSoKhamDTO> layHoSoCuaBacSi(Integer maBacSi, LocalDate tuNgay, LocalDate denNgay) {
        List<HoSoKhamDTO> hoSos = em.createQuery("""
                select new quanly.phongkham.dto.HoSoKhamDTO(
                    k.maKetQua, lh.maLichHen, lh.maDatLich,
                    lh.maBenhNhan, lh.tenBenhNhan, k.ngayKham,
                    k.trieuChung, k.chanDoan, k.loiDanBacSi, llv.tenBacSi)
                from KetQuaKham k, LichHen lh, LichLamViec llv
                where k.maLichHen = lh.maLichHen
                  and lh.maLich = llv.maLich
                  and llv.maBacSi = :maBacSi
                  and k.ngayKham >= :tu
                  and k.ngayKham < :den
                order by k.ngayKham desc, k.maKetQua desc
                """, HoSoKhamDTO.class)
                .setParameter("maBacSi", maBacSi)
                .setParameter("tu", tuNgay.atStartOfDay())
                .setParameter("den", denNgay.plusDays(1).atStartOfDay()) // đến hết ngày denNgay
                .getResultList();

        return ghepDonThuoc(hoSos);
    }

    // =====================================================
    // 2. Hồ sơ tổng hợp của MỘT bệnh nhân (thông tin + toàn bộ lịch sử khám)
    // =====================================================

    /** Bác sĩ có quan hệ điều trị = bệnh nhân từng có lịch đã duyệt / đã khám với bác sĩ này. */
    @Transactional(readOnly = true)
    public boolean coQuanHeDieuTri(Integer maBacSi, Integer maBenhNhan) {
        Long dem = em.createQuery("""
                select count(lh) from LichHen lh, LichLamViec llv
                where lh.maLich = llv.maLich
                  and llv.maBacSi = :maBacSi
                  and lh.maBenhNhan = :maBenhNhan
                  and lh.trangThai in :trangThai
                """, Long.class)
                .setParameter("maBacSi", maBacSi)
                .setParameter("maBenhNhan", maBenhNhan)
                .setParameter("trangThai", TRANG_THAI_DIEU_TRI)
                .getSingleResult();
        return dem != null && dem > 0;
    }

    @Transactional(readOnly = true)
    public Optional<BenhNhanHoSoDTO> layHoSoBenhNhan(Integer maBenhNhan) {
        BenhNhan bn = em.find(BenhNhan.class, maBenhNhan);
        if (bn == null) return Optional.empty();

        BenhNhanHoSoDTO dto = new BenhNhanHoSoDTO();
        dto.setMaBenhNhan(bn.getMaBenhNhan());
        dto.setNgaySinh(bn.getNgaySinh());
        dto.setGioiTinh(bn.getGioiTinh());
        dto.setDiaChi(bn.getDiaChi());
        if (bn.getNgaySinh() != null) {
            dto.setTuoi(Period.between(bn.getNgaySinh(), LocalDate.now()).getYears());
        }

        // Tên bệnh nhân: lấy từ lịch hẹn gần nhất có lưu tên
        List<String> ten = em.createQuery("""
                select lh.tenBenhNhan from LichHen lh
                where lh.maBenhNhan = :id and lh.tenBenhNhan is not null
                order by lh.maLichHen desc
                """, String.class)
                .setParameter("id", maBenhNhan)
                .setMaxResults(1)
                .getResultList();
        dto.setTenBenhNhan(ten.isEmpty() ? null : ten.get(0));

        // Toàn bộ lần khám đã có kết quả (của mọi bác sĩ), mới nhất trước
        List<HoSoKhamDTO> lichSu = em.createQuery("""
                select new quanly.phongkham.dto.HoSoKhamDTO(
                    k.maKetQua, lh.maLichHen, lh.maDatLich,
                    lh.maBenhNhan, lh.tenBenhNhan, k.ngayKham,
                    k.trieuChung, k.chanDoan, k.loiDanBacSi, llv.tenBacSi)
                from KetQuaKham k, LichHen lh, LichLamViec llv
                where k.maLichHen = lh.maLichHen
                  and lh.maLich = llv.maLich
                  and lh.maBenhNhan = :maBenhNhan
                order by k.ngayKham desc, k.maKetQua desc
                """, HoSoKhamDTO.class)
                .setParameter("maBenhNhan", maBenhNhan)
                .getResultList();

        dto.setLichSu(ghepDonThuoc(lichSu));
        dto.setTongSoLanKham(lichSu.size());
        return Optional.of(dto);
    }

    // =====================================================
    // Dùng chung: gắn đơn thuốc vào danh sách hồ sơ (3 truy vấn cố định, không N+1)
    // =====================================================
    private List<HoSoKhamDTO> ghepDonThuoc(List<HoSoKhamDTO> hoSos) {
        if (hoSos.isEmpty()) return hoSos;

        List<Integer> maKetQuas = hoSos.stream().map(HoSoKhamDTO::getMaKetQua).toList();
        List<DonThuoc> donThuocs = em.createQuery(
                "select d from DonThuoc d where d.maKetQua in :ids", DonThuoc.class)
                .setParameter("ids", maKetQuas)
                .getResultList();

        Map<Integer, DonThuoc> donTheoKetQua = new HashMap<>();
        for (DonThuoc d : donThuocs) donTheoKetQua.putIfAbsent(d.getMaKetQua(), d);

        Map<Integer, List<ChiTietDonThuoc>> chiTietTheoDon = Collections.emptyMap();
        if (!donThuocs.isEmpty()) {
            List<Integer> maDons = donThuocs.stream().map(DonThuoc::getMaDonThuoc).toList();
            chiTietTheoDon = em.createQuery(
                    "select c from ChiTietDonThuoc c where c.maDonThuoc in :ids", ChiTietDonThuoc.class)
                    .setParameter("ids", maDons)
                    .getResultList()
                    .stream()
                    .collect(Collectors.groupingBy(ChiTietDonThuoc::getMaDonThuoc));
        }

        for (HoSoKhamDTO h : hoSos) {
            DonThuoc don = donTheoKetQua.get(h.getMaKetQua());
            if (don == null) continue;
            h.setGhiChuDonThuoc(don.getGhiChu());
            for (ChiTietDonThuoc c : chiTietTheoDon.getOrDefault(don.getMaDonThuoc(), List.of())) {
                HoSoKhamDTO.ThuocDTO t = new HoSoKhamDTO.ThuocDTO();
                t.setTenThuoc(c.getTenThuoc());
                t.setSoLuong(c.getSoLuong());
                t.setLieuDung(c.getLieuDung());
                t.setCachDung(c.getCachDung());
                h.getDanhSachThuoc().add(t);
            }
        }
        return hoSos;
    }
}