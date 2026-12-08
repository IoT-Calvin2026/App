import { gardenGuardApi } from "../api.js?v=9";

const localTimeElements = document.querySelectorAll("[data-local-time]");
const photoStatus = document.querySelector("#photo-status");
const photoGrid = document.querySelector("#photo-grid");

const updateLocalTime = () => {
  const currentTime = new Date().toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  localTimeElements.forEach((element) => {
    element.textContent = currentTime;
  });
};

updateLocalTime();
setInterval(updateLocalTime, 1000);

const renderMotionPhotos = (motionData) => {
  const photos = motionData
    .map((motion) => ({
      motion,
      url: gardenGuardApi.imageUrl(motion.imagePath || motion.imageURL),
    }))
    .filter(({ url }) => url);

  photoGrid.replaceChildren();
  if (!photos.length) {
    photoStatus.textContent = motionData.length
      ? "Motion records have no usable image paths."
      : "No motion photos found.";
    return;
  }

  const eventLookupFailures = motionData.filter(
    (motion) => motion.eventLookupError,
  ).length;
  photoStatus.textContent = [
    `${photos.length} motion photo${photos.length === 1 ? "" : "s"}`,
    eventLookupFailures
      ? `${eventLookupFailures} event ${eventLookupFailures === 1 ? "reference" : "references"} unavailable`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const cards = photos.map(({ motion, url }) => {
    const card = document.createElement("div");
    card.className = "photo-placeholder";
    const image = document.createElement("img");
    image.alt = motion.label
      ? `Garden motion photo: ${motion.label}`
      : "Garden motion photo";
    image.loading = "lazy";
    image.decoding = "async";
    image.src = url;
    image.addEventListener("error", () => {
      card.textContent = "Photo unavailable; check Storage read access.";
      photoStatus.textContent = "Some motion photos could not be loaded.";
    });
    card.append(image);
    return card;
  });

  photoGrid.replaceChildren(...cards);
};

if (photoStatus && photoGrid) {
  gardenGuardApi
    .motion()
    .then(renderMotionPhotos)
    .catch((error) => {
      console.error("Firebase motion photo read failed:", error);
      photoStatus.textContent =
        error.code === "permission-denied"
          ? "Motion photos are not readable; check Firestore rules."
          : "Could not load motion photos from Firestore.";
    });
}
