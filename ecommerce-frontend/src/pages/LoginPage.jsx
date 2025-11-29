import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// --- 1. IMPORT COMPONENT TỪ MUI ---
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Grid,
} from "@mui/material";
import LoginIcon from "@mui/icons-material/Login"; // Icon cho nút
import { toast } from "react-toastify";

function LoginPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Hàm handleSubmit (code cũ, không đổi)
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        "http://localhost:3000/api/users/login",
        formData
      );
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("role", response.data.role);
      toast.success("Đăng nhập thành công!");
      window.dispatchEvent(new Event("auth-change"));
      navigate("/");
    } catch (error) {
      console.error("Lỗi khi đăng nhập:", error);
      if (error.response && error.response.data) {
        toast.error(error.response.data.error);
      } else {
        toast.error("Đã xảy ra lỗi. Vui lòng thử lại.");
      }
    }
  };

  // --- 2. GIAO DIỆN MỚI SỬ DỤNG MUI ---
  return (
    // Container giúp căn giữa và giới hạn chiều rộng
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8, // Cách lề trên
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Typography component="h1" variant="h5">
          Đăng Nhập
        </Typography>

        {/* 3. Dùng <Box component="form"> thay vì <form> */}
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              {/* 4. Dùng <TextField> thay cho <input type="email"> */}
              <TextField
                required
                fullWidth
                id="email"
                label="Địa chỉ Email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12}>
              {/* 5. Dùng <TextField> thay cho <input type="password"> */}
              <TextField
                required
                fullWidth
                name="password"
                label="Mật khẩu"
                type="password"
                id="password"
                autoComplete="current-password"
                value={formData.password}
                onChange={handleChange}
              />
            </Grid>
          </Grid>

          {/* 6. Dùng <Button> thay cho <button> */}
          <Button
            type="submit"
            fullWidth
            variant="contained"
            startIcon={<LoginIcon />}
            sx={{ mt: 3, mb: 2 }}
          >
            Đăng Nhập
          </Button>

          {/* --- THÊM ĐOẠN NÀY --- */}
          <Grid container justifyContent="flex-end">
            <Grid item>
              <Button
                color="primary"
                onClick={() => navigate("/register")} // Chuyển sang trang đăng ký
                sx={{ textTransform: "none" }} // Chữ thường, không viết hoa hết
              >
                Chưa có tài khoản? Đăng ký ngay
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Box>
    </Container>
  );
}

export default LoginPage;
