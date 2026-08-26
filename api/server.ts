import express from "express";
import path from "path";
import multer from "multer";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- CẤU HÌNH UPLOAD (CHẾ ĐỘ SERVERLESS) ---
// Lưu ý: Vercel không cho phép ghi file vào đĩa cứng lâu dài. 
// req.file.buffer sẽ chứa dữ liệu ảnh để bạn có thể upload lên Cloudinary/S3 nếu cần.
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Chỉ hỗ trợ tải lên các tập tin hình ảnh!") as any);
    }
  },
});

// API Upload ảnh (Chỉ trả về thông báo trong môi trường Serverless)
app.post("/api/upload", upload.single("file"), (req: express.Request, res: express.Response) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Không tìm thấy file hình ảnh!" });
  }
  // Trong môi trường serverless, chúng ta không lưu file local. 
  // Bạn nên tích hợp thêm Cloudinary ở đây.
  return res.json({
    success: true,
    message: "Tải lên thành công (Dữ liệu đang được giữ trong bộ nhớ đệm Serverless)",
    filename: req.file.originalname,
  });
});

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://35.197.151.133:8087/";

// --- HELPER PROXY CORE ---
const forwardToGateway = async (
  req: express.Request,
  res: express.Response,
  targetPath: string
) => {
  try {
    const queryString = req.url.includes("?") ? req.url.substring(req.url.indexOf("?")) : "";
    const targetUrl = `${API_GATEWAY_URL}${targetPath}${queryString}`;
    console.log(targetUrl);

    const headers: Record<string, string> = { "Accept": "application/json" };
    if (req.headers.authorization) headers["Authorization"] = req.headers.authorization;
    if (req.headers["content-type"]) headers["Content-Type"] = req.headers["content-type"] as string;
    if (req.headers["x-user-id"]) headers["X-User-Id"] = req.headers["x-user-id"] as string;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout cho Serverless

    const options: RequestInit = {
      method: req.method,
      headers,
      signal: controller.signal,
    };

    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
      options.body = JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, options);
    clearTimeout(timeoutId);

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return res.status(response.status).json(data);
    } else {
      const text = await response.text();
      return res.status(response.status).send(text);
    }
  } catch (err: any) {
    console.error(`[Gateway Error]: ${err.message}`);
    return res.status(503).json({ message: "Không thể kết nối tới Backend", error: err.message });
  }
};

// --- ROUTES MAPPING ---

// 1. Auth & Identity
const handleAuth = (req: any, res: any) => {
  let targetPath = req.path;
  if (targetPath.startsWith("/api/identity") || targetPath.startsWith("/api/auth")) {
    targetPath = targetPath.replace("/api/identity", "/identity/api").replace("/api/auth", "/identity/api/auth");
  }
  forwardToGateway(req, res, targetPath);
};
app.all(["/identity/api/*", "/api/identity/*", "/api/auth/*"], handleAuth);

// 2. Menu, Food, Category, Combo
app.all(["/menu/api/*", "/api/category/*", "/api/food/*", "/api/combo/*"], (req, res) => {
  let targetPath = req.path;
  if (targetPath.startsWith("/api/category") || targetPath.startsWith("/api/food") || targetPath.startsWith("/api/combo")) {
    targetPath = `/menu${targetPath}`;
  }
  forwardToGateway(req, res, targetPath);
});

// 3. Restaurant, Table, Floor, QR Code
app.get(["/restaurant/api/table/qr/:tableId", "/api/table/qr/:tableId"], async (req, res) => {
    // Đặc biệt cho QR Code vì nó trả về Binary/Image
    const tableId = req.params.tableId;
    const targetUrl = `${API_GATEWAY_URL}/restaurant/api/table/qr/${tableId}`;
    try {
        const response = await fetch(targetUrl, { headers: req.headers.authorization ? { "Authorization": req.headers.authorization } : {} });
        const arrayBuffer = await response.arrayBuffer();
        res.setHeader("Content-Type", "image/png");
        return res.send(Buffer.from(arrayBuffer));
    } catch (e) {
        return res.status(500).json({ message: "Lỗi tải QR" });
    }
});

app.all(["/restaurant/api/*", "/api/floor/*", "/api/table/*", "/api/restaurant/*"], (req, res) => {
  let targetPath = req.path;
  if (targetPath.startsWith("/api/floor") || targetPath.startsWith("/api/table") || targetPath.startsWith("/api/restaurant")) {
    targetPath = `/restaurant${targetPath}`;
  }
  forwardToGateway(req, res, targetPath);
});

// 4. Order, Kitchen, Customer, Reservation, Payment
app.all(["/order/api/*", "/api/order/*"], (req, res) => {
    forwardToGateway(req, res, req.path.startsWith("/api/order") ? req.path.replace("/api/", "/order/api/") : req.path);
});

app.all(["/kitchen/api/*", "/api/food-order/*"], (req, res) => {
    forwardToGateway(req, res, req.path.startsWith("/api/food-order") ? req.path.replace("/api/", "/kitchen/api/") : req.path);
});

app.all(["/customer/api/*", "/api/customer/*"], (req, res) => {
    forwardToGateway(req, res, req.path.startsWith("/api/customer") ? req.path.replace("/api/", "/customer/api/") : req.path);
});

app.all(["/reservation/api/*", "/api/reservation/*"], (req, res) => {
    forwardToGateway(req, res, req.path.startsWith("/api/reservation") ? req.path.replace("/api/", "/reservation/api/") : req.path);
});

app.all(["/payment/api/*", "/api/invoice/*", "/api/transaction/*"], (req, res) => {
    let targetPath = req.path;
    if (targetPath.startsWith("/api/invoice") || targetPath.startsWith("/api/transaction")) {
        targetPath = `/payment${targetPath.replace("/api/", "/api/")}`; // logic tùy chỉnh của bạn
    }
    forwardToGateway(req, res, targetPath);
});

// Health check
app.get("/api/health", (_req, res) => res.json({ status: "ok", runtime: "Vercel Serverless" }));

// EXPORT ĐỂ VERCEL CHẠY
export default app;