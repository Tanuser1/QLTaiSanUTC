import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { DoorOpen, Download, AlertTriangle, Monitor, Wrench, CheckCircle2 } from 'lucide-react';
import apiClient from '../../services/apiClient';
import type { Room as ApiRoom } from '../../types/Room';

/* ── Types ── */
interface AssetRow {
  id: number;
  assetCode: string;
  assetName: string;
  category: string;
  value: number;
  status: number;
  issueYear: string | number;
}

interface RoomStatsData {
  summary: { total: number; totalValue: number; active: number; broken: number };
  assets: AssetRow[];
}

interface Dept { id: number; name: string; }
interface RoomOption { id: number; name: string; building: string; deptId: number | null }

/* ── Helpers ── */
const STATUS_LABELS: Record<number, { text: string; color: string }> = {
  1: { text: 'Đang dùng', color: 'bg-green-100 text-green-700' },
  2: { text: 'Đang mượn', color: 'bg-blue-100 text-blue-700' },
  3: { text: 'Hỏng', color: 'bg-red-100 text-red-700' },
  4: { text: 'Đang sửa', color: 'bg-orange-100 text-orange-700' },
  5: { text: 'Chờ thanh lý', color: 'bg-gray-200 text-gray-700' },
  0: { text: 'Đã thanh lý', color: 'bg-gray-100 text-gray-500' },
};

function fmtCurrency(value: number | string | null | undefined) {
  const n = Number(value) || 0;
  return n.toLocaleString('vi-VN') + ' ₫';
}

/* ── Export CSV ── */
function exportCSV(rows: AssetRow[], roomName: string) {
  const headers = ['Mã tài sản', 'Tên tài sản', 'Loại tài sản', 'Năm cấp', 'Tình trạng', 'Giá trị (VNĐ)'];

  const data = rows.map(r => [
    r.assetCode, r.assetName, r.category, r.issueYear, STATUS_LABELS[r.status]?.text || 'Khác', r.value
  ]);

  data.push([
    'TỔNG CỘNG', '', '', '', '',
    rows.reduce((s, r) => s + r.value, 0),
  ]);

  const csv = [headers, ...data]
    .map(row =>
      row.map(cell => {
        const s = String(cell ?? '').replace(/"/g, '""');
        return /[,\n"]/.test(s) ? `"${s}"` : s;
      }).join(',')
    )
    .join('\n');

  const now    = new Date();
  const suffix = `${String(now.getMonth() + 1).padStart(2, '0')}_${now.getFullYear()}`;
  const slug   = roomName.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_');

  const BOM  = '﻿';
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `KiemKe_${slug}_${suffix}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ══════════════════════════════════════════════════════════════
   Page Component
══════════════════════════════════════════════════════════════ */
const StatByRoomPage: React.FC = () => {
  const [depts, setDepts] = useState<Dept[]>([]);
  const [rooms, setRooms] = useState<RoomOption[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');

  const [data, setData] = useState<RoomStatsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Load departments and rooms once */
  useEffect(() => {
    Promise.all([
      apiClient.get('/khoa'),
      apiClient.get('/phong?limit=1000') // fetch all rooms
    ]).then(([resKhoa, resPhong]) => {
      setDepts((resKhoa.data.data as Dept[]) ?? []);
      const apiRooms = (resPhong.data.data.items as ApiRoom[]) ?? [];
      setRooms(apiRooms.map(p => ({
        id: p.id,
        name: p.name,
        building: p.building,
        deptId: p.departmentId
      })));
    }).catch(() => {});
  }, []);

  /* Filter rooms by selected department */
  const filteredRooms = useMemo(() => {
    if (!selectedDeptId) return rooms;
    return rooms.filter(r => String(r.deptId) === selectedDeptId);
  }, [rooms, selectedDeptId]);

  /* Fetch room stats */
  const fetchData = useCallback(() => {
    if (!selectedRoomId) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    apiClient.get('/admin/stats/by-room', { params: { MaPhong: selectedRoomId } })
      .then(r => setData(r.data.data as RoomStatsData))
      .catch(e => setError(e instanceof Error ? e.message : 'Lỗi tải dữ liệu'))
      .finally(() => setLoading(false));
  }, [selectedRoomId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const selectedRoomName = rooms.find(r => String(r.id) === selectedRoomId)?.name || 'Phong';

  return (
    <div className="flex-1 p-8 flex flex-col gap-5">
      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-teal-50">
            <DoorOpen size={20} className="text-teal-600" />
          </div>
          <div>
            <h1 className="font-manrope font-bold text-xl text-[#191c1d]">Thống kê theo Phòng</h1>
            <p className="text-xs text-outline">Kiểm kê chi tiết thiết bị trong từng phòng</p>
          </div>
        </div>

        {data && data.assets.length > 0 && (
          <button
            onClick={() => exportCSV(data.assets, selectedRoomName)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: '#26a69a' }}
          >
            <Download size={14} /> Xuất Excel
          </button>
        )}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-surface-variant flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-gray-500 mb-1">Khoa / Đơn vị</label>
          <select
            value={selectedDeptId}
            onChange={e => {
              setSelectedDeptId(e.target.value);
              setSelectedRoomId(''); // reset room when dept changes
            }}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">Tất cả khoa</option>
            {depts.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-gray-500 mb-1">Phòng</label>
          <select
            value={selectedRoomId}
            onChange={e => setSelectedRoomId(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">-- Chọn phòng --</option>
            {filteredRooms.map(r => (
              <option key={r.id} value={r.id}>{r.building} - {r.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Loading / Error / Empty state ── */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center p-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 text-red-600 rounded-xl flex items-center gap-2 text-sm border border-red-100">
          <AlertTriangle size={16} /> {error}
        </div>
      ) : !selectedRoomId ? (
        <div className="flex-1 flex flex-col items-center justify-center p-20 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
          <DoorOpen size={48} className="mb-4 opacity-50" />
          <p className="text-sm font-medium">Vui lòng chọn một phòng để xem thống kê</p>
        </div>
      ) : data ? (
        <>
          {/* ── Summary Cards ── */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-surface-variant flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600"><Monitor size={24} /></div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Tổng thiết bị</p>
                <p className="text-xl font-bold text-gray-900">{data.summary.total.toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-surface-variant flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600"><CheckCircle2 size={24} /></div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Đang hoạt động</p>
                <p className="text-xl font-bold text-gray-900">{data.summary.active.toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-surface-variant flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-rose-50 flex items-center justify-center text-rose-600"><AlertTriangle size={24} /></div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Hỏng / Cần sửa</p>
                <p className="text-xl font-bold text-gray-900">{data.summary.broken.toLocaleString('vi-VN')}</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-surface-variant flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600"><Wrench size={24} /></div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Tổng giá trị</p>
                <p className="text-xl font-bold text-gray-900">{fmtCurrency(data.summary.totalValue)}</p>
              </div>
            </div>
          </div>

          {/* ── Assets Table ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-surface-variant overflow-hidden flex-1 flex flex-col min-h-[400px]">
            {data.assets.length === 0 ? (
              <div className="p-20 text-center text-gray-400 text-sm">Phòng này hiện chưa có tài sản nào.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[#00695c] text-xs font-semibold text-white uppercase tracking-wide" style={{ backgroundColor: '#00796b' }}>
                      <th className="px-4 py-3 text-left">Mã tài sản</th>
                      <th className="px-4 py-3 text-left">Tên tài sản</th>
                      <th className="px-4 py-3 text-left">Loại</th>
                      <th className="px-4 py-3 text-center">Năm cấp</th>
                      <th className="px-4 py-3 text-right">Giá trị</th>
                      <th className="px-4 py-3 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.assets.map((asset) => (
                      <tr key={asset.id} className="border-b border-surface-container-low hover:bg-[#fafafa] transition-colors">
                        <td className="px-4 py-3 text-sm font-mono text-outline">{asset.assetCode}</td>
                        <td className="px-4 py-3 font-medium text-[#191c1d]">{asset.assetName}</td>
                        <td className="px-4 py-3 text-sm text-on-surface-variant">{asset.category}</td>
                        <td className="px-4 py-3 text-sm text-center text-on-surface-variant">{asset.issueYear}</td>
                        <td className="px-4 py-3 text-sm font-medium text-[#191c1d] text-right">
                          {fmtCurrency(asset.value)}
                        </td>
                        <td className="px-4 py-3 text-sm text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_LABELS[asset.status]?.color || 'bg-gray-100'}`}>
                            {STATUS_LABELS[asset.status]?.text || 'Khác'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr
                      className="text-sm font-bold text-[#191c1d] border-t-2 border-outline-variant"
                      style={{ backgroundColor: 'rgba(38,166,154,0.05)' }}
                    >
                      <td className="px-4 py-3 text-xs text-outline uppercase tracking-wide" colSpan={4}>
                        Tổng cộng ({data.summary.total} thiết bị)
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-bold">
                        {fmtCurrency(data.summary.totalValue)}
                      </td>
                      <td className="px-4 py-3"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default StatByRoomPage;
