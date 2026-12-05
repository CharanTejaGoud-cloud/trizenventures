import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "../utils/apiError.js";

const configureCloudinary = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new ApiError(
      500,
      "Cloudinary is not configured. Set the CLOUDINARY_* variables in server/.env."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
};

// Uploads a Buffer (from Multer memoryStorage) to Cloudinary.
export const uploadImageBuffer = (buffer, { folder }) =>
  new Promise((resolve, reject) => {
    configureCloudinary();

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [
          { width: 800, height: 800, crop: "limit" },
          { quality: "auto", fetch_format: "auto" },
        ],
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary upload error:", {
            name: error.name,
            message: error.message,
            httpCode: error.http_code,
          });
          reject(new ApiError(502, "Image upload failed. Please try again."));
          return;
        }
        resolve(result);
      }
    );

    stream.end(buffer);
  });

export const deleteImage = async (publicId) => {
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};
