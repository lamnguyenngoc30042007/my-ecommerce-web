import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify"; // <--- ĐÃ THÊM DÒNG QUAN TRỌNG NÀY

import {
  Container,
  Typography,
  Box,
  Grid,
  Button,
  CircularProgress,
  Alert,
  Paper,
  Divider,
  Chip,
} from "@mui/material";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";

function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await axios.get(
          `http://localhost:3000/api/products/${id}`
        );
        setProduct(response.data);

        // Logic chọn ảnh mặc định
        if (response.data.image_url) {
          setSelectedImage(response.data.image_url);
        } else if (response.data.images && response.data.images.length > 0) {
          setSelectedImage(response.data.images[0]);
        } else {
          setSelectedImage("https://via.placeholder.com/600x400");
        }
      } catch (err) {
        console.error(err);
        setError("Không thể tải sản phẩm. (404 Not Found)");
      }
      setLoading(false);
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = async (productId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.warning("Vui lòng đăng nhập để thêm vào giỏ hàng!");
        // navigate("/login"); // Tùy chọn chuyển hướng
        return;
      }
      await axios.post(
        "http://localhost:3000/api/cart/add",
        { product_id: productId, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Đã thêm sản phẩm vào giỏ hàng! ✅");
    } catch (error) {
      console.error("Lỗi khi thêm vào giỏ:", error);
      toast.error("Đã xảy ra lỗi khi thêm vào giỏ hàng.");
    }
  };

  if (loading)
    return (
      <Container sx={{ mt: 10, textAlign: "center" }}>
        <CircularProgress />
      </Container>
    );
  if (error)
    return (
      <Container sx={{ mt: 10 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  if (!product) return null;

  const allImages = [product.image_url, ...(product.images || [])].filter(
    Boolean
  );

  return (
    <Container sx={{ mt: 4 }}>
      <Paper elevation={3} sx={{ padding: 4, mb: 4 }}>
        <Grid container spacing={4}>
          {/* CỘT TRÁI: ẢNH */}
          <Grid item xs={12} md={6}>
            <Box
              component="img"
              src={selectedImage}
              alt={product.name}
              sx={{
                width: "100%",
                height: 400,
                objectFit: "cover",
                borderRadius: 2,
                boxShadow: 3,
                mb: 2,
              }}
            />
            <Grid container spacing={1}>
              {allImages.map((imgUrl, index) => (
                <Grid item xs={3} key={index}>
                  <Box
                    component="img"
                    src={imgUrl}
                    onClick={() => setSelectedImage(imgUrl)}
                    sx={{
                      width: "100%",
                      height: 80,
                      objectFit: "cover",
                      borderRadius: 1,
                      cursor: "pointer",
                      border:
                        selectedImage === imgUrl ? "3px solid #1976d2" : "none",
                      opacity: selectedImage === imgUrl ? 1 : 0.7,
                    }}
                  />
                </Grid>
              ))}
            </Grid>
          </Grid>

          {/* CỘT PHẢI: THÔNG TIN */}
          <Grid item xs={12} md={6}>
            <Typography
              component="h1"
              variant="h3"
              gutterBottom
              sx={{ fontWeight: "bold" }}
            >
              {product.name}
            </Typography>

            <Typography
              variant="subtitle1"
              color="text.secondary"
              gutterBottom
              sx={{ mb: 2 }}
            >
              Người đăng bán:{" "}
              {product.createdById ? (
                <Button
                  variant="text"
                  onClick={() => navigate(`/seller/${product.createdById}`)}
                  sx={{
                    textTransform: "none",
                    fontWeight: "bold",
                    fontSize: "1rem",
                    p: 0,
                    minWidth: 0,
                  }}
                >
                  {product.createdBy?.full_name || "Sales Member"}
                </Button>
              ) : (
                <strong>Cửa hàng chính hãng</strong>
              )}
            </Typography>

            <Typography
              variant="h4"
              color="primary"
              gutterBottom
              sx={{ fontWeight: "bold" }}
            >
              {Number(product.price).toLocaleString()} VNĐ
            </Typography>

            {/* --- TRẠNG THÁI KHO --- */}
            <Box sx={{ mb: 2 }}>
              {product.stock_quantity > 0 ? (
                <Chip
                  label={`Còn hàng: ${product.stock_quantity}`}
                  color="success"
                  variant="outlined"
                />
              ) : (
                <Chip label="HẾT HÀNG" color="error" />
              )}
            </Box>

            <Typography
              variant="body1"
              paragraph
              sx={{ mt: 2, color: "text.secondary" }}
            >
              {product.description}
            </Typography>

            <Box sx={{ mt: 4 }}>
              <Button
                variant="contained"
                size="large"
                startIcon={<AddShoppingCartIcon />}
                onClick={() => handleAddToCart(product.id)}
                disabled={product.stock_quantity <= 0}
                sx={{ py: 1.5, px: 4, fontSize: "1.1rem" }}
              >
                {product.stock_quantity > 0 ? "Thêm vào giỏ hàng" : "Hết Hàng"}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* MÔ TẢ CHI TIẾT */}
      {product.detailed_description && (
        <Paper elevation={3} sx={{ padding: 4, mt: 4 }}>
          <Typography
            component="h2"
            variant="h5"
            gutterBottom
            sx={{ fontWeight: "bold" }}
          >
            Mô Tả Chi Tiết Sản Phẩm
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Typography
            variant="body1"
            sx={{ whiteSpace: "pre-wrap", lineHeight: 1.8 }}
          >
            {product.detailed_description}
          </Typography>
        </Paper>
      )}
    </Container>
  );
}

export default ProductDetailPage;
