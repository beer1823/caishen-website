
function nextStep() {
    const country = document.getElementById("country").value;

    if (!country) {
        alert("Vui lòng chọn quốc gia/khu vực!");
        return;
    }

    alert("Quốc gia đã chọn: " + country);

    // TODO: Chuyển sang bước đăng ký tiếp theo
}

function organizationRegister() {
    // Chuyển đến trang đăng ký tổ chức
    alert("Đăng ký tài khoản tổ chức");
}
