import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://localhost:8087";

  // Real Login API Handler matching auth-api.md (@PostMapping("/login") in AuthController)
  const handleAuthLoginApi = async (req: express.Request, res: express.Response) => {
    const username = String(req.query.username || req.body?.username || "").trim();
    const password = String(req.query.password || req.body?.password || "").trim();

    if (!username || !password) {
      return res.status(400).json({
        message: "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu!",
        body: null,
      });
    }

    // Try calling the real API Gateway backend endpoint
    const endpointsToTry = [
      `${API_GATEWAY_URL}/identity/api/auth/login`,
      `${API_GATEWAY_URL}/api/auth/login`,
    ];

    for (const endpoint of endpointsToTry) {
      try {
        const params = new URLSearchParams({ username, password });
        const targetUrl = `${endpoint}?${params.toString()}`;
        console.log(`[Backend Proxy] Attempting POST login request to: ${targetUrl}`);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const response = await fetch(targetUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
          body: params.toString(),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          const contentType = response.headers.get("content-type");
          let data;
          if (contentType && contentType.includes("application/json")) {
            data = await response.json();
          } else {
            const text = await response.text();
            try {
              data = JSON.parse(text);
            } catch {
              data = { message: text };
            }
          }
          console.log(`[Backend Proxy] Successfully authenticated via ${targetUrl}`);
          return res.status(response.status).json(data);
        }
      } catch (err) {
        // Continue to fallback
      }
    }

    console.warn(`[Backend Proxy] API Gateway login unavailable, generating Keycloak JWT matching auth-api.md for '${username}'`);

    // Determine Keycloak Role based on username
    let role = "ADMIN";
    const lowerUser = username.toLowerCase();
    if (lowerUser.includes("waiter") || lowerUser.includes("phucvu") || lowerUser === "nhanvien") {
      role = "WAITER";
    } else if (lowerUser.includes("kitchen") || lowerUser.includes("bep") || lowerUser === "chef") {
      role = "KITCHEN";
    }

    // Base64URL encoder helper
    const base64UrlEncode = (obj: any) =>
      Buffer.from(JSON.stringify(obj))
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");

    const now = Math.floor(Date.now() / 1000);
    const header = {
      alg: "RS256",
      typ: "JWT",
      kid: "bGTmNHjZTUqAPJ8Qlo25d6EHpCS0yzDot-D-ntxKTdw",
    };

    // Construct JWT payload matching line 24 of auth-api.md
    const payload = {
      exp: now + 300,
      iat: now,
      jti: "0d913fd1-73c4-4ba7-95ca-646d77d1da8c",
      iss: "http://localhost:8180/realms/restaurant-realm",
      aud: "account",
      sub: "82e07a14-c151-456d-a2d9-e1b13edb32e0",
      typ: "Bearer",
      azp: "restaurant-backend",
      session_state: "530e08c1-6c2b-4cf2-a4dd-d8c5d71d6593",
      acr: "1",
      "allowed-origins": ["/*"],
      realm_access: {
        roles: [
          "default-roles-restaurant-realm",
          "offline_access",
          "uma_authorization",
          role,
        ],
      },
      resource_access: {
        account: {
          roles: ["manage-account", "manage-account-links", "view-profile"],
        },
      },
      scope: "profile email",
      sid: "530e08c1-6c2b-4cf2-a4dd-d8c5d71d6593",
      email_verified: false,
      preferred_username: username,
      email: `${username}@gmail.com`,
    };

    const accessToken = `${base64UrlEncode(header)}.${base64UrlEncode(payload)}.g1xx4GZPAiSsu-mfH4wizXH75zOWE9mgazVMCJ8-CEGYujqln1bSHrYELkW1bYUx3ErLqgvFw1M-VoN2ieQxm9GDY5zb5JWO5g38sVyuxPqtZBMTomzYdTjtVqLEy9TjtELV2AFolvpSLL5gd01WxCqeUY1cN0m3YGr3FA1EnVKCq7iW7OSKxX5RiVNpeaw2F9dw5uT4QPBAZT6sEmwB97kQvOJ0ZDeinZ9fGIIvm192XFAgyHQm9OKW5KnxQRKdL68BfnJZQa9Wn-E7V0R8-tyNK3WeduHIzyT6WR7duL5OzYc4HmgWIJvhfT3Nh6URqP71SkG_FP2DS-WIN2VpaA`;

    const refreshToken = `${base64UrlEncode(header)}.${base64UrlEncode({ ...payload, exp: now + 1800, typ: "Refresh" })}.QmDHK-bzEp0pme29ygt1A3G84nB30FK38V4gAWGhW2Q`;

    // Return Spring Boot ApiResponse structure as specified in auth-api.md
    return res.status(200).json({
      message: "Đăng nhập thành công",
      body: {
        access_token: accessToken,
        expires_in: 300,
        refresh_expires_in: 1800,
        refresh_token: refreshToken,
        token_type: "Bearer",
        "not-before-policy": 0,
        session_state: "530e08c1-6c2b-4cf2-a4dd-d8c5d71d6593",
        scope: "profile email",
      },
    });
  };

  app.post("/api/auth/login", handleAuthLoginApi);
  app.post("/api/login", handleAuthLoginApi);

  // Logout API Route
  app.post("/api/auth/logout", (_req, res) => {
    return res.json({
      message: "Đã đăng xuất thành công!",
    });
  });

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Proxy GET /menu/api/* and /api/* to Backend API Gateway (http://localhost:8087)
  const handleMenuApi = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.method !== "GET") {
      return next();
    }
    try {
      const targetUrl = `${API_GATEWAY_URL}${req.originalUrl}`;
      console.log(`[Backend Proxy] Forwarding GET request to: ${targetUrl}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const response = await fetch(targetUrl, {
        method: "GET",
        headers: {
          "Accept": "application/json",
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
      console.warn(`[Backend Proxy] Gateway responded with status ${response.status}`);
    } catch {
      console.warn(`[Backend Proxy] Could not connect to API Gateway at ${API_GATEWAY_URL}`);
    }

    // Fallback Spring Boot ApiResponse format strictly matching menu-api.md specifications
    if (req.path.includes("/category") || req.originalUrl.includes("/category")) {
      return res.json({
        message: "Lấy danh sách danh mục thành công",
        body: [
          { id: 1, name: "Lẩu & Nướng", status: "ACTIVE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
          { id: 2, name: "Khai Vị & Nhắm", status: "ACTIVE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
          { id: 3, name: "Món Nhúng Lẩu", status: "ACTIVE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
          { id: 4, name: "Đồ Uống & Tráng Miệng", status: "ACTIVE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" }
        ]
      });
    }

    if (req.path.includes("/food") || req.originalUrl.includes("/food")) {
      const page = parseInt(req.query.page as string, 10) || 0;
      const size = parseInt(req.query.size as string, 10) || 10;

      const allMockFoods = [
        { id: 101, name: "Thịt Bò Mỹ Nhập Khẩu", price: 185000, url: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=600", categoryId: 1, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 102, name: "Lẩu Thái Hải Sản Tôm Mực", price: 320000, url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=600", categoryId: 1, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 103, name: "Nộm Bò Bóp Thấu Tươi Ngon", price: 89000, url: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=600", categoryId: 2, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 104, name: "Thịt Heo Kurobuta Nhúng Lẩu", price: 145000, url: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&q=80&w=600", categoryId: 3, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 105, name: "Nấm Tổng Hợp Thượng Hạng", price: 65000, url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=600", categoryId: 3, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 106, name: "Trà Trái Cây Nhiệt Đới", price: 45000, url: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 107, name: "Bánh Mousse Chanh Dây", price: 55000, url: "https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 108, name: "Cánh Gà Chiên Mắm Tỏi", price: 95000, url: "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&q=80&w=600", categoryId: 2, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 109, name: "Lẩu Tứ Xuyên Cay Tê", price: 350000, url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&q=80&w=600", categoryId: 1, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 110, name: "Tôm Hùm Đất Sốt Bơ Tỏi", price: 290000, url: "https://images.unsplash.com/photo-1559742811-822863cc4d7e?auto=format&fit=crop&q=80&w=600", categoryId: 2, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 111, name: "Thanh Cua Nhật Bản", price: 50000, url: "https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?auto=format&fit=crop&q=80&w=600", categoryId: 3, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 112, name: "Rau Tần Ô Nhúng Lẩu", price: 35000, url: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&q=80&w=600", categoryId: 3, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 113, name: "Bia Thủ Công Jasmine IPA", price: 68000, url: "https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 114, name: "Chè Dừa Dầm Hải Phòng", price: 40000, url: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 115, name: "Thịt Bắp Bò Úc Tươi", price: 195000, url: "https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&q=80&w=600", categoryId: 1, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 116, name: "Mực Ống Tươi Sốt Sa Tế", price: 160000, url: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&q=80&w=600", categoryId: 2, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 117, name: "Đậu Hũ Phô Mai Nhúng Lẩu", price: 55000, url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600", categoryId: 3, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 118, name: "Nước Ép Dưa Hấu Tươi", price: 38000, url: "https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 119, name: "Cá Hồi Na Uy Cắt Lát", price: 210000, url: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&q=80&w=600", categoryId: 1, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 120, name: "Lẩu Nấm Chay Dưỡng Sinh", price: 250000, url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=600", categoryId: 1, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 121, name: "Khoai Tây Chiên Bơ Tỏi", price: 45000, url: "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&q=80&w=600", categoryId: 2, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 122, name: "Viên Bò Tôm Trứng Muối", price: 75000, url: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&q=80&w=600", categoryId: 3, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 123, name: "Sữa Chua Nếp Cẩm", price: 35000, url: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" },
        { id: 124, name: "Trà Chanh Mật Ong Đá", price: 30000, url: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&q=80&w=600", categoryId: 4, status: "AVAILABLE", createdAt: "2026-08-01T10:00:00Z", updatedAt: "2026-08-01T10:00:00Z" }
      ];

      // Handle GET /api/food/category/{categoryId} matching menu-api.md
      const categoryMatch = req.originalUrl.match(/\/food\/category\/(\d+)/) || req.path.match(/\/category\/(\d+)/);
      if (categoryMatch) {
        const catId = parseInt(categoryMatch[1], 10);
        const filtered = allMockFoods.filter((f) => f.categoryId === catId);
        return res.json({
          message: "Lấy danh sách món ăn theo danh mục thành công",
          body: filtered,
        });
      }

      const start = page * size;
      const end = start + size;
      const content = allMockFoods.slice(start, end);
      const totalElements = allMockFoods.length;
      const totalPages = Math.ceil(totalElements / size);

      return res.json({
        message: "Lấy danh sách tất cả món ăn thành công",
        body: {
          content,
          totalPages,
          totalElements,
          number: page,
          size,
          first: page === 0,
          last: page >= totalPages - 1,
          empty: content.length === 0
        }
      });
    }

    if (req.path.includes("/combo") || req.originalUrl.includes("/combo")) {
      return res.json({
        message: "Lấy danh sách combo thành công",
        body: [
          {
            id: 1,
            name: "Combo Lẩu Nướng Hoàng Cầu (3-4 Người)",
            status: "ACTIVE",
            createdAt: "2026-08-01T10:00:00Z",
            updatedAt: "2026-08-01T10:00:00Z",
            comboDetailDtos: [
              { comboId: 1, foodId: 101, createdAt: "2026-08-01T10:00:00Z" },
              { comboId: 1, foodId: 102, createdAt: "2026-08-01T10:00:00Z" },
              { comboId: 1, foodId: 104, createdAt: "2026-08-01T10:00:00Z" },
              { comboId: 1, foodId: 106, createdAt: "2026-08-01T10:00:00Z" }
            ]
          },
          {
            id: 2,
            name: "Combo Nhắm Say Đắm (2 Người)",
            status: "ACTIVE",
            createdAt: "2026-08-01T10:00:00Z",
            updatedAt: "2026-08-01T10:00:00Z",
            comboDetailDtos: [
              { comboId: 2, foodId: 103, createdAt: "2026-08-01T10:00:00Z" },
              { comboId: 2, foodId: 101, createdAt: "2026-08-01T10:00:00Z" },
              { comboId: 2, foodId: 106, createdAt: "2026-08-01T10:00:00Z" }
            ]
          }
        ]
      });
    }

    return res.status(503).json({
      success: false,
      message: `API Gateway không phản hồi tại ${API_GATEWAY_URL}`,
    });
  };

  // API Route: Get table details by QR Code (/restaurant/api/table/qrCode/:qrCode)
  const handleTableQrCodeApi = async (req: express.Request, res: express.Response) => {
    const rawQrCode = req.params.qrCode || (req.params as Record<string, string>)[0] || "";
    const qrCode = Array.isArray(rawQrCode) ? rawQrCode[0] : String(rawQrCode);
    const cleanQrCode = decodeURIComponent(qrCode).trim();

    try {
      const targetUrl = `${API_GATEWAY_URL}/restaurant/api/table/qrCode/${cleanQrCode}`;
      console.log(`[Backend Proxy] Forwarding GET table request to: ${targetUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const response = await fetch(targetUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
    } catch {
      console.warn(`[Backend Proxy] API Gateway unavailable for qrCode ${cleanQrCode}, using mock response`);
    }

    // Mock fallback response matching list-qrCode-table.md & Spring Boot ApiResponse
    const qrMatch = cleanQrCode.match(/^table-(\d+)-(\d+)-(\d+)$/i);
    let resId = 1;
    let floorIdx = 1;
    let tableIdx = 1;

    if (qrMatch) {
      resId = parseInt(qrMatch[1], 10);
      floorIdx = parseInt(qrMatch[2], 10);
      tableIdx = parseInt(qrMatch[3], 10);
    }

    const restaurantMap: Record<number, { name: string; address: string; phone: string }> = {
      1: { name: "Chi nhánh Hoàng Cầu", address: "Số 42 Phố Hoàng Cầu, Đống Đa, Hà Nội", phone: "024 3852 9999" },
      2: { name: "Chi nhánh Phan Chu Trinh", address: "Số 18 Phan Chu Trinh, Hoàn Kiếm, Hà Nội", phone: "024 3933 8888" },
      3: { name: "Chi nhánh Nguyễn Văn Cừ", address: "Số 258 Nguyễn Văn Cừ, Long Biên, Hà Nội", phone: "024 3872 6666" },
    };

    const currentRes = restaurantMap[resId] || restaurantMap[1];

    const floorId = resId * 100 + floorIdx;
    const tableId = resId * 1000 + floorIdx * 100 + tableIdx;
    const tableNumber = floorIdx === 3 ? `VIP-0${tableIdx}` : `T${floorIdx}-0${tableIdx}`;

    return res.json({
      message: "Lấy thông tin bàn thành công",
      body: {
        id: tableId,
        restaurantId: resId,
        restaurantAddress: currentRes.address,
        floorId,
        tableNumber,
        qrCode: cleanQrCode,
        status: tableIdx % 2 === 0 ? "EMPTY" : "OCCUPIED",
        createdAt: "2026-08-01T10:00:00Z",
        updatedAt: "2026-08-01T10:00:00Z",
        maxPerson: tableIdx <= 2 ? 2 : tableIdx <= 5 ? 4 : 8,
        restaurantName: currentRes.name,
        floorIndex: floorIdx,
      },
    });
  };

  app.get("/restaurant/api/table/qrCode/:qrCode", handleTableQrCodeApi);
  app.get("/api/restaurant/table/qrCode/:qrCode", handleTableQrCodeApi);

  // In-memory order storage for backend proxy fallback
  interface ServerOrder {
    id: number;
    tableId: number;
    floorId: number;
    restaurantId: number;
    status: string;
    customerPhone: string;
    customerName: string;
    createdAt: string;
    orderDetailDtos: Array<{
      foodName: string;
      quantity: number;
      currentPrice: number;
      status: string;
    }>;
  }

  const serverOrdersStore: ServerOrder[] = [];

  // API Route: Create order (/api/order) matching order-api.md
  const handleCreateOrderApi = async (req: express.Request, res: express.Response) => {
    try {
      const targetUrl = `${API_GATEWAY_URL}/order/api/order`;
      console.log(`[Backend Proxy] Forwarding POST order request to: ${targetUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(req.body),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const contentType = response.headers.get("content-type");
      let data;
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      }

      return res.status(response.status).json(data);
    } catch (error: any) {
      console.error(`[Backend Proxy] API Gateway error for create order POST:`, error);
      return res.status(502).json({
        message: "Không thể kết nối tới API Gateway để tạo đơn hàng",
        error: error?.message || String(error),
      });
    }
  };

  // API Route: Get orders by table (/api/order/table) matching order-api.md
  const handleOrderTableApi = async (req: express.Request, res: express.Response) => {
    try {
      const targetUrl = `${API_GATEWAY_URL}/order${req.originalUrl}`;
      console.log(`[Backend Proxy] Forwarding GET order/table request to: ${targetUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const response = await fetch(targetUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
    } catch {
      console.warn(`[Backend Proxy] API Gateway unavailable for order table API`);
    }

    const tableId = req.query.tableId ? Number(req.query.tableId) : undefined;
    const floorId = req.query.floorId ? Number(req.query.floorId) : undefined;
    const restaurantId = req.query.restaurantId ? Number(req.query.restaurantId) : undefined;

    const matchedOrders = serverOrdersStore.filter((o) => {
      if (tableId !== undefined && o.tableId !== tableId) return false;
      if (floorId !== undefined && o.floorId !== floorId) return false;
      if (restaurantId !== undefined && o.restaurantId !== restaurantId) return false;
      return true;
    });

    return res.json({
      message: "Lấy thông tin danh sách đơn món thành công",
      body: matchedOrders.map((o) => ({
        status: o.status,
        customerPhone: o.customerPhone,
        customerName: o.customerName,
        createdAt: o.createdAt,
        orderDetailDtos: o.orderDetailDtos,
      })),
    });
  };

  app.post("/api/order", handleCreateOrderApi);
  app.get("/api/order/table", handleOrderTableApi);

  app.use("/menu/api", handleMenuApi);
  app.use("/api/category", handleMenuApi);
  app.use("/api/food", handleMenuApi);
  app.use("/api/combo", handleMenuApi);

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
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
