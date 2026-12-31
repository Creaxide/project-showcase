import { normalizeDriveLink } from "./media";
import { store as defaultStore } from "./store";

/**
 * Upload every new media file for a project in one place, right before the
 * database row is written. Existing Storage paths are kept as-is. If any
 * upload or the following database write fails, rollback() removes files that
 * were uploaded during this call so no orphan object is left behind.
 */
export async function uploadProjectMedia(state, userId, store = defaultStore) {
  const uploaded = [];
  const rollback = async () => {
    await Promise.all(uploaded.map(({ kind, path }) => store.removeStorageObject(kind, path)));
  };

  try {
    let thumbnailPath = state.thumbSource === "upload" ? state.thumbPath || null : null;
    if (state.thumbSource === "upload" && state.thumbFile) {
      thumbnailPath = await store.uploadImage(state.thumbFile, userId, "thumbnails");
      uploaded.push({ kind: "image", path: thumbnailPath });
    }

    const screenshotPaths = [];
    const driveScreenshotUrls = [];
    for (const item of state.screenshots) {
      if (item.kind === "upload") {
        screenshotPaths.push(item.ref);
      } else if (item.kind === "new" && item.file) {
        const path = await store.uploadImage(item.file, userId, "screenshots");
        uploaded.push({ kind: "image", path });
        screenshotPaths.push(path);
      } else if (item.kind === "drive" && item.ref) {
        driveScreenshotUrls.push(item.ref);
      }
    }

    let videoPath = state.videoPath || null;
    if (state.videoFile) {
      videoPath = await store.uploadVideo(state.videoFile, userId);
      uploaded.push({ kind: "video", path: videoPath });
    }

    return {
      fields: {
        thumbnail_path: state.thumbSource === "upload" ? thumbnailPath : null,
        drive_thumbnail_url: state.thumbSource === "drive" ? normalizeDriveLink(state.thumbDriveRaw) : null,
        screenshot_paths: screenshotPaths,
        drive_screenshot_urls: driveScreenshotUrls,
        video_path: videoPath,
      },
      rollback,
    };
  } catch (error) {
    await rollback();
    throw error;
  }
}
