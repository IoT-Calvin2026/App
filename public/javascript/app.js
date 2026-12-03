const menuTrigger = document.querySelector(".menu-trigger");
const menuPanel = document.querySelector(".menu-panel");
const menuLabel = document.querySelector(".menu-label");
const menuOptions = document.querySelectorAll(".menu-option");
const weatherTrigger = document.querySelector(".weather");
const weatherPanel = document.querySelector(".weather-panel");
const settingsTrigger = document.querySelector(".settings");
const settingsPanel = document.querySelector(".settings-panel");
const darkModeToggle = document.querySelector(".dark-mode-toggle");
const temperatureUnitToggles = document.querySelectorAll(
  ".temperature-unit-toggle",
);
const contentViews = document.querySelectorAll(".content-view");
const productOptions = document.querySelectorAll(".product-card");
const backToProductsButtons = document.querySelectorAll(".back-to-products");
const backToDashboardButtons = document.querySelectorAll(".back-to-dashboard");
const weatherCondition = document.querySelector("#weather-condition");
const weatherLocation = document.querySelector("#weather-location");
const weatherTemperature = document.querySelector("#weather-temperature");
const weatherHumidity = document.querySelector("#weather-humidity");
const weatherWind = document.querySelector("#weather-wind");
const weatherRain = document.querySelector("#weather-rain");
const dashboardTemperature = document.querySelector("#dashboard-temperature");
const dashboardWeatherNote = document.querySelector("#dashboard-weather-note");
const systemHealthStatus = document.querySelector("#system-health-status");
const systemHealthNote = document.querySelector("#system-health-note");
const dashboardSoilMoisture = document.querySelector("#dashboard-soil-moisture");
const dashboardSoilNote = document.querySelector("#dashboard-soil-note");
const dashboardMotionAlerts = document.querySelector("#dashboard-motion-alerts");
const dashboardMotionNote = document.querySelector("#dashboard-motion-note");
const sensorSoilMoisture = document.querySelector("#sensor-soil-moisture");
const sensorSoilNote = document.querySelector("#sensor-soil-note");
const sensorTemperature = document.querySelector("#sensor-temperature");
const sensorHumidity = document.querySelector("#sensor-humidity");
const sensorLastReading = document.querySelector("#sensor-last-reading");
const sensorReadingNote = document.querySelector("#sensor-reading-note");
const motionCard = document.querySelector(".motion-card");
const activityTimeline = document.querySelector("#activity-timeline");
const weatherForecast = Array.from({ length: 4 }, (_, index) => ({
  day: document.querySelector(`#forecast-day-${index}`),
  temperature: document.querySelector(`#forecast-temperature-${index}`),
  condition: document.querySelector(`#forecast-condition-${index}`),
}));
const dropdowns = [
  { trigger: menuTrigger, panel: menuPanel, wrapper: ".menu-wrap" },
  { trigger: weatherTrigger, panel: weatherPanel, wrapper: ".weather-wrap" },
  { trigger: settingsTrigger, panel: settingsPanel, wrapper: ".settings-wrap" },
];

const getReadingValue = (reading, keys) => {
  if (!reading || typeof reading !== "object") return null;
  const key = keys.find((candidate) => reading[candidate] !== undefined);
  return key ? reading[key] : null;
};

const formatReading = (value, suffix = "") =>
  value === null || value === undefined || value === ""
    ? "--"
    : `${value}${suffix}`;

const getDocuments = (result) => {
  if (result.status !== "fulfilled") return null;
  const value = result.value;
  return Array.isArray(value) ? value : value?.items || value?.documents || [];
};

const getEventTimestamp = (event) => {
  const timestamp = event.timestamp || event.createdAt || event.created_at;
  const milliseconds = timestamp ? Date.parse(timestamp) : 0;
  return Number.isFinite(milliseconds) ? milliseconds : 0;
};

const setText = (element, value) => {
  if (element) element.textContent = value;
};

const setSystemHealthStatus = (color, label) => {
  if (!systemHealthStatus) return;
  systemHealthStatus.classList.remove(
    "status-dot-green",
    "status-dot-yellow",
    "status-dot-red",
  );
  systemHealthStatus.classList.add(`status-dot-${color}`);
  systemHealthStatus.setAttribute("aria-label", `System health: ${label}`);
};

const loadGardenData = async () => {
  const [healthResult, latestResult, soilResult, motionResult, eventsResult] =
    await Promise.allSettled([
      window.gardenGuardApi.health(),
      window.gardenGuardApi.latestReadings(),
      window.gardenGuardApi.soilMoisture(),
      window.gardenGuardApi.motion(),
      window.gardenGuardApi.events(),
    ]);

  if (
    healthResult.status === "fulfilled" &&
    healthResult.value?.status === "ok"
  ) {
    setSystemHealthStatus("green", "healthy");
    setText(systemHealthNote, "Firestore connected");
  } else if (
    healthResult.status === "fulfilled" ||
    healthResult.reason?.status === 503
  ) {
    setSystemHealthStatus("yellow", "degraded");
    setText(systemHealthNote, "Firestore is degraded");
  } else {
    setSystemHealthStatus("red", "offline");
    setText(systemHealthNote, "Backend connection unavailable");
  }

  const latest =
    latestResult.status === "fulfilled" ? latestResult.value || {} : {};
  const soil =
    latest.soil_moisture ||
    latest.soilMoisture ||
    latest.soil_moisture_reading;
  const moisture = getReadingValue(soil, [
    "soil_moisture",
    "soilMoisture",
    "moisture",
    "value",
  ]);
  const soilDocuments =
    soilResult.status === "fulfilled" && Array.isArray(soilResult.value)
      ? soilResult.value
      : null;
  const soilNote =
    moisture !== null
      ? "Latest timestamped Firestore reading"
      : soilDocuments === null
        ? "Firestore readings unavailable"
        : soilDocuments.length
          ? `${soilDocuments.length} records; no timestamps`
          : "No Firestore readings";
  const temperature = getReadingValue(soil, ["temperature", "temperature_f"]);
  const humidity = getReadingValue(soil, ["humidity", "relative_humidity"]);
  const timestamp = getReadingValue(soil, [
    "timestamp",
    "createdAt",
    "created_at",
    "updated_at",
  ]);
  setText(dashboardSoilMoisture, formatReading(moisture, "%"));
  setText(dashboardSoilNote, soilNote);
  setText(sensorSoilMoisture, formatReading(moisture, "%"));
  setText(sensorSoilNote, soilNote);
  setText(sensorTemperature, formatReading(temperature, " F"));
  setText(sensorHumidity, formatReading(humidity, "%"));
  setText(
    sensorLastReading,
    timestamp ? new Date(timestamp).toLocaleString() : "--",
  );
  setText(
    sensorReadingNote,
    timestamp ? "Connection stable" : "No timestamped reading available",
  );

  const motion = getDocuments(motionResult);
  if (motion) {
    setText(dashboardMotionAlerts, motion.length);
    const motionNote = motion.length
      ? `${motion.length} motion events`
      : "No motion events";
    setText(dashboardMotionNote, motionNote);
  } else {
    setText(dashboardMotionNote, "Firestore motion data unavailable");
  }

  const events = getDocuments(eventsResult);
  if (events) {
    const recentEvents = [...events]
      .sort((first, second) => getEventTimestamp(second) - getEventTimestamp(first))
      .slice(0, 5);
    const items = recentEvents.map((event) => {
      const item = document.createElement("li");
      item.className = "timeline-item";
      item.textContent =
        event.description ||
        event.message ||
        event.type ||
        event.nws_conditions ||
        "Garden event";
      const detail = document.createElement("small");
      const eventTimestamp = event.timestamp || event.createdAt || event.created_at;
      const eventDate = eventTimestamp ? new Date(eventTimestamp) : null;
      detail.textContent =
        eventDate && !Number.isNaN(eventDate.getTime())
          ? eventDate.toLocaleString()
          : "From Firestore";
      item.append(detail);
      return item;
    });
    if (!items.length) {
      const item = document.createElement("li");
      item.className = "timeline-item";
      item.textContent = "No recent Firestore events";
      items.push(item);
    }
    activityTimeline.replaceChildren(...items);
  } else {
    const item = document.createElement("li");
    item.className = "timeline-item";
    item.textContent = "Firestore events unavailable";
    activityTimeline.replaceChildren(item);
  }
};

const closeDropdown = ({ trigger, panel }) => {
  trigger.setAttribute("aria-expanded", "false");
  panel.hidden = true;
};

const closeAllDropdowns = () => {
  dropdowns.forEach(closeDropdown);
};

const toggleDropdown = (dropdown) => {
  const isOpen = dropdown.trigger.getAttribute("aria-expanded") === "true";
  closeAllDropdowns();
  dropdown.trigger.setAttribute("aria-expanded", String(!isOpen));
  dropdown.panel.hidden = isOpen;
};

const savedDarkMode = localStorage.getItem("garden-guard-dark-mode") === "true";
darkModeToggle.checked = savedDarkMode;

const updateMenuOptions = (activeView) => {
  menuOptions.forEach((option) => {
    option.hidden = option.dataset.view === activeView;
  });
};

updateMenuOptions("main-view");

const weatherCodeLabels = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  95: "Thunderstorm",
  96: "Hailstorm",
  99: "Hailstorm",
};

const getUserCoordinates = () => {
  const savedCoordinates = localStorage.getItem("garden-guard-location");
  if (savedCoordinates) {
    try {
      const coordinates = JSON.parse(savedCoordinates);
      if (
        Number.isFinite(coordinates.latitude) &&
        Number.isFinite(coordinates.longitude)
      ) {
        return Promise.resolve(coordinates);
      }
    } catch {
      localStorage.removeItem("garden-guard-location");
    }
  }

  if (!navigator.geolocation) {
    return Promise.reject(
      new Error(
        "Location access is unavailable. Open the dashboard on localhost or HTTPS.",
      ),
    );
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const coordinates = {
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        localStorage.setItem(
          "garden-guard-location",
          JSON.stringify(coordinates),
        );
        resolve(coordinates);
      },
      (error) => {
        const message =
          error.code === 1
            ? "Allow location access and open the dashboard on localhost or HTTPS."
            : error.code === 2
              ? "Your current location is unavailable. Check device location services."
              : "Location lookup timed out.";
        reject(new Error(message));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 900000 },
    );
  });
};

const formatForecastDay = (dateString, index, timeZone) => {
  if (index === 0) return "Today";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    timeZone,
  }).format(new Date(`${dateString}T12:00:00`));
};

const loadWeather = async () => {
  weatherCondition.textContent = "Loading";
  weatherLocation.textContent = "Finding your location...";

  try {
    const { latitude, longitude } = await getUserCoordinates();
    const params = new URLSearchParams({
      latitude,
      longitude,
      current:
        "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
      hourly: "precipitation_probability",
      daily: "temperature_2m_max,weather_code,precipitation_probability_max",
      temperature_unit: "fahrenheit",
      wind_speed_unit: "mph",
      timezone: "auto",
      forecast_days: "4",
    });
    const controller = new AbortController();
    const requestTimeout = window.setTimeout(() => controller.abort(), 12000);
    let response;
    try {
      response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`,
        { signal: controller.signal },
      );
    } catch {
      if (controller.signal.aborted) {
        throw new Error("Weather request timed out.");
      }
      throw new Error("Could not reach the weather service. Check your connection.");
    } finally {
      window.clearTimeout(requestTimeout);
    }
    if (!response.ok) throw new Error("Weather service is unavailable.");
    const weather = await response.json();

    const currentCondition =
      weatherCodeLabels[weather.current.weather_code] || "Current conditions";
    weatherCondition.textContent = currentCondition;
    weatherLocation.textContent = `Your location · Updated ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    weatherTemperature.textContent = `${Math.round(weather.current.temperature_2m)} F`;
    weatherHumidity.textContent = `${Math.round(weather.current.relative_humidity_2m)}%`;
    weatherWind.textContent = `${Math.round(weather.current.wind_speed_10m)} mph`;
    weatherRain.textContent = `${weather.hourly.precipitation_probability[0]}%`;
    dashboardTemperature.textContent = `${Math.round(weather.current.temperature_2m)} F`;
    dashboardWeatherNote.textContent = currentCondition;

    weatherForecast.forEach((forecast, index) => {
      forecast.day.textContent = formatForecastDay(
        weather.daily.time[index],
        index,
        weather.timezone,
      );
      forecast.temperature.textContent = `${Math.round(weather.daily.temperature_2m_max[index])} F`;
      forecast.condition.textContent =
        weatherCodeLabels[weather.daily.weather_code[index]] || "Variable";
    });
  } catch (error) {
    weatherCondition.textContent = "Unavailable";
    weatherLocation.textContent = `${error.message} Tap the sun to retry.`;
    dashboardTemperature.textContent = "--";
    dashboardWeatherNote.textContent = "Weather unavailable";
  }
};

loadWeather();
loadGardenData();

menuTrigger.addEventListener("click", () => {
  toggleDropdown(dropdowns[0]);
});

menuOptions.forEach((option) => {
  option.addEventListener("click", () => {
    menuLabel.textContent = option.textContent;
    closeDropdown(dropdowns[0]);
    contentViews.forEach((view) => {
      view.hidden = view.id !== option.dataset.view;
    });
    updateMenuOptions(option.dataset.view);
  });
});

productOptions.forEach((product) => {
  product.addEventListener("click", () => {
    window.location.href = product.dataset.productPage;
  });
});

motionCard?.addEventListener("click", () => {
  menuLabel.textContent = "Motion Detector";
  contentViews.forEach((view) => {
    view.hidden = view.id !== "motion-data-view";
  });
  closeDropdown(dropdowns[0]);
  updateMenuOptions("motion-data-view");
});

backToProductsButtons.forEach((button) => {
  button.addEventListener("click", () => {
    contentViews.forEach((view) => {
      view.hidden = view.id !== "add-products-view";
    });
  });
});

backToDashboardButtons.forEach((button) => {
  button.addEventListener("click", () => {
    menuLabel.textContent = "Home";
    contentViews.forEach((view) => {
      view.hidden = view.id !== "main-view";
    });
    updateMenuOptions("main-view");
  });
});

weatherTrigger.addEventListener("click", (event) => {
  event.stopPropagation();
  if (weatherCondition.textContent === "Unavailable") loadWeather();
  toggleDropdown(dropdowns[1]);
});

settingsTrigger.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleDropdown(dropdowns[2]);
});

darkModeToggle.addEventListener("change", () => {
  document.body.classList.toggle("dark-mode", darkModeToggle.checked);
  localStorage.setItem(
    "garden-guard-dark-mode",
    String(darkModeToggle.checked),
  );
});

temperatureUnitToggles.forEach((toggle) => {
  toggle.addEventListener("change", () => {
    if (!toggle.checked) {
      toggle.checked = true;
      return;
    }

    temperatureUnitToggles.forEach((otherToggle) => {
      if (otherToggle !== toggle) otherToggle.checked = false;
    });
  });
});

document.addEventListener("click", (event) => {
  dropdowns.forEach((dropdown) => {
    if (!event.target.closest(dropdown.wrapper)) closeDropdown(dropdown);
  });
});
