const fs = require('fs');
const path = require('path');

const SQL_INJECTION_PATTERNS = [
    // SQL operators
    /(\bOR\b|\bAND\b)\s+\d+\s*=\s*\d+/i,
    /(\bOR\b|\bAND\b)\s+['"]?\d+['"]?\s*=\s*['"]?\d+['"]?/i,
    /(\bOR\b|\bAND\b)\s+['"]?1['"]?\s*=\s*['"]?1['"]?/i,
    /(\bOR\b|\bAND\b)\s+['"]?1['"]?\s*=\s*['"]?2['"]?/i,
    
    // Comment injection
    /--/,
    /\/\*/,
    /\*\//,
    /#/,
    
    // Union attacks
    /\bUNION\b.*\bSELECT\b/i,
    /\bUNION\b.*\bALL\b.*\bSELECT\b/i,
    
    // Stacked queries
    /;/,
    /;\s*DROP\b/i,
    /;\s*DELETE\b/i,
    /;\s*INSERT\b/i,
    /;\s*UPDATE\b/i,
    /;\s*CREATE\b/i,
    /;\s*ALTER\b/i,
    /;\s*EXEC\b/i,
    /;\s*EXECUTE\b/i,
    
    // Function calls
    /\bCONCAT\b/i,
    /\bSUBSTRING\b/i,
    /\bCHAR\b\s*\(/i,
    /\bASCII\b\s*\(/i,
    /\bCAST\b/i,
    /\bCONVERT\b/i,
    
    // Oracle specific
    /\bDUAL\b/i,
    /\bSYS\./i,
    /\bDBMS_/i,
    /\bUTL_/i,
    
    // Boolean-based blind
    /'\s*OR\s*'[^']*'\s*=\s*'[^']*'/i,
    /'\s*AND\s*'[^']*'\s*=\s*'[^']*'/i,
    /'\s*OR\s*\d+\s*=\s*\d+/i,
    /'\s*AND\s*\d+\s*=\s*\d+/i,
    
    // Time-based
    /\bWAITFOR\b/i,
    /\bSLEEP\b\s*\(/i,
    /\bDELAY\b/i,
    /\bBENCHMARK\b/i,
    
    // Information schema
    /\bINFORMATION_SCHEMA\b/i,
    /\bSYS\./i,
    /\bALL_TABLES\b/i,
    /\bUSER_TABLES\b/i,
    
    // Encoding attempts
    /%27/i,  // Single quote encoded
    /%2D%2D/i,  // -- encoded
    /%2F%2A/i,  // /* encoded
    /%2A%2F/i,  // */ encoded
    
    // SQL keywords in suspicious context
    /\bSELECT\b.*\bFROM\b/i,
    /\bINSERT\b.*\bINTO\b/i,
    /\bUPDATE\b.*\bSET\b/i,
    /\bDELETE\b.*\bFROM\b/i,
    
    // Quote manipulation
    /'[\s]*OR[\s]*'/i,
    /'[\s]*AND[\s]*'/i,
    /'[\s]*UNION[\s]*'/i,
    
    // Hex encoding
    /0x[0-9a-f]+/i,
    
    // Charset manipulation
    /CHAR\s*\(/i,
    /CHR\s*\(/i,
];

/**
 * Kiểm tra xem input có chứa SQL injection pattern không
 * @param {string} input - Input cần kiểm tra
 * @returns {boolean} - true nếu phát hiện SQL injection
 */
function detectSQLInjection(input) {
    if (!input || typeof input !== 'string') {
        return false;
    }
    
    const normalizedInput = input.trim();

    // Kiểm tra từng pattern
    for (const pattern of SQL_INJECTION_PATTERNS) {
        if (pattern.test(normalizedInput)) {
            return true;
        }
    }
    
    if (normalizedInput.length > 1000) {
        return true;
    }
    
    return false;
}

/**
 * Kiểm tra nhiều input cùng lúc
 * @param {Object} inputs 
 * @returns {Object} -
 */
function validateInputs(inputs) {
    const maliciousFields = [];
    
    for (const [key, value] of Object.entries(inputs)) {
        if (detectSQLInjection(value)) {
            maliciousFields.push(key);
        }
    }
    
    return {
        isMalicious: maliciousFields.length > 0,
        maliciousFields: maliciousFields
    };
}

/**
 * Log SQL injection attempt vào file Alert.txt
 * @param {Object} req - 
 * @param {string[]} maliciousFields
 */
function logSQLInjectionAttempt(req, maliciousFields) {
    const timestamp = new Date().toISOString();
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';
    
    const logDirectory = 'C:\\PathOracle\\Alert';
    const logFilePath = path.join(logDirectory, 'Alert.txt');
    
    try {
        if (!fs.existsSync(logDirectory)) {
            fs.mkdirSync(logDirectory, { recursive: true });
        }
    } catch (err) {
        console.error('Lỗi tạo thư mục log:', err);
        return;
    }
    
    const dateTime = new Date().toLocaleString('vi-VN', { 
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    const logEntry = `

⚠️  SQL INJECTION ATTEMPT DETECTED!

Thời gian: ${dateTime}
IP Address: ${ip}
User-Agent: ${userAgent}
Malicious Fields: ${maliciousFields.join(', ')}
Username: ${req.body.username || 'N/A'}
Password: ${req.body.password ? '***' : 'N/A'}
Payload: ${JSON.stringify(req.body, null, 2)}

`;
    
    try {
        fs.appendFileSync(logFilePath, logEntry, 'utf8');
    } catch (err) {
        console.error('Lỗi ghi file log:', err);
        console.warn(`\n⚠️  SQL INJECTION ATTEMPT DETECTED!`);
        console.warn(`   Time: ${timestamp}`);
        console.warn(`   IP: ${ip}`);
        console.warn(`   User-Agent: ${userAgent}`);
        console.warn(`   Malicious Fields: ${maliciousFields.join(', ')}`);
        console.warn(`   Payload:`, req.body);
    }
}

module.exports = {
    detectSQLInjection,
    validateInputs,
    logSQLInjectionAttempt
};

