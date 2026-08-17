import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://localhost:8087";

  // Real Login API Handler matching auth-api.md and identity-api.md (@PostMapping("/login") in IdentityController / AuthController)
  const handleAuthLoginApi = async (req: express.Request, res: express.Response) => {
    const username = String(req.query.username || req.body?.username || "").trim();
    const password = String(req.query.password || req.body?.password || "").trim();

    if (!username || !password) {
      return res.status(400).json({
        body: null,
        message: "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu!",
      });
    }

    try {
      const params = new URLSearchParams({ username, password });
      const targetUrl = `${API_GATEWAY_URL}/identity/api/identity/login?${params.toString()}`;
      console.log(`[Backend Proxy] Gửi yêu cầu đăng nhập POST tới Backend API Gateway: ${targetUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      // Gửi request POST tới Identity Service qua API Gateway với params truyền qua Query URL (không cần body)
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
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
          data = { message: text, body: null };
        }
      }

      console.log(`[Backend Proxy] Backend phản hồi trạng thái: HTTP ${response.status}`);
      return res.status(response.status).json(data);
    } catch (err: any) {
      console.error(`[Backend Proxy] Không thể kết nối tới API Gateway tại ${API_GATEWAY_URL}:`, err?.message);
      return res.status(503).json({
        message: `Không thể kết nối đến Backend API Gateway tại ${API_GATEWAY_URL}. Vui lòng kiểm tra backend identity service.`,
        body: null,
      });
    }
  };

  app.post("/identity/api/identity/login", handleAuthLoginApi);
  app.post("/api/identity/login", handleAuthLoginApi);
  app.post("/identity/api/auth/login", handleAuthLoginApi);
  app.post("/api/auth/login", handleAuthLoginApi);

  // Real Logout API Handler matching identity-api.md (@PostMapping("/logout") in IdentityController)
  // Calls http://localhost:8087/identity/api/identity/logout?refreshToken={refreshToken}
  const handleIdentityLogoutApi = async (req: express.Request, res: express.Response) => {
    const rawRefreshToken = req.query.refreshToken || req.body?.refreshToken || "";
    const refreshToken = String(rawRefreshToken).trim();

    console.log(`[Backend Proxy] Nhận yêu cầu đăng xuất: ${refreshToken ? refreshToken.substring(0, 15) + "..." : "(không có token)"}`);

    if (refreshToken) {
      try {
        const params = new URLSearchParams({ refreshToken });
        const targetUrl = `${API_GATEWAY_URL}/identity/api/identity/logout?${params.toString()}`;
        console.log(`[Backend Proxy] Gửi yêu cầu đăng xuất POST tới Backend API Gateway: ${targetUrl}`);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const headers: Record<string, string> = {
          Accept: "application/json, text/plain, */*",
        };
        if (req.headers.authorization) {
          headers["Authorization"] = req.headers.authorization;
        }

        const response = await fetch(targetUrl, {
          method: "POST",
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        const contentType = response.headers.get("content-type") || "";
        let data: any;
        if (contentType.includes("application/json")) {
          data = await response.json().catch(() => ({ message: "Logged out successfully", body: null }));
        } else {
          const text = await response.text().catch(() => "Logged out successfully");
          data = { message: text || "Logged out successfully", body: null };
        }

        console.log(`[Backend Proxy] Backend logout phản hồi: HTTP ${response.status}`);
        return res.status(200).json(data);
      } catch (err: any) {
        console.warn(`[Backend Proxy] Không thể kết nối tới Backend Gateway khi logout (${err?.message}). Hoàn tất đăng xuất client an toàn.`);
      }
    }

    return res.status(200).json({
      message: "Logged out successfully",
      body: null,
    });
  };

  app.post("/identity/api/identity/logout", handleIdentityLogoutApi);
  app.post("/api/identity/logout", handleIdentityLogoutApi);
  app.post("/identity/api/auth/logout", handleIdentityLogoutApi);
  app.post("/api/auth/logout", handleIdentityLogoutApi);

  // Direct proxy helper to backend API Gateway without fake responses
  const forwardRestaurantToGateway = async (
    req: express.Request,
    res: express.Response,
    targetPath: string
  ) => {
    try {
      const queryString = req.url && req.url.includes("?")
        ? req.url.substring(req.url.indexOf("?"))
        : (req.originalUrl && req.originalUrl.includes("?") ? req.originalUrl.substring(req.originalUrl.indexOf("?")) : "");
      const targetUrl = `${API_GATEWAY_URL}${targetPath}${queryString}`;
      console.log(`[API Gateway Proxy] ${req.method} -> ${targetUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const headers: Record<string, string> = {
        Accept: "application/json",
      };
      if (req.headers.authorization) {
        headers["Authorization"] = req.headers.authorization;
      }
      if (req.headers["content-type"]) {
        headers["Content-Type"] = req.headers["content-type"] as string;
      }
      if (req.headers["x-user-id"]) {
        headers["X-User-Id"] = req.headers["x-user-id"] as string;
      }

      const options: RequestInit = {
        method: req.method,
        headers,
        signal: controller.signal,
      };

      if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && req.body && (Array.isArray(req.body) ? req.body.length > 0 : Object.keys(req.body).length > 0)) {
        options.body = JSON.stringify(req.body);
      }

      const response = await fetch(targetUrl, options);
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
          data = { message: text, body: null };
        }
      }

      return res.status(response.status).json(data);
    } catch (err: any) {
      console.error(`[API Gateway Error] Could not reach backend at ${API_GATEWAY_URL}${targetPath}:`, err?.message);
      return res.status(503).json({
        message: `Không thể kết nối đến Backend API Gateway tại ${API_GATEWAY_URL}. Vui lòng kiểm tra backend service.`,
        body: null,
      });
    }
  };

  // Proxy Identity API calls (/identity/api/* and /api/identity/*) directly to Backend API Gateway
  const forwardIdentityToGateway = async (req: express.Request, res: express.Response) => {
    let targetPath = req.path;
    if (targetPath.startsWith("/api/identity")) {
      targetPath = targetPath.replace("/api/identity", "/identity/api");
    }
    await forwardRestaurantToGateway(req, res, targetPath);
  };

  app.all(
    ["/identity/api", "/identity/api/*all", "/api/identity", "/api/identity/*all"],
    forwardIdentityToGateway
  );

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Proxy /menu/api/* and /api/category/* to Backend API Gateway (http://localhost:8087)
  const forwardMenuToGateway = async (req: express.Request, res: express.Response) => {
    let targetPath = req.originalUrl || req.url;
    if (targetPath.startsWith("/api/category")) {
      targetPath = `/menu${targetPath}`;
    } else if (targetPath.startsWith("/api/food")) {
      targetPath = `/menu${targetPath}`;
    } else if (targetPath.startsWith("/api/combo")) {
      targetPath = `/menu${targetPath}`;
    }
    await forwardRestaurantToGateway(req, res, targetPath.split("?")[0]);
  };

  app.all(["/menu/api", "/menu/api/*all", "/api/category", "/api/category/*all", "/api/food", "/api/food/*all", "/api/combo", "/api/combo/*all"], forwardMenuToGateway);

  // API Route: Get table details by QR Code (/restaurant/api/table/qrCode/:qrCode)
  const handleTableQrCodeApi = async (req: express.Request, res: express.Response) => {
    const rawQrCode = req.params.qrCode || (req.params as Record<string, string>)[0] || "";
    const qrCode = Array.isArray(rawQrCode) ? rawQrCode[0] : String(rawQrCode);
    const cleanQrCode = decodeURIComponent(qrCode).trim();
    await forwardRestaurantToGateway(req, res, `/restaurant/api/table/qrCode/${cleanQrCode}`);
  };

  app.get("/restaurant/api/table/qrCode/:qrCode", handleTableQrCodeApi);
  app.get("/api/restaurant/table/qrCode/:qrCode", handleTableQrCodeApi);

  // API Route: Create order (/api/order) matching order-api.md
  const handleCreateOrderApi = async (req: express.Request, res: express.Response) => {
    await forwardRestaurantToGateway(req, res, "/order/api/order");
  };

  // API Route: Get orders by table (/api/order/table) matching order-api.md
  const handleOrderTableApi = async (req: express.Request, res: express.Response) => {
    await forwardRestaurantToGateway(req, res, "/order/api/order/table");
  };

  app.post("/api/order", handleCreateOrderApi);
  app.get("/api/order/table", handleOrderTableApi);

  // Floor APIs (FloorController behind API Gateway as in floor-api.md)
  // 1. GET /restaurant/api/floor/restaurant?restaurantId={restaurantId} (findByRestaurantId)
  app.get(
    ["/restaurant/api/floor/restaurant", "/api/floor/restaurant", "/restaurant/api/floor", "/api/floor"],
    async (req, res) => {
      let targetPath = req.path;
      if (targetPath.startsWith("/api/floor")) {
        targetPath = `/restaurant${targetPath}`;
      }
      await forwardRestaurantToGateway(req, res, targetPath);
    }
  );

  // 2. POST /restaurant/api/floor (createFloor)
  app.post(["/restaurant/api/floor", "/api/floor"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/floor");
  });

  // 3. DELETE /restaurant/api/floor?id={id} (deleteFloor)
  app.delete(["/restaurant/api/floor", "/api/floor"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/floor");
  });

  // Restaurant APIs (RestaurantController behind API Gateway)
  // 1. PUT /restaurant/api/restaurant/active/{id} & /api/restaurant/active/{id} (activeRestaurant)
  app.put(["/restaurant/api/restaurant/active/:id", "/api/restaurant/active/:id"], async (req, res) => {
    const id = req.params.id;
    await forwardRestaurantToGateway(req, res, `/restaurant/api/restaurant/active/${id}`);
  });

  // 2. GET /restaurant/api/restaurant/{id} & /api/restaurant/{id} (getRestaurantById)
  app.get(["/restaurant/api/restaurant/:id", "/api/restaurant/:id"], async (req, res) => {
    const id = req.params.id;
    await forwardRestaurantToGateway(req, res, `/restaurant/api/restaurant/${id}`);
  });

  // 3. DELETE /restaurant/api/restaurant/{id} & /api/restaurant/{id} (deleteRestaurant)
  app.delete(["/restaurant/api/restaurant/:id", "/api/restaurant/:id"], async (req, res) => {
    const id = req.params.id;
    await forwardRestaurantToGateway(req, res, `/restaurant/api/restaurant/${id}`);
  });

  // 4. POST /restaurant/api/restaurant & /api/restaurant (createRestaurant)
  app.post(["/restaurant/api/restaurant", "/api/restaurant"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/restaurant");
  });

  // 5. PUT /restaurant/api/restaurant/{id} & /api/restaurant/{id} (updateRestaurant)
  app.put(["/restaurant/api/restaurant/:id", "/api/restaurant/:id"], async (req, res) => {
    const id = req.params.id;
    await forwardRestaurantToGateway(req, res, `/restaurant/api/restaurant/${id}`);
  });

  // 6. GET /restaurant/api/restaurant & /api/restaurant (findAllRestaurant)
  app.get(["/restaurant/api/restaurant", "/api/restaurant"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/restaurant");
  });

  // Table APIs (TableController behind API Gateway)
  // 1. GET /restaurant/api/table/qr/:tableId (generateTableQr - returns PNG binary)
  app.get(["/restaurant/api/table/qr/:tableId", "/api/table/qr/:tableId"], async (req, res) => {
    const tableId = req.params.tableId;
    try {
      const targetUrl = `${API_GATEWAY_URL}/restaurant/api/table/qr/${tableId}`;
      console.log(`[API Gateway Proxy] GET QR -> ${targetUrl}`);

      const headers: Record<string, string> = {};
      if (req.headers.authorization) {
        headers["Authorization"] = req.headers.authorization;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(targetUrl, {
        method: "GET",
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const contentType = response.headers.get("content-type") || "image/png";
      res.status(response.status);
      res.setHeader("Content-Type", contentType);

      if (contentType.includes("image/")) {
        const arrayBuffer = await response.arrayBuffer();
        return res.send(Buffer.from(arrayBuffer));
      } else {
        const data = await response.json().catch(async () => ({ message: await response.text() }));
        return res.json(data);
      }
    } catch (err: any) {
      console.error(`[API Gateway Error] Could not reach backend for table QR #${tableId}:`, err?.message);
      return res.status(503).json({
        message: `Không thể tải mã QR từ API Gateway tại ${API_GATEWAY_URL}`,
        error: err?.message,
      });
    }
  });

  // 2. POST /restaurant/api/table/reserve & /api/table/reserve (reserveTable)
  app.post(["/restaurant/api/table/reserve", "/api/table/reserve"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/table/reserve");
  });

  // 3. GET /restaurant/api/table/:id & /api/table/:id (getById)
  app.get(["/restaurant/api/table/:id", "/api/table/:id"], async (req, res) => {
    const id = req.params.id;
    await forwardRestaurantToGateway(req, res, `/restaurant/api/table/${id}`);
  });

  // 4. POST /restaurant/api/table & /api/table (create)
  app.post(["/restaurant/api/table", "/api/table"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/table");
  });

  // 5. GET /restaurant/api/table & /api/table (getAll or findByRestaurantIdAndFloorId)
  app.get(["/restaurant/api/table", "/api/table"], async (req, res) => {
    await forwardRestaurantToGateway(req, res, "/restaurant/api/table");
  });

  // Kitchen APIs (FoodOrderController behind API Gateway as in kitchen-api.md)
  // Maps:
  // - POST /kitchen/api/food-order/detail/cook
  // - POST /kitchen/api/food-order/detail/sold-out
  // - POST /kitchen/api/food-order/detail/cancel
  // - GET /kitchen/api/food-order/restaurant/{restaurantId}
  app.all(
    ["/kitchen/api/food-order", "/kitchen/api/food-order/*all", "/api/food-order", "/api/food-order/*all"],
    async (req, res) => {
      let targetPath = req.path;
      if (targetPath.startsWith("/api/food-order")) {
        targetPath = `/kitchen${targetPath}`;
      }
      await forwardRestaurantToGateway(req, res, targetPath);
    }
  );

  // Customer APIs (CustomerController behind API Gateway)
  // Maps:
  // - POST /customer/api/customer (create)
  // - GET /customer/api/customer/{id} (findById)
  // - GET /customer/api/customer (findAll)
  // - DELETE /customer/api/customer/{id} (delete)
  // - POST /customer/api/customer/block/{id} (block)
  // - POST /customer/api/customer/unblock/{id} (unblock)
  // - PUT /customer/api/customer/{id} (update)
  app.all(
    ["/customer/api/customer", "/customer/api/customer/*all", "/api/customer", "/api/customer/*all"],
    async (req, res) => {
      let targetPath = req.path;
      if (targetPath.startsWith("/api/customer")) {
        targetPath = `/customer${targetPath}`;
      }
      await forwardRestaurantToGateway(req, res, targetPath);
    }
  );

  // Reservation APIs (ReservationController behind API Gateway)
  app.all(
    ["/reservation/api/reservation", "/reservation/api/reservation/*all", "/api/reservation", "/api/reservation/*all"],
    async (req, res) => {
      let targetPath = req.path;
      if (targetPath.startsWith("/api/reservation")) {
        targetPath = `/reservation${targetPath}`;
      }
      await forwardRestaurantToGateway(req, res, targetPath);
    }
  );

  // Payment APIs (InvoiceController behind API Gateway as in payment-api.md)
  app.all(
    ["/payment/api/invoice", "/payment/api/invoice/*all", "/api/invoice", "/api/invoice/*all"],
    async (req, res) => {
      let targetPath = req.path;
      if (targetPath.startsWith("/api/invoice")) {
        targetPath = `/payment${targetPath}`;
      }
      await forwardRestaurantToGateway(req, res, targetPath);
    }
  );

  // Order APIs (OrderController behind API Gateway as in order-api.md)
  app.all(
    ["/order/api/order", "/order/api/order/*all", "/api/order", "/api/order/*all"],
    async (req, res) => {
      let targetPath = req.path;
      if (targetPath.startsWith("/api/order")) {
        targetPath = `/order${targetPath}`;
      }
      await forwardRestaurantToGateway(req, res, targetPath);
    }
  );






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
