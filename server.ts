import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  role: "ADMIN" | "WAITER" | "KITCHEN";
  email: string;
  shift: string;
  restaurantName: string;
  avatarUrl: string;
  title: string;
}

const MOCK_USERS: Record<string, { password: string; user: UserAccount }> = {
  admin: {
    password: "admin123",
    user: {
      id: "usr-admin-01",
      username: "admin",
      fullName: "Nguyễn Văn An",
      role: "ADMIN",
      email: "admin@restaurant.com",
      shift: "Ca Sáng (08:00 - 16:00)",
      restaurantName: "Chi nhánh Hoàng Cầu",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150",
      title: "Quản trị viên Hệ thống",
    },
  },
  waiter: {
    password: "waiter123",
    user: {
      id: "usr-waiter-01",
      username: "waiter",
      fullName: "Trần Thị Bình",
      role: "WAITER",
      email: "waiter@restaurant.com",
      shift: "Ca Sáng (08:00 - 16:00)",
      restaurantName: "Chi nhánh Hoàng Cầu",
      avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150",
      title: "Nhân viên Phục vụ Bàn",
    },
  },
  kitchen: {
    password: "kitchen123",
    user: {
      id: "usr-kitchen-01",
      username: "kitchen",
      fullName: "Lê Văn Cường",
      role: "KITCHEN",
      email: "kitchen@restaurant.com",
      shift: "Ca Xoay (10:00 - 18:00)",
      restaurantName: "Chi nhánh Hoàng Cầu",
      avatarUrl: "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&q=80&w=150",
      title: "Bếp Trưởng (KDS)",
    },
  },
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Login
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu!",
      });
    }

    const cleanUsername = String(username).toLowerCase().trim();
    const account = MOCK_USERS[cleanUsername];

    if (!account || account.password !== password) {
      return res.status(401).json({
        success: false,
        message: "Mật khẩu hoặc tên đăng nhập không hợp lệ!",
      });
    }

    const token = `token-${account.user.role.toLowerCase()}-${Date.now()}`;

    return res.json({
      success: true,
      message: "Đăng nhập thành công!",
      token,
      user: account.user,
    });
  });

  // API Route: Get current user details
  app.get("/api/auth/me", (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ success: false, message: "Chưa đăng nhập" });
    }

    if (authHeader.includes("admin")) {
      return res.json({ success: true, user: MOCK_USERS.admin.user });
    }
    if (authHeader.includes("waiter")) {
      return res.json({ success: true, user: MOCK_USERS.waiter.user });
    }
    if (authHeader.includes("kitchen")) {
      return res.json({ success: true, user: MOCK_USERS.kitchen.user });
    }

    return res.json({ success: true, user: MOCK_USERS.admin.user });
  });

  // API Route: Logout
  app.post("/api/auth/logout", (_req, res) => {
    return res.json({
      success: true,
      message: "Đã đăng xuất thành công!",
    });
  });

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Vite development mode integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
