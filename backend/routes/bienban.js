/**
 * routes/bienban.js
 * Quản lý BienBanSuaChua — phân quyền:
 *   KyThuat  : tạo biên bản + xem biên bản của mình
 *   Admin    : xem tất cả + duyệt/từ chối
 *   BGH      : xem biên bản chờ duyệt + duyệt kinh phí
 *   GiaoVien : xem biên bản liên quan đến YC của mình (read-only)
 */

const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { authMiddleware, checkRole } = require('../middleware/auth');
const { mapRepairReport, paginatedResponse } = require('../mappers');

router.use(authMiddleware);

// ─── Helper join ──────────────────────────────────────────────────────────────
const BASE_SELECT = `
    SELECT bb.*,
           kt.HoTen AS TenKTV,
           yc.MaTaiSan, yc.MaNguoiBao, yc.LoaiYeuCau,
           ts.MaQuanLy, ts.TenTaiSan,
           p.TenPhong, p.TenToaNha,
           (
             SELECT ls.ChiPhi
             FROM LichSuSuaChua ls
             WHERE ls.MaBienBan = bb.MaBienBan
             ORDER BY ls.MaSuaChua DESC
             LIMIT 1
           ) AS ChiPhiThucTe
    FROM BienBanSuaChua bb
    LEFT JOIN YeuCauHoTro yc ON yc.MaYeuCau  = bb.MaYeuCau
    LEFT JOIN NguoiDung   kt ON kt.MaNguoiDung = bb.MaKTV
    LEFT JOIN TaiSan      ts ON ts.MaTaiSan    = yc.MaTaiSan
    LEFT JOIN Phong        p ON p.MaPhong      = ts.MaPhong
`;

async function setAssetStatusIfTrackable(assetId, status) {
    await db.query(
        `UPDATE TaiSan SET TrangThai = ? WHERE MaTaiSan = ? AND TrangThai NOT IN (0, 5)`,
        [status, assetId]
    );
}

async function ensurePendingLiquidation(assetId, requestId, userId, reason) {
    const [[pending]] = await db.query(
        `SELECT MaThanhLy FROM ThanhLy
         WHERE MaTaiSan = ? AND TrangThai = 1
         ORDER BY MaThanhLy DESC
         LIMIT 1`,
        [assetId]
    );

    if (pending) {
        await db.query(
            `UPDATE ThanhLy
             SET MaYeuCau = COALESCE(MaYeuCau, ?),
                 LyDoThanhLy = ?,
                 GhiChu = COALESCE(GhiChu, ?)
             WHERE MaThanhLy = ?`,
            [requestId, reason, reason, pending.MaThanhLy]
        );
        return;
    }

    await db.query(
        `INSERT INTO ThanhLy (MaTaiSan, MaYeuCau, LyDoThanhLy, TrangThai, NgayNhapKho, NguoiLap, GhiChu)
         VALUES (?, ?, ?, 1, CURDATE(), ?, ?)`,
        [assetId, requestId, reason, userId, reason]
    );
}

// ─── GET /api/bienban ─────────────────────────────────────────────────────────
/**
 * Filter theo vai trò:
 *   KyThuat  → chỉ biên bản do mình lập (MaKTV = req.user.id)
 *   BGH      → chỉ biên bản chờ duyệt (TrangThai = 1)
 *   Admin    → tất cả
 *   GiaoVien → biên bản liên quan YC của mình
 * Query: ?TrangThai=&page=1&limit=20
 */
router.get('/', async (req, res) => {
    try {
        const { TrangThai, page = 1, limit = 20 } = req.query;
        const { VaiTro, MaNguoiDung } = req.user;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        let where = 'WHERE 1=1';
        const params = [];

        if (VaiTro === 'KyThuat') {
            where += ' AND bb.MaKTV = ?';
            params.push(MaNguoiDung);
        } else if (VaiTro === 'BGH') {
            // BGH chỉ xem biên bản chờ duyệt của mình — trừ khi filter TrangThai cụ thể
            if (!TrangThai) { where += ' AND bb.TrangThai = 1'; }
        } else if (VaiTro === 'GiaoVien') {
            where += ' AND yc.MaNguoiBao = ?';
            params.push(MaNguoiDung);
        }

        if (TrangThai) { where += ' AND bb.TrangThai = ?'; params.push(TrangThai); }

        const [rows] = await db.query(
            `${BASE_SELECT} ${where} ORDER BY bb.NgayLap DESC LIMIT ? OFFSET ?`,
            [...params, parseInt(limit), offset]
        );

        const [[{ total }]] = await db.query(
            `SELECT COUNT(*) AS total FROM BienBanSuaChua bb
             LEFT JOIN YeuCauHoTro yc ON yc.MaYeuCau = bb.MaYeuCau
             ${where}`,
            params
        );

        res.json({
            success: true,
            data: paginatedResponse(rows.map(mapRepairReport), total, parseInt(page), parseInt(limit)),
        });
    } catch (error) {
        console.error('[BIENBAN GET ALL]', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
});

// ─── GET /api/bienban/:id ─────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { VaiTro, MaNguoiDung } = req.user;

        const [[bb]] = await db.query(`${BASE_SELECT} WHERE bb.MaBienBan = ?`, [id]);
        if (!bb) return res.status(404).json({ success: false, message: 'Không tìm thấy biên bản' });

        // KTV chỉ xem biên bản của mình
        if (VaiTro === 'KyThuat' && bb.MaKTV !== MaNguoiDung) {
            return res.status(403).json({ success: false, message: 'Không có quyền xem biên bản này' });
        }
        // GiaoVien chỉ xem biên bản liên quan YC của mình
        if (VaiTro === 'GiaoVien' && bb.MaNguoiBao !== MaNguoiDung) {
            return res.status(403).json({ success: false, message: 'Không có quyền xem biên bản này' });
        }

        // Lấy lịch sử phê duyệt
        const [approvals] = await db.query(
            `SELECT pd.*, nd.HoTen AS TenNguoiDuyet
             FROM PheDuyetKinhPhi pd
             LEFT JOIN NguoiDung nd ON nd.MaNguoiDung = pd.NguoiDuyet
             WHERE pd.MaBienBan = ? ORDER BY pd.NgayDuyet DESC`,
            [id]
        );

        res.json({
            success: true,
            data: {
                ...mapRepairReport(bb),
                approvals: approvals.map(a => ({
                    id:           a.MaPheDuyet,
                    approvedBy:   a.NguoiDuyet,
                    approverName: a.TenNguoiDuyet,
                    approverRole: a.VaiTroDuyet,
                    decision:     a.QuyetDinh,
                    approvedCost: a.KinhPhiDuyet,
                    note:         a.GhiChu,
                    approvedAt:   a.NgayDuyet,
                })),
            },
        });
    } catch (error) {
        console.error('[BIENBAN GET ONE]', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
});

// ─── POST /api/bienban ────────────────────────────────────────────────────────
/**
 * KTV lập biên bản sửa chữa
 * Body: { MaYeuCau, ChiTietHong, DeXuat, ChiPhiUocTinh, GhiChu? }
 */
router.post('/', checkRole('KyThuat', 'Admin'), async (req, res) => {
    try {
        const { MaYeuCau, ChiTietHong, DeXuat = 'SuaChua', ChiPhiUocTinh = 0, GhiChu } = req.body;
        const { MaNguoiDung } = req.user;

        if (!MaYeuCau || !ChiTietHong) {
            return res.status(400).json({ success: false, message: 'MaYeuCau và ChiTietHong là bắt buộc' });
        }

        const [[yc]] = await db.query(
            `SELECT MaYeuCau, TrangThai, MaNguoiBao, MaTaiSan FROM YeuCauHoTro WHERE MaYeuCau = ?`, [MaYeuCau]
        );
        if (!yc) return res.status(404).json({ success: false, message: 'Yêu cầu hỗ trợ không tồn tại' });
        if (![2, 3].includes(yc.TrangThai)) {
            return res.status(409).json({ success: false, message: 'Yêu cầu phải được phân công trước khi lập biên bản' });
        }

        const [result] = await db.query(
            `INSERT INTO BienBanSuaChua (MaYeuCau, MaKTV, ChiTietHong, DeXuat, ChiPhiUocTinh, GhiChu, TrangThai)
             VALUES (?, ?, ?, ?, ?, ?, 1)`,
            [MaYeuCau, MaNguoiDung, ChiTietHong, DeXuat, ChiPhiUocTinh, GhiChu || null]
        );

        // Cập nhật YC → TrangThai 4 (chờ duyệt biên bản)
        await db.query(`UPDATE YeuCauHoTro SET TrangThai = 4 WHERE MaYeuCau = ?`, [MaYeuCau]);
        await setAssetStatusIfTrackable(yc.MaTaiSan, 4);

        // Thông báo cho Admin + BGH
        await db.query(
            `INSERT INTO ThongBao (LoaiSuKien, MaDoiTuong, NguoiNhan, NoiDung)
             SELECT 'BIENBAN_MOI', ?, MaNguoiDung,
                    CONCAT('Biên bản #', ?, ' chờ duyệt kinh phí: ', ?)
             FROM NguoiDung
             WHERE VaiTro IN ('Admin','BGH') AND IsDeleted = 0`,
            [result.insertId, result.insertId, ChiTietHong.substring(0, 80)]
        );

        const [[newBB]] = await db.query(`${BASE_SELECT} WHERE bb.MaBienBan = ?`, [result.insertId]);
        res.status(201).json({
            success: true,
            message: 'Lập biên bản sửa chữa thành công',
            data: mapRepairReport(newBB),
        });
    } catch (error) {
        console.error('[BIENBAN POST]', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
});

// ─── PUT /api/bienban/:id/duyet ───────────────────────────────────────────────
/**
 * Admin hoặc BGH phê duyệt / từ chối kinh phí
 * Body: { QuyetDinh: 'DongY'|'TuChoi', GhiChu? }
 */
router.put('/:id/duyet', checkRole('Admin', 'BGH'), async (req, res) => {
    try {
        const { id } = req.params;
        const { QuyetDinh, GhiChu } = req.body;
        const { MaNguoiDung, VaiTro } = req.user;

        if (!QuyetDinh || !['DongY', 'TuChoi'].includes(QuyetDinh)) {
            return res.status(400).json({ success: false, message: 'QuyetDinh phải là DongY hoặc TuChoi' });
        }

        const [[bb]] = await db.query(
            `SELECT bb.MaBienBan, bb.TrangThai, bb.MaYeuCau, bb.MaKTV, bb.ChiPhiUocTinh, yc.MaTaiSan
             FROM BienBanSuaChua bb
             LEFT JOIN YeuCauHoTro yc ON yc.MaYeuCau = bb.MaYeuCau
             WHERE bb.MaBienBan = ?`,
            [id]
        );
        if (!bb) return res.status(404).json({ success: false, message: 'Không tìm thấy biên bản' });
        if (bb.TrangThai !== 1) {
            return res.status(409).json({ success: false, message: 'Biên bản này đã được xử lý rồi' });
        }

        // Kiểm tra hạn mức phê duyệt của Admin (<= 500,000 VND)
        if (VaiTro === 'Admin') {
            if (bb.ChiPhiUocTinh > 500000) {
                return res.status(403).json({ success: false, message: 'Kinh phí đề xuất trên 500.000đ. Vui lòng chuyển lên Ban Giám Hiệu phê duyệt.' });
            }
        }

        const approvedCost = QuyetDinh === 'DongY' ? bb.ChiPhiUocTinh : null;

        // Ghi phê duyệt
        await db.query(
            `INSERT INTO PheDuyetKinhPhi (MaBienBan, NguoiDuyet, VaiTroDuyet, QuyetDinh, KinhPhiDuyet, GhiChu)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [id, MaNguoiDung, VaiTro, QuyetDinh, approvedCost, GhiChu || null]
        );

        const newBBStatus = QuyetDinh === 'DongY' ? 2 : 3;
        await db.query(`UPDATE BienBanSuaChua SET TrangThai = ? WHERE MaBienBan = ?`, [newBBStatus, id]);

        // Cập nhật YC → TrangThai 5 (đã duyệt, đang xử lý) hoặc revert về 3 (đang kiểm tra)
        if (QuyetDinh === 'DongY') {
            await db.query(`UPDATE YeuCauHoTro SET TrangThai = 5 WHERE MaYeuCau = ?`, [bb.MaYeuCau]);
            await setAssetStatusIfTrackable(bb.MaTaiSan, 4);
        } else {
            // Khi từ chối → KTV được phép sửa lại biên bản
            await db.query(`UPDATE YeuCauHoTro SET TrangThai = 3 WHERE MaYeuCau = ?`, [bb.MaYeuCau]);
            await setAssetStatusIfTrackable(bb.MaTaiSan, 4);
        }

        // Thông báo cho KTV
        const noiDung = QuyetDinh === 'DongY'
            ? `Biên bản #${id} đã được duyệt với kinh phí ${(approvedCost || 0).toLocaleString('vi-VN')}đ`
            : `Biên bản #${id} bị từ chối. Lý do: ${GhiChu || 'Không ghi rõ'}`;

        await db.query(
            `INSERT INTO ThongBao (LoaiSuKien, MaDoiTuong, NguoiNhan, NoiDung)
             VALUES ('PHEDUYET_MOI', ?, ?, ?)`,
            [id, bb.MaKTV, noiDung]
        );

        const [[updated]] = await db.query(`${BASE_SELECT} WHERE bb.MaBienBan = ?`, [id]);
        res.json({
            success: true,
            message: QuyetDinh === 'DongY' ? 'Đã duyệt biên bản' : 'Đã từ chối biên bản',
            data: mapRepairReport(updated),
        });
    } catch (error) {
        console.error('[BIENBAN DUYET]', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
});

// ─── PUT /api/bienban/:id/sua-lai ───────────────────────────────────────────
/**
 * KTV sửa lại biên bản đã bị từ chối và nộp lại để chờ duyệt
 * Body: { ChiTietHong, DeXuat, ChiPhiUocTinh, GhiChu? }
 */
router.put('/:id/sua-lai', checkRole('KyThuat'), async (req, res) => {
    try {
        const { id } = req.params;
        const { ChiTietHong, DeXuat, ChiPhiUocTinh, GhiChu } = req.body;
        const { MaNguoiDung } = req.user;

        if (!ChiTietHong) {
            return res.status(400).json({ success: false, message: 'ChiTietHong là bắt buộc' });
        }

        const [[bb]] = await db.query(
            `SELECT bb.MaBienBan, bb.MaKTV, bb.MaYeuCau, bb.TrangThai, yc.MaTaiSan
             FROM BienBanSuaChua bb
             LEFT JOIN YeuCauHoTro yc ON yc.MaYeuCau = bb.MaYeuCau
             WHERE bb.MaBienBan = ?`, [id]
        );
        if (!bb) return res.status(404).json({ success: false, message: 'Không tìm thấy biên bản' });
        if (bb.MaKTV !== MaNguoiDung) {
            return res.status(403).json({ success: false, message: 'Biên bản này không phải do bạn lập' });
        }
        if (bb.TrangThai !== 3) {
            return res.status(409).json({ success: false, message: 'Chỉ có thể sửa lại biên bản bị từ chối (TrangThai=3)' });
        }

        // Cập nhật nội dung biên bản và reset về chờ duyệt
        await db.query(
            `UPDATE BienBanSuaChua
             SET ChiTietHong = ?, DeXuat = ?, ChiPhiUocTinh = ?, GhiChu = ?, TrangThai = 1
             WHERE MaBienBan = ?`,
            [ChiTietHong, DeXuat || 'SuaChua', ChiPhiUocTinh ?? 0, GhiChu || null, id]
        );

        // Đưa Yêu cầu về trạng thái 4 (chờ duyệt biên bản)
        await db.query(`UPDATE YeuCauHoTro SET TrangThai = 4 WHERE MaYeuCau = ?`, [bb.MaYeuCau]);
        await setAssetStatusIfTrackable(bb.MaTaiSan, 4);

        // Thông báo cho Admin + BGH biết có biên bản cần duyệt lại
        await db.query(
            `INSERT INTO ThongBao (LoaiSuKien, MaDoiTuong, NguoiNhan, NoiDung)
             SELECT 'BIENBAN_MOI', ?, MaNguoiDung,
                    CONCAT('Biên bản #', ?, ' đã được KTV chỉnh sửa và nộp lại để duyệt')
             FROM NguoiDung
             WHERE VaiTro IN ('Admin','BGH') AND IsDeleted = 0`,
            [id, id]
        );

        const [[updated]] = await db.query(`${BASE_SELECT} WHERE bb.MaBienBan = ?`, [id]);
        res.json({
            success: true,
            message: 'Đã cập nhật và nộp lại biên bản thành công',
            data: mapRepairReport(updated),
        });
    } catch (error) {
        console.error('[BIENBAN SUA LAI]', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
});

// ─── PUT /api/bienban/:id/hoan-thanh ─────────────────────────────────────────
/**
 * KTV đánh dấu hoàn thành sửa chữa — ghi vào LichSuSuaChua
 * Body: { ChiPhi, MoTa, KetQua: 1|2|3 }
 */
router.put('/:id/hoan-thanh', checkRole('KyThuat', 'Admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { ChiPhi = 0, MoTa, KetQua = 1 } = req.body;
        const { MaNguoiDung, VaiTro } = req.user;
        const ketQuaNumber = Number(KetQua);

        if (![1, 2, 3].includes(ketQuaNumber)) {
            return res.status(400).json({ success: false, message: 'KetQua phai la 1, 2 hoac 3' });
        }

        const [[bb]] = await db.query(
            `SELECT bb.MaBienBan, bb.MaKTV, bb.MaYeuCau, bb.TrangThai, yc.MaTaiSan
             FROM BienBanSuaChua bb
             LEFT JOIN YeuCauHoTro yc ON yc.MaYeuCau = bb.MaYeuCau
             WHERE bb.MaBienBan = ?`, [id]
        );
        if (!bb) return res.status(404).json({ success: false, message: 'Không tìm thấy biên bản' });
        if (VaiTro === 'KyThuat' && bb.MaKTV !== MaNguoiDung) {
            return res.status(403).json({ success: false, message: 'Biên bản này không phải do bạn lập' });
        }
        // Chặn gọi trùng: nếu đã hoàn thành rồi thì không làm gì thêm
        if (bb.TrangThai === 4) {
            return res.status(409).json({ success: false, message: 'Biên bản này đã được báo hoàn thành trước đó' });
        }

        // Ghi lịch sử sửa chữa
        if (bb.TrangThai !== 2) {
            return res.status(409).json({ success: false, message: 'Bien ban phai duoc duyet truoc khi hoan thanh' });
        }

        await db.query(
            `INSERT INTO LichSuSuaChua (MaTaiSan, MaYeuCau, MaBienBan, NgaySua, ChiPhi, MoTa, NguoiSuaChua, KetQua)
             VALUES (?, ?, ?, CURDATE(), ?, ?, ?, ?)`,
            [bb.MaTaiSan, bb.MaYeuCau, id, ChiPhi, MoTa || null, MaNguoiDung, ketQuaNumber]
        );

        // Cập nhật trạng thái tài sản, Yêu cầu và Biên bản
        const newAssetStatus = ketQuaNumber === 1 ? 1 : (ketQuaNumber === 3 ? 5 : 3);
        if (ketQuaNumber === 3) {
            await ensurePendingLiquidation(
                bb.MaTaiSan,
                bb.MaYeuCau,
                MaNguoiDung,
                MoTa || 'De xuat thanh ly sau sua chua'
            );
        }
        await db.query(`UPDATE TaiSan SET TrangThai = ? WHERE MaTaiSan = ?`, [newAssetStatus, bb.MaTaiSan]);
        await db.query(`UPDATE YeuCauHoTro SET TrangThai = 6 WHERE MaYeuCau = ?`, [bb.MaYeuCau]);
        // ✅ Đánh dấu Biên bản đã hoàn thành (TrangThai = 4) để tránh nhấn nút trùng lặp
        await db.query(`UPDATE BienBanSuaChua SET TrangThai = 4 WHERE MaBienBan = ?`, [id]);

        res.json({ success: true, message: 'Đã ghi nhận hoàn thành sửa chữa' });
    } catch (error) {
        console.error('[BIENBAN HOAN THANH]', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
});

module.exports = router;
