import "./DatLichTrongChat.css";

const DUONG_DAN_DAT_LICH = "/api/lich-hen/dat-lich";
const DUONG_DAN_DANG_NHAP = "/dang-nhap";

const ngayVN = (iso) => iso.split("-").reverse().join("/");

/**
 * Phiếu xác nhận đặt lịch ngay trong khung chat.
 * Trạng thái (phieu) lưu trong tin nhắn nên đóng/mở khung chat không bị mất.
 */
export default function DatLichTrongChat({ apiBase, daDangNhap, phieu, onChange }) {
  const { bs, kg, lyDo, trangThai, loi } = phieu;
  const dangGui = trangThai === "dangGui";
  const tenBacSi = [bs.hocVi, bs.tenBacSi].filter(Boolean).join(" ");

  async function xacNhan() {
    onChange({ ...phieu, trangThai: "dangGui", loi: null });
    try {
      const res = await fetch(`${apiBase}${DUONG_DAN_DAT_LICH}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // tên trường theo DatLichHenRequest; maBenhNhan do backend tự gán
          maLich: kg.maLich,
          gioBatDau: kg.gio,
          lyDoKham: lyDo.trim(),
        }),
      });

      if (res.ok) {
        onChange({ ...phieu, trangThai: "thanhCong", loi: null });
        return;
      }

      const data = await res.json().catch(() => null);
      let thongBao = data?.message;
      // Ưu tiên message của backend (vd. 403 "Không tìm thấy hồ sơ bệnh nhân!")
      if (!thongBao && (res.status === 401 || res.status === 403))
        thongBao = "Bạn đăng nhập lại bằng tài khoản bệnh nhân rồi đặt lịch nhé.";
      onChange({ ...phieu, trangThai: null, loi: thongBao || "Chưa đặt được lịch. Bạn thử lại sau ít phút." });
    } catch {
      onChange({
        ...phieu,
        trangThai: null,
        loi: "Mất kết nối khi đặt lịch. Bạn kiểm tra Lịch hẹn của mình trước khi đặt lại nhé.",
      });
    }
  }

  return (
    <div className="dl-phieu">
      <div className="dl-gio">
        <strong>{kg.gio} – {kg.gioKetThuc}</strong> ngày {ngayVN(kg.ngay)}
      </div>
      <div>{tenBacSi}</div>

      {trangThai === "thanhCong" ? (
        <div className="dl-xong" role="status">Đã đặt lịch khám.</div>
      ) : !daDangNhap ? (
        <>
          <p>Bạn cần đăng nhập để đặt lịch.</p>
          <div className="dl-nut">
            <a className="dl-chinh" href={DUONG_DAN_DANG_NHAP}>Đăng nhập</a>
            <button type="button" onClick={() => onChange(null)}>Hủy</button>
          </div>
        </>
      ) : (
        <>
          <label>
            Lý do khám
            <textarea
              rows={3}
              maxLength={500}
              value={lyDo}
              disabled={dangGui}
              onChange={(e) => onChange({ ...phieu, lyDo: e.target.value })}
            />
          </label>
          {loi && <div className="dl-loi" role="alert">{loi}</div>}
          <div className="dl-nut">
            <button type="button" className="dl-chinh" onClick={xacNhan} disabled={dangGui || !lyDo.trim()}>
              {dangGui ? "Đang đặt lịch…" : "Đặt lịch"}
            </button>
            <button type="button" onClick={() => onChange(null)} disabled={dangGui}>Hủy</button>
          </div>
        </>
      )}
    </div>
  );
}