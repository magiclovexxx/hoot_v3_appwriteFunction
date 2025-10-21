// File: src/index.js

import { Client, Databases, Permission, Role } from 'node-appwrite';

/**
 * Hàm chính của Appwrite Function, được export mặc định.
 * @param {object} context - Chứa req, res, log, và error.
 * @param {object} context.req - Đối tượng request.
 * @param {object} context.res - Đối tượng response.
 * @param {Function} context.log - Hàm để ghi log.
 * @param {Function} context.error - Hàm để ghi lỗi.
 */
export default async ({ req, res, log, error }) => {
    // --- 1. Khởi tạo SDK ---
    const client = new Client();
    const databases = new Databases(client);
    
    // Lấy các biến môi trường
    const APPWRITE_DATABASE_ID = process.env.APPWRITE_DATABASE_ID
    const APPWRITE_API_KEY = process.env.APPWRITE_API_KEY
    const APPWRITE_FUNCTION_PROJECT_ID = process.env.APPWRITE_FUNCTION_PROJECT_ID
    const APPWRITE_USERS_COLLECTION_ID = 'users'
    // Kiểm tra các biến môi trường cần thiết
    if (!APPWRITE_DATABASE_ID || !APPWRITE_USERS_COLLECTION_ID || !APPWRITE_API_KEY) {
        error("Các biến môi trường cần thiết chưa được thiết lập.");
        return res.json({ success: false, message: "Lỗi cấu hình function." }, 500);
    }

    // Cấu hình SDK client
    client
        .setEndpoint('https://appwrite.kingoftool.net/v1')
        .setProject(APPWRITE_FUNCTION_PROJECT_ID)
        .setKey(APPWRITE_API_KEY)
        .setSelfSigned(true); // Quan trọng cho môi trường self-hosted

    try {
        // --- 2. Lấy dữ liệu người dùng từ sự kiện trigger ---

        const user = req.body;
        console.log("user:", user);
        log(`Bắt đầu xử lý cho người dùng mới: ${user.email} (${user.$id})`);

        // --- 3. Chuẩn bị dữ liệu để tạo document trong collection 'users' ---
        const userProfileData = {
            userId: user.$id,
            email: user.email,
            name: user.name,
            plan: 'free', // Gói mặc định khi đăng ký
            role: 'Client', // Vai trò mặc định
            credits: 1000, // Số credit tặng khi đăng ký
            subscriptionStatus: 'trial', // Trạng thái mặc định
            settings: JSON.stringify({ threadCount: 2 }),
            usage: JSON.stringify({ imageGeneration: 0, videoGeneration: 0, lastReset: new Date().toISOString() }),
        };

        // --- 4. Tạo document mới ---
        await databases.createDocument(
            APPWRITE_DATABASE_ID,
            APPWRITE_USERS_COLLECTION_ID,
            user.$id, // Sử dụng User ID làm Document ID
            userProfileData,
            [
                Permission.read(Role.user(user.$id)),
                Permission.update(Role.user(user.$id)),
            ]
        );

        log(`Tạo hồ sơ thành công cho người dùng: ${user.$id}`);
        return res.json({ success: true, message: `Hồ sơ cho ${user.email} đã được tạo.` });

    } catch (err) {
        error("Đã xảy ra lỗi khi tạo hồ sơ người dùng:", err);
        return res.json({ success: false, message: err.message }, 500);
    }
};