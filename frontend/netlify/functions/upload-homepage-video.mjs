
import { getStore } from "@netlify/blobs";

const STORE_NAME = "foodkindl-homepage-media";

const MAX_FILE_SIZE = 4 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return jsonResponse(
      {
        success: false,
        error: "Method not allowed. Use POST.",
      },
      405
    );
  }

  try {
    // ==========================================
    // SECRET VALIDATION
    // ==========================================

    const expectedSecret = (
      globalThis.Netlify?.env?.get(
        "NETLIFY_VIDEO_UPLOAD_SECRET"
      ) ||
      process.env.NETLIFY_VIDEO_UPLOAD_SECRET ||
      globalThis.Netlify?.env?.get(
        "FOODKINDL_VIDEO_UPLOAD_SECRET"
      ) ||
      process.env.FOODKINDL_VIDEO_UPLOAD_SECRET ||
      ""
    ).trim();

    const receivedSecret = (
      request.headers.get(
        "X-FoodKindl-Upload-Secret"
      ) || ""
    ).trim();

    if (!expectedSecret) {
      console.error(
        "Homepage video upload secret missing."
      );

      return jsonResponse(
        {
          success: false,
          error: "Upload service is not configured.",
        },
        500
      );
    }

    if (
      !receivedSecret ||
      receivedSecret !== expectedSecret
    ) {
      return jsonResponse(
        {
          success: false,
          error: "Unauthorized.",
        },
        401
      );
    }

    console.log(
      "Homepage video upload authorized."
    );

    // ==========================================
    // CONTENT TYPE
    // ==========================================

    const contentType = (
      request.headers.get("content-type") || ""
    )
      .split(";")[0]
      .trim()
      .toLowerCase();

    if (!ALLOWED_TYPES.has(contentType)) {
      return jsonResponse(
        {
          success: false,
          error: "Only MP4, WebM and MOV are allowed.",
        },
        400
      );
    }

    // ==========================================
    // FILE NAME AND SIZE
    // ==========================================

    const originalFileName =
      request.headers.get("x-file-name") ||
      "homepage-video.mp4";

    const contentLength = Number(
      request.headers.get("content-length") || 0
    );

    if (contentLength > MAX_FILE_SIZE) {
      return jsonResponse(
        {
          success: false,
          error: "Maximum video size is 4 MB.",
        },
        413
      );
    }

    console.log("Reading homepage video:", {
      originalFileName,
      contentType,
      contentLength,
    });

    // ==========================================
    // READ BINARY VIDEO
    // ==========================================

    const videoBuffer =
      await request.arrayBuffer();

    if (videoBuffer.byteLength === 0) {
      return jsonResponse(
        {
          success: false,
          error: "Uploaded video is empty.",
        },
        400
      );
    }

    if (videoBuffer.byteLength > MAX_FILE_SIZE) {
      return jsonResponse(
        {
          success: false,
          error: "Maximum video size is 4 MB.",
        },
        413
      );
    }

    // ==========================================
    // FILE EXTENSION
    // ==========================================

    const extensions = {
      "video/mp4": "mp4",
      "video/webm": "webm",
      "video/quicktime": "mov",
    };

    const extension = extensions[contentType];

    const blobKey =
      `homepage/videos/${crypto.randomUUID()}.${extension}`;

    // ==========================================
    // SAVE TO NETLIFY BLOBS
    // ==========================================

    const store = getStore(STORE_NAME);

    console.log("Saving homepage video:", {
      blobKey,
      size: videoBuffer.byteLength,
      contentType,
    });

    await store.set(blobKey, videoBuffer, {
      metadata: {
        contentType,
        originalFileName,
        size: videoBuffer.byteLength,
        uploadedAt: new Date().toISOString(),
      },
    });

    // ==========================================
    // PUBLIC VIDEO URL
    // ==========================================

    const origin = new URL(request.url).origin;

    const videoUrl =
      `${origin}/homepage-video` +
      `?key=${encodeURIComponent(blobKey)}`;

    console.log(
      "Homepage video uploaded successfully:",
      {
        blobKey,
        videoUrl,
      }
    );

    return jsonResponse(
      {
        success: true,
        key: blobKey,
        blob_key: blobKey,
        video_url: videoUrl,
        url: videoUrl,
        file_name: originalFileName,
        content_type: contentType,
        size: videoBuffer.byteLength,
      },
      201
    );

  } catch (error) {
    console.error(
      "Homepage video upload failed:",
      error
    );

    return jsonResponse(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Video upload failed.",
      },
      500
    );
  }
}

export const config = {
  path: "/upload-homepage-video",
};
