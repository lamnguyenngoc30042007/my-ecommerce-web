// 1. Import thư viện Express
const express = require("express");

// -- THÊM DÒNG NÀY ---
// Import cors
const cors = require("cors");
// --------------------

// -- THÊM DÒNG NÀY ---
// Import PrismaClient
const { PrismaClient } = require("@prisma/client");
// --------------------

// -- THÊM 2 DÒNG NÀY ---
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
// ----------------------

// -- THÊM DÒNG NÀY ---
const authenticateToken = require("./authMiddleware");
// ----------------------

const authorizeRole = require("./authorizeRole");

// 2. Khởi tạo ứng dụng Express
const app = express();

// -- THÊM DÒNG NÀY ---
// Sử dụng cors (cho phép tất cả các nguồn gọi API)
app.use(cors());
// --------------------

// Tăng giới hạn lên 10MB để gửi được ảnh
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// -- THÊM DÒNG NÀY ---
// Khởi tạo 1 thực thể (instance) của PrismaClient
const prisma = new PrismaClient();
// --------------------

// 3. Chọn một cổng (port) để chạy server
const port = 3000;

// 4. TẠO API LẤY TẤT CẢ SẢN PHẨM
// API Lấy sản phẩm (Hỗ trợ: Search, Category, Price Filter, Sorting)
app.get("/api/products", async (req, res) => {
  const { categoryId, minPrice, maxPrice, sort, sellerId } = req.query;

  // 1. Xây dựng điều kiện lọc (where)
  const whereClause = {};

  if (sellerId) {
    whereClause.createdById = parseInt(sellerId);
  }

  // Lọc theo danh mục
  if (categoryId) {
    whereClause.category_id = parseInt(categoryId);
  }

  // Lọc theo giá (gte = lớn hơn hoặc bằng, lte = nhỏ hơn hoặc bằng)
  if (minPrice || maxPrice) {
    whereClause.price = {};
    if (minPrice) whereClause.price.gte = parseFloat(minPrice);
    if (maxPrice) whereClause.price.lte = parseFloat(maxPrice);
  }

  // 2. Xây dựng điều kiện sắp xếp (orderBy)
  let orderBy = { created_at: "desc" }; // Mặc định là Mới nhất

  if (sort === "price_asc") {
    orderBy = { price: "asc" }; // Giá tăng dần
  } else if (sort === "price_desc") {
    orderBy = { price: "desc" }; // Giá giảm dần
  }

  try {
    const products = await prisma.product.findMany({
      where: whereClause,
      orderBy: orderBy,
    });
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Lỗi lấy sản phẩm" });
  }
});

// --- CÁC API DÀNH CHO ADMIN VÀ SALES ---

// 12. THÊM SẢN PHẨM (Admin & Sales được phép)
app.post(
  "/api/products",
  authenticateToken,
  authorizeRole(["admin", "sales"]),
  async (req, res) => {
    try {
      const {
        name,
        description,
        detailed_description,
        price,
        stock_quantity,
        image_url,
        category_id,
      } = req.body;

      const newProduct = await prisma.product.create({
        data: {
          name,
          description,
          detailed_description,
          price,
          stock_quantity: parseInt(stock_quantity),
          image_url,
          category_id: parseInt(category_id),
          createdById: req.userId, // Lưu ID của người đang đăng nhập (Sales/Admin)
        },
      });
      res.status(201).json(newProduct);
    } catch (error) {
      res.status(500).json({ error: "Lỗi thêm sản phẩm" });
    }
  }
);

// 13. SỬA SẢN PHẨM (Admin & Sales được phép)
// API 5: Sửa sản phẩm (Chỉ Admin/Sales)
app.put(
  "/api/products/:id",
  authenticateToken,
  authorizeRole(["admin", "sales"]),
  async (req, res) => {
    try {
      const { id } = req.params;

      // Lấy dữ liệu từ body
      const {
        name,
        price,
        stock_quantity,
        description,
        detailed_description,
        image_url,
        category_id,
      } = req.body;

      const updatedProduct = await prisma.product.update({
        where: { id: parseInt(id) },
        data: {
          name,
          description,
          detailed_description,
          image_url,
          // --- QUAN TRỌNG: PHẢI CHUYỂN ĐỔI SANG SỐ ---
          price: parseFloat(price), // Chuyển giá thành số thực
          stock_quantity: parseInt(stock_quantity), // Chuyển kho thành số nguyên
          category_id: parseInt(category_id), // Chuyển danh mục thành số nguyên
          // ------------------------------------------
        },
      });
      res.json(updatedProduct);
    } catch (error) {
      console.error("Lỗi sửa sản phẩm:", error); // Log lỗi ra terminal để dễ xem
      res.status(500).json({ error: "Lỗi sửa sản phẩm" });
    }
  }
);

// 14. XÓA SẢN PHẨM (Admin xóa tất cả, Sales chỉ xóa của mình)
// Thêm 'sales' vào danh sách cho phép
app.delete(
  "/api/products/:id",
  authenticateToken,
  authorizeRole(["admin", "sales"]),
  async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const userId = req.userId;
      const userRole = req.userRole; // (Cần đảm bảo authMiddleware đã lấy role)

      // Tìm sản phẩm trước
      const product = await prisma.product.findUnique({
        where: { id: productId },
      });

      if (!product)
        return res.status(404).json({ error: "Không tìm thấy sản phẩm" });

      // KIỂM TRA QUYỀN SỞ HỮU
      // Nếu là Sales VÀ không phải là người tạo ra sản phẩm này -> Chặn
      if (userRole === "sales" && product.createdById !== userId) {
        return res.status(403).json({
          error: "Bạn chỉ có thể xóa sản phẩm do chính mình đăng bán!",
        });
      }

      // Nếu là Admin hoặc là Chủ sở hữu -> Cho xóa
      await prisma.product.delete({ where: { id: productId } });
      res.json({ message: "Đã xóa sản phẩm" });
    } catch (error) {
      res.status(500).json({ error: "Lỗi xóa sản phẩm" });
    }
  }
);

// --- API LẤY DANH SÁCH SẢN PHẨM CHO TRANG QUẢN LÝ (CÓ PHÂN QUYỀN) ---
app.get(
  "/api/admin/products",
  authenticateToken,
  authorizeRole(["admin", "sales"]),
  async (req, res) => {
    try {
      const { userId, userRole } = req; // Lấy thông tin từ Token (do authMiddleware giải mã)

      let whereClause = {};

      // LOGIC QUAN TRỌNG NHẤT Ở ĐÂY:
      // Nếu là Sales: Chỉ tìm sản phẩm có createdById bằng ID của họ
      if (userRole === "sales") {
        whereClause = { createdById: userId };
      }
      // Nếu là Admin: whereClause vẫn là rỗng {} -> Nghĩa là lấy tất cả

      const products = await prisma.product.findMany({
        where: whereClause,
        orderBy: { created_at: "desc" },
        include: {
          createdBy: {
            // Lấy thêm tên người tạo để hiển thị cho Admin xem
            select: { full_name: true, email: true },
          },
        },
      });

      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Lỗi lấy danh sách sản phẩm quản lý" });
    }
  }
);

// 4b. TẠO API TÌM KIẾM SẢN PHẨM (SEARCH)
app.get("/api/products/search", async (req, res) => {
  // Lấy từ khóa "q" từ query string (ví dụ: ?q=ao)
  const { q } = req.query;

  // Nếu không có từ khóa, trả về mảng rỗng
  if (!q) {
    return res.json([]);
  }

  try {
    // Dùng Prisma để tìm sản phẩm
    const products = await prisma.product.findMany({
      where: {
        // Tìm các sản phẩm có "name" CHỨA (contains) từ khóa "q"
        name: {
          contains: q,
          // 'insensitive' = không phân biệt hoa/thường (quan trọng!)
          mode: "insensitive",
        },
      },
      take: 10, // Giới hạn 10 kết quả cho nhanh
    });

    res.json(products); // Trả về danh sách tìm được
  } catch (error) {
    console.error("Lỗi khi tìm kiếm:", error);
    res.status(500).json({ error: "Lỗi khi tìm kiếm sản phẩm" });
  }
});

// 4c. TẠO API LẤY CHI TIẾT 1 SẢN PHẨM
// :id là một "parameter" (tham số) động
app.get("/api/products/:id", async (req, res) => {
  try {
    // 1. Lấy ID từ URL (ví dụ /api/products/5)
    // req.params.id sẽ là "5" (kiểu string)
    const productId = parseInt(req.params.id);

    // 2. Tìm sản phẩm duy nhất trong CSDL
    const product = await prisma.product.findUnique({
      where: {
        id: productId,
      },
      include: {
        createdBy: {
          select: { full_name: true, email: true }, // Chỉ lấy tên và email
        },
      },
    });

    // 3. Xử lý nếu không tìm thấy
    if (!product) {
      return res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    }

    // 4. Trả về sản phẩm (dưới dạng JSON)
    res.json(product);
  } catch (error) {
    console.error("Lỗi khi lấy chi tiết sản phẩm:", error);
    res.status(500).json({ error: "Đã xảy ra lỗi" });
  }
});

// 6. TẠO API ĐĂNG KÝ (REGISTER)
app.post("/api/users/register", async (req, res) => {
  try {
    // Lấy thông tin từ "body" của request
    const { email, password, phone_number, full_name } = req.body;

    // Kiểm tra xem email hoặc SĐT đã tồn tại chưa
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: email }, { phone_number: phone_number }],
      },
    });

    if (existingUser) {
      // Nếu đã tồn tại, trả về lỗi 400
      return res.status(400).json({ error: "Email hoặc SĐT đã tồn tại" });
    }

    // Mã hóa mật khẩu (hash)
    // "10" là số "lượt" mã hóa, càng cao càng an toàn nhưng càng chậm
    const hashedPassword = await bcrypt.hash(password, 10);

    // Tạo người dùng mới trong CSDL
    const newUser = await prisma.user.create({
      data: {
        email: email,
        password_hash: hashedPassword, // Lưu mật khẩu đã mã hóa
        phone_number: phone_number,
        full_name: full_name,
      },
    });

    // Trả về thành công (status 201 - Created)
    res
      .status(201)
      .json({ message: "Tạo tài khoản thành công", userId: newUser.id });
  } catch (error) {
    console.error("Lỗi khi đăng ký:", error);
    res.status(500).json({ error: "Đã xảy ra lỗi khi đăng ký" });
  }
});

// 7. TẠO API ĐĂNG NHẬP (LOGIN)
app.post("/api/users/login", async (req, res) => {
  try {
    // Lấy email và password từ body
    const { email, password } = req.body;

    // Tìm người dùng trong CSDL bằng email
    const user = await prisma.user.findUnique({
      where: { email: email },
    });

    // Nếu không tìm thấy user, trả về lỗi
    if (!user) {
      return res.status(400).json({ error: "Email hoặc mật khẩu không đúng" });
    }

    // So sánh mật khẩu người dùng gõ vào với mật khẩu đã mã hóa trong CSDL
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    // Nếu mật khẩu sai, trả về lỗi
    if (!isPasswordValid) {
      return res.status(400).json({ error: "Email hoặc mật khẩu không đúng" });
    }

    // Nếu đúng, tạo ra một "vé" (JWT Token)
    // "Vé" này chứa thông tin user (userId) và có hạn 1 giờ
    const token = jwt.sign(
      {
        userId: user.id,
        role: user.role, // <--- THÊM DÒNG NÀY (Ghi chức vụ vào vé)
      }, // Thông tin bạn muốn lưu trong token
      process.env.JWT_SECRET, // Chìa khóa bí mật (lấy từ file .env)
      { expiresIn: "1h" } // Hạn sử dụng: 1 giờ
    );

    // Trả về "vé" (token) cho frontend
    res.json({
      message: "Đăng nhập thành công",
      token: token,
      role: user.role,
    });
  } catch (error) {
    console.error("Lỗi khi đăng nhập:", error);
    res.status(500).json({ error: "Đã xảy ra lỗi khi đăng nhập" });
  }
});

// --- 1. API LẤY THÔNG TIN CÁ NHÂN (GET) ---
app.get("/api/users/profile", authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId }, // Lấy user theo ID từ token
      // Chỉ chọn các trường cần thiết, KHÔNG trả về password!
      select: {
        id: true,
        email: true,
        full_name: true,
        phone_number: true,
        address: true,
        avatar_url: true, // <--- Thêm dòng này để lấy ảnh về
      },
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Lỗi khi lấy thông tin người dùng" });
  }
});

// --- 2. API CẬP NHẬT THÔNG TIN (PUT) ---
app.put("/api/users/profile", authenticateToken, async (req, res) => {
  try {
    // Lấy dữ liệu người dùng gửi lên
    const { full_name, phone_number, address, avatar_url } = req.body;

    // Cập nhật vào CSDL
    const updatedUser = await prisma.user.update({
      where: { id: req.userId },
      data: {
        full_name: full_name,
        phone_number: phone_number,
        address: address,
        avatar_url, // <--- Lưu ảnh vào CSDL
      },
    });

    res.json({ message: "Cập nhật thành công!", user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Lỗi khi cập nhật thông tin" });
  }
});

// API Lấy thông tin công khai của người bán (Public Profile)
app.get("/api/users/public/:id", async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone_number: true,
        avatar_url: true,
        created_at: true,
        // KHÔNG lấy password, address (thông tin nhạy cảm)
      },
    });

    if (!user)
      return res.status(404).json({ error: "Người dùng không tồn tại" });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: "Lỗi lấy thông tin người bán" });
  }
});

// 8. TẠO API LẤY GIỎ HÀNG
app.get("/api/cart", authenticateToken, async (req, res) => {
  try {
    const cartItems = await prisma.cartItem.findMany({
      where: { user_id: req.userId }, // req.userId được lấy từ middleware
      include: { product: true }, // Lấy luôn thông tin của sản phẩm
    });
    res.json(cartItems);
  } catch (error) {
    res.status(500).json({ error: "Lỗi khi lấy giỏ hàng" });
  }
});

// 9. TẠO API THÊM VÀO GIỎ HÀNG
app.post("/api/cart/add", authenticateToken, async (req, res) => {
  try {
    const { product_id, quantity } = req.body;
    const userId = req.userId;

    // Kiểm tra xem sản phẩm này đã có trong giỏ của user chưa
    const existingItem = await prisma.cartItem.findFirst({
      where: { user_id: userId, product_id: product_id },
    });

    if (existingItem) {
      // Nếu đã có, cập nhật số lượng
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + quantity },
      });
    } else {
      // Nếu chưa có, tạo mới
      await prisma.cartItem.create({
        data: {
          user_id: userId,
          product_id: product_id,
          quantity: quantity,
        },
      });
    }
    res.status(201).json({ message: "Đã thêm vào giỏ" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Lỗi khi thêm vào giỏ hàng" });
  }
});

// 10. TẠO API XÓA KHỎI GIỎ HÀNG
// Chúng ta sẽ xóa bằng ID của CartItem (ví dụ /api/cart/item/5)
app.delete("/api/cart/item/:id", authenticateToken, async (req, res) => {
  try {
    const cartItemId = parseInt(req.params.id);
    const userId = req.userId;

    // Kiểm tra xem item này có thực sự thuộc về user đang đăng nhập không
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: cartItemId },
    });

    if (!cartItem || cartItem.user_id !== userId) {
      return res.status(404).json({ error: "Không tìm thấy mục trong giỏ" });
    }

    // Nếu đúng, xóa
    await prisma.cartItem.delete({
      where: { id: cartItemId },
    });

    res.json({ message: "Đã xóa khỏi giỏ" });
  } catch (error) {
    res.status(500).json({ error: "Lỗi khi xóa khỏi giỏ hàng" });
  }
});

// 11. TẠO API ĐẶT HÀNG (CHECKOUT)
app.post("/api/orders/checkout", authenticateToken, async (req, res) => {
  const userId = req.userId;

  try {
    // Chúng ta dùng $transaction để đảm bảo TẤT CẢ các bước thành công,
    // hoặc TẤT CẢ thất bại (không bao giờ có đơn hàng "nửa vời")
    const newOrder = await prisma.$transaction(async (tx) => {
      // tx là một phiên bản "giao dịch" của Prisma

      // 1. Lấy tất cả cartItems của user (bao gồm thông tin sản phẩm)
      const cartItems = await tx.cartItem.findMany({
        where: { user_id: userId },
        include: { product: true }, // Cần product để lấy giá
      });

      // Nếu giỏ hàng trống, hủy giao dịch
      if (cartItems.length === 0) {
        throw new Error("Giỏ hàng trống!");
      }

      // 2. Tính tổng tiền (total_price)
      const totalPrice = cartItems.reduce((total, item) => {
        return total + Number(item.product.price) * item.quantity;
      }, 0);

      // 3. Tạo một Order (Đơn hàng) mới
      const order = await tx.order.create({
        data: {
          user_id: userId,
          total_price: totalPrice,
          status: "pending", // Trạng thái: chờ xử lý
        },
      });

      // 4. Chuyển cartItems thành orderItems
      const orderItemsData = cartItems.map((item) => ({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price_at_purchase: Number(item.product.price), // Lưu lại giá lúc mua
      }));

      // 5. Tạo các OrderItem mới
      await tx.orderItem.createMany({
        data: orderItemsData,
      });

      // --- ĐOẠN CODE MỚI: TRỪ TỒN KHO ---
      for (const item of cartItems) {
        // Kiểm tra xem còn đủ hàng không
        const product = await tx.product.findUnique({
          where: { id: item.product_id },
        });
        if (product.stock_quantity < item.quantity) {
          throw new Error(`Sản phẩm ${product.name} không đủ số lượng!`);
        }

        // Trừ số lượng (decrement)
        await tx.product.update({
          where: { id: item.product_id },
          data: {
            stock_quantity: {
              decrement: item.quantity, // Tự động lấy số cũ trừ đi số mua
            },
          },
        });
      }

      // 6. Xóa tất cả CartItem của user này
      await tx.cartItem.deleteMany({
        where: { user_id: userId },
      });

      // Trả về đơn hàng vừa tạo
      return order;
    });

    // Nếu $transaction thành công, gửi kết quả về
    res.status(201).json({ message: "Đặt hàng thành công!", order: newOrder });
  } catch (error) {
    console.error("Lỗi khi checkout:", error);
    // Nếu lỗi là "Giỏ hàng trống"
    if (error.message === "Giỏ hàng trống!") {
      return res.status(400).json({ error: error.message });
    }
    // Các lỗi khác
    res.status(500).json({ error: "Đã xảy ra lỗi khi đặt hàng" });
  }
});

// API Lấy danh sách danh mục
app.get("/api/categories", async (req, res) => {
  try {
    const categories = await prisma.category.findMany();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: "Lỗi lấy danh mục" });
  }
});

// 5. Lắng nghe ở cổng đã chọn (đã có)
app.listen(port, () => {
  console.log(`Backend server đang chạy tại http://localhost:${port}`);
});
