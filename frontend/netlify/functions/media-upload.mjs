import { getStore } from "@netlify/blobs";

const STORE_NAME = "foodkindl-media";

const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
const MAX_VIDEO_SIZE = 4 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": {
    extension: "jpg",
    kind: "image",
  },
  "image/png": {
    extension: "png",
    kind: "image",
  },
  "image/webp": {
    extension: "webp",
    kind: "image",
  },
  "video/mp4": {
    extension: "mp4",
    kind: "video",
  },
  "video/webm": {
    extension: "webm",
    kind: "video",
  },
  "video/quicktime": {
    extension: "mov",
    kind: "video",
  },
};


// ============================================================
// JSON RESPONSE
// ============================================================

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}


// ============================================================
// MEDIA UPLOAD HANDLER
// ============================================================

export default async function handler(request) {

  if (request.method !== "POST") {
    return jsonResponse(
      {
        success: false,
        error: "Method not allowed",
      },
      405
    );
  }

  try {

    // --------------------------------------------------------
    // VALIDATE UPLOAD SECRET
    // --------------------------------------------------------

  const uploadSecret = (
  Netlify.env.get("NETLIFY_VIDEO_UPLOAD_SECRET") ||
  process.env.NETLIFY_VIDEO_UPLOAD_SECRET ||
  Netlify.env.get("FOODKINDL_VIDEO_UPLOAD_SECRET") ||
  process.env.FOODKINDL_VIDEO_UPLOAD_SECRET ||
  ""
).trim();

const providedSecret = (
  request.headers.get("X-FoodKindl-Upload-Secret") ||
  ""
).trim();

console.log("Upload configuration:", {
  secretConfigured: Boolean(uploadSecret),
  secretReceived: Boolean(providedSecret),
  secretMatches: Boolean(
    uploadSecret && uploadSecret === providedSecret
  ),
});


    // --------------------------------------------------------
    // VALIDATE REQUEST
    // --------------------------------------------------------

    const contentType =
      request.headers.get("content-type") || "";

    if (!contentType.includes("multipart/form-data")) {
      return jsonResponse(
        {
          success: false,
          error: "Expected multipart/form-data.",
        },
        400
      );
    }

    const formData = await request.formData();

    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return jsonResponse(
        {
          success: false,
          error: "No file selected.",
        },
        400
      );
    }

    // --------------------------------------------------------
    // VALIDATE FILE TYPE
    // --------------------------------------------------------

    const mimeType = file.type.toLowerCase();

    const fileConfig = ALLOWED_TYPES[mimeType];

    if (!fileConfig) {
      return jsonResponse(
        {
          success: false,
          error:
            "Only JPG, PNG, WebP, MP4, WebM and MOV files are allowed.",
        },
        400
      );
    }

    const isVideo = fileConfig.kind === "video";

    const maxSize = isVideo
      ? MAX_VIDEO_SIZE
      : MAX_IMAGE_SIZE;

    // --------------------------------------------------------
    // VALIDATE FILE SIZE
    // --------------------------------------------------------

    if (file.size === 0) {
      return jsonResponse(
        {
          success: false,
          error: "The selected file is empty.",
        },
        400
      );
    }

    if (file.size > maxSize) {
      return jsonResponse(
        {
          success: false,
          error: isVideo
            ? "Video must be 4 MB or smaller."
            : "Image must be 4 MB or smaller.",
        },
        413
      );
    }

    // --------------------------------------------------------
    // GENERATE BLOB KEY
    // --------------------------------------------------------

    const folder = isVideo ? "videos" : "images";

    const key =
      `${folder}/${crypto.randomUUID()}.` +
      fileConfig.extension;

    // --------------------------------------------------------
    // CONNECT TO NETLIFY BLOBS
    // --------------------------------------------------------

    const store = getStore({
      name: STORE_NAME,
      consistency: "strong",
    });

    // --------------------------------------------------------
    // SAVE MEDIA
    // --------------------------------------------------------

    const fileBuffer = await file.arrayBuffer();

    await store.set(key, fileBuffer, {
      metadata: {
        contentType: mimeType,
        mediaType: fileConfig.kind,
        originalFilename: file.name,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      },
    });

    // --------------------------------------------------------
    // GENERATE PUBLIC MEDIA URL
    // --------------------------------------------------------

    const publicOrigin = (
  Netlify.env.get("FOODKINDL_MEDIA_BASE_URL") ||
  process.env.FOODKINDL_MEDIA_BASE_URL ||
  new URL(request.url).origin
).trim().replace(/\/+$/, "");

    const url =
      `${publicOrigin}/.netlify/functions/media` +
      `?key=${encodeURIComponent(key)}`;

    console.log("FoodKindl media uploaded:", {
      key,
      url,
      size: file.size,
      mediaType: fileConfig.kind,
    });

    // --------------------------------------------------------
    // SUCCESS RESPONSE
    // --------------------------------------------------------

    return jsonResponse({
      success: true,
      key,
      url,

      video_url: isVideo ? url : "",
      image_url: isVideo ? "" : url,

      filename: file.name,
      contentType: mimeType,
      mediaType: fileConfig.kind,
      size: file.size,
    });

  } catch (error) {

    console.error(
      "FoodKindl media upload error:",
      error
    );

    return jsonResponse(
      {
        success: false,
        error:
          "Media upload failed. Check Netlify logs.",
      },
      500
    );
  }
}

// import { getStore } from "@netlify/blobs";

// const STORE_NAME = "foodkindl-media";

// // Keep files under Netlify's effective upload limit.
// const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
// const MAX_VIDEO_SIZE = 4 * 1024 * 1024;

// const ALLOWED_TYPES = {
//   "image/jpeg": { extension: "jpg", kind: "image" },
//   "image/png": { extension: "png", kind: "image" },
//   "image/webp": { extension: "webp", kind: "image" },

//   "video/mp4": { extension: "mp4", kind: "video" },
//   "video/webm": { extension: "webm", kind: "video" },
//   "video/quicktime": { extension: "mov", kind: "video" },
// };

// function jsonResponse(data, status = 200) {
//   return new Response(JSON.stringify(data), {
//     status,
//     headers: {
//       "Content-Type": "application/json",
//       "Cache-Control": "no-store",
//     },
//   });
// }

// export default async function handler(request) {
//   if (request.method !== "POST") {
//     return jsonResponse(
//       { success: false, error: "Method not allowed" },
//       405
//     );
//   }

//   try {
//     const formData = await request.formData();
//     const file = formData.get("file");

//     if (!file || typeof file === "string") {
//       return jsonResponse(
//         { success: false, error: "No file selected" },
//         400
//       );
//     }

//     const fileConfig = ALLOWED_TYPES[file.type];

//     if (!fileConfig) {
//       return jsonResponse(
//         {
//           success: false,
//           error:
//             "Only JPG, PNG, WebP, MP4, WebM and MOV files are allowed",
//         },
//         400
//       );
//     }

//     const isVideo = fileConfig.kind === "video";

//     const maxSize = isVideo
//       ? MAX_VIDEO_SIZE
//       : MAX_IMAGE_SIZE;

//     if (file.size === 0 || file.size > maxSize) {
//       return jsonResponse(
//         {
//           success: false,
//           error: isVideo
//             ? "Video must be smaller than 4 MB"
//             : "Photo must be smaller than 4 MB",
//         },
//         400
//       );
//     }

//     const folder = isVideo ? "videos" : "images";

//     const key =
//       `${folder}/${crypto.randomUUID()}.` +
//       fileConfig.extension;

//     const store = getStore(STORE_NAME);

//     await store.set(key, file, {
//       metadata: {
//         contentType: file.type,
//         mediaType: fileConfig.kind,
//         uploadedAt: new Date().toISOString(),
//       },
//     });

//     const origin = new URL(request.url).origin;

//     const url =
//       `${origin}/.netlify/functions/media` +
//       `?key=${encodeURIComponent(key)}`;

//     return jsonResponse({
//       success: true,
//       key,
//       url,
//       filename: file.name,
//       contentType: file.type,
//       mediaType: fileConfig.kind,
//       size: file.size,
//     });
//   } catch (error) {
//     console.error("FoodKindl media upload error:", error);

//     return jsonResponse(
//       {
//         success: false,
//         error: "Media upload failed. Check Netlify logs.",
//       },
//       500
//     );
//   }
// }
