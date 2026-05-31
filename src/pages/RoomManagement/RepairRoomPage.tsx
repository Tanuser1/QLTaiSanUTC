import React, { useEffect, useState } from 'react';
import { bienbanService } from '../../services/bienbanService';
import SimpleTable from '../../components/common/SimpleTable';
import type { Column } from '../../components/common/SimpleTable';
import type { RepairReport } from '../../types/bienban.types';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  completed: 'Hoàn thành',
  rejected: 'Từ chối',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-orange-100 text-orange-800',
  approved: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

const PROPOSAL_LABELS: Record<string, string> = {
  SuaChua: 'Sửa chữa',
  ThayMoi: 'Thay linh kiện mới',
  ThanhLy: 'Thanh lý',
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string') return response.data.message;
  }
  return fallback;
};

const RepairRoomPage: React.FC = () => {
  const [reports, setReports] = useState<RepairReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('');

  // ── Approve Modal state ─────────────────────────────────────────────────────
  const [approveModal, setApproveModal] = useState<{
    open: boolean;
    id: number | null;
    decision: 'DongY' | 'TuChoi';
  }>({ open: false, id: null, decision: 'DongY' });
  const [approveKinhPhi, setApproveKinhPhi] = useState('0');
  const [approveGhiChu, setApproveGhiChu] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  useEffect(() => {
    fetchReports();
  }, []);

  const openApproveModal = (id: number, decision: 'DongY' | 'TuChoi') => {
    setApproveModal({ open: true, id, decision });
    setApproveKinhPhi('0');
    setApproveGhiChu('');
  };

  const closeApproveModal = () => {
    setApproveModal({ open: false, id: null, decision: 'DongY' });
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveModal.id) return;
    setIsSubmitting(true);
    try {
      await bienbanService.approve(approveModal.id, {
        QuyetDinh: approveModal.decision,
        KinhPhiDuyet: approveModal.decision === 'DongY' ? Number(approveKinhPhi) : undefined,
        GhiChu: approveGhiChu || undefined,
      });
      fetchReports();
      closeApproveModal();
    } catch (error: unknown) {
      alert(getApiErrorMessage(error, 'Lỗi khi xử lý duyệt biên bản'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Table columns ───────────────────────────────────────────────────────────
  const columns: Column<RepairReport>[] = [
    { header: 'Mã BB', accessor: 'id', render: (item) => `#${item.id}` },
    { header: 'Thiết bị', accessor: 'assetName' },
    { header: 'KTV Lập', accessor: 'technicianName' },
    { header: 'Chi tiết hỏng', accessor: 'damageDetail' },
    {
      header: 'Đề xuất',
      accessor: 'proposal',
      render: (item) => PROPOSAL_LABELS[item.proposal] || item.proposal
    },
    {
      header: 'Kinh phí ước tính',
      accessor: 'estimatedCost',
      render: (item) => `${item.estimatedCost.toLocaleString('vi-VN')} đ`
    },
    {
      header: 'Trạng thái',
      accessor: 'status',
      render: (item) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[item.status] || 'bg-gray-100 text-gray-800'}`}>
          {STATUS_LABELS[item.status] || item.status}
        </span>
      )
    },
    {
      header: 'Hành động',
      accessor: 'actions',
      render: (item: RepairReport) => (
        <div className="flex gap-2 items-center">
          {item.status === 'pending' && (
            item.estimatedCost > 500000 ? (
              <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                Cần BGH duyệt (&gt; 500k)
              </span>
            ) : (
              <>
                <button
                  onClick={() => openApproveModal(item.id, 'DongY')}
                  className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
                >
                  Duyệt
                </button>
                <button
                  onClick={() => openApproveModal(item.id, 'TuChoi')}
                  className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors"
                >
                  Từ chối
                </button>
              </>
            )
          )}
        </div>
      )
    }
  ];

  const filteredReports = filterStatus
    ? reports.filter(r => r.status === filterStatus)
    : reports;

  const isDongY = approveModal.decision === 'DongY';

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#191c1d]">Quản lý Biên bản sửa chữa</h1>
          <p className="text-sm text-outline mt-1">Theo dõi toàn bộ các báo cáo tình trạng thiết bị từ KTV và cấp kinh phí</p>
        </div>
        {/* Status Filter */}
        <select
          className="px-4 py-2 border border-outline-variant rounded-lg text-sm bg-white focus:outline-none focus:border-status-active"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_LABELS).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-surface-variant overflow-hidden">
        <SimpleTable
          columns={columns}
          data={filteredReports}
          isLoading={isLoading}
          headerClassName="bg-tile-teal border-b border-[#00695c]"
          headerCellClassName="text-white uppercase"
        />
      </div>

      {/* ── Modal Duyệt / Từ chối ── */}
      {approveModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md mx-4 overflow-hidden">
            <div className={`px-5 py-4 border-b border-surface-variant flex justify-between items-center ${isDongY ? 'bg-green-50' : 'bg-red-50'}`}>
              <h3 className="font-bold text-[#191c1d] text-lg">
                {isDongY ? '✅ Duyệt Biên bản #' : '❌ Từ chối Biên bản #'}{approveModal.id}
              </h3>
              <button onClick={closeApproveModal} className="text-gray-500 hover:text-gray-700 text-xl font-bold">&times;</button>
            </div>
            <form onSubmit={handleApproveSubmit} className="p-5 space-y-4">
              {isDongY && (
                <div>
                  <label className="block text-sm font-medium text-[#191c1d] mb-1">
                    Kinh phí duyệt (VNĐ) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    className="w-full px-3 py-2.5 border border-outline-variant rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={approveKinhPhi}
                    onChange={(e) => setApproveKinhPhi(e.target.value)}
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-[#191c1d] mb-1">
                  {isDongY ? 'Ghi chú thêm (không bắt buộc)' : 'Lý do từ chối *'}
                </label>
                <textarea
                  className={`w-full px-3 py-2.5 border border-outline-variant rounded-lg focus:outline-none focus:ring-2 ${isDongY ? 'focus:ring-green-500' : 'focus:ring-red-500'} min-h-[90px] resize-none`}
                  placeholder={isDongY ? 'Nhập ghi chú nếu cần...' : 'Nhập lý do từ chối biên bản...'}
                  value={approveGhiChu}
                  onChange={(e) => setApproveGhiChu(e.target.value)}
                  required={!isDongY}
                />
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeApproveModal}
                  className="px-4 py-2 border border-outline-variant text-on-surface-variant rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || (!isDongY && !approveGhiChu.trim())}
                  className={`px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${isDongY ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                >
                  {isSubmitting ? 'Đang xử lý...' : isDongY ? 'Xác nhận duyệt' : 'Xác nhận từ chối'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RepairRoomPage;
