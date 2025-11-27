# Trang Web Đăng Nhập với Oracle Database

Trang web đăng nhập sử dụng **HTML, CSS, JavaScript** và **Node.js** để kết nối với Oracle Database. Hệ thống được bảo vệ bằng:
- **Prepared Statements** (chống SQL Injection ở tầng ứng dụng)
- **Oracle SQL Firewall** (bảo vệ ở tầng database)

## Yêu cầu hệ thống

1. **Node.js** (v14 trở lên)
2. **Oracle Database** (11g trở lên với SQL Firewall)
3. **Oracle Instant Client** (để kết nối từ Node.js)
4. **npm** (Node Package Manager)

## Cài đặt

### 1. Cài đặt Oracle Instant Client

#### Windows:
1. Tải Oracle Instant Client từ [Oracle website](https://www.oracle.com/database/technologies/instant-client/downloads.html)
2. Giải nén vào thư mục (ví dụ: `C:\oracle\instantclient_21_3`)
3. Thêm thư mục vào biến môi trường PATH
4. Hoặc set biến môi trường: `OCI_LIB_DIR=C:\oracle\instantclient_21_3`

#### Linux:
```bash
# Download và cài đặt
wget https://download.oracle.com/otn_software/linux/instantclient/instantclient-basic-linux.x64-21.1.0.0.0.zip
unzip instantclient-basic-linux.x64-21.1.0.0.0.zip
sudo mv instantclient_21_1 /opt/oracle/
export LD_LIBRARY_PATH=/opt/oracle/instantclient_21_1:$LD_LIBRARY_PATH
```

### 2. Cài đặt Node.js dependencies

```bash
npm install
```

### 3. Cấu hình kết nối

Chỉnh sửa file `config.js` với thông tin kết nối Oracle của bạn:

```javascript
oracle: {
    user: 'fw_demo',
    password: 'demo123',
    connectString: 'localhost:1521/ORCL',  // host:port/service_name
}
```

### 4. Cấu hình Oracle Database

Chạy các lệnh SQL sau trong Oracle SQL*Plus hoặc SQL Developer:

```sql
-- 1. Tạo User Demo
CREATE USER fw_demo IDENTIFIED BY demo123;
GRANT CONNECT, RESOURCE TO fw_demo;

-- 2. Tạo bảng users
CONNECT fw_demo/demo123;

CREATE TABLE users (
    id NUMBER PRIMARY KEY,
    username VARCHAR2(50),
    password VARCHAR2(50)
);

INSERT INTO users VALUES (1, 'admin', 'admin123');
INSERT INTO users VALUES (2, 'huy', '123456');
COMMIT;

-- 3. Bật SQL Firewall (chạy với SYSDBA)
CONN / AS SYSDBA;

BEGIN
  DBMS_SQL_FIREWALL.ENABLE(
        policy_name => 'FW_DEMO',
        target      => 'FW_DEMO');
END;
/

-- 4. Chế độ LEARNING - Cho Firewall học SQL hợp lệ
BEGIN
  DBMS_SQL_FIREWALL.SET_OPERATION_MODE(
    policy_name => 'FW_DEMO',
    mode        => DBMS_SQL_FIREWALL.LEARNING);
END;
/

-- 5. Chạy các câu SQL hợp lệ để Firewall học
CONNECT fw_demo/demo123;

SELECT * FROM users WHERE username = 'admin';
SELECT id FROM users WHERE username = 'huy';

-- 6. Chuyển sang PROTECTION MODE
CONN / AS SYSDBA;

BEGIN
  DBMS_SQL_FIREWALL.SET_OPERATION_MODE(
    policy_name => 'FW_DEMO',
    mode        => DBMS_SQL_FIREWALL.PROTECTION);
END;
/
```

### 5. Chạy ứng dụng

#### Chạy server Node.js:
```bash
npm start
```

#### Hoặc chạy với nodemon (tự động restart khi có thay đổi):
```bash
npm run dev
```

Server sẽ chạy tại: `http://localhost:3000`

Mở trình duyệt và truy cập: `http://localhost:3000`

## Tài khoản demo

- **Username:** `admin` | **Password:** `admin123`
- **Username:** `huy` | **Password:** `123456`

## Cấu trúc Backend

Backend sử dụng **Node.js với Express** và **oracledb** package:

### Prepared Statements trong Node.js:
```javascript
const sql = `SELECT * FROM users WHERE username = :username AND password = :password`;
const result = await connection.execute(
    sql,
    {
        username: username.trim(),
        password: password.trim()
    },
    {
        outFormat: oracledb.OUT_FORMAT_OBJECT
    }
);
```

Tất cả queries đều sử dụng bind variables (`:username`, `:password`) để chống SQL Injection.

### Kiểm tra SQL Firewall

Xem nhật ký tấn công:
```sql
SELECT * FROM DBA_SQL_FIREWALL_LOG
WHERE policy_name = 'FW_DEMO'
ORDER BY timestamp DESC;
```

Test SQL Injection (sẽ bị chặn):
- Username: `admin' OR '1'='1`
- Password: `anything`

Oracle SQL Firewall sẽ chặn và trả về lỗi ORA-47605.

## Cấu trúc file

```
.
├── index.html          # Trang đăng nhập (Frontend)
├── styles.css          # CSS styling
├── script.js           # JavaScript xử lý form
├── server.js           # Node.js Express server
├── config.js           # Cấu hình kết nối database
├── package.json        # Dependencies và scripts
└── README.md           # Hướng dẫn này
```

## Bảo mật

Hệ thống đã được bảo vệ bằng:

1. **Prepared Statements**: Sử dụng bind variables trong tất cả queries
2. **Oracle SQL Firewall**: Bảo vệ ở tầng database
3. **Input Validation**: Kiểm tra dữ liệu đầu vào
4. **Error Handling**: Không hiển thị lỗi chi tiết cho người dùng
5. **CORS**: Đã cấu hình CORS cho API

### Khuyến nghị cho Production:

1. **HTTPS**: Sử dụng HTTPS để bảo vệ dữ liệu truyền tải
2. **Password Hashing**: Hash password (bcrypt, SHA256) thay vì lưu plain text
3. **Session Management**: Implement session với JWT hoặc express-session
4. **Rate Limiting**: Thêm rate limiting để chống brute force (express-rate-limit)
5. **Environment Variables**: Lưu thông tin nhạy cảm trong biến môi trường (.env)

## Troubleshooting

### Lỗi "NJS-045: cannot load a node-oracledb binary"
- Kiểm tra Oracle Instant Client đã được cài đặt
- Kiểm tra biến môi trường PATH hoặc OCI_LIB_DIR
- Thử cài lại: `npm rebuild oracledb`

### Lỗi kết nối Oracle
- Kiểm tra Oracle service đang chạy
- Kiểm tra thông tin kết nối trong `config.js`
- Kiểm tra firewall/network
- Kiểm tra connectString format: `host:port/service_name`

### SQL Firewall không hoạt động
- Đảm bảo đã chuyển sang PROTECTION mode
- Kiểm tra policy đã được enable
- Xem log trong `DBA_SQL_FIREWALL_LOG`

