// --- Import SDK theo cú pháp ESM ---
import { Client, Databases, Permission, Role } from "node-appwrite";

export default async function (req, res) {
  // --- 1. Khởi tạo SDK ---
  const client = new Client();
  const databases = new Databases(client);

  // Lấy các biến môi trường
  const {
    APPWRITE_DATABASE_ID,
    APPWRITE_USERS_COLLECTION_ID,
    APPWRITE_API_KEY,
    APPWRITE_FUNCTION_PROJECT_ID,
    APPWRITE_FUNCTION_EVENT_DATA,
  } = req.variables;

  // Kiểm tra cấu hình
  if (!APPWRITE_DATABASE_ID || !APPWRITE_USERS_COLLECTION_ID || !APPWRITE_API_KEY) {
    console.error("❌ Các biến môi trường cần thiết chưa được thiết lập.");
    return res.json({ success: false, message: "Lỗi cấu hình function." }, 500);
  }

  // --- 2. Cấu hình Appwrite Client ---
  client
    .setEndpoint("http://appwrite/v1") // endpoint nội bộ của container function
    .setProject(APPWRITE_FUNCTION_PROJECT_ID)
    .setKey(APPWRITE_API_KEY)
    .setSelfSigned(true); // Cho phép SSL tự ký trong môi trường self-hosted

  try {
    // --- 3. Lấy thông tin người dùng từ sự kiện trigger ---
    const user = JSON.parse(APPWRITE_FUNCTION_EVENT_DATA);
    console.log(`🚀 Bắt đầu xử lý user mới: ${user.email} (${user.$id})`);

    // --- 4. Chuẩn bị dữ liệu tạo hồ sơ người dùng ---
    const userProfileData = {
      userId: user.$id,
      email: user.email,
      name: user.name,
      plan: "free",
      role: "Client",
      credits: 1000,
      subscriptionStatus: "trial",
      settings: JSON.stringify({ threadCount: 2 }),
      usage: JSON.stringify({
        imageGeneration: 0,
        videoGeneration: 0,
        lastReset: new Date().toISOString(),
      }),
    };

    // --- 5. Tạo document hồ sơ trong Database ---
    await databases.createDocument(
      APPWRITE_DATABASE_ID,
      APPWRITE_USERS_COLLECTION_ID,
      user.$id, // Sử dụng userId làm documentId
      userProfileData,
      [
        Permission.read(Role.user(user.$id)),
        Permission.update(Role.user(user.$id)),
      ]
    );

    console.log(`✅ Hồ sơ user ${user.$id} đã được tạo thành công.`);
    res.json({ success: true, message: `Đã tạo hồ sơ cho ${user.email}.` });
  } catch (error) {
    console.error("❌ Lỗi khi tạo hồ sơ người dùng:", error);
    res.json({ success: false, message: error.message }, 500);
  }
}
