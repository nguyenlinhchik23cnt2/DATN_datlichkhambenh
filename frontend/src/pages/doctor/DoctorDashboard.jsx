import React, { useState, useEffect, useMemo } from 'react';
import {
  Stethoscope, Plus, Trash2, CheckCircle2, AlertCircle,
  Search, FileText, ArrowLeft, Pill,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const emptyThuoc = () => ({ tenThuoc: '', soLuong: 1, lieuDung: '', cachDung: '' });

// Ngày hôm nay theo giờ máy người dùng, định dạng yyyy-MM-dd
const homNay = () => new Date().toLocaleDateString('en-CA');

// Hiển thị ngày dd/MM/yyyy từ chuỗi ISO hoặc yyyy-MM-dd
const hienNgay = (value) => {
  if (!value) return '---';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('vi-VN');
};

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('lichHen'); // 'lichHen' | 'khamBenh' | 'hoSo'

  const [ngay, setNgay] = useState(homNay());
  const [lichHens, setLichHens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  // State cho màn hình khám bệnh
  const [selectedLich, setSelectedLich] = useState(null);
  const [trieuChung, setTrieuChung] = useState('');
  const [chanDoan, setChanDoan] = useState('');
  const [loiDan, setLoiDan] = useState('');
  const [ghiChuThuoc, setGhiChuThuoc] = useState('');
  const [danhSachThuoc, setDanhSachThuoc] = useState([emptyThuoc()]);
  const [submittingKham, setSubmittingKham] = useState(false);

  // State cho quản lý hồ sơ khám
  const [hoSos, setHoSos] = useState([]);
  const [loadingHoSo, setLoadingHoSo] = useState(false);
  const [errorHoSo, setErrorHoSo] = useState('');
  const [tuKhoa, setTuKhoa] = useState('');
  const [tuNgay, setTuNgay] = useState('');
  const [denNgay, setDenNgay] = useState('');
  const [selectedHoSo, setSelectedHoSo] = useState(null);
  const [pendingLichHen, setPendingLichHen] = useState(null); // mở nhanh hồ sơ từ danh sách lịch

  // Hồ sơ tổng hợp của bệnh nhân đang xem (thông tin + toàn bộ lịch sử khám)
  const [hoSoBenhNhan, setHoSoBenhNhan] = useState(null);
  const [loadingBenhNhan, setLoadingBenhNhan] = useState(false);
  const [errorBenhNhan, setErrorBenhNhan] = useState('');

  // Bác sĩ chỉ lấy lịch của chính mình theo ngày
  const fetchLichHen = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/lich-hen/bac-si-cua-toi', { params: { ngay } });
      setLichHens(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setLichHens([]);
      setError(err.response?.data?.message || 'Không thể tải danh sách lịch hẹn!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLichHen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ngay]);

  // Hồ sơ khám đã hoàn thành của chính bác sĩ (lọc theo mã bác sĩ ở backend)
  const fetchHoSo = async () => {
    setLoadingHoSo(true);
    setErrorHoSo('');
    try {
      const params = {};
      if (tuNgay) params.tuNgay = tuNgay;
      if (denNgay) params.denNgay = denNgay;
      const res = await api.get('/kham-benh/bac-si-cua-toi', { params });
      setHoSos(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setHoSos([]);
      setErrorHoSo(err.response?.data?.message || 'Không thể tải danh sách hồ sơ khám!');
    } finally {
      setLoadingHoSo(false);
    }
  };

  // Tải hồ sơ mỗi khi mở tab, hoặc khi đổi khoảng ngày
  useEffect(() => {
    if (activeTab === 'hoSo') fetchHoSo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, tuNgay, denNgay]);

  // Sau khi tải xong, nếu có yêu cầu mở hồ sơ từ danh sách lịch thì chọn đúng hồ sơ đó
  useEffect(() => {
    if (pendingLichHen && hoSos.length > 0) {
      const found = hoSos.find((h) => h.maLichHen === pendingLichHen);
      if (found) setSelectedHoSo(found);
      setPendingLichHen(null);
    }
  }, [hoSos, pendingLichHen]);

  // Khi xem một hồ sơ khám, tải hồ sơ tổng hợp của bệnh nhân đó
  useEffect(() => {
    const maBn = selectedHoSo?.maBenhNhan;
    if (!maBn) {
      setHoSoBenhNhan(null);
      setErrorBenhNhan('');
      return undefined;
    }
    let huy = false;
    setLoadingBenhNhan(true);
    setErrorBenhNhan('');
    api
      .get(`/kham-benh/benh-nhan/${maBn}/ho-so`)
      .then((res) => {
        if (!huy) setHoSoBenhNhan(res.data);
      })
      .catch((err) => {
        if (!huy) {
          setHoSoBenhNhan(null);
          setErrorBenhNhan(err.response?.data?.message || 'Không thể tải hồ sơ bệnh nhân!');
        }
      })
      .finally(() => {
        if (!huy) setLoadingBenhNhan(false);
      });
    return () => {
      huy = true;
    };
  }, [selectedHoSo?.maBenhNhan]);

  // Bác sĩ chỉ thấy lịch đã được lễ tân duyệt hoặc đã khám xong
  const lichHienThi = useMemo(
    () => lichHens.filter((lh) => lh.trangThai === 'DaDuyet' || lh.trangThai === 'HoanThanh'),
    [lichHens]
  );

  const soChoKham = lichHienThi.filter((lh) => lh.trangThai === 'DaDuyet').length;
  const soDaKham = lichHienThi.filter((lh) => lh.trangThai === 'HoanThanh').length;

  // Lọc theo từ khóa (tên bệnh nhân, mã đặt lịch, chẩn đoán), mới nhất lên trước
  const hoSoHienThi = useMemo(() => {
    const kw = tuKhoa.trim().toLowerCase();
    return hoSos
      .filter((h) =>
        !kw ||
        (h.tenBenhNhan || '').toLowerCase().includes(kw) ||
        (h.maDatLich || '').toLowerCase().includes(kw) ||
        (h.chanDoan || '').toLowerCase().includes(kw)
      )
      .sort((a, b) => new Date(b.ngayKham) - new Date(a.ngayKham));
  }, [hoSos, tuKhoa]);

  // Các lần khám trước của cùng bệnh nhân với hồ sơ đang xem
  // Ưu tiên dữ liệu từ endpoint hồ sơ bệnh nhân (gồm cả lần khám với bác sĩ khác);
  // nếu chưa tải được thì tạm dùng các lần khám của chính bác sĩ.
  const lichSuBenhNhan = useMemo(() => {
    if (!selectedHoSo) return [];
    const nguon =
      hoSoBenhNhan?.lichSu ??
      hoSos.filter((h) => h.maBenhNhan === selectedHoSo.maBenhNhan);
    return nguon
      .filter((h) => h.maLichHen !== selectedHoSo.maLichHen)
      .sort((a, b) => new Date(b.ngayKham) - new Date(a.ngayKham));
  }, [hoSos, selectedHoSo, hoSoBenhNhan]);

  const startKhamBenh = (lh) => {
    setMsg({ type: '', text: '' });
    setSelectedLich(lh);
    setTrieuChung(lh.lyDoKham || '');
    setChanDoan('');
    setLoiDan('');
    setGhiChuThuoc('');
    setDanhSachThuoc([emptyThuoc()]);
    setActiveTab('khamBenh');
  };

  const xemHoSoTuLich = (lh) => {
    setMsg({ type: '', text: '' });
    setSelectedHoSo(null);
    setPendingLichHen(lh.maLichHen);
    setActiveTab('hoSo');
  };

  const addThuocRow = () => setDanhSachThuoc([...danhSachThuoc, emptyThuoc()]);

  const removeThuocRow = (idx) => setDanhSachThuoc(danhSachThuoc.filter((_, i) => i !== idx));

  const handleThuocChange = (index, field, value) => {
    setDanhSachThuoc(
      danhSachThuoc.map((t, i) => (i === index ? { ...t, [field]: value } : t))
    );
  };

  const handleHoanThanhKham = async (e) => {
    e.preventDefault();
    if (!chanDoan.trim()) {
      alert('Vui lòng nhập chẩn đoán bệnh!');
      return;
    }
    setSubmittingKham(true);
    try {
      const validThuoc = danhSachThuoc.filter((t) => t.tenThuoc.trim() !== '');
      await api.post('/kham-benh/hoan-thanh', {
        maLichHen: selectedLich.maLichHen,
        trieuChung,
        chanDoan,
        loiDanBacSi: loiDan,
        ghiChuDonThuoc: ghiChuThuoc,
        danhSachThuoc: validThuoc,
      });
      setMsg({ type: 'success', text: 'Đã lưu kết quả khám và đơn thuốc!' });
      setSelectedLich(null);
      setActiveTab('lichHen');
      fetchLichHen();
    } catch (err) {
      setMsg({
        type: 'error',
        text: 'Lỗi khi lưu kết quả khám: ' + (err.response?.data?.message || err.message),
      });
    } finally {
      setSubmittingKham(false);
    }
  };

  const tabClass = (name) =>
    `px-4 py-2 rounded-xl transition ${activeTab === name ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`;

  const inputClass =
    'border border-slate-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400';

  return (
    <div className="max-w-7xl mx-auto my-8 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-100 text-sky-700 rounded-2xl">
            <Stethoscope className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-800">Cổng Làm Việc Bác Sĩ</h1>
            <p className="text-xs text-slate-500 font-medium">Xin chào, {user?.hoTen}</p>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-2xl text-xs font-bold">
          <button onClick={() => setActiveTab('lichHen')} className={tabClass('lichHen')}>
            Lịch Khám Của Tôi
          </button>
          {/* <button onClick={() => setActiveTab('khamBenh')} className={tabClass('khamBenh')}>
            Phòng Khám & Kê Đơn {selectedLich && `(${selectedLich.tenBenhNhan})`}
          </button> */}
          <button onClick={() => setActiveTab('hoSo')} className={tabClass('hoSo')}>
            Hồ Sơ Khám
          </button>
        </div>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-2xl text-xs font-medium flex items-center gap-2 ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {activeTab === 'lichHen' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-800">Danh Sách Bệnh Nhân Cần Khám</h2>
              <p className="text-xs text-slate-500 mt-1">
                Chờ khám: {soChoKham} · Đã khám: {soDaKham}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={ngay}
                onChange={(e) => e.target.value && setNgay(e.target.value)}
                className={inputClass}
              />
              <button
                onClick={() => setNgay(homNay())}
                className="text-xs font-semibold text-slate-600 hover:underline"
              >
                Hôm nay
              </button>
              <button
                onClick={fetchLichHen}
                className="text-xs font-semibold text-sky-700 hover:underline"
              >
                Làm mới
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">Mã Đặt Lịch</th>
                  <th className="p-4">Bệnh Nhân</th>
                  <th className="p-4">Khung Giờ (30p)</th>
                  <th className="p-4">Lý Do Khám</th>
                  <th className="p-4">Trạng Thái</th>
                  <th className="p-4 text-center">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-400">Đang tải dữ liệu...</td></tr>
                ) : error ? (
                  <tr><td colSpan="6" className="p-8 text-center text-rose-600">{error}</td></tr>
                ) : lichHienThi.length === 0 ? (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-400">Không có bệnh nhân nào trong ngày này</td></tr>
                ) : (
                  lichHienThi.map((lh) => (
                    <tr key={lh.maLichHen} className="hover:bg-sky-50/50 transition">
                      <td className="p-4 font-mono font-bold text-slate-700">{lh.maDatLich}</td>
                      <td className="p-4 font-bold text-slate-900">{lh.tenBenhNhan}</td>
                      <td className="p-4 text-slate-600 font-medium">
                        {lh.gioBatDau?.slice(0, 5)} - {lh.gioKetThuc?.slice(0, 5)}
                      </td>
                      <td className="p-4 text-slate-500 max-w-xs truncate">{lh.lyDoKham || '---'}</td>
                      <td className="p-4">
                        {lh.trangThai === 'DaDuyet' && <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">Chờ khám</span>}
                        {lh.trangThai === 'HoanThanh' && <span className="px-2.5 py-1 bg-sky-100 text-sky-800 rounded-full font-bold text-[10px]">Đã khám</span>}
                      </td>
                      <td className="p-4 text-center">
                        {lh.trangThai === 'DaDuyet' && (
                          <button
                            onClick={() => startKhamBenh(lh)}
                            className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg font-bold text-[11px] hover:bg-emerald-600 transition"
                          >
                            Khám Bệnh
                          </button>
                        )}
                        {lh.trangThai === 'HoanThanh' && (
                          <button
                            onClick={() => xemHoSoTuLich(lh)}
                            className="px-3 py-1.5 bg-sky-50 text-sky-700 rounded-lg font-bold text-[11px] hover:bg-sky-100 transition"
                          >
                            Xem Hồ Sơ
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'khamBenh' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          {!selectedLich ? (
            <div className="text-center py-12 text-slate-400 space-y-3">
              <p>Vui lòng chọn bệnh nhân ở tab "Lịch Khám Của Tôi" và bấm nút <strong>Khám Bệnh</strong>.</p>
              <button
                onClick={() => setActiveTab('lichHen')}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition"
              >
                Về danh sách lịch khám
              </button>
            </div>
          ) : (
            <form onSubmit={handleHoanThanhKham} className="space-y-6">
              <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 flex justify-between items-center">
                <div>
                  <span className="text-xs text-slate-500">Đang khám cho bệnh nhân:</span>
                  <h3 className="text-base font-black text-sky-900">{selectedLich.tenBenhNhan} (Mã: {selectedLich.maDatLich})</h3>
                </div>
                <span className="text-xs font-mono font-bold text-sky-700">{selectedLich.gioBatDau?.slice(0, 5)} - {selectedLich.gioKetThuc?.slice(0, 5)}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Triệu Chứng Ghi Nhận (*)</label>
                  <textarea
                    rows="2"
                    value={trieuChung}
                    onChange={(e) => setTrieuChung(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chẩn Đoán Bệnh (*)</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Viêm họng cấp, huyết áp cao độ 1..."
                    value={chanDoan}
                    onChange={(e) => setChanDoan(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lời Dặn Bác Sĩ</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Uống nhiều nước, tái khám sau 7 ngày..."
                    value={loiDan}
                    onChange={(e) => setLoiDan(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ghi Chú Đơn Thuốc</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Uống sau ăn, tránh đồ lạnh..."
                    value={ghiChuThuoc}
                    onChange={(e) => setGhiChuThuoc(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                  />
                </div>
              </div>

              {/* Kê đơn thuốc */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-extrabold text-slate-800">Kê Đơn Thuốc Điều Trị</h4>
                  <button
                    type="button"
                    onClick={addThuocRow}
                    className="flex items-center gap-1 px-3 py-1.5 bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-bold rounded-lg transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm Thuốc
                  </button>
                </div>

                <div className="space-y-3">
                  {danhSachThuoc.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 p-3 bg-slate-50 rounded-xl items-center text-xs">
                      <div className="col-span-4">
                        <input
                          type="text"
                          placeholder="Tên thuốc..."
                          value={item.tenThuoc}
                          onChange={(e) => handleThuocChange(idx, 'tenThuoc', e.target.value)}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          placeholder="SL"
                          min="1"
                          value={item.soLuong}
                          onChange={(e) => handleThuocChange(idx, 'soLuong', Number(e.target.value))}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="text"
                          placeholder="Liều dùng (VD: 1 viên/lần)"
                          value={item.lieuDung}
                          onChange={(e) => handleThuocChange(idx, 'lieuDung', e.target.value)}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Cách dùng"
                          value={item.cachDung}
                          onChange={(e) => handleThuocChange(idx, 'cachDung', e.target.value)}
                          className="w-full p-2 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400"
                        />
                      </div>
                      <div className="col-span-1 text-center">
                        {danhSachThuoc.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeThuocRow(idx)}
                            className="p-1.5 text-rose-500 hover:bg-rose-100 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={submittingKham}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-md transition disabled:opacity-50"
                >
                  {submittingKham ? 'Đang Xử Lý...' : 'Hoàn Tất Khám & Lưu Đơn Thuốc'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLich(null);
                    setActiveTab('lichHen');
                  }}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition"
                >
                  Quay lại
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ===== TAB HỒ SƠ KHÁM ===== */}
      {activeTab === 'hoSo' && !selectedHoSo && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-800">Hồ Sơ Khám Đã Hoàn Thành</h2>
              <p className="text-xs text-slate-500 mt-1">
                Tổng số hồ sơ: {hoSoHienThi.length}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm tên bệnh nhân, mã, chẩn đoán..."
                  value={tuKhoa}
                  onChange={(e) => setTuKhoa(e.target.value)}
                  className={`${inputClass} pl-8 w-64`}
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs text-slate-500">
                Từ
                <input type="date" value={tuNgay} onChange={(e) => setTuNgay(e.target.value)} className={inputClass} />
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-500">
                Đến
                <input type="date" value={denNgay} onChange={(e) => setDenNgay(e.target.value)} className={inputClass} />
              </label>
              <button
                onClick={() => { setTuKhoa(''); setTuNgay(''); setDenNgay(''); }}
                className="text-xs font-semibold text-slate-600 hover:underline"
              >
                Xóa bộ lọc
              </button>
              <button onClick={fetchHoSo} className="text-xs font-semibold text-sky-700 hover:underline">
                Làm mới
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-4">Mã Hồ Sơ</th>
                  <th className="p-4">Bệnh Nhân</th>
                  <th className="p-4">Ngày Khám</th>
                  <th className="p-4">Chẩn Đoán</th>
                  <th className="p-4">Trạng Thái</th>
                  <th className="p-4 text-center">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingHoSo ? (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-400">Đang tải dữ liệu...</td></tr>
                ) : errorHoSo ? (
                  <tr><td colSpan="6" className="p-8 text-center text-rose-600">{errorHoSo}</td></tr>
                ) : hoSoHienThi.length === 0 ? (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-400">Chưa có hồ sơ khám nào phù hợp. Thử đổi từ khóa hoặc khoảng ngày.</td></tr>
                ) : (
                  hoSoHienThi.map((h) => (
                    <tr key={h.maLichHen} className="hover:bg-sky-50/50 transition">
                      <td className="p-4 font-mono font-bold text-slate-700">{h.maDatLich}</td>
                      <td className="p-4 font-bold text-slate-900">{h.tenBenhNhan}</td>
                      <td className="p-4 text-slate-600 font-medium">{hienNgay(h.ngayKham)}</td>
                      <td className="p-4 text-slate-600 max-w-xs truncate">{h.chanDoan || '---'}</td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 bg-sky-100 text-sky-800 rounded-full font-bold text-[10px]">Đã hoàn thành</span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => setSelectedHoSo(h)}
                          className="px-3 py-1.5 bg-sky-50 text-sky-700 rounded-lg font-bold text-[11px] hover:bg-sky-100 transition"
                        >
                          Xem Chi Tiết
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'hoSo' && selectedHoSo && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chi tiết hồ sơ */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <button
              onClick={() => setSelectedHoSo(null)}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" /> Về danh sách hồ sơ
            </button>

            <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 flex flex-wrap justify-between items-center gap-2">
              <div>
                <span className="text-xs text-slate-500">Hồ sơ khám của bệnh nhân:</span>
                <h3 className="text-base font-black text-sky-900">
                  {selectedHoSo.tenBenhNhan} (Mã: {selectedHoSo.maDatLich})
                </h3>
              </div>
              <span className="text-xs font-bold text-sky-700">Ngày khám: {hienNgay(selectedHoSo.ngayKham)}</span>
            </div>

            {/* Thông tin bệnh nhân */}
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-slate-800">Thông tin bệnh nhân</h4>
              {loadingBenhNhan ? (
                <p className="text-xs text-slate-400">Đang tải thông tin bệnh nhân...</p>
              ) : errorBenhNhan ? (
                <p className="text-xs text-rose-600">{errorBenhNhan}</p>
              ) : hoSoBenhNhan ? (
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <dt className="font-bold text-slate-500 mb-1">Tuổi</dt>
                    <dd className="text-slate-900 font-bold">{hoSoBenhNhan.tuoi ?? '---'}</dd>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <dt className="font-bold text-slate-500 mb-1">Giới tính</dt>
                    <dd className="text-slate-900 font-bold">{hoSoBenhNhan.gioiTinh || '---'}</dd>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <dt className="font-bold text-slate-500 mb-1">Ngày sinh</dt>
                    <dd className="text-slate-900 font-bold">{hienNgay(hoSoBenhNhan.ngaySinh)}</dd>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <dt className="font-bold text-slate-500 mb-1">Tổng số lần khám</dt>
                    <dd className="text-slate-900 font-bold">{hoSoBenhNhan.tongSoLanKham}</dd>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl col-span-2 sm:col-span-4">
                    <dt className="font-bold text-slate-500 mb-1">Địa chỉ</dt>
                    <dd className="text-slate-900">{hoSoBenhNhan.diaChi || '---'}</dd>
                  </div>
                </dl>
              ) : null}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <dt className="font-bold text-slate-500 mb-1">Triệu chứng ghi nhận</dt>
                <dd className="p-3 bg-slate-50 rounded-xl text-slate-800">{selectedHoSo.trieuChung || '---'}</dd>
              </div>
              <div>
                <dt className="font-bold text-slate-500 mb-1">Chẩn đoán</dt>
                <dd className="p-3 bg-slate-50 rounded-xl text-slate-900 font-bold">{selectedHoSo.chanDoan || '---'}</dd>
              </div>
              <div>
                <dt className="font-bold text-slate-500 mb-1">Lời dặn bác sĩ</dt>
                <dd className="p-3 bg-slate-50 rounded-xl text-slate-800">{selectedHoSo.loiDanBacSi || '---'}</dd>
              </div>
            </dl>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <Pill className="w-4 h-4 text-sky-600" /> Đơn thuốc
              </h4>
              {selectedHoSo.danhSachThuoc?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Tên thuốc</th>
                        <th className="p-3">Số lượng</th>
                        <th className="p-3">Liều dùng</th>
                        <th className="p-3">Cách dùng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedHoSo.danhSachThuoc.map((t, i) => (
                        <tr key={i}>
                          <td className="p-3 font-bold text-slate-900">{t.tenThuoc}</td>
                          <td className="p-3 text-slate-700">{t.soLuong}</td>
                          <td className="p-3 text-slate-700">{t.lieuDung || '---'}</td>
                          <td className="p-3 text-slate-700">{t.cachDung || '---'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-slate-400">Lần khám này không kê thuốc.</p>
              )}
              {selectedHoSo.ghiChuDonThuoc && (
                <p className="text-xs text-slate-600">
                  <span className="font-bold">Ghi chú đơn thuốc:</span> {selectedHoSo.ghiChuDonThuoc}
                </p>
              )}
            </div>
          </div>

          {/* Lịch sử các lần khám trước */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4 self-start">
            <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <FileText className="w-4 h-4 text-sky-600" /> Các lần khám khác của bệnh nhân
            </h4>
            {lichSuBenhNhan.length === 0 ? (
              <p className="text-xs text-slate-400">Bệnh nhân chưa có lần khám nào khác với bạn.</p>
            ) : (
              <ul className="space-y-2">
                {lichSuBenhNhan.map((h) => (
                  <li key={h.maLichHen}>
                    <button
                      onClick={() => setSelectedHoSo(h)}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-sky-50 transition"
                    >
                      <div className="text-[11px] font-bold text-sky-700">{hienNgay(h.ngayKham)}</div>
                      <div className="text-xs text-slate-800 font-medium truncate">{h.chanDoan || '---'}</div>
                      {h.tenBacSi && (
                        <div className="text-[10px] text-slate-500 truncate">BS: {h.tenBacSi}</div>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}