import React, { useState, useEffect } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Container,
  Box,
  IconButton,
  TextField,
  Autocomplete,
} from "@mui/material";

import HomeIcon from "@mui/icons-material/Home";
import LoginIcon from "@mui/icons-material/Login";
import AppRegistrationIcon from "@mui/icons-material/AppRegistration";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import LogoutIcon from "@mui/icons-material/Logout";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";

import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";
import CartPage from "./pages/CartPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminPage from "./pages/AdminPage";
import SellerPage from "./pages/SellerPage";
import ContactButton from "./components/ContactButton";
import CheckoutPage from "./pages/CheckoutPage";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const MuiLink = React.forwardRef((props, ref) => <Link ref={ref} {...props} />);

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState(null); // <-- THÊM STATE ROLE
  const navigate = useNavigate();
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  // --- HÀM KIỂM TRA ĐĂNG NHẬP ---
  const checkLoginStatus = () => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    setIsLoggedIn(!!token);
    setUserRole(role);
  };

  // --- LẮNG NGHE SỰ KIỆN ---
  useEffect(() => {
    checkLoginStatus(); // Kiểm tra ngay khi vào web

    // Lắng nghe sự kiện tùy chỉnh "auth-change"
    // Khi ai đó gọi sự kiện này, hàm checkLoginStatus sẽ chạy lại
    window.addEventListener("auth-change", checkLoginStatus);

    // Dọn dẹp khi thoát
    return () => {
      window.removeEventListener("auth-change", checkLoginStatus);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");

    // Gửi tín hiệu báo đã thay đổi trạng thái đăng nhập
    window.dispatchEvent(new Event("auth-change"));

    navigate("/login");
  };

  const handleSearchInputChange = async (event, value) => {
    if (!value || value.length < 1) {
      setOptions([]);
      return;
    }
    setLoading(true);
    try {
      const response = await axios.get(
        `http://localhost:3000/api/products/search?q=${value}`
      );
      setOptions(response.data);
    } catch (error) {
      console.error("Lỗi tìm kiếm:", error);
      setOptions([]);
    }
    setLoading(false);
  };

  return (
    <Container maxWidth="lg" style={{ paddingTop: "20px" }}>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />

      <AppBar position="static" style={{ marginBottom: "20px" }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            <Button
              color="inherit"
              component={MuiLink}
              to="/"
              startIcon={<HomeIcon />}
            >
              My E-Commerce
            </Button>
          </Typography>

          <Autocomplete
            freeSolo
            sx={{ width: 300, marginRight: 2 }}
            options={options}
            loading={loading}
            getOptionLabel={(option) => {
              if (typeof option === "string") return option;
              if (option && option.name) return option.name;
              return "";
            }}
            onInputChange={handleSearchInputChange}
            onChange={(event, value) => {
              let searchTerm = "";
              if (typeof value === "string") searchTerm = value;
              else if (value && value.name) searchTerm = value.name;
              if (searchTerm) {
                navigate(`/?q=${encodeURIComponent(searchTerm)}`);
                window.location.reload();
              }
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Tìm kiếm..."
                size="small"
                sx={{ bgcolor: "white", borderRadius: 1 }}
              />
            )}
          />

          {isLoggedIn ? (
            <>
              {/* HIỂN THỊ NÚT QUẢN LÝ DỰA TRÊN STATE userRole */}
              {(userRole === "admin" || userRole === "sales") && (
                <Button
                  color="inherit"
                  component={MuiLink}
                  to="/admin"
                  startIcon={<AdminPanelSettingsIcon />}
                >
                  Quản Lý
                </Button>
              )}

              <IconButton color="inherit" component={MuiLink} to="/profile">
                <AccountCircleIcon />
              </IconButton>
              <IconButton color="inherit" component={MuiLink} to="/cart">
                <ShoppingCartIcon />
              </IconButton>
              <Button
                color="inherit"
                onClick={handleLogout}
                startIcon={<LogoutIcon />}
              >
                Đăng Xuất
              </Button>
            </>
          ) : (
            <>
              <Button
                color="inherit"
                component={MuiLink}
                to="/login"
                startIcon={<LoginIcon />}
              >
                Đăng Nhập
              </Button>
              <Button
                color="inherit"
                component={MuiLink}
                to="/register"
                startIcon={<AppRegistrationIcon />}
              >
                Đăng Ký
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/seller/:id" element={<SellerPage />} />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              {" "}
              <ProfilePage />{" "}
            </ProtectedRoute>
          }
        />
        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              {" "}
              <CartPage />{" "}
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              {" "}
              <CheckoutPage />{" "}
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              {" "}
              <AdminPage />{" "}
            </ProtectedRoute>
          }
        />
      </Routes>
      <ContactButton />
    </Container>
  );
}

export default App;
