
async function hashPassword(password) {
    const data = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}

// ĐĂNG KÝ
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim().toLowerCase();
        const password = document.getElementById("registerPassword").value;
        const confirm = document.getElementById("confirmPassword").value;

        if (password.length < 8) {
            alert("Mật khẩu phải có ít nhất 8 ký tự!");
            return;
        }

        if (password !== confirm) {
            alert("Mật khẩu xác nhận không khớp!");
            return;
        }

        const agreeTerms = document.getElementById("agreeTerms");
        if (agreeTerms && !agreeTerms.checked) {
            alert("Bạn cần đồng ý với điều khoản sử dụng!");
            return;
        }

        const users = JSON.parse(localStorage.getItem("users") || "[]");

        if (users.some(user => user.email === email)) {
            alert("Email này đã được đăng ký!");
            return;
        }

        const passwordHash = await hashPassword(password);

        users.push({
            name: name,
            email: email,
            passwordHash: passwordHash
        });

        localStorage.setItem("users", JSON.stringify(users));

        alert("Đăng ký thành công!");

       window.location.href = "index.html";
    });
}


// ĐĂNG NHẬP
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;

        const users = JSON.parse(localStorage.getItem("users") || "[]");

        const passwordHash = await hashPassword(password);

        const user = users.find(user =>
            user.email === email &&
            user.passwordHash === passwordHash
        );

        if (!user) {
            alert("Email hoặc mật khẩu không chính xác!");
            return;
        }

        // Lưu thông tin người dùng đăng nhập
        sessionStorage.setItem("currentUser", JSON.stringify({
            name: user.name,
            email: user.email
        }));

        alert("Đăng nhập thành công! Xin chào " + user.name);

        // Chuyển đến trang tài khoản
        window.location.href = "thitruong.html";
    });
}

