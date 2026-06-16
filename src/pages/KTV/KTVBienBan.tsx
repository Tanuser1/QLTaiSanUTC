import React, { useEffect, useState } from 'react';
import { bienbanService } from '../../services/bienbanService';
import SimpleTable from '../../components/common/SimpleTable';
import type { Column } from '../../components/common/SimpleTable';
import type { RepairReport, RepairProposal } from '../../types/bienban.types';

type RepairResult = 1 | 2 | 3;

const REPAIR_RESULT_OPTIONS: { value: RepairResult; label: string }[] = [
  { value: 1, label: 'Đã sửa xong' },
  { value: 2, label: 'Không sửa được' },
  { value: 3, label: 'Cần thanh lý' },
];

const STATUS_LABELS: Record<string, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  completed: 'Hoàn thành',
};

const PROPOSAL_LABELS: Record<string, string> = {
  SuaChua: 'Sửa chữa',
  ThayMoi: 'Thay linh kiện mới',
  ThanhLy: 'Đề xuất thanh lý',
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string') return response.data.message;
  }
  return fallback;
};

type MoneyValue = number | string | null | undefined;

const formatCurrency = (value: MoneyValue) => `${(Number(value) || 0).toLocaleString('vi-VN')} đ`;
const formatActualCost = (value: MoneyValue) => value === null || value === undefined ? '-' : formatCurrency(value);

const KTVBienBan: React.FC = () => {
  const [reports, setReports] = useState<RepairReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // ── Modal Sửa lại & Nộp ──────────────────────────────────────────────────
  const [editModal, setEditModal] = useState<{ open: boolean; report: RepairReport | null }>({ open: false, report: null });
  const [editForm, setEditForm] = useState({ ChiTietHong: '', DeXuat: 'SuaChua' as RepairProposal, ChiPhiUocTinh: 0, GhiChu: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Modal Báo kết quả ─────────────────────────────────────────────────────
  const [completeModal, setCompleteModal] = useState<{ open: boolean; id: number | null }>({ open: false, id: null });
  const [chiPhi, setChiPhi] = useState('0');
  const [ketQua, setKetQua] = useState<RepairResult>(1);
  const [moTa, setMoTa] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const res = await bienbanService.getAll({ limit: 100 });
      setReports(res.items);
    } catch (error) {
      console.error('Lỗi khi tải biên bản:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchReports(); }, []);

  // ── Handlers: Sửa lại ─────────────────────────────────────────────────────
  const openEditModal = (report: RepairReport) => {
    setEditForm({
      ChiTietHong: report.damageDetail,
      DeXuat: (report.proposal as RepairProposal) || 'SuaChua',
      ChiPhiUocTinh: report.estimatedCost,
      GhiChu: report.note || '',
    });
    setEditModal({ open: true, report });
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal.report) return;
    setIsSubmitting(true);
    try {
      await bienbanService.resubmit(editModal.report.id, {
        ChiTietHong: editForm.ChiTietHong,
        DeXuat: editForm.DeXuat,
        ChiPhiUocTinh: editForm.ChiPhiUocTinh,
        GhiChu: editForm.GhiChu || undefined,
      });
      setEditModal({ open: false, report: null });
      fetchReports();
    } catch (error: unknown) {
      alert(getApiErrorMessage(error, 'Lỗi khi nộp lại biên bản'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Handlers: Hoàn thành ──────────────────────────────────────────────────
  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeModal.id) return;
    setIsCompleting(true);
    try {
      await bienbanService.complete(completeModal.id, {
        ChiPhi: Number(chiPhi),
        KetQua: ketQua,
        MoTa: moTa.trim() || undefined,
      });
      setCompleteModal({ open: false, id: null });
      fetchReports();
    } catch (error: unknown) {
      alert(getApiErrorMessage(error, 'Lỗi khi cập nhật trạng thái'));
    } finally {
      setIsCompleting(false);
    }
  };

  // ── Columns ───────────────────────────────────────────────────────────────
  const columns: Column<RepairReport>[] = [
    { header: 'Mã BB', accessor: 'id', render: (item) => `#${item.id}` },
    { header: 'Thiết bị', accessor: 'assetName' },
    { header: 'Chi tiết hỏng', accessor: 'damageDetail' },
    { header: 'Đề xuất', accessor: 'proposal', render: (item) => PROPOSAL_LABELS[item.proposal] || item.proposal },
    { header: 'Kinh phí đề xuất', accessor: 'estimatedCost', render: (item) => formatCurrency(item.estimatedCost) },
    { header: 'Kinh phí thực tế', accessor: 'actualCost', render: (item) => formatActualCost(item.actualCost) },
    {
      header: 'Trạng thái',
      accessor: 'status',
      render: (item) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          item.status === 'pending'   ? 'bg-orange-100 text-orange-800' :
          item.status === 'approved'  ? 'bg-green-100 text-green-800'  :
          item.status === 'completed' ? 'bg-blue-100 text-blue-800'    :
          item.status === 'rejected'  ? 'bg-red-100 text-red-800'      :
          'bg-gray-100 text-gray-700'
        }`}>
          {STATUS_LABELS[item.status] ?? item.status}
        </span>
      )
    },
    {
      header: 'Hành động',
      accessor: 'actions',
      render: (item: RepairReport) => (
        <div className="flex gap-2">
          {/* Biên bản bị từ chối → KTV sửa lại & nộp */}
          {item.status === 'rejected' && (
            <button
              onClick={() => openEditModal(item)}
              className="px-3 py-1 bg-amber-500 text-white text-xs rounded hover:bg-amber-600 transition-colors"
            >
              Nộp lại
            </button>
          )}
          {/* Biên bản đã được duyệt → KTV báo kết quả */}
          {item.status === 'approved' && (
            <button
              onClick={() => {
                setChiPhi('0');
                setKetQua(1);
                setMoTa('');
                setCompleteModal({ open: true, id: item.id });
              }}
              className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
            >
              Báo kết quả
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#191c1d]">Biên bản của tôi</h1>
        <p className="text-sm text-outline mt-1">Danh sách biên bản sửa chữa đã lập và trạng thái phê duyệt</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-surface-variant overflow-hidden">
        <SimpleTable columns={columns} data={reports} isLoading={isLoading} />
      </div>

      {/* ── Modal Sửa lại biên bản ── */}
      {editModal.open && editModal.report && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-amber-50">
              <div>
                <h3 className="font-bold text-[#191c1d] text-lg">Sửa lại Biên bản #{editModal.report.id}</h3>
                <p className="text-xs text-amber-700 mt-0.5">Chỉnh sửa và nộp lại để BGH/Admin duyệt lại</p>
              </div>
              <button onClick={() => setEditModal({ open: false, report: null })} className="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={handleResubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Chi tiết tình trạng hư hỏng *</label>
                <textarea
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 min-h-[90px] resize-none"
                  value={editForm.ChiTietHong}
                  onChange={(e) => setEditForm({ ...editForm, ChiTietHong: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Phương án đề xuất *</label>
                  <select
                    className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    value={editForm.DeXuat}
                    onChange={(e) => setEditForm({ ...editForm, DeXuat: e.target.value as RepairProposal })}
                  >
                    <option value="SuaChua">Sửa chữa</option>
                    <option value="ThayMoi">Thay linh kiện mới</option>
                    <option value="ThanhLy">Đề xuất thanh lý</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Kinh phí đề xuất (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    value={editForm.ChiPhiUocTinh}
                    onChange={(e) => setEditForm({ ...editForm, ChiPhiUocTinh: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ghi chú thêm</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  value={editForm.GhiChu}
                  onChange={(e) => setEditForm({ ...editForm, GhiChu: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-1 border-t">
                <button type="button" onClick={() => setEditModal({ open: false, report: null })} className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg">
                  Hủy
                </button>
                <button type="submit" disabled={isSubmitting || !editForm.ChiTietHong.trim()} className="px-4 py-2 text-sm font-semibold text-white bg-amber-500 hover:bg-amber-600 rounded-lg disabled:opacity-50">
                  {isSubmitting ? 'Đang nộp...' : 'Xác nhận nộp lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Báo kết quả ── */}
      {completeModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-green-50">
              <h3 className="font-bold text-[#191c1d] text-lg">Báo kết quả xử lý</h3>
              <button onClick={() => setCompleteModal({ open: false, id: null })} className="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={handleComplete} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Chi phí sửa chữa thực tế (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={chiPhi}
                  onChange={(e) => setChiPhi(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Kết quả xử lý</label>
                <select
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={ketQua}
                  onChange={(e) => setKetQua(Number(e.target.value) as RepairResult)}
                >
                  {REPAIR_RESULT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mô tả kết quả xử lý</label>
                <textarea
                  className="w-full px-3 py-2 border border-outline-variant rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[84px] resize-none"
                  value={moTa}
                  onChange={(e) => setMoTa(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-3 pt-1 border-t">
                <button type="button" onClick={() => setCompleteModal({ open: false, id: null })} className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg">
                  Hủy
                </button>
                <button type="submit" disabled={isCompleting} className="px-4 py-2 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50">
                  {isCompleting ? 'Đang xử lý...' : 'Xác nhận kết quả'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default KTVBienBan;
