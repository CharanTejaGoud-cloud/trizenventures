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

// Verification documents are uploaded as private assets. The upload response
// contains a signed URL, but we deliberately store only the public ID and
// metadata. A fresh, short-lived signed URL is generated when an authorised
// provider or admin views the document.
export const uploadDocumentBuffer = (buffer, { folder }) =>
  new Promise((resolve, reject) => {
    configureCloudinary();

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
        type: "private",
        allowed_formats: ["jpg", "jpeg", "png", "webp", "pdf"],
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary document upload error:", {
            name: error.name,
            message: error.message,
            httpCode: error.http_code,
          });
          reject(
            new ApiError(502, "Document upload failed. Please try again.")
          );
          return;
        }
        resolve(result);
      }
    );

    stream.end(buffer);
  });

const DOCUMENT_URL_TTL_SECONDS = 15 * 60;

export const getSignedDocumentUrl = ({
  publicId,
  resourceType = "image",
  format,
}) => {
  configureCloudinary();

  const expiresAt =
    Math.floor(Date.now() / 1000) + DOCUMENT_URL_TTL_SECONDS;

  // In this Cloudinary account, direct private PDF delivery is disabled and
  // returns 401. The signed download endpoint works for PDFs. Images can use
  // the normal private delivery URL so they open inline.
  if (format === "pdf") {
    return cloudinary.utils.private_download_url(publicId, "pdf", {
      resource_type: resourceType || "image",
      type: "private",
      expires_at: expiresAt,
    });
  }

  return cloudinary.url(publicId, {
    resource_type: resourceType || "image",
    type: "private",
    sign_url: true,
    secure: true,
    ...(format ? { format } : {}),
    expires_at: expiresAt,
  });
};

export const deleteDocument = async (publicId, resourceType = "image") => {
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType || "image",
    type: "private",
    invalidate: true,
  });
};
