import { v2 as cloudinary } from "cloudinary";

let isConfigured = false;

function ensureCloudinaryConfig() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;

  if (!cloud_name || !api_key || !api_secret) {
    throw new Error(
      "Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured."
    );
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name,
      api_key,
      api_secret,
      secure: true,
    });
    isConfigured = true;
  }
}

export async function uploadPaperToCloudinary(buffer, { fileName, mimeType }) {
  ensureCloudinaryConfig();

  const safeBaseName = (fileName || "past-paper")
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 60);

  const uniquePublicId = `${safeBaseName}_${Date.now()}`;
  const isPdf = mimeType === "application/pdf";

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "examlens/papers",
        public_id: uniquePublicId,
        resource_type: isPdf ? "raw" : "image",
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(new Error("Failed to upload file to cloud storage."));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
}
