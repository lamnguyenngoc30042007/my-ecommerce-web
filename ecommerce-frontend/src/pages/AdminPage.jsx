import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Container,
  TextField,
  Button,
  Typography,
  Paper,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Avatar,
  Box,
  Chip,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import { toast } from "react-toastify";

function AdminPage() {
  // --- STATE QUẢN LÝ DỮ LIỆU & GIAO DIỆN ---
  const [products, setProducts] = useState([]); // Danh sách sản phẩm
  const [categories, setCategories] = useState([]); // Danh sách danh mục
  const [open, setOpen] = useState(false); // Trạng thái mở/đóng Dialog (Form)
  const [isEditing, setIsEditing] = useState(false); // Đang ở chế độ Sửa hay Thêm mới

  // Lấy role từ localStorage để kiểm soát hiển thị (ví dụ: ẩn cột "Người đăng" với Sales)
  const userRole = localStorage.getItem("role");

  // State lưu dữ liệu form nhập liệu
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    price: "",
    stock_quantity: "",
    description: "",
    image_url: "",
    category_id: "",
    detailed_description: "", // Thêm trường mô tả chi tiết nếu cần
  });

  // --- 1. KHỞI TẠO DỮ LIỆU ---
  // Gọi API lấy danh sách ngay khi vào trang
  useEffect(() => {
    fetchData();
  }, []);

  // Hàm tải dữ liệu từ Backend
  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");

      // Gọi API dành riêng cho trang quản lý (có phân quyền dữ liệu)
      const resProducts = await axios.get(
        "http://localhost:3000/api/admin/products",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setProducts(resProducts.data);

      // Gọi API lấy danh mục để hiển thị trong Dropdown
      const resCats = await axios.get("http://localhost:3000/api/categories");
      setCategories(resCats.data);
    } catch (error) {
      console.error("Lỗi tải dữ liệu", error);
      if (error.response && error.response.status === 403) {
        toast.error("Phiên đăng nhập hết hạn hoặc không có quyền truy cập.");
      }
    }
  };

  // --- 2. XỬ LÝ HỘP THOẠI (DIALOG) ---
  // Mở hộp thoại (Dùng chung cho cả Thêm và Sửa)
  const handleOpen = (product = null) => {
    if (product) {
      // Chế độ Sửa: Điền dữ liệu cũ vào form
      setIsEditing(true);
      setFormData({
        id: product.id,
        name: product.name,
        price: product.price,
        stock_quantity: product.stock_quantity,
        description: product.description || "",
        detailed_description: product.detailed_description || "",
        image_url: product.image_url || "",
        category_id: product.category_id || "",
      });
    } else {
      // Chế độ Thêm mới: Reset form trống
      setIsEditing(false);
      setFormData({
        id: "",
        name: "",
        price: "",
        stock_quantity: "",
        description: "",
        detailed_description: "",
        image_url: "",
        category_id: "",
      });
    }
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  // Xử lý khi người dùng nhập liệu vào form
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // --- 3. XỬ LÝ GỬI DỮ LIỆU (SUBMIT) ---
  const handleSubmit = async () => {
    const token = localStorage.getItem("token");
    try {
      if (isEditing) {
        // Gọi API Cập nhật (PUT)
        await axios.put(
          `http://localhost:3000/api/products/${formData.id}`,
          formData,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        toast.success("Cập nhật sản phẩm thành công!");
      } else {
        // Gọi API Thêm mới (POST)
        await axios.post("http://localhost:3000/api/products", formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success("Thêm sản phẩm mới thành công!");
      }
      fetchData(); // Tải lại danh sách để cập nhật giao diện
      handleClose(); // Đóng hộp thoại
    } catch (error) {
      toast.error("Lỗi: " + (error.response?.data?.error || "Có lỗi xảy ra"));
    }
  };

  // --- 4. XỬ LÝ XÓA SẢN PHẨM ---
  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa sản phẩm này?")) return;
    const token = localStorage.getItem("token");
    try {
      // Gọi API Xóa (DELETE)
      await axios.delete(`http://localhost:3000/api/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Đã xóa sản phẩm!");
      fetchData(); // Tải lại danh sách
    } catch (error) {
      // Hiển thị lỗi từ backend (ví dụ: Sales xóa sản phẩm không phải của mình)
      toast.error("Lỗi: " + (error.response?.data?.error || "Không thể xóa"));
    }
  };

  // --- 5. GIAO DIỆN (RENDER) ---
  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 3 }}>
        {/* Tiêu đề & Nút Thêm */}
        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
          <Typography variant="h4">
            Quản Lý Sản Phẩm
            <Typography
              component="span"
              variant="h6"
              color="text.secondary"
              sx={{ ml: 2 }}
            >
              ({userRole === "admin" ? "Toàn bộ hệ thống" : "Gian hàng của tôi"}
              )
            </Typography>
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddCircleIcon />}
            onClick={() => handleOpen(null)}
          >
            Thêm Sản Phẩm
          </Button>
        </Box>

        {/* Bảng Danh Sách Sản Phẩm */}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                <TableCell>Ảnh</TableCell>
                <TableCell>Tên</TableCell>
                {/* Chỉ Admin mới thấy cột "Người đăng" */}
                {userRole === "admin" && <TableCell>Người đăng</TableCell>}
                <TableCell>Giá</TableCell>
                <TableCell>Kho</TableCell>
                <TableCell align="right">Hành động</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <Avatar
                      variant="square"
                      src={product.image_url}
                      sx={{ width: 50, height: 50 }}
                    />
                  </TableCell>
                  <TableCell>{product.name}</TableCell>

                  {/* Hiển thị thông tin người tạo (Admin only) */}
                  {userRole === "admin" && (
                    <TableCell>
                      {product.createdBy ? (
                        <Chip
                          label={
                            product.createdBy.full_name ||
                            product.createdBy.email
                          }
                          size="small"
                        />
                      ) : (
                        <Chip
                          label="Hệ thống"
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                  )}

                  <TableCell>
                    {Number(product.price).toLocaleString()}đ
                  </TableCell>
                  <TableCell>{product.stock_quantity}</TableCell>

                  {/* Các nút thao tác */}
                  <TableCell align="right">
                    <IconButton
                      color="primary"
                      onClick={() => handleOpen(product)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      color="error"
                      onClick={() => handleDelete(product.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {products.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    Bạn chưa đăng sản phẩm nào.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* --- FORM DIALOG (POPUP) --- */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          {isEditing ? "Sửa Sản Phẩm" : "Thêm Sản Phẩm Mới"}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Tên sản phẩm"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
            </Grid>

            {/* Chọn Danh Mục */}
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Danh mục</InputLabel>
                <Select
                  name="category_id"
                  value={formData.category_id}
                  label="Danh mục"
                  onChange={handleChange}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label="Giá"
                name="price"
                type="number"
                value={formData.price}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                label="Tồn kho"
                name="stock_quantity"
                type="number"
                value={formData.stock_quantity}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="Mô tả ngắn"
                name="description"
                value={formData.description}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={5}
                label="Mô tả chi tiết"
                name="detailed_description"
                value={formData.detailed_description}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Link ảnh"
                name="image_url"
                value={formData.image_url}
                onChange={handleChange}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="inherit">
            Hủy
          </Button>
          <Button onClick={handleSubmit} variant="contained">
            {isEditing ? "Cập Nhật" : "Thêm Mới"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default AdminPage;
