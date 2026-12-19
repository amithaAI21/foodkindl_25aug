import { getStore } from "@netlify/blobs";

/* ============================================================
   HOMEPAGE VIDEO STORE
============================================================ */

const STORE_NAME = "foodkindl-homepage-media";


/* ============================================================
   HOMEPAGE VIDEO HANDLER
============================================================ */

export default async function handler(request) {

  if (
    request.method !== "GET" &&
    request.method !== "HEAD"
  ) {
    return new Response("Method not allowed.", {
      status: 405,
    });
  }

  try {

    /* ========================================================
       VALIDATE VIDEO KEY
    ======================================================== */

    const url = new URL(request.url);

    const key = url.searchParams.get("key");

    if (!key) {
      return new Response("Video key is required.", {
        status: 400,
      });
    }

    if (
      !key.startsWith("homepage/") ||
      key.includes("..") ||
      key.includes("\\")
    ) {
      return new Response("Invalid video key.", {
        status: 403,
      });
    }


    /* ========================================================
       CONNECT TO NETLIFY BLOBS
    ======================================================== */

    const store = getStore({
      name: STORE_NAME,
      consistency: "strong",
    });


    /* ========================================================
       RETRIEVE VIDEO
    ======================================================== */

    const result = await store.getWithMetadata(
      key,
      {
        type: "blob",
      }
    );

    if (!result || !result.data) {
      return new Response("Video not found.", {
        status: 404,
      });
    }

    const videoBlob = result.data;

    const totalSize = videoBlob.size;

    if (!totalSize) {
      return new Response("Video file is empty.", {
        status: 404,
      });
    }


    /* ========================================================
       CONTENT TYPE
    ======================================================== */

    const extension = key
      .split(".")
      .pop()
      ?.toLowerCase();

    const contentTypes = {
      mp4: "video/mp4",
      webm: "video/webm",
      mov: "video/quicktime",
    };

    const storedType =
      result.metadata?.contentType ||
      result.metadata?.content_type ||
      videoBlob.type;

    const contentType =
      Object.values(contentTypes).includes(storedType)
        ? storedType
        : contentTypes[extension] || "video/mp4";


    /* ========================================================
       RESPONSE HEADERS
    ======================================================== */

    const headers = new Headers({

      "Content-Type": contentType,

      "Content-Length": String(totalSize),

      "Accept-Ranges": "bytes",

      "Cache-Control": "public, max-age=3600",

      "Content-Disposition": "inline",

      "X-Content-Type-Options": "nosniff",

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
       HANDLE VIDEO RANGE REQUESTS
    ======================================================== */

    const range = request.headers.get("range");

    if (range) {

      const match =
        /^bytes=(\d*)-(\d*)$/.exec(range);

      const invalidRange = () =>
        new Response(null, {
          status: 416,

          headers: {
            "Content-Range": `bytes */${totalSize}`,
            "Accept-Ranges": "bytes",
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
         SUFFIX RANGE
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
         EXTRACT VIDEO PORTION
      ====================================================== */

      const partialVideo = videoBlob.slice(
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
        String(partialVideo.size)
      );

      return new Response(partialVideo, {
        status: 206,
        headers,
      });
    }


    /* ========================================================
       RETURN COMPLETE VIDEO
    ======================================================== */

    console.log("Homepage video loaded:", {
      key,
      contentType,
      size: totalSize,
    });

    return new Response(videoBlob, {
      status: 200,
      headers,
    });


  } catch (error) {

    console.error(
      "Homepage video retrieval error:",
      error
    );

    return new Response(
      "Unable to load video.",
      {
        status: 500,
      }
    );
  }
}


/* ============================================================
   PUBLIC VIDEO ROUTE
============================================================ */

export const config = {

  path: "/homepage-video",

};