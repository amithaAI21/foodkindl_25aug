import { getStore } from "@netlify/blobs";

/* ============================================================
   STORE
============================================================ */

const PUBLIC_STORE = "foodkindl-media";

const ALLOWED_FOLDERS = [
  "images/",
  "videos/",
  "documents/",
  "files/",
];

const CONTENT_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  pdf: "application/pdf",
};


/* ============================================================
   JSON RESPONSE
============================================================ */

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}


/* ============================================================
   MEDIA HANDLER
============================================================ */

export default async function handler(request) {

  /* ==========================================================
     VALIDATE METHOD
  ========================================================== */

  if (
    request.method !== "GET" &&
    request.method !== "HEAD"
  ) {
    return jsonResponse(
      {
        success: false,
        error: "Method not allowed.",
      },
      405
    );
  }

  try {

    /* ========================================================
       REQUEST URL
    ======================================================== */

    const requestUrl = new URL(request.url);

    const rawKey = requestUrl.searchParams.get("key");

    if (!rawKey) {
      return jsonResponse(
        {
          success: false,
          error: "Missing media key.",
        },
        400
      );
    }

    const key = String(rawKey).trim();

    if (
      !key ||
      key.includes("..") ||
      key.includes("\\") ||
      key.includes("\0")
    ) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid media key.",
        },
        400
      );
    }


    /* ========================================================
       SECURITY
       NEVER SERVE GOVERNMENT IDS
    ======================================================== */

    const normalizedKey = key.toLowerCase();

    if (
      normalizedKey
        .split("/")
        .includes("government-ids")
    ) {
      console.warn(
        "PRIVATE MEDIA ACCESS BLOCKED:",
        key
      );

      return jsonResponse(
        {
          success: false,
          error: "Access denied.",
        },
        403
      );
    }


    /* ========================================================
       VALIDATE PUBLIC MEDIA FOLDER
    ======================================================== */

    const validPublicKey = ALLOWED_FOLDERS.some(
      (folder) => key.startsWith(folder)
    );

    if (!validPublicKey) {
      return jsonResponse(
        {
          success: false,
          error: "Invalid public media key.",
        },
        400
      );
    }

    console.log(
      "FOODKINDL MEDIA REQUEST:",
      {
        key,
        method: request.method,
      }
    );


    /* ========================================================
       CONNECT TO NETLIFY BLOBS
    ======================================================== */

    const store = getStore({
      name: PUBLIC_STORE,
      consistency: "strong",
    });


    /* ========================================================
       LOAD BLOB
    ======================================================== */

    const result = await store.getWithMetadata(
      key,
      {
        type: "blob",
      }
    );


    /* ========================================================
       MEDIA NOT FOUND
    ======================================================== */

    if (!result || !result.data) {

      console.warn(
        "FOODKINDL MEDIA NOT FOUND:",
        key
      );

      return jsonResponse(
        {
          success: false,
          error: "Media not found.",
        },
        404
      );
    }

    const mediaBlob = result.data;
    const totalSize = mediaBlob.size;

    if (!totalSize) {
      return jsonResponse(
        {
          success: false,
          error: "Media file is empty.",
        },
        404
      );
    }


    /* ========================================================
       DETERMINE CONTENT TYPE
    ======================================================== */

    const extension = key
      .split(".")
      .pop()
      ?.toLowerCase();

    const extensionType =
      CONTENT_TYPES[extension];

    const storedContentType =
      result.metadata?.contentType ||
      result.metadata?.content_type ||
      mediaBlob.type ||
      "";

    // Only serve known safe media types inline.
    const supportedTypes = Object.values(
      CONTENT_TYPES
    );

    const contentType = supportedTypes.includes(
      storedContentType
    )
      ? storedContentType
      : extensionType ||
        "application/octet-stream";


    /* ========================================================
       RESPONSE HEADERS
    ======================================================== */

    const headers = new Headers({
      "Content-Type": contentType,

      "Content-Length": String(totalSize),

      "Cache-Control":
        "public, max-age=3600",

      "X-Content-Type-Options":
        "nosniff",

      "Accept-Ranges":
        "bytes",

      "Content-Disposition":
        contentType === "application/octet-stream"
          ? "attachment"
          : "inline",
    });


    /* ========================================================
       HEAD REQUEST
    ======================================================== */

    if (request.method === "HEAD") {

      return new Response(null, {
        status: 200,
        headers,
      });
    }


    /* ========================================================
       VIDEO RANGE REQUESTS
    ======================================================== */

    const range = request.headers.get("range");

    if (range) {

      const match = /^bytes=(\d*)-(\d*)$/.exec(
        range
      );

      const invalidRange = () =>
        new Response(null, {
          status: 416,
          headers: {
            "Content-Range":
              `bytes */${totalSize}`,

            "Accept-Ranges":
              "bytes",
          },
        });

      if (
        !match ||
        (!match[1] && !match[2])
      ) {
        return invalidRange();
      }

      let start;
      let end;


      /* ======================================================
         SUFFIX BYTE RANGE
      ====================================================== */

      if (!match[1]) {

        const suffixLength = Number(match[2]);

        if (
          !Number.isSafeInteger(suffixLength) ||
          suffixLength <= 0
        ) {
          return invalidRange();
        }

        start = Math.max(
          totalSize - suffixLength,
          0
        );

        end = totalSize - 1;

      } else {

        start = Number(match[1]);

        end = match[2]
          ? Number(match[2])
          : totalSize - 1;

        end = Math.min(
          end,
          totalSize - 1
        );
      }


      /* ======================================================
         VALIDATE RANGE
      ====================================================== */

      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        start >= totalSize ||
        end < start
      ) {
        return invalidRange();
      }


      /* ======================================================
         EXTRACT REQUESTED VIDEO PORTION
      ====================================================== */

      const partialBlob = mediaBlob.slice(
        start,
        end + 1,
        contentType
      );

      headers.set(
        "Content-Range",
        `bytes ${start}-${end}/${totalSize}`
      );

      headers.set(
        "Content-Length",
        String(partialBlob.size)
      );

      console.log(
        "FOODKINDL PARTIAL MEDIA RESPONSE:",
        {
          key,
          start,
          end,
          totalSize,
        }
      );


      /* ======================================================
         RETURN PARTIAL CONTENT
      ====================================================== */

      return new Response(partialBlob, {
        status: 206,
        headers,
      });
    }


    /* ========================================================
       RETURN COMPLETE MEDIA
    ======================================================== */

    console.log(
      "FOODKINDL MEDIA SUCCESS:",
      {
        key,
        contentType,
        size: totalSize,
      }
    );

    return new Response(mediaBlob, {
      status: 200,
      headers,
    });


  } catch (error) {

    console.error(
      "NETLIFY BLOB READ ERROR:",
      {
        name: error?.name,
        message: error?.message,
        stack: error?.stack,
      }
    );

    return jsonResponse(
      {
        success: false,
        error: "Unable to load media.",
      },
      500
    );
  }
}



// import {
//   getStore,
// } from "@netlify/blobs";


// /* ============================================================
//    STORE
// ============================================================ */

// const PUBLIC_STORE =
//   "foodkindl-media";


// /* ============================================================
//    JSON RESPONSE
// ============================================================ */

// function jsonResponse(
//   body,
//   status = 200
// ) {

//   return new Response(
//     JSON.stringify(body),
//     {
//       status,

//       headers: {
//         "Content-Type":
//           "application/json",

//         "Cache-Control":
//           "no-store",
//       },
//     }
//   );
// }


// /* ============================================================
//    MEDIA HANDLER
// ============================================================ */

// export default async function handler(
//   request
// ) {

//   /* ==========================================================
//      METHOD
//   ========================================================== */

//   if (
//     request.method !== "GET"
//   ) {

//     return jsonResponse(
//       {
//         success: false,

//         error:
//           "Method not allowed.",
//       },
//       405
//     );
//   }


//   try {

//     /* ========================================================
//        REQUEST URL
//     ======================================================== */

//     const requestUrl =
//       new URL(
//         request.url
//       );


//     const rawKey =
//       requestUrl
//         .searchParams
//         .get("key");


//     /* ========================================================
//        VALIDATE KEY
//     ======================================================== */

//     if (!rawKey) {

//       return jsonResponse(
//         {
//           success: false,

//           error:
//             "Missing media key.",
//         },
//         400
//       );
//     }


//     const key =
//       String(
//         rawKey
//       ).trim();


//     if (!key) {

//       return jsonResponse(
//         {
//           success: false,

//           error:
//             "Invalid media key.",
//         },
//         400
//       );
//     }


//     console.log(
//       "FOODKINDL MEDIA REQUEST:",
//       {
//         key,
//       }
//     );


//     /* ========================================================
//        SECURITY
//        NEVER SERVE GOVERNMENT IDs HERE
//     ======================================================== */

//     if (
//       key.startsWith(
//         "government-ids/"
//       )
//     ) {

//       console.warn(
//         "PUBLIC MEDIA ACCESS BLOCKED:",
//         key
//       );


//       return jsonResponse(
//         {
//           success: false,

//           error:
//             "Access denied.",
//         },
//         403
//       );
//     }


//     /*
//      * Public upload keys should normally
//      * begin with one of these folders.
//      */

//     const allowedFolders = [
//       "images/",
//       "videos/",
//       "documents/",
//       "files/",
//     ];


//     const validPublicKey =
//       allowedFolders.some(
//         folder =>
//           key.startsWith(
//             folder
//           )
//       );


//     if (!validPublicKey) {

//       console.warn(
//         "INVALID PUBLIC MEDIA KEY:",
//         key
//       );


//       return jsonResponse(
//         {
//           success: false,

//           error:
//             "Invalid media key.",
//         },
//         400
//       );
//     }


//     /* ========================================================
//        STORE
//     ======================================================== */

//     const store =
//       getStore(
//         PUBLIC_STORE
//       );


//     /* ========================================================
//        LOAD BLOB
//     ======================================================== */

//     const result =
//       await store.getWithMetadata(
//         key,
//         {
//           type:
//             "blob",
//         }
//       );


//     /* ========================================================
//        NOT FOUND
//     ======================================================== */

//     if (
//       !result ||
//       !result.data
//     ) {

//       console.warn(
//         "FOODKINDL MEDIA NOT FOUND:",
//         key
//       );


//       return jsonResponse(
//         {
//           success: false,

//           error:
//             "Media not found.",
//         },
//         404
//       );
//     }


//     /* ========================================================
//        CONTENT TYPE
//     ======================================================== */

//     let contentType =
//       result.metadata
//         ?.contentType
//       ||
//       result.metadata
//         ?.content_type
//       ||
//       result.data
//         ?.type
//       ||
//       "";


//     /*
//      * Fallback based on extension
//      * when Blob metadata is unavailable.
//      */

//     if (!contentType) {

//       const extension =
//         key
//           .split(".")
//           .pop()
//           ?.toLowerCase();


//       const contentTypes = {

//         jpg:
//           "image/jpeg",

//         jpeg:
//           "image/jpeg",

//         png:
//           "image/png",

//         webp:
//           "image/webp",

//         gif:
//           "image/gif",

//         mp4:
//           "video/mp4",

//         webm:
//           "video/webm",

//         mov:
//           "video/quicktime",

//         pdf:
//           "application/pdf",

//       };


//       contentType =
//         contentTypes[
//           extension
//         ]
//         ||
//         "application/octet-stream";
//     }


//     /* ========================================================
//        DEBUG
//     ======================================================== */

//     console.log(
//       "FOODKINDL MEDIA SUCCESS:",
//       {
//         key,

//         contentType,

//         metadata:
//           result.metadata || null,

//         size:
//           result.data?.size,
//       }
//     );


//     /* ========================================================
//        MEDIA RESPONSE
//     ======================================================== */

//     const headers =
//       new Headers();


//     headers.set(
//       "Content-Type",
//       contentType
//     );


//     headers.set(
//       "Cache-Control",
//       "public, max-age=86400, stale-while-revalidate=604800"
//     );


//     headers.set(
//       "X-Content-Type-Options",
//       "nosniff"
//     );


//     headers.set(
//       "Accept-Ranges",
//       "bytes"
//     );


//     /*
//      * Allow media to render inside
//      * <img> and <video> elements.
//      */

//     headers.set(
//       "Content-Disposition",
//       "inline"
//     );


//     return new Response(
//       result.data,
//       {
//         status:
//           200,

//         headers,
//       }
//     );


//   } catch (error) {

//     console.error(
//       "NETLIFY BLOB READ ERROR:",
//       {
//         name:
//           error?.name,

//         message:
//           error?.message,

//         stack:
//           error?.stack,
//       }
//     );


//     return jsonResponse(
//       {
//         success: false,

//         error:
//           error?.message ||
//           "Unable to load media.",
//       },
//       500
//     );
//   }
// }