import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Container,
  Paper,
  Typography,
  Grid,
  Box,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  Button,
  Divider,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";

function CheckoutPage() {
  const [cartItems, setCartItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cod"); // Mặc định là COD
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // --- 1. CẤU HÌNH TÀI KHOẢN NGÂN HÀNG CỦA BẠN ---
  const MY_BANK = {
    BANK_ID: "MB", // Ví dụ: MB, VCB, TPB, VPB...
    ACCOUNT_NO: "0823448678", // Số tài khoản của bạn
    TEMPLATE: "compact", // Kiểu mã QR (compact, qr_only, print)
  };

  // 2. Lấy dữ liệu giỏ hàng để hiển thị lại
  useEffect(() => {
    const fetchCart = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/login");
          return;
        }

        const response = await axios.get("http://localhost:3000/api/cart", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.length === 0) {
          toast.warning("Giỏ hàng trống!");
          navigate("/");
        }
        setCartItems(response.data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchCart();
  }, []);

  // Tính tổng tiền
  const totalPrice = cartItems.reduce((total, item) => {
    return total + Number(item.product.price) * item.quantity;
  }, 0);

  // 3. Hàm xử lý Đặt Hàng (Gọi API Backend)
  const handlePlaceOrder = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      // Gọi API Checkout cũ của chúng ta
      await axios.post(
        "http://localhost:3000/api/orders/checkout",
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success("Đặt hàng thành công!");
      navigate("/"); // Về trang chủ
    } catch (error) {
      toast.error(
        "Lỗi khi đặt hàng: " + (error.response?.data?.error || "Lỗi server")
      );
    }
    setLoading(false);
  };

  // Link tạo mã QR tự động của VietQR
  const qrUrl = `https://img.vietqr.io/image/${MY_BANK.BANK_ID}-${MY_BANK.ACCOUNT_NO}-${MY_BANK.TEMPLATE}.png?amount=${totalPrice}&addInfo=Thanh toan don hang`;

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold" align="center">
        Thanh Toán
      </Typography>

      <Grid container spacing={3}>
        {/* --- CỘT TRÁI: THÔNG TIN ĐƠN HÀNG --- */}
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Đơn hàng của bạn
            </Typography>
            <List>
              {cartItems.map((item) => (
                <ListItem key={item.id} sx={{ py: 0 }}>
                  <ListItemText
                    primary={item.product.name}
                    secondary={`x${item.quantity}`}
                  />
                  <Typography variant="body2">
                    {(
                      Number(item.product.price) * item.quantity
                    ).toLocaleString()}{" "}
                    ₫
                  </Typography>
                </ListItem>
              ))}
            </List>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography variant="h6">Tổng cộng:</Typography>
              <Typography variant="h6" color="primary" fontWeight="bold">
                {totalPrice.toLocaleString()} ₫
              </Typography>
            </Box>
          </Paper>
        </Grid>

        {/* --- CỘT PHẢI: PHƯƠNG THỨC THANH TOÁN --- */}
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Hình thức thanh toán
            </Typography>

            <FormControl component="fieldset">
              <RadioGroup
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <FormControlLabel
                  value="cod"
                  control={<Radio />}
                  label={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <LocalShippingIcon color="action" /> Thanh toán khi nhận
                      hàng (COD)
                    </Box>
                  }
                />
                <FormControlLabel
                  value="banking"
                  control={<Radio />}
                  label={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <AccountBalanceIcon color="primary" /> Chuyển khoản ngân
                      hàng
                    </Box>
                  }
                />
              </RadioGroup>
            </FormControl>

            {/* --- HIỆN MÃ QR NẾU CHỌN BANKING --- */}
            {paymentMethod === "banking" && (
              <Box
                sx={{
                  mt: 2,
                  textAlign: "center",
                  p: 2,
                  bgcolor: "#f0f4ff",
                  borderRadius: 2,
                }}
              >
                <Typography variant="subtitle2" gutterBottom>
                  Quét mã để thanh toán:
                </Typography>
                <img
                  src={qrUrl}
                  alt="QR Code"
                  style={{ width: "100%", maxWidth: "250px" }}
                />
                <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                  *Vui lòng ghi nội dung chuyển khoản là SĐT của bạn.
                </Typography>
              </Box>
            )}

            <Button
              fullWidth
              variant="contained"
              size="large"
              sx={{ mt: 3 }}
              onClick={handlePlaceOrder}
              disabled={loading}
            >
              {loading ? "Đang xử lý..." : "Xác Nhận Đặt Hàng"}
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}

export default CheckoutPage;
