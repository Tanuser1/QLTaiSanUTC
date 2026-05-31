# API testing guide - QLTaiSanUTC backend

## 0. Cai dat va chay du an

Du an gom 2 phan:

| Phan | Thu muc | Cong nghe | Cong mac dinh |
| --- | --- | --- | --- |
| Frontend | root project `D:\QLTaiSanUTC` | React, TypeScript, Vite | `http://localhost:5173` |
| Backend | `backend` | Node.js, Express, MySQL | `http://localhost:5000` |

### 0.1. Yeu cau truoc khi cai

Can cai san:

- Node.js
- npm
- MySQL Server
- Postman

Kiem tra nhanh:

```bash
node -v
npm -v
mysql --version
```

### 0.2. Cai dependency frontend

Mo terminal tai thu muc goc:

```powershell
cd D:\QLTaiSanUTC
npm install
```

Chay frontend:

```powershell
npm run dev
```

Frontend se chay o:

```text
http://localhost:5173
```

### 0.3. Cai dependency backend

Mo terminal tai thu muc backend:

```powershell
cd D:\QLTaiSanUTC\backend
npm install
```

Backend dependencies quan trong:

| Package | Muc dich |
| --- | --- |
| `express` | Tao REST API |
| `mysql2` | Ket noi MySQL |
| `jsonwebtoken` | Tao va xac thuc JWT token |
| `bcryptjs` | Hash va kiem tra mat khau |
| `cors` | Cho frontend goi API backend |
| `dotenv` | Doc bien moi truong tu `.env` |
| `qrcode` | Tao QR code cho tai san |
| `multer` | Xu ly upload file neu can |
| `nodemon` | Tu restart server khi code thay doi |

### 0.4. Tao database MySQL

Database backend dang dung:

```text
QLTaiSanUTC1
```

Trong MySQL, tao database truoc:

```sql
CREATE DATABASE IF NOT EXISTS QLTaiSanUTC1
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Sau do import file [db.md](./db.md). File nay dang chua SQL tao bang va du lieu mau.

Neu dung MySQL Workbench:

1. Mo MySQL Workbench.
2. Chon connection local.
3. Mo file `backend/db.md`.
4. Chay toan bo script.

Neu dung command line, co the doi ten tam thoi file `db.md` thanh `db.sql` hoac copy noi dung SQL sang file `.sql`, roi chay:

```powershell
mysql -u root -p QLTaiSanUTC1 < backend\db.sql
```

### 0.5. Cau hinh ket noi database

Backend dang cau hinh MySQL trong [db.js](./db.js):

```js
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'Vipnhatsv10@',
    database: 'QLTaiSanUTC1',
    port: 3306
};
```

Neu may ban dung mat khau MySQL khac, sua:

```js
password: 'mat_khau_mysql_cua_ban'
```

Neu MySQL chay cong khac, sua:

```js
port: 3306
```

### 0.6. Tao file .env cho backend

Tao file:

```text
backend\.env
```

Noi dung goi y:

```env
PORT=5000
JWT_SECRET=QLTaiSanUTC_Secret_2024
APP_URL=http://localhost:5173
```

Y nghia:

| Bien | Muc dich |
| --- | --- |
| `PORT` | Cong backend |
| `JWT_SECRET` | Khoa ky JWT token |
| `APP_URL` | URL frontend dung khi tao QR code |

Luu y: hien tai `db.js` chua doc cau hinh database tu `.env`; neu doi MySQL user/password thi sua truc tiep trong `backend/db.js`.

### 0.7. Hash mat khau du lieu mau

Trong [db.md](./db.md), cac user mau co `MatKhau = 'SEED_HASH'`. Sau khi import database, chay:

```powershell
cd D:\QLTaiSanUTC\backend
node seed-admin.js
```

Script nay se hash mat khau mac dinh:

```text
hashcode123
```

Tai khoan test co san:

| Username | Password | Role |
| --- | --- | --- |
| `adminutc` | `hashcode123` | `Admin` |
| `bgh01` | `hashcode123` | `BGH` |
| `ktv_hung` | `hashcode123` | `KyThuat` |
| `ktv_tuan` | `hashcode123` | `KyThuat` |
| `gv_cntt01` | `hashcode123` | `GiaoVien` |

### 0.8. Chay backend

Chay bang Node:

```powershell
cd D:\QLTaiSanUTC\backend
node server.js
```

Hoac chay tu thu muc goc bang script nodemon:

```powershell
cd D:\QLTaiSanUTC
npm run dev:be
```

Neu thanh cong, terminal hien:

```text
Server QLTaiSanUTC dang chay tai http://localhost:5000
```

Test nhanh:

```http
GET http://localhost:5000/api/health
```

### 0.9. Chay ca frontend va backend

Tu thu muc goc:

```powershell
cd D:\QLTaiSanUTC
npm run dev:all
```

Lenh nay chay:

- Frontend: `npm run dev`
- Backend: `npm run dev:be`

### 0.10. Cac file backend lien quan

| File/folder | Vai tro |
| --- | --- |
| `backend/server.js` | Entry point backend, khai bao middleware va mount route |
| `backend/db.js` | Tao pool ket noi MySQL |
| `backend/db.md` | Script tao database, tao bang, insert du lieu mau |
| `backend/seed-admin.js` | Hash mat khau mau `SEED_HASH` thanh bcrypt |
| `backend/check_users.js` | Script kiem tra user trong database |
| `backend/middleware/auth.js` | Middleware JWT, check role Admin, check role linh hoat |
| `backend/mappers/index.js` | Chuyen field database sang response API camelCase |
| `backend/routes/auth.js` | Login |
| `backend/routes/users.js` | Quan ly nguoi dung |
| `backend/routes/khoa.js` | Danh sach khoa/don vi |
| `backend/routes/phong.js` | Quan ly phong |
| `backend/routes/loaitaisan.js` | Quan ly loai tai san |
| `backend/routes/nhacc.js` | Quan ly nha cung cap |
| `backend/routes/taisan.js` | Quan ly tai san |
| `backend/routes/linhkien.js` | Gan/go linh kien cho tai san |
| `backend/routes/yeucau.js` | Yeu cau ho tro/sua chua |
| `backend/routes/bienban.js` | Bien ban sua chua va phe duyet |
| `backend/routes/thongbao.js` | Thong bao nguoi dung |
| `backend/routes/admin.js` | Dashboard, thong ke, thanh ly |

### 0.11. Loi thuong gap khi cai dat

| Loi | Cach xu ly |
| --- | --- |
| `ECONNREFUSED 3306` | MySQL chua chay hoac sai port |
| `Access denied for user 'root'` | Sai user/password trong `backend/db.js` |
| `Unknown database 'QLTaiSanUTC1'` | Chua tao/import database |
| Login bao sai mat khau voi user mau | Chua chay `node seed-admin.js` sau khi import DB |
| API tra `401` | Thieu header `Authorization: Bearer {{token}}` |
| API tra `403` | Tai khoan dang login khong dung role |
| Frontend khong goi duoc backend | Kiem tra backend port `5000` va CORS trong `server.js` |

Base URL:

```text
http://localhost:5000
```

Health check:

```http
GET /api/health
```

Most APIs return JSON:

```json
{
  "success": true,
  "data": {}
}
```

## 1. Setup Postman

1. Run backend:

```bash
node server.js
```

2. Create a Postman environment, for example `QLTaiSanUTC Local`.

3. Add variables:

| Variable | Initial value |
| --- | --- |
| `baseUrl` | `http://localhost:5000` |
| `token` | leave empty |
| `assetId` | example: `1` |
| `roomId` | example: `1` |
| `categoryId` | example: `1` |
| `supplierId` | example: `1` |
| `userId` | example: `1` |
| `requestId` | example: `1` |
| `reportId` | example: `1` |
| `notificationId` | example: `1` |

4. Login first:

```http
POST {{baseUrl}}/api/auth/login
Content-Type: application/json
```

Body:

```json
{
  "TenDangNhap": "admin",
  "MatKhau": "admin123"
}
```

5. Save token automatically in Postman:

Open request `POST /api/auth/login` -> tab `Tests`, paste:

```javascript
const json = pm.response.json();
if (json.token) {
  pm.environment.set("token", json.token);
}
```

6. For protected APIs, add header:

```text
Authorization: Bearer {{token}}
Content-Type: application/json
```

## 2. Roles

The backend uses JWT. Some APIs require a role:

| Role in database | Meaning |
| --- | --- |
| `Admin` | full management, dashboard, users, master data |
| `BGH` | view and approve repair reports |
| `KyThuat` | receive requests, create and complete repair reports |
| `GiaoVien` | create support requests and view related data |

Common auth errors:

| Status | Meaning |
| --- | --- |
| `401` | missing/invalid/expired token |
| `403` | token is valid but role is not allowed |
| `404` | resource not found |
| `409` | data conflict or invalid workflow state |

## 3. Public APIs

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check server status |
| `POST` | `/api/auth/login` | Login and get JWT token |

### POST /api/auth/login

Body:

```json
{
  "TenDangNhap": "admin",
  "MatKhau": "admin123"
}
```

Expected result: `success: true`, `token`, `user`.

## 4. Admin dashboard APIs

All endpoints in this section require `Authorization: Bearer {{token}}` and role `Admin`.

| Method | Endpoint | Query/body |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard` | none |
| `GET` | `/api/admin/stats/by-type` | none |
| `GET` | `/api/admin/stats/by-department` | `?MaKhoa=1` |
| `GET` | `/api/admin/stats/repair-history` | `?from=2026-01-01&to=2026-12-31&MaKhoa=&MaKTV=&KetQua=&page=1&limit=20` |
| `GET` | `/api/admin/thanh-ly` | `?TrangThai=2&from=2026-01-01&to=2026-12-31&keyword=&page=1&limit=20` |

## 5. Users APIs

All `/api/users` APIs require role `Admin`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/users` | List users |
| `POST` | `/api/users` | Create user |
| `PUT` | `/api/users/:id/toggle-status` | Lock/unlock user |
| `PUT` | `/api/users/:id/reset-password` | Reset password |

### GET /api/users

Query:

```text
?keyword=&VaiTro=&TrangThai=&MaKhoa=&page=1&limit=20
```

### POST /api/users

Body:

```json
{
  "TenDangNhap": "gv001",
  "MatKhau": "123456",
  "HoTen": "Nguyen Van A",
  "VaiTro": "GiaoVien",
  "MaKhoa": 1,
  "Email": "gv001@example.com",
  "SoDienThoai": "0900000001"
}
```

### PUT /api/users/:id/reset-password

Body:

```json
{
  "MatKhauMoi": "123456"
}
```

## 6. Department APIs

All `/api/khoa` APIs require login.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/khoa` | List departments |

## 7. Room APIs

All `/api/phong` APIs require login. Create/update/delete require `Admin`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/phong` | List rooms |
| `GET` | `/api/phong/:id` | Room detail and assets in room |
| `POST` | `/api/phong` | Create room |
| `PUT` | `/api/phong/:id` | Update room |
| `DELETE` | `/api/phong/:id` | Soft delete room |

### GET /api/phong

Query:

```text
?LoaiPhong=PhongMay&TenToaNha=A&MaKhoa=1&keyword=&page=1&limit=50
```

### POST /api/phong

Body:

```json
{
  "TenPhong": "PM101",
  "TenToaNha": "A",
  "MaKhoa": 1,
  "DiaChi": "Tang 1 toa A",
  "Tang": 1,
  "LoaiPhong": "PhongMay",
  "GhiChu": "Phong may test"
}
```

Valid `LoaiPhong`: `PhongHoc`, `PhongMay`, `VanPhong`, `Kho`, `Xuong`.

## 8. Device category APIs

All `/api/loai-taisan` APIs require login. Create/update/delete and child mapping require `Admin`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/loai-taisan` | List parent categories with children |
| `GET` | `/api/loai-taisan/:id` | Category detail |
| `POST` | `/api/loai-taisan` | Create category |
| `PUT` | `/api/loai-taisan/:id` | Update category |
| `DELETE` | `/api/loai-taisan/:id` | Soft delete category |
| `POST` | `/api/loai-taisan/:id/loai-con` | Attach existing category as child |
| `DELETE` | `/api/loai-taisan/:id/loai-con/:maLoaiCon` | Detach child category |

### GET /api/loai-taisan

Query:

```text
?NhomLoai=MayTinh
```

### POST /api/loai-taisan

Body:

```json
{
  "TenLoai": "May tinh de ban",
  "KyHieu": "PC",
  "NhomLoai": "MayTinh",
  "GhiChu": "Desktop",
  "ThuTu": 1,
  "MaLoaiCha": null
}
```

### POST /api/loai-taisan/:id/loai-con

Body:

```json
{
  "MaLoaiCon": 2
}
```

## 9. Supplier APIs

All `/api/nhacc` APIs require login. Create/update/delete require `Admin`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/nhacc` | List suppliers |
| `POST` | `/api/nhacc` | Create supplier |
| `PUT` | `/api/nhacc/:id` | Update supplier |
| `DELETE` | `/api/nhacc/:id` | Soft delete supplier |

### GET /api/nhacc

Query:

```text
?keyword=dell
```

### POST /api/nhacc

Body:

```json
{
  "TenNCC": "Cong ty Thiet bi ABC",
  "Email": "support@abc.vn",
  "SoDienThoai": "0240000000",
  "DiaChi": "Ha Noi",
  "ThongTinHoTro": "Bao hanh gio hanh chinh",
  "TrangThai": 1
}
```

## 10. Asset APIs

All `/api/taisan` APIs require login. Create/update/delete and assignment/liquidation require `Admin`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/taisan` | List assets |
| `GET` | `/api/taisan/:id` | Asset detail |
| `POST` | `/api/taisan` | Create asset |
| `PUT` | `/api/taisan/:id` | Update asset |
| `DELETE` | `/api/taisan/:id` | Soft delete asset |
| `GET` | `/api/taisan/:id/qrcode` | Generate/get QR code |
| `POST` | `/api/taisan/:id/gan-phong` | Assign asset to room |
| `POST` | `/api/taisan/:id/tra-kho` | Return asset to warehouse |
| `POST` | `/api/taisan/:id/thanh-ly` | Move asset to pending liquidation |
| `POST` | `/api/taisan/:id/hoan-tat-thanh-ly` | Complete liquidation |

### GET /api/taisan

Query:

```text
?MaPhong=1&MaLoai=1&TrangThai=1&keyword=may&page=1&limit=20&inKho=true
```

Status values:

| Value | Meaning |
| --- | --- |
| `1` | active |
| `2` | borrowed |
| `3` | broken |
| `4` | under repair |
| `5` | pending liquidation |
| `0` | liquidated |

### POST /api/taisan

Body:

```json
{
  "TenTaiSan": "May tinh Dell OptiPlex",
  "MaLoai": 1,
  "MaNCC": 1,
  "MaPhong": 1,
  "Gia": 15000000,
  "TrangThai": 1,
  "SoLuong": 1,
  "ThongSoKyThuat": {
    "CPU": "Intel Core i5",
    "RAM": "16GB",
    "SSD": "512GB"
  },
  "ThoiGianBaoHanh": 24,
  "NgayNhap": "2026-05-28",
  "NamSanXuat": 2025,
  "MaHoaDon": null
}
```

### PUT /api/taisan/:id

Body can contain any subset:

```json
{
  "TenTaiSan": "May tinh Dell OptiPlex 7090",
  "MaLoai": 1,
  "MaNCC": 1,
  "Gia": 14500000,
  "TrangThai": 1,
  "MaNguoiSuDung": null
}
```

### POST /api/taisan/:id/gan-phong

Body:

```json
{
  "MaPhong": 1,
  "MaNguoiSuDung": 2
}
```

### POST /api/taisan/:id/thanh-ly

Body:

```json
{
  "LyDoThanhLy": "Hong nang, khong con kha nang sua chua",
  "GhiChu": "Cho xu ly"
}
```

### POST /api/taisan/:id/hoan-tat-thanh-ly

Body:

```json
{
  "LyDoThanhLy": "Ban thanh ly thiet bi hong",
  "GiaThanhLy": 500000,
  "GhiChu": "Da hoan tat"
}
```

## 11. Component APIs

These APIs are mounted under `/api/taisan`. All require login. Attach/detach requires `Admin`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/taisan/:id/linh-kien` | List components of an asset |
| `POST` | `/api/taisan/:id/linh-kien/gan-co-san` | Attach existing child asset |
| `POST` | `/api/taisan/:id/linh-kien/tao-moi-va-gan` | Create child asset and attach |
| `DELETE` | `/api/taisan/:id/linh-kien/:maLienKet` | Detach child asset |

### GET /api/taisan/:id/linh-kien

Query:

```text
?dangGan=true
```

### POST /api/taisan/:id/linh-kien/gan-co-san

Body:

```json
{
  "MaTaiSanCon": 2,
  "GhiChu": "Gan RAM vao may tinh"
}
```

### POST /api/taisan/:id/linh-kien/tao-moi-va-gan

Body:

```json
{
  "TenTaiSan": "RAM Kingston 8GB",
  "MaLoai": 2,
  "MaNCC": 1,
  "Gia": 700000,
  "ThongSoKyThuat": {
    "Dung luong": "8GB",
    "Bus": "3200MHz"
  },
  "NgayNhap": "2026-05-28",
  "GhiChu": "Tao moi va gan vao may"
}
```

### DELETE /api/taisan/:id/linh-kien/:maLienKet

Body:

```json
{
  "GhiChu": "Thao linh kien de thay the"
}
```

## 12. Support request APIs

All `/api/yeucau` APIs require login.

Role behavior:

| Role | Access |
| --- | --- |
| `GiaoVien` | create request and view own requests |
| `KyThuat` | view assigned requests, receive request, close request |
| `Admin` | view all, create, assign, reject |
| `BGH` | view all |

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/yeucau` | all logged in | List requests filtered by role |
| `GET` | `/api/yeucau/:id` | all logged in | Request detail |
| `POST` | `/api/yeucau` | `GiaoVien`, `Admin` | Create support request |
| `PUT` | `/api/yeucau/:id/phan-cong` | `Admin` | Assign technician |
| `PUT` | `/api/yeucau/:id/nhan` | `KyThuat` | Technician accepts assigned request |
| `PUT` | `/api/yeucau/:id/tu-choi` | `Admin` | Reject request |
| `PUT` | `/api/yeucau/:id/dong-yeu-cau` | `KyThuat` | Close request without repair report |

### GET /api/yeucau

Query:

```text
?TrangThai=1&LoaiYeuCau=BaoHong&page=1&limit=20
```

Status values:

| Value | Meaning |
| --- | --- |
| `1` | pending |
| `2` | assigned |
| `3` | inspecting |
| `4` | awaiting approval |
| `5` | approved |
| `6` | completed |
| `9` | rejected |

### POST /api/yeucau

Body:

```json
{
  "MaTaiSan": 1,
  "LoaiYeuCau": "BaoHong",
  "MoTaLoi": "May khong khoi dong",
  "MucDo": 2
}
```

### PUT /api/yeucau/:id/phan-cong

Body:

```json
{
  "NguoiXuLy": 3
}
```

`NguoiXuLy` must be a user with `VaiTro = KyThuat`.

### PUT /api/yeucau/:id/tu-choi

Body:

```json
{
  "LyDoTuChoi": "Thong tin bao hong chua ro"
}
```

### PUT /api/yeucau/:id/dong-yeu-cau

Body:

```json
{
  "LyDo": "Kiem tra nhanh, thiet bi hoat dong binh thuong"
}
```

## 13. Repair report APIs

All `/api/bienban` APIs require login.

Role behavior:

| Role | Access |
| --- | --- |
| `KyThuat` | create reports, view own reports, complete own reports |
| `Admin` | view all, create, approve/reject, complete |
| `BGH` | view pending reports, approve/reject |
| `GiaoVien` | view reports related to own support requests |

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/bienban` | all logged in | List repair reports filtered by role |
| `GET` | `/api/bienban/:id` | all logged in | Repair report detail with approvals |
| `POST` | `/api/bienban` | `KyThuat`, `Admin` | Create repair report |
| `PUT` | `/api/bienban/:id/duyet` | `Admin`, `BGH` | Approve/reject repair cost |
| `PUT` | `/api/bienban/:id/hoan-thanh` | `KyThuat`, `Admin` | Complete repair |

### GET /api/bienban

Query:

```text
?TrangThai=1&page=1&limit=20
```

Report status values:

| Value | Meaning |
| --- | --- |
| `1` | pending |
| `2` | approved |
| `3` | rejected |

### POST /api/bienban

Body:

```json
{
  "MaYeuCau": 1,
  "ChiTietHong": "Nguon bi hong",
  "DeXuat": "SuaChua",
  "ChiPhiUocTinh": 300000,
  "GhiChu": "Can duyet kinh phi"
}
```

### PUT /api/bienban/:id/duyet

Body:

```json
{
  "QuyetDinh": "DongY",
  "KinhPhiDuyet": 300000,
  "GhiChu": "Dong y sua chua"
}
```

Reject example:

```json
{
  "QuyetDinh": "TuChoi",
  "GhiChu": "Chi phi chua hop ly"
}
```

### PUT /api/bienban/:id/hoan-thanh

Body:

```json
{
  "ChiPhi": 280000,
  "MoTa": "Da thay nguon va test lai",
  "KetQua": 1
}
```

Repair result values:

| Value | Meaning |
| --- | --- |
| `1` | repaired successfully |
| `2` | cannot repair |
| `3` | need replacement/liquidation |

## 14. Notification APIs

All `/api/thongbao` APIs require login.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/thongbao` | List current user's notifications |
| `PUT` | `/api/thongbao/:id/doc` | Mark one notification as read |
| `PUT` | `/api/thongbao/doc-tat-ca` | Mark all current user's notifications as read |

### GET /api/thongbao

Query:

```text
?chuaDoc=true&page=1&limit=20
```

## 15. Suggested test flows

### Flow A - Login and read master data

1. `POST /api/auth/login`.
2. Copy token to `{{token}}`.
3. `GET /api/khoa`.
4. `GET /api/loai-taisan`.
5. `GET /api/phong`.
6. `GET /api/taisan`.

### Flow B - Admin creates asset

1. Login as `Admin`.
2. `POST /api/loai-taisan` if no category exists.
3. `POST /api/nhacc` if no supplier exists.
4. `POST /api/phong` if no room exists.
5. `POST /api/taisan`.
6. Save returned `data.id` as `assetId`.
7. `GET /api/taisan/{{assetId}}`.
8. `GET /api/taisan/{{assetId}}/qrcode`.

### Flow C - Support and repair workflow

1. Login as `GiaoVien` or `Admin`.
2. `POST /api/yeucau` with an existing `MaTaiSan`.
3. Save returned `data.id` as `requestId`.
4. Login as `Admin`.
5. `PUT /api/yeucau/{{requestId}}/phan-cong` with a `KyThuat` user id.
6. Login as that `KyThuat`.
7. `PUT /api/yeucau/{{requestId}}/nhan`.
8. `POST /api/bienban`.
9. Save returned `data.id` as `reportId`.
10. Login as `Admin` or `BGH`.
11. `PUT /api/bienban/{{reportId}}/duyet`.
12. Login as `KyThuat`.
13. `PUT /api/bienban/{{reportId}}/hoan-thanh`.

### Flow D - Liquidation

1. Login as `Admin`.
2. `POST /api/taisan/{{assetId}}/thanh-ly`.
3. `GET /api/taisan/{{assetId}}`.
4. `POST /api/taisan/{{assetId}}/hoan-tat-thanh-ly`.
5. `GET /api/admin/thanh-ly?TrangThai=2`.

## 16. Notes for Postman testing

- For `GET` requests, put filters in the `Params` tab.
- For `POST` and `PUT` requests, use `Body` -> `raw` -> `JSON`.
- For protected routes, missing token returns `401`.
- For admin-only routes, using a non-admin token returns `403`.
- Delete APIs are soft delete in most modules, meaning data is marked deleted instead of removed physically.
- The server currently exposes uploaded/static files under `/uploads` if files exist.
