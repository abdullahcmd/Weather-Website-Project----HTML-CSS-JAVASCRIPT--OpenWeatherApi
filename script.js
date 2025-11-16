const searchBtn = document.getElementById("searchBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const cityInput = document.getElementById("cityInput");
const currentWeatherDiv = document.getElementById("currentWeather");
const forecastDiv = document.getElementById("forecast");
const historyList = document.getElementById("historyList");
const unitToggleBtn = document.getElementById("unitToggleBtn");

const apiKey = "b52426d8ab9ac7b8a1e0c7d0be185377";
let history = JSON.parse(localStorage.getItem("weatherHistory")) || [];
let currentUnit = "metric";
let lastSearchedCity = "";
let enteredCities = [];

displayHistory();

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    const city = cityInput.value.trim();
    if (city) {
      enteredCities.push(city);
      cityInput.value = "";
    }
  }
});

searchBtn.addEventListener("click", () => {
  forecastDiv.innerHTML = "";
  currentWeatherDiv.innerHTML = "";

  lastSearchedCity = [...enteredCities];

  enteredCities.forEach((city) => getWeather(city));
  enteredCities = [];
  cityInput.value = "";
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("weatherHistory");
  history = [];
  displayHistory();
});

unitToggleBtn.addEventListener("click", () => {
  if (currentUnit === "metric") {
    currentUnit = "imperial";
    unitToggleBtn.textContent = "Switch to °C";
  } else {
    currentUnit = "metric";
    unitToggleBtn.textContent = "Switch to °F";
  }

  if (lastSearchedCity && Array.isArray(lastSearchedCity)) {
    currentWeatherDiv.innerHTML = "";
    forecastDiv.innerHTML = "";
    lastSearchedCity.forEach((city) => getWeather(city));
  } else if (lastSearchedCity) {
    getWeather(lastSearchedCity);
  }
});

function setLoading(isLoading) {
  if (isLoading) {
    currentWeatherDiv.innerHTML = `<p style="color:#555;">Loading current weather...</p>`;
    forecastDiv.innerHTML = `<p style="color:#555;">Loading forecast...</p>`;
    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";
  } else {
    searchBtn.disabled = false;
    searchBtn.textContent = "Search";
  }
}
function getWeather(city) {
  const urlCurrent = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=${currentUnit}`;
  const urlForecast = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=${currentUnit}`;

  setLoading(true);

  fetch(urlCurrent)
    .then((res) => {
      if (!res.ok) throw new Error(`City not found: ${city}`);
      return res.json();
    })
    .then((data) => {
      displayCurrentWeather(data);

      // Save history
      if (!history.includes(city)) {
        history.push(city);
        localStorage.setItem("weatherHistory", JSON.stringify(history));
        displayHistory();
      }

      // Show forecast only for the first city
      if (
        Array.isArray(lastSearchedCity) &&
        lastSearchedCity[0].toLowerCase() === city.toLowerCase()
      ) {
        return fetch(urlForecast);
      }

      // Otherwise skip forecast for this city
      return null;
    })
    .then((res) => (res ? res.json() : null))
    .then((data) => {
      if (data) displayForecast(data);
    })
    .catch((err) => {
      currentWeatherDiv.innerHTML += `<p style="color:red">${err.message}</p>`;
    })
    .finally(() => {
      setLoading(false);
    });
}

function displayCurrentWeather(data) {
  const unitSymbol = currentUnit === "metric" ? "°C" : "°F";
  const windUnit = currentUnit === "metric" ? "m/s" : "mph";
  const html = `
    <div class="city-weather">
      <h3>${data.name}</h3>
      <p>Temperature: ${data.main.temp}${unitSymbol}</p>
      <p>Humidity: ${data.main.humidity}%</p>
      <p>Wind Speed: ${data.wind.speed} ${windUnit}</p>
      <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}.png" alt="weather icon">
    </div>
  `;
  currentWeatherDiv.innerHTML += html;
}

function displayForecast(data) {
  const unitSymbol = currentUnit === "metric" ? "°C" : "°F";
  const dailyData = data.list.filter((item) =>
    item.dt_txt.includes("12:00:00")
  );

  const forecastContainer = document.createElement("div");
  forecastContainer.classList.add("forecast-container");

  const cityTitle = document.createElement("h3");
  cityTitle.textContent = `5-Day Forecast for ${data.city.name}`;
  forecastContainer.appendChild(cityTitle);

  dailyData.forEach((day) => {
    const date = new Date(day.dt_txt).toLocaleDateString();
    const card = document.createElement("div");
    card.classList.add("forecast-card");
    card.innerHTML = `
      <h4>${date}</h4>
      <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}.png" alt="icon">
      <p>${day.main.temp}${unitSymbol}</p>
      <p>Humidity: ${day.main.humidity}%</p>
    `;
    forecastContainer.appendChild(card);
  });

  forecastDiv.appendChild(forecastContainer);
}

function displayHistory() {
  historyList.innerHTML = "";
  history.forEach((city) => {
    const li = document.createElement("li");
    li.textContent = city;
    li.addEventListener("click", () => {
      lastSearchedCity = city;
      getWeather(city);
    });
    historyList.appendChild(li);
  });
}
