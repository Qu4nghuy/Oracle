module.exports = {
    // Thông tin kết nối Oracle
    oracle: {
        user: 'demo',
        password: '123',
        connectString: 'localhost:1521/FREEPDB1',
        // Hoặc có thể dùng:
        // connectString: '(DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=localhost)(PORT=1521))(CONNECT_DATA=(SERVICE_NAME=ORCL)))'
    },
    
    server: {
        port: 3000,
        host: 'localhost'
    }
};


