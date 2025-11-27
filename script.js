/**
 * JavaScript xử lý form đăng nhập
 * Gọi API từ Node.js backend
 */

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');
    const loginButton = document.querySelector('.login-button');
    const buttonText = document.querySelector('.button-text');

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Ẩn thông báo cũ
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';
        
        // Lấy dữ liệu form
        const formData = new FormData(loginForm);
        const username = formData.get('username');
        const password = formData.get('password');
        
        // Disable button và hiển thị loading
        loginButton.disabled = true;
        buttonText.textContent = 'Đang xử lý...';
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                successMessage.textContent = 'Đăng nhập thành công! Chào mừng ' + data.username;
                successMessage.style.display = 'block';
                
                // Redirect đến trang dashboard sau 1.5 giây
                setTimeout(() => {
                    window.location.href = '/dashboard';
                }, 1500);
            } else {
                // Kiểm tra nếu là SQL Injection attempt
                if (data.isSQLInjection) {
                    // Hiển thị alert đặc biệt
                    alert('Mày là Hacker phải không ?');
                    
                    // Hiển thị thông báo lỗi
                    errorMessage.textContent = '⚠️ Phát hiện cố gắng tấn công SQL Injection! Hành động của bạn đã được ghi lại.';
                    errorMessage.style.display = 'block';
                    errorMessage.style.backgroundColor = '#ffebee';
                    errorMessage.style.borderLeftColor = '#f44336';
                    errorMessage.style.color = '#c62828';
                } else {
                    errorMessage.textContent = data.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.';
                    errorMessage.style.display = 'block';
                }
            }
        } catch (error) {
            errorMessage.textContent = 'Lỗi kết nối đến server. Vui lòng thử lại sau.';
            errorMessage.style.display = 'block';
            console.error('Error:', error);
        } finally {
            // Enable button và khôi phục text
            loginButton.disabled = false;
            buttonText.textContent = 'Đăng Nhập';
        }
    });
});


