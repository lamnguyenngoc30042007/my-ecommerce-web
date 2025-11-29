import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify"; // <--- ĐÃ THÊM DÒNG QUAN TRỌNG NÀY

import {
  Container,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Button,
  Divider,
  Paper,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartCheckoutIcon from "@mui/icons-material/ShoppingCartCheckout";

function CartPage() {
  const [cartItems, setCartItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // --- 1. TẢI GIỎ HÀNG ---
  const fetchCartItems = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setIsLoading(false);
        return;
      }
      const response = await axios.get("http://localhost:3000/api/cart", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCartItems(response.data);
      setIsLoading(false);
    } catch (error) {
      console.error("Lỗi khi lấy giỏ hàng:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCartItems();
  }, []);

  // --- 2. XÓA SẢN PHẨM ---
  const handleRemoveItem = async (cartItemId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:3000/api/cart/item/${cartItemId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Đã xóa sản phẩm khỏi giỏ hàng."); // Thông báo đẹp
      fetchCartItems(); // Tải lại danh sách
    } catch (error) {
      console.error("Lỗi khi xóa:", error);
      toast.error("Không thể xóa sản phẩm. Vui lòng thử lại.");
    }
  };

  // --- 3. THANH TOÁN (CHECKOUT) ---
  // --- 3. CHUYỂN SANG TRANG THANH TOÁN ---
  const handleCheckout = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.warning("Phiên làm việc hết hạn. Vui lòng đăng nhập lại.");
      navigate("/login");
      return;
    }

    // Thay vì gọi API ở đây, ta chuyển hướng sang trang Checkout
    navigate("/checkout");
  };

  // Tính tổng tiền
  const totalPrice = cartItems.reduce((total, item) => {
    return total + Number(item.product.price) * item.quantity;
  }, 0);

  if (isLoading) {
    return (
      <Container>
        <Typography sx={{ mt: 4 }}>Đang tải giỏ hàng...</Typography>
      </Container>
    );
  }

  // --- GIAO DIỆN ---
  return (
    <Container component="main" maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Typography
        component="h1"
        variant="h4"
        align="center"
        gutterBottom
        sx={{ fontWeight: "bold" }}
      >
        Giỏ Hàng Của Bạn
      </Typography>

      <Paper elevation={3} sx={{ padding: 2 }}>
        {cartItems.length === 0 ? (
          <Typography align="center" sx={{ py: 4, color: "text.secondary" }}>
            Giỏ hàng của bạn đang trống.
          </Typography>
        ) : (
          <List>
            {cartItems.map((item, index) => (
              <React.Fragment key={item.id}>
                <ListItem
                  secondaryAction={
                    <Button
                      edge="end"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => handleRemoveItem(item.id)}
                    >
                      Xóa
                    </Button>
                  }
                >
                  <ListItemAvatar>
                    <Avatar
                      variant="square"
                      src={
                        item.product.image_url ||
                        "https://via.placeholder.com/100"
                      }
                      alt={item.product.name}
                      sx={{ width: 80, height: 80, mr: 2, borderRadius: 1 }}
                    />
                  </ListItemAvatar>

                  <ListItemText
                    primary={
                      <Typography variant="h6" sx={{ fontSize: "1.1rem" }}>
                        {item.product.name}
                      </Typography>
                    }
                    secondary={
                      <Box sx={{ mt: 1 }}>
                        <Typography
                          component="span"
                          variant="body2"
                          color="text.secondary"
                        >
                          Số lượng: <strong>{item.quantity}</strong>
                        </Typography>
                        <br />
                        <Typography
                          component="span"
                          variant="subtitle1"
                          color="primary"
                          sx={{ fontWeight: "bold" }}
                        >
                          {Number(item.product.price).toLocaleString()} ₫
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
                {index < cartItems.length - 1 && (
                  <Divider variant="inset" component="li" />
                )}
              </React.Fragment>
            ))}
          </List>
        )}
      </Paper>

      {/* Tổng tiền & Nút Thanh toán */}
      {cartItems.length > 0 && (
        <Box
          sx={{
            marginTop: 4,
            padding: 3,
            backgroundColor: "#f5f5f5",
            borderRadius: 2,
            textAlign: "right",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: 2,
          }}
        >
          <Typography variant="h5">
            Tổng cộng:{" "}
            <span style={{ color: "#1976d2", fontWeight: "bold" }}>
              {totalPrice.toLocaleString()} ₫
            </span>
          </Typography>

          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={<ShoppingCartCheckoutIcon />}
            onClick={handleCheckout}
            sx={{ px: 4, py: 1.5, fontSize: "1.1rem" }}
          >
            Tiến Hành Thanh Toán
          </Button>
        </Box>
      )}
    </Container>
  );
}

export default CartPage;
