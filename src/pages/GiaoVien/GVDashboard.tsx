import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { taiSanService } from '../../services/taiSanService';
import SimpleTable from '../../components/common/SimpleTable';
import type { Column } from '../../components/common/SimpleTable';
import StatusChip from '../../components/common/StatusChip';
import type { StatusType } from '../../components/common/StatusChip';
import type { ApiAsset } from '../../types/Asset';

const toStatusType = (status: string): StatusType => {
  if (['active', 'maintenance', 'pending', 'inactive', 'ready'].includes(status)) {
    return status as StatusType;
  }
  return 'inactive';
};

const GVDashboard: React.FC = () => {
  const [assets, setAssets] = useState<ApiAsset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedKeyword(searchKeyword.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchKeyword]);

  useEffect(() => {
    let isCurrent = true;

    const fetchAssets = async () => {
      setIsLoading(true);
      try {
        const res = await taiSanService.getAll({
          keyword: debouncedKeyword || undefined,
          limit: 100,
        });
        if (isCurrent) setAssets(res.items);
      } catch (error) {
        console.error('Lỗi khi tải tài sản:', error);
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    fetchAssets();

    return () => {
      isCurrent = false;
    };
  }, [debouncedKeyword]);

  const columns: Column<ApiAsset>[] = [
    { header: 'Mã', accessor: 'code' },
    { header: 'Tên tài sản', accessor: 'name' },
    { header: 'Loại', accessor: 'categoryName' },
    { header: 'Phòng', accessor: 'roomName' },
    {
      header: 'Trạng thái',
      accessor: 'status',
      render: (item) => <StatusChip status={toStatusType(item.status)} label={item.statusLabel ?? undefined} />
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#191c1d]">Tài sản thuộc khoa</h1>
          <p className="text-sm text-outline mt-1">Danh sách thiết bị được giao cho khoa quản lý</p>
        </div>
        <div className="relative w-full lg:w-80">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchKeyword}
            onChange={(event) => setSearchKeyword(event.target.value)}
            placeholder="Tìm theo mã hoặc tên thiết bị..."
            className="w-full rounded-lg border border-outline-variant bg-white py-2.5 pl-10 pr-10 text-sm text-[#191c1d] outline-none transition-colors focus:border-status-active focus:ring-2 focus:ring-status-active/20"
          />
          {searchKeyword && (
            <button
              type="button"
              onClick={() => setSearchKeyword('')}
              className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-outline transition-colors hover:bg-gray-100 hover:text-[#191c1d]"
              title="Xóa tìm kiếm"
              aria-label="Xóa tìm kiếm"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-surface-variant overflow-hidden">
        <SimpleTable
          columns={columns}
          data={assets}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
};

export default GVDashboard;
