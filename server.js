/**
 * Server Node.js với Express
 * Xử lý đăng nhập với Oracle Database
 * Sử dụng Prepared Statements để chống SQL Injection
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const oracledb = require('oracledb');
const config = require('./config');
const path = require('path');
const security = require('./security');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;


async function getConnection() {
    try {
        const connection = await oracledb.getConnection(config.oracle);
        return connection;
    } catch (err) {
        console.error('Lỗi kết nối Oracle:', err);
        throw err;
    }
}


app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    // Validate input
    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu'
        });
    }
    
    //KIỂM TRA SQL INJECTION
    const securityCheck = security.validateInputs({ username, password });
    
    if (securityCheck.isMalicious) {
        security.logSQLInjectionAttempt(req, securityCheck.maliciousFields);
        return res.status(403).json({
            success: false,
            isSQLInjection: true,
            message: 'Mày là Hacker phải không ?',
            maliciousFields: securityCheck.maliciousFields
        });
    }
    
    let connection;
    try {
        connection = await getConnection();

        const sql = `SELECT id, username, password 
                     FROM users 
                     WHERE username = :username AND password = :password`;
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
        if (result.rows.length > 0) {
            const user = result.rows[0];
            
            res.json({
                success: true,
                message: 'Đăng nhập thành công',
                username: user.USERNAME,
                user_id: user.ID
            });
        } else {
            res.status(401).json({
                success: false,
                message: 'Tên đăng nhập hoặc mật khẩu không chính xác'
            });
        }
        
    } catch (err) {
        console.error('Lỗi xử lý đăng nhập:', err);
        if (err.errorNum === 47605) {
            security.logSQLInjectionAttempt(req, ['database_firewall']);
            return res.status(403).json({
                success: false,
                isSQLInjection: true,
                message: 'Mày là Hacker phải không ?',
                source: 'Oracle SQL Firewall'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Lỗi kết nối cơ sở dữ liệu. Vui lòng thử lại sau.'
        });
        
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error('Lỗi đóng kết nối:', err);
            }
        }
    }
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Server đang hoạt động'
    });
});


app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});


app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.use(express.static(__dirname));

const PORT = config.server.port || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server đang chạy tại http://${config.server.host}:${PORT}`);
    console.log(`📝 Trang đăng nhập: http://${config.server.host}:${PORT}`);
    console.log(`💾 Kết nối Oracle: ${config.oracle.connectString}`);
});


process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
});


