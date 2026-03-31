const $ = (id) => document.getElementById(id);

const elements = {
  cityInput: $("cityInput"),
  searchBtn: $("searchBtn"),
  locationBtn: $("locationBtn"),
  themeToggle: $("themeToggle"),
  themeLabel: document.querySelector(".theme-label"),
  suggestions: $("suggestions"),
  statusCard: $("statusCard"),
  currentDate: $("currentDate"),
  locationName: $("locationName"),
  weatherDescription: $("weatherDescription"),
  weatherIcon: $("weatherIcon"),
  currentTemp: $("currentTemp"),
  feelsLike: $("feelsLike"),
  humidity: $("humidity"),
  wind: $("wind"),
  pressure: $("pressure"),
  uv: $("uv"),
  visibility: $("visibility"),
  precip: $("precip"),
  aqStyleBadge: $("aqStyleBadge"),
  sunStateBadge: $("sunStateBadge"),
  hourlyList: $("hourlyList"),
  dailyList: $("dailyList"),
};

const weatherCodeMap = {
  0: { label: "Clear sky", icon: "☀️" },
  1: { label: "Mainly clear", icon: "🌤️" },
  2: { label: "Partly cloudy", icon: "⛅" },
  3: { label: "Overcast", icon: "☁️" },
  45: { label: "Fog", icon: "🌫️" },
  48: { label: "Depositing rime fog", icon: "🌫️" },
  51: { label: "Light drizzle", icon: "🌦️" },
  53: { label: "Moderate drizzle", icon: "🌦️" },
  55: { label: "Dense drizzle", icon: "🌧️" },
  56: { label: "Freezing drizzle", icon: "🌧️" },
  57: { label: "Heavy freezing drizzle", icon: "🌧️" },
  61: { label: "Slight rain", icon: "🌦️" },
  63: { label: "Moderate rain", icon: "🌧️" },
  65: { label: "Heavy rain", icon: "🌧️" },
  66: { label: "Light freezing rain", icon: "🌨️" },
  67: { label: "Heavy freezing rain", icon: "🌨️" },
  71: { label: "Slight snow", icon: "🌨️" },
  73: { label: "Moderate snow", icon: "❄️" },
  75: { label: "Heavy snow", icon: "❄️" },
  77: { label: "Snow grains", icon: "❄️" },
  80: { label: "Rain showers", icon: "🌦️" },
  81: { label: "Moderate showers", icon: "🌧️" },
  82: { label: "Violent showers", icon: "⛈️" },
  85: { label: "Snow showers", icon: "🌨️" },
  86: { label: "Heavy snow showers", icon: "🌨️" },
  95: { label: "Thunderstorm", icon: "⛈️" },
  96: { label: "Thunderstorm with hail", icon: "⛈️" },
  99: { label: "Severe thunderstorm", icon: "⛈️" },
};

function showStatus(message, type = "success") {
  elements.statusCard.textContent = message;
  elements.statusCard.className = `status-card ${type}`;
  elements.statusCard.classList.remove("hidden");
}

function hideStatus() {
  elements.statusCard.classList.add("hidden");
}

function saveTheme(theme) {
  localStorage.setItem("weather_theme", theme);
}

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  elements.themeLabel.textContent = theme === "dark" ? "☀️" : "🌙";
  saveTheme(theme);
}

function initTheme() {
  const saved = localStorage.getItem("weather_theme");
  const preferredDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (preferredDark ? "dark" : "light"));
}

function formatDate(date = new Date()) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function dayName(dateStr) {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(date);
}

function fullDate(dateStr) {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function timeLabel(dateStr) {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).format(date);
}

function getWeatherInfo(code) {
  return weatherCodeMap[code] || { label: "Unknown conditions", icon: "🌈" };
}

function getComfortBadge(temp, humidity) {
  if (temp >= 32) return "Heat advisory";
  if (temp <= 8) return "Cold outlook";
  if (humidity >= 80) return "High humidity";
  return "Comfortable";
}

function getSunState(isDay) {
  return isDay ? "Daytime" : "Night conditions";
}

function setLoadingState(loading) {
  elements.searchBtn.disabled = loading;
  elements.locationBtn.disabled = loading;
  elements.searchBtn.textContent = loading ? "Loading..." : "Search";
}

function clearSuggestions() {
  elements.suggestions.innerHTML = "";
  elements.suggestions.classList.add("hidden");
}

function renderSuggestions(results) {
  if (!results?.length) {
    clearSuggestions();
    return;
  }
  elements.suggestions.innerHTML = results.slice(0, 6).map((city, index) => {
    const label = [city.name, city.admin1, city.country].filter(Boolean).join(", ");
    return `<div class="suggestion-item" role="option" data-index="${index}">${label}</div>`;
  }).join("");

  elements.suggestions.classList.remove("hidden");

  [...elements.suggestions.querySelectorAll(".suggestion-item")].forEach((item) => {
    item.addEventListener("click", () => {
      const city = results[Number(item.dataset.index)];
      clearSuggestions();
      loadWeatherForPlace(city);
    });
  });
}

async function searchCities(query) {
  if (!query.trim()) {
    clearSuggestions();
    return;
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Unable to fetch city matches.");
    const data = await response.json();
    renderSuggestions(data.results || []);
  } catch {
    clearSuggestions();
  }
}

async function getCoordinatesFromCity(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not search that city.");
  const data = await response.json();
  if (!data.results?.length) throw new Error("City not found. Try a more specific name.");
  return data.results[0];
}

async function fetchWeather(latitude, longitude, timezone = "auto") {
  const params = new URLSearchParams({
    latitude,
    longitude,
    timezone,
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "weather_code",
      "is_day",
      "precipitation",
      "surface_pressure",
      "wind_speed_10m",
      "visibility",
    ].join(","),
    hourly: [
      "temperature_2m",
      "weather_code",
      "precipitation_probability",
      "uv_index",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "sunrise",
      "sunset",
      "uv_index_max",
    ].join(","),
    forecast_days: 7,
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load weather data.");
  return response.json();
}

function renderCurrent(placeName, weather) {
  const current = weather.current;
  const info = getWeatherInfo(current.weather_code);
  elements.currentDate.textContent = formatDate();
  elements.locationName.textContent = placeName;
  elements.weatherDescription.textContent = info.label;
  elements.weatherIcon.textContent = info.icon;
  elements.currentTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
  elements.feelsLike.textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;
  elements.humidity.textContent = `${current.relative_humidity_2m}%`;
  elements.wind.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  elements.pressure.textContent = `${Math.round(current.surface_pressure)} hPa`;
  elements.visibility.textContent = `${(current.visibility / 1000).toFixed(1)} km`;
  elements.precip.textContent = `${current.precipitation?.toFixed?.(1) ?? current.precipitation} mm`;
  elements.aqStyleBadge.textContent = getComfortBadge(current.temperature_2m, current.relative_humidity_2m);
  elements.sunStateBadge.textContent = getSunState(current.is_day === 1);

  const todayUv = weather.daily.uv_index_max?.[0];
  elements.uv.textContent = todayUv != null ? Number(todayUv).toFixed(1) : "--";
}

function renderHourly(weather) {
  const now = Date.now();
  const entries = [];

  for (let i = 0; i < weather.hourly.time.length; i++) {
    const ts = new Date(weather.hourly.time[i]).getTime();
    if (ts >= now && entries.length < 8) {
      entries.push({
        time: weather.hourly.time[i],
        temp: weather.hourly.temperature_2m[i],
        code: weather.hourly.weather_code[i],
        pop: weather.hourly.precipitation_probability[i],
      });
    }
  }

  elements.hourlyList.innerHTML = entries.map((entry) => {
    const info = getWeatherInfo(entry.code);
    return `
      <article class="hour-card">
        <span class="muted">${timeLabel(entry.time)}</span>
        <span class="icon">${info.icon}</span>
        <strong>${Math.round(entry.temp)}°C</strong>
        <span class="muted">${entry.pop}% rain</span>
      </article>
    `;
  }).join("");
}

function renderDaily(weather) {
  const days = weather.daily.time.slice(0, 5).map((date, i) => ({
    date,
    min: weather.daily.temperature_2m_min[i],
    max: weather.daily.temperature_2m_max[i],
    code: weather.daily.weather_code[i],
  }));

  elements.dailyList.innerHTML = days.map((day) => {
    const info = getWeatherInfo(day.code);
    return `
      <article class="day-card">
        <div class="day-title">
          <strong>${dayName(day.date)}</strong>
          <span class="muted">${fullDate(day.date)} • ${info.label}</span>
        </div>
        <span class="icon">${info.icon}</span>
        <span class="temp-range">${Math.round(day.max)}° / ${Math.round(day.min)}°</span>
      </article>
    `;
  }).join("");
}

async function loadWeatherForPlace(place) {
  try {
    setLoadingState(true);
    hideStatus();
    clearSuggestions();
    const name = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    const weather = await fetchWeather(place.latitude, place.longitude, place.timezone || "auto");
    renderCurrent(name, weather);
    renderHourly(weather);
    renderDaily(weather);
    elements.cityInput.value = place.name;
    showStatus(`Weather updated for ${name}.`, "success");
  } catch (error) {
    showStatus(error.message || "Failed to load weather.", "error");
  } finally {
    setLoadingState(false);
  }
}

async function handleSearch() {
  const query = elements.cityInput.value.trim();
  if (!query) {
    showStatus("Please enter a city name.", "error");
    return;
  }

  try {
    setLoadingState(true);
    hideStatus();
    const city = await getCoordinatesFromCity(query);
    await loadWeatherForPlace(city);
  } catch (error) {
    showStatus(error.message || "Search failed.", "error");
    setLoadingState(false);
  }
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported in this browser.", "error");
    return;
  }

  hideStatus();
  setLoadingState(true);

  navigator.geolocation.getCurrentPosition(async (position) => {
    try {
      const { latitude, longitude } = position.coords;
      const place = {
        name: "Your Location",
        admin1: "",
        country: "",
        latitude,
        longitude,
        timezone: "auto",
      };
      await loadWeatherForPlace(place);
    } catch (error) {
      showStatus(error.message || "Could not load your location weather.", "error");
      setLoadingState(false);
    }
  }, () => {
    showStatus("Location access was denied. Search by city instead.", "error");
    setLoadingState(false);
  }, { enableHighAccuracy: true, timeout: 10000 });
}

function attachEvents() {
  elements.searchBtn.addEventListener("click", handleSearch);
  elements.locationBtn.addEventListener("click", useCurrentLocation);

  elements.cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") handleSearch();
  });

  let searchDebounce;
  elements.cityInput.addEventListener("input", () => {
    clearTimeout(searchDebounce);
    const value = elements.cityInput.value.trim();
    searchDebounce = setTimeout(() => searchCities(value), 280);
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-input-wrap")) {
      clearSuggestions();
    }
  });

  elements.themeToggle.addEventListener("click", () => {
    const nextTheme = document.body.classList.contains("dark") ? "light" : "dark";
    applyTheme(nextTheme);
  });
}

async function bootstrap() {
  initTheme();
  attachEvents();
  elements.currentDate.textContent = formatDate();
  try {
    const defaultCity = {
      name: "Hyderabad",
      admin1: "Telangana",
      country: "India",
      latitude: 17.384,
      longitude: 78.4564,
      timezone: "Asia/Kolkata",
    };
    await loadWeatherForPlace(defaultCity);
  } catch {
    showStatus("Search for a city to begin.", "error");
  }
}

bootstrap();
