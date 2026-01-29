// ==================== CONFIGURATION ====================
const CONFIG = {
  apis: {
    holidays: 'https://date.nager.at/api/v3',
    weather: 'https://api.open-meteo.com/v1/forecast',
    geocoding: 'https://geocoding-api.open-meteo.com/v1/search',
    countries: 'https://restcountries.com/v3.1',
    currency: 'https://api.exchangerate-api.com/v4/latest',
    sunTimes: 'https://api.sunrise-sunset.org/json',
    flags: 'https://flagcdn.com',
    events: 'https://app.ticketmaster.com/discovery/v2',
    eventsApiKey: 'MjOHEHgH8WlIhyXsLjDjmjkypEv9mJAc'
  },
  storage: {
    plans: 'wanderlust_saved_plans',
    settings: 'wanderlust_settings'
  }
};

// ==================== STORAGE MANAGER ====================
class StorageManager {
  static getPlans() {
    const data = localStorage.getItem(CONFIG.storage.plans);
    return data ? JSON.parse(data) : [];
  }

  static savePlan(plan) {
    const plans = this.getPlans();
    const exists = plans.find(p => 
      p.type === plan.type && 
      p.id === plan.id
    );
    
    if (!exists) {
      plans.push({
        ...plan,
        savedAt: new Date().toISOString()
      });
      localStorage.setItem(CONFIG.storage.plans, JSON.stringify(plans));
      return true;
    }
    return false;
  }

  static removePlan(type, id) {
    let plans = this.getPlans();
    plans = plans.filter(p => !(p.type === type && p.id === id));
    localStorage.setItem(CONFIG.storage.plans, JSON.stringify(plans));
  }

  static isPlanSaved(type, id) {
    const plans = this.getPlans();
    return plans.some(p => p.type === type && p.id === id);
  }

  static clearAllPlans() {
    localStorage.setItem(CONFIG.storage.plans, JSON.stringify([]));
  }

  static getSettings() {
    const data = localStorage.getItem(CONFIG.storage.settings);
    return data ? JSON.parse(data) : {
      country: 'EG',
      countryName: 'Egypt',
      city: 'Cairo',
      year: '2026',
      timezone: 'Africa/Cairo'
    };
  }

  static saveSettings(settings) {
    localStorage.setItem(CONFIG.storage.settings, JSON.stringify(settings));
  }
}

// ==================== API MANAGER ====================
class APIManager {
  static async fetchWithErrorHandling(url, options = {}) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Get available countries
  static async getAvailableCountries() {
    const url = `${CONFIG.apis.holidays}/AvailableCountries`;
    return await this.fetchWithErrorHandling(url);
  }

  // Get country info from REST Countries API
  static async getCountryInfo(countryCode) {
    const url = `${CONFIG.apis.countries}/alpha/${countryCode}`;
    return await this.fetchWithErrorHandling(url);
  }

  // Get holidays for a country and year
  static async getHolidays(countryCode, year) {
    const url = `${CONFIG.apis.holidays}/PublicHolidays/${year}/${countryCode}`;
    return await this.fetchWithErrorHandling(url);
  }

  // Get long weekends
  static async getLongWeekends(countryCode, year) {
    const url = `${CONFIG.apis.holidays}/LongWeekend/${year}/${countryCode}`;
    return await this.fetchWithErrorHandling(url);
  }

  // Get events from Ticketmaster API
  static async getEvents(city, countryCode) {
    const url = `${CONFIG.apis.events}/events.json?apikey=${CONFIG.apis.eventsApiKey}&city=${encodeURIComponent(city)}&countryCode=${countryCode}&size=20`;
    return await this.fetchWithErrorHandling(url);
  }

  // Geocode city to get coordinates
  static async geocodeCity(cityName) {
    const url = `${CONFIG.apis.geocoding}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
    const data = await this.fetchWithErrorHandling(url);
    return data.results && data.results.length > 0 ? data.results[0] : null;
  }

  // Get weather forecast
  static async getWeather(latitude, longitude) {
    const url = `${CONFIG.apis.weather}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;
    return await this.fetchWithErrorHandling(url);
  }

  // Get sun times
  static async getSunTimes(latitude, longitude, date = 'today') {
    const url = `${CONFIG.apis.sunTimes}?lat=${latitude}&lng=${longitude}&date=${date}&formatted=0`;
    return await this.fetchWithErrorHandling(url);
  }

  // Get currency exchange rates
  static async getExchangeRates(baseCurrency = 'USD') {
    const url = `${CONFIG.apis.currency}/${baseCurrency}`;
    return await this.fetchWithErrorHandling(url);
  }
}

// ==================== UI MANAGER ====================
class UIManager {
  static showLoading(message = 'Loading...') {
    const overlay = document.getElementById('loading-overlay');
    const text = document.getElementById('loading-text');
    if (overlay && text) {
      text.textContent = message;
      overlay.classList.remove('hidden');
    }
  }

  static hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }
  }

  static showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'fa-check-circle' : 
                 type === 'error' ? 'fa-exclamation-circle' : 
                 'fa-info-circle';
    
    toast.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <span>${message}</span>
      <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
    `;

    container.appendChild(toast);

    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.onclick = () => toast.remove();

    setTimeout(() => toast.remove(), 5000);
  }

  static formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  static formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  static getDayOfWeek(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  }

  static getWeatherIcon(code) {
    const icons = {
      0: 'fa-sun',
      1: 'fa-cloud-sun',
      2: 'fa-cloud',
      3: 'fa-cloud',
      45: 'fa-smog',
      48: 'fa-smog',
      51: 'fa-cloud-rain',
      61: 'fa-cloud-showers-heavy',
      71: 'fa-snowflake',
      95: 'fa-cloud-bolt'
    };
    return icons[code] || 'fa-cloud';
  }

  static getWeatherClass(code) {
    if (code === 0) return 'weather-sunny';
    if (code >= 1 && code <= 3) return 'weather-cloudy';
    if (code >= 51 && code <= 67) return 'weather-rainy';
    if (code >= 71 && code <= 77) return 'weather-snowy';
    if (code >= 95) return 'weather-stormy';
    return 'weather-default';
  }
}

// ==================== VIEW MANAGER ====================
class ViewManager {
  static currentView = 'dashboard';

  static switchView(viewName) {
    // Hide all views
    document.querySelectorAll('.view').forEach(view => {
      view.classList.remove('active');
    });

    // Show selected view
    const targetView = document.getElementById(`${viewName}-view`);
    if (targetView) {
      targetView.classList.add('active');
      this.currentView = viewName;
    }

    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.dataset.view === viewName) {
        item.classList.add('active');
      }
    });

    // Update page title
    this.updatePageTitle(viewName);

    // Close mobile menu if open
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
  }

  static updatePageTitle(viewName) {
    const titles = {
      dashboard: { title: 'Dashboard', subtitle: 'Welcome back! Ready to plan your next adventure?' },
      holidays: { title: 'Public Holidays', subtitle: 'Explore official holidays around the world' },
      events: { title: 'Events', subtitle: 'Discover concerts, sports, and cultural events' },
      weather: { title: 'Weather Forecast', subtitle: 'Check 7-day weather forecasts' },
      'long-weekends': { title: 'Long Weekends', subtitle: 'Find perfect long weekend opportunities' },
      currency: { title: 'Currency Converter', subtitle: 'Convert currencies with live rates' },
      'sun-times': { title: 'Sun Times', subtitle: 'Sunrise and sunset times for photographers' },
      'my-plans': { title: 'My Saved Plans', subtitle: 'Your saved holidays, events, and trips' }
    };

    const info = titles[viewName] || titles.dashboard;
    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    
    if (titleEl) titleEl.textContent = info.title;
    if (subtitleEl) subtitleEl.textContent = info.subtitle;
  }
}

// ==================== DASHBOARD CONTROLLER (UPDATED) ====================
class DashboardController {
  static countriesData = [];
  static countryTimeInterval = null;
  static currentTimezone = 'UTC';
  
  static async init() {
    await this.loadCountries();
    this.setupEventListeners();
    this.loadSavedSettings();
    this.updateDateTime();
    setInterval(() => this.updateDateTime(), 1000);
    this.startCountryTime();
  }

  static async loadCountries() {
    try {
      const countries = await APIManager.getAvailableCountries();
      this.countriesData = countries || [];
      
      // Create custom select
      this.createCustomCountrySelect(this.countriesData);
    } catch (error) {
      console.error('Error loading countries:', error);
      UIManager.showToast('Failed to load countries', 'error');
    }
  }

  static createCustomCountrySelect(countries) {
    const selectContainer = document.getElementById('global-country').parentElement;
    const oldSelect = document.getElementById('global-country');
    
    // Hide original select
    oldSelect.style.display = 'none';
    
    // Create custom select wrapper
    const customSelect = document.createElement('div');
    customSelect.className = 'currency-custom-select';
    customSelect.id = 'custom-country-select';
    
    // Create trigger button
    const trigger = document.createElement('div');
    trigger.className = 'currency-custom-trigger';
    trigger.innerHTML = `
      <img src="" alt="" class="country-flag-small" style="width: 24px; height: 16px; border-radius: 2px; display: none;">
      <span class="currency-code">Select Country</span>
      <span class="currency-name" style="flex: 1;"></span>
      <i class="fa-solid fa-chevron-down arrow" style="margin-left: auto;"></i>
    `;
    
    // Create dropdown
    const dropdown = document.createElement('div');
    dropdown.className = 'currency-custom-dropdown';
    
    // Create search input
    const searchWrapper = document.createElement('div');
    searchWrapper.className = 'currency-custom-search';
    searchWrapper.innerHTML = `
      <i class="fa-solid fa-magnifying-glass"></i>
      <input type="text" placeholder="Search countries..." id="country-search-input">
    `;
    
    // Create options container
    const optionsContainer = document.createElement('div');
    optionsContainer.className = 'currency-custom-options';
    optionsContainer.id = 'country-options-list';
    
    // Populate options
    this.renderCountryOptions(countries, optionsContainer);
    
    dropdown.appendChild(searchWrapper);
    dropdown.appendChild(optionsContainer);
    customSelect.appendChild(trigger);
    customSelect.appendChild(dropdown);
    
    // Insert after original select
    oldSelect.parentNode.insertBefore(customSelect, oldSelect.nextSibling);
    
    // Setup event listeners
    this.setupCustomSelectEvents(trigger, dropdown);
  }

  static renderCountryOptions(countries, container, searchTerm = '') {
    const filtered = searchTerm 
      ? countries.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
      : countries;
    
    container.innerHTML = filtered.map(country => `
      <div class="currency-custom-option" data-code="${country.countryCode}" data-name="${country.name}">
        <img src="https://flagcdn.com/w40/${country.countryCode.toLowerCase()}.png" 
             alt="${country.name}" 
             style="width: 24px; height: 16px; border-radius: 2px; object-fit: cover;">
        <span class="code">${country.countryCode}</span>
        <span class="name">${country.name}</span>
      </div>
    `).join('');
    
    // Add click handlers
    container.querySelectorAll('.currency-custom-option').forEach(option => {
      option.onclick = () => this.selectCountry(option.dataset.code, option.dataset.name);
    });
  }

  static setupCustomSelectEvents(trigger, dropdown) {
    const searchInput = document.getElementById('country-search-input');
    const optionsList = document.getElementById('country-options-list');
    
    // Toggle dropdown
    trigger.onclick = () => {
      const isOpen = dropdown.classList.contains('open');
      
      // Close all other dropdowns
      document.querySelectorAll('.currency-custom-dropdown').forEach(d => {
        d.classList.remove('open');
      });
      document.querySelectorAll('.currency-custom-trigger').forEach(t => {
        t.classList.remove('open');
      });
      
      if (!isOpen) {
        dropdown.classList.add('open');
        trigger.classList.add('open');
        searchInput.focus();
      }
    };
    
    // Search functionality
    searchInput.oninput = (e) => {
      this.renderCountryOptions(this.countriesData, optionsList, e.target.value);
    };
    
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.currency-custom-select')) {
        dropdown.classList.remove('open');
        trigger.classList.remove('open');
      }
    });
  }

  static selectCountry(code, name) {
    console.log('🔵 Selecting country:', code, name);
    
    const trigger = document.querySelector('#custom-country-select .currency-custom-trigger');
    const dropdown = document.querySelector('#custom-country-select .currency-custom-dropdown');
    const oldSelect = document.getElementById('global-country');
    const flagImg = trigger.querySelector('.country-flag-small');
    const codeSpan = trigger.querySelector('.currency-code');
    
    // Update trigger display
    flagImg.src = `https://flagcdn.com/w40/${code.toLowerCase()}.png`;
    flagImg.style.display = 'block';
    codeSpan.textContent = name;
    
    // Update original select
    let option = Array.from(oldSelect.options).find(opt => opt.value === code);
    if (!option) {
      console.log('⚠️ Option not found, creating new option for:', code);
      option = document.createElement('option');
      option.value = code;
      option.textContent = name;
      oldSelect.appendChild(option);
    }
    oldSelect.value = code;
    
    // Store country name for later use
    oldSelect.dataset.countryName = name;
    
    console.log('✅ Select value set to:', oldSelect.value);
    console.log('✅ Dataset countryName:', oldSelect.dataset.countryName);
    
    // Close dropdown
    dropdown.classList.remove('open');
    trigger.classList.remove('open');
    
    // Clear search
    document.getElementById('country-search-input').value = '';
    this.renderCountryOptions(this.countriesData, document.getElementById('country-options-list'));
    
    // Trigger change event
    this.handleCountryChange(code);
  }

  static startCountryTime() {
    // Clear existing interval if any
    if (this.countryTimeInterval) {
      clearInterval(this.countryTimeInterval);
    }

    const updateCountryTime = () => {
      const settings = StorageManager.getSettings();
      const timeElement = document.getElementById('country-local-time');
      
      if (timeElement && settings.timezone) {
        try {
          // Check if timezone is in UTC offset format (e.g., "UTC-12:00", "UTC+05:30")
          const isUTCOffset = settings.timezone.startsWith('UTC');
          
          if (isUTCOffset) {
            // For UTC offset timezones, calculate time manually
            const now = new Date();
            
            // Extract offset from string like "UTC-12:00" or "UTC+05:30"
            const offsetMatch = settings.timezone.match(/UTC([+-]\d{1,2}):?(\d{2})?/);
            
            if (offsetMatch) {
              const hours = parseInt(offsetMatch[1]);
              const minutes = parseInt(offsetMatch[2] || '0');
              const totalOffsetMinutes = hours * 60 + (hours >= 0 ? minutes : -minutes);
              
              // Get UTC time and apply offset
              const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
              const targetTime = new Date(utcTime + (totalOffsetMinutes * 60000));
              
              const timeString = targetTime.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              });
              
              timeElement.textContent = timeString;
            } else {
              // Fallback to UTC
              const timeString = now.toLocaleTimeString('en-US', {
                timeZone: 'UTC',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              });
              timeElement.textContent = timeString;
            }
          } else {
            // Use the IANA timezone directly
            const now = new Date();
            const timeString = now.toLocaleTimeString('en-US', {
              timeZone: settings.timezone,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: true
            });
            
            timeElement.textContent = timeString;
          }
        } catch (error) {
          console.error('Error displaying time:', error);
          // Fallback to local time
          timeElement.textContent = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
          });
        }
      }
    };
    
    // Update immediately
    updateCountryTime();
    
    // Then update every second
    this.countryTimeInterval = setInterval(updateCountryTime, 1000);
  }

  static setupEventListeners() {
    const exploreBtn = document.getElementById('global-search-btn');
    const clearBtn = document.getElementById('clear-selection-btn');
    const startExploringBtn = document.getElementById('start-exploring-btn');
    const countrySelect = document.getElementById('global-country');

    if (exploreBtn) {
      exploreBtn.onclick = () => this.handleExplore();
    }

    if (clearBtn) {
      clearBtn.onclick = () => this.clearSelection();
    }

    if (startExploringBtn) {
      startExploringBtn.onclick = () => ViewManager.switchView('holidays');
    }

    if (countrySelect) {
      countrySelect.onchange = (e) => this.handleCountryChange(e.target.value);
    }
  }

  static async handleCountryChange(countryCode) {
    if (!countryCode) {
      this.resetCitySelect();
      return;
    }

    try {
      // Get country info to get capital and major cities
      const countryData = await APIManager.getCountryInfo(countryCode);
      if (!countryData || countryData.length === 0) return;

      const country = countryData[0];
      await this.loadCitiesForCountry(country);
    } catch (error) {
      console.error('Error loading cities:', error);
      this.resetCitySelect();
    }
  }

  static async loadCitiesForCountry(country) {
    const citySelect = document.getElementById('global-city');
    if (!citySelect) return;

    // Disable while loading
    citySelect.disabled = true;
    citySelect.innerHTML = '<option value="">Loading cities...</option>';

    try {
      // Get capital city
      const capital = country.capital?.[0];
      const countryName = country.name.common;

      // Search for major cities in this country
      const searchQuery = encodeURIComponent(countryName);
      const url = `${CONFIG.apis.geocoding}?name=${searchQuery}&count=10&language=en&format=json`;
      
      const data = await APIManager.fetchWithErrorHandling(url);
      
      let cities = [];
      
      if (data.results && data.results.length > 0) {
        // Filter cities from this country and get unique city names
        const uniqueCities = new Set();
        data.results.forEach(result => {
          if (result.country_code === country.cca2 && result.name) {
            uniqueCities.add(result.name);
          }
        });
        cities = Array.from(uniqueCities);
      }

      // If no cities found from geocoding, use capital
      if (cities.length === 0 && capital) {
        cities = [capital];
      }

      // Add some common major cities based on country
      cities = this.addKnownCities(country.cca2, cities, capital);

      // Remove duplicates and sort
      cities = [...new Set(cities)].sort();

      // Populate select
      citySelect.innerHTML = '<option value="">Select City</option>';
      cities.forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        if (city === capital) {
          option.selected = true;
        }
        citySelect.appendChild(option);
      });

      citySelect.disabled = false;
    } catch (error) {
      console.error('Error loading cities:', error);
      this.resetCitySelect();
    }
  }

  static addKnownCities(countryCode, existingCities, capital) {
    // Add known major cities for popular countries
    const knownCities = {
      'EG': ['Cairo', 'Alexandria', 'Giza', 'Sharm El Sheikh', 'Luxor', 'Aswan', 'Hurghada'],
      'US': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'],
      'GB': ['London', 'Manchester', 'Birmingham', 'Leeds', 'Glasgow', 'Liverpool', 'Edinburgh', 'Bristol'],
      'FR': ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Montpellier'],
      'DE': ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Frankfurt', 'Stuttgart', 'Düsseldorf', 'Dortmund'],
      'IT': ['Rome', 'Milan', 'Naples', 'Turin', 'Palermo', 'Genoa', 'Bologna', 'Florence', 'Venice'],
      'ES': ['Madrid', 'Barcelona', 'Valencia', 'Seville', 'Zaragoza', 'Málaga', 'Murcia', 'Bilbao'],
      'SA': ['Riyadh', 'Jeddah', 'Mecca', 'Medina', 'Dammam', 'Khobar', 'Tabuk'],
      'AE': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah'],
      'JP': ['Tokyo', 'Osaka', 'Kyoto', 'Yokohama', 'Nagoya', 'Sapporo', 'Fukuoka', 'Kobe'],
      'CN': ['Beijing', 'Shanghai', 'Guangzhou', 'Shenzhen', 'Chengdu', 'Hangzhou', 'Wuhan', 'Xi\'an'],
      'IN': ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad'],
      'BR': ['São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza', 'Belo Horizonte'],
      'CA': ['Toronto', 'Montreal', 'Vancouver', 'Calgary', 'Edmonton', 'Ottawa', 'Winnipeg'],
      'AU': ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Gold Coast', 'Canberra'],
      'MX': ['Mexico City', 'Guadalajara', 'Monterrey', 'Puebla', 'Tijuana', 'León', 'Cancún'],
      'TR': ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya', 'Adana', 'Gaziantep'],
      'NL': ['Amsterdam', 'Rotterdam', 'The Hague', 'Utrecht', 'Eindhoven', 'Groningen'],
      'BE': ['Brussels', 'Antwerp', 'Ghent', 'Charleroi', 'Liège', 'Bruges'],
      'CH': ['Zurich', 'Geneva', 'Basel', 'Bern', 'Lausanne', 'Lucerne'],
      'AT': ['Vienna', 'Graz', 'Linz', 'Salzburg', 'Innsbruck'],
      'SE': ['Stockholm', 'Gothenburg', 'Malmö', 'Uppsala', 'Västerås'],
      'NO': ['Oslo', 'Bergen', 'Trondheim', 'Stavanger', 'Drammen'],
      'DK': ['Copenhagen', 'Aarhus', 'Odense', 'Aalborg', 'Esbjerg'],
      'FI': ['Helsinki', 'Espoo', 'Tampere', 'Vantaa', 'Oulu'],
      'PL': ['Warsaw', 'Kraków', 'Łódź', 'Wrocław', 'Poznań', 'Gdańsk'],
      'GR': ['Athens', 'Thessaloniki', 'Patras', 'Heraklion', 'Larissa'],
      'PT': ['Lisbon', 'Porto', 'Braga', 'Coimbra', 'Funchal', 'Faro'],
      'IE': ['Dublin', 'Cork', 'Limerick', 'Galway', 'Waterford'],
      'NZ': ['Auckland', 'Wellington', 'Christchurch', 'Hamilton', 'Tauranga'],
      'ZA': ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Port Elizabeth'],
      'KR': ['Seoul', 'Busan', 'Incheon', 'Daegu', 'Daejeon', 'Gwangju'],
      'TH': ['Bangkok', 'Chiang Mai', 'Phuket', 'Pattaya', 'Krabi', 'Nonthaburi'],
      'MY': ['Kuala Lumpur', 'George Town', 'Ipoh', 'Johor Bahru', 'Malacca'],
      'SG': ['Singapore'],
      'ID': ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Semarang', 'Bali'],
      'PH': ['Manila', 'Quezon City', 'Davao', 'Cebu', 'Makati', 'Pasig'],
      'VN': ['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Haiphong', 'Can Tho'],
      'AR': ['Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'La Plata'],
      'CL': ['Santiago', 'Valparaíso', 'Concepción', 'La Serena', 'Antofagasta'],
      'CO': ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena'],
      'PE': ['Lima', 'Arequipa', 'Trujillo', 'Chiclayo', 'Cusco', 'Piura'],
      'RU': ['Moscow', 'Saint Petersburg', 'Novosibirsk', 'Yekaterinburg', 'Kazan'],
      'UA': ['Kyiv', 'Kharkiv', 'Odesa', 'Dnipro', 'Lviv'],
      'IL': ['Tel Aviv', 'Jerusalem', 'Haifa', 'Rishon LeZion', 'Petah Tikva'],
      'JO': ['Amman', 'Zarqa', 'Irbid', 'Aqaba', 'Petra'],
      'LB': ['Beirut', 'Tripoli', 'Sidon', 'Tyre', 'Byblos'],
      'MA': ['Casablanca', 'Rabat', 'Fez', 'Marrakech', 'Tangier', 'Agadir'],
      'DZ': ['Algiers', 'Oran', 'Constantine', 'Annaba', 'Blida'],
      'TN': ['Tunis', 'Sfax', 'Sousse', 'Kairouan', 'Bizerte'],
      'KW': ['Kuwait City', 'Al Ahmadi', 'Hawalli', 'Salmiya'],
      'QA': ['Doha', 'Al Wakrah', 'Al Rayyan', 'Umm Salal'],
      'BH': ['Manama', 'Riffa', 'Muharraq', 'Hamad Town'],
      'OM': ['Muscat', 'Salalah', 'Sohar', 'Nizwa', 'Sur']
    };

    const cities = [...existingCities];
    
    if (knownCities[countryCode]) {
      knownCities[countryCode].forEach(city => {
        if (!cities.includes(city)) {
          cities.push(city);
        }
      });
    }

    // Make sure capital is first if it exists
    if (capital && cities.includes(capital)) {
      cities.splice(cities.indexOf(capital), 1);
      cities.unshift(capital);
    }

    return cities;
  }

  static resetCitySelect() {
    const citySelect = document.getElementById('global-city');
    if (citySelect) {
      citySelect.innerHTML = '<option value="">Select a country first</option>';
      citySelect.disabled = true;
    }
  }

  static async handleExplore() {
    const countrySelect = document.getElementById('global-country');
    const country = countrySelect.value;
    const city = document.getElementById('global-city').value;
    const year = document.getElementById('global-year').value;

    console.log('🔍 Explore clicked - Country value:', country);

    if (!country) {
      console.error('❌ No country selected!');
      UIManager.showToast('Please select a country', 'error');
      return;
    }

    // Get country name from multiple sources
    let countryName = countrySelect.dataset.countryName || 
                     document.querySelector('#custom-country-select .currency-code')?.textContent;
    
    // If still not found, try to get from options
    if (!countryName || countryName === 'Select Country') {
      const selectedOption = countrySelect.selectedOptions[0];
      countryName = selectedOption ? selectedOption.textContent : country;
    }

    console.log('✅ Country name resolved to:', countryName);

    try {
      // Get country data to get timezone
      const countryData = await APIManager.getCountryInfo(country);
      const timezone = countryData[0]?.timezones?.[0] || 'UTC';
      
      // Save settings with timezone
      StorageManager.saveSettings({ country, countryName, city, year, timezone });

      // Update UI
      this.updateSelectionDisplay(country, countryName, city);

      // Load country info
      await this.loadCountryInfo(country);

      // Restart country time with new timezone
      this.startCountryTime();

      UIManager.showToast(`Exploring ${countryName}!`, 'success');
    } catch (error) {
      console.error('Error:', error);
      UIManager.showToast('Error loading country data', 'error');
    }
  }

  static updateSelectionDisplay(countryCode, countryName, city) {
    const display = document.getElementById('selected-destination');
    const flag = document.getElementById('selected-country-flag');
    const name = document.getElementById('selected-country-name');
    const cityName = document.getElementById('selected-city-name');

    if (display) display.classList.remove('hidden');
    if (flag) flag.src = `${CONFIG.apis.flags}/w80/${countryCode.toLowerCase()}.png`;
    if (name) name.textContent = countryName;
    if (cityName) cityName.textContent = city ? `• ${city}` : '';

    // Update stats
    this.updateStats();
  }

  static async loadCountryInfo(countryCode) {
    try {
      UIManager.showLoading('Loading country information...');
      
      const countryData = await APIManager.getCountryInfo(countryCode);
      if (!countryData || countryData.length === 0) {
        throw new Error('Country not found');
      }

      const country = countryData[0];
      this.renderCountryInfo(country);
      
      UIManager.hideLoading();
    } catch (error) {
      console.error('Error loading country info:', error);
      UIManager.hideLoading();
      UIManager.showToast('Failed to load country information', 'error');
    }
  }

  static renderCountryInfo(country) {
    const container = document.getElementById('dashboard-country-info');
    if (!container) return;

    const population = country.population?.toLocaleString() || 'N/A';
    const area = country.area?.toLocaleString() || 'N/A';
    const capital = country.capital?.[0] || 'N/A';
    const region = country.region || 'N/A';
    const subregion = country.subregion || '';
    const currencies = Object.values(country.currencies || {}).map(c => `${c.name} (${c.symbol})`).join(', ');
    const languages = Object.values(country.languages || {}).join(', ');
    const borders = country.borders?.join(', ') || 'None';
    const callingCode = country.idd?.root + (country.idd?.suffixes?.[0] || '') || 'N/A';
    const drivingSide = country.car?.side === 'right' ? 'Right' : 'Left';
    const weekStart = country.startOfWeek || 'Monday';
    const timezone = country.timezones?.[0] || 'UTC';

    container.innerHTML = `
      <div class="dashboard-country-header">
        <img src="${CONFIG.apis.flags}/w160/${country.cca2.toLowerCase()}.png" 
             alt="${country.name.common}" 
             class="dashboard-country-flag">
        <div class="dashboard-country-title">
          <h3>${country.name.common}</h3>
          <p class="official-name">${country.name.official}</p>
          <span class="region">
            <i class="fa-solid fa-location-dot"></i> 
            ${region}${subregion ? ' • ' + subregion : ''}
          </span>
        </div>
      </div>

      <div class="dashboard-local-time">
        <div class="local-time-display">
          <i class="fa-solid fa-clock"></i>
          <span class="local-time-value" id="country-local-time">Loading...</span>
          <span class="local-time-zone">${timezone}</span>
        </div>
      </div>

      <div class="dashboard-country-grid">
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-building-columns"></i>
          <span class="label">Capital</span>
          <span class="value">${capital}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-users"></i>
          <span class="label">Population</span>
          <span class="value">${population}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-ruler-combined"></i>
          <span class="label">Area</span>
          <span class="value">${area} km²</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-globe"></i>
          <span class="label">Continent</span>
          <span class="value">${region}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-phone"></i>
          <span class="label">Calling Code</span>
          <span class="value">${callingCode}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-car"></i>
          <span class="label">Driving Side</span>
          <span class="value">${drivingSide}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-calendar-week"></i>
          <span class="label">Week Starts</span>
          <span class="value">${weekStart}</span>
        </div>
      </div>

      <div class="dashboard-country-extras">
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-coins"></i> Currency</h4>
          <div class="extra-tags">
            <span class="extra-tag">${currencies}</span>
          </div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-language"></i> Languages</h4>
          <div class="extra-tags">
            ${languages.split(', ').map(lang => `<span class="extra-tag">${lang}</span>`).join('')}
          </div>
        </div>
        ${country.borders ? `
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-map-location-dot"></i> Borders</h4>
          <div class="extra-tags">
            ${country.borders.map(b => `<span class="extra-tag border-tag">${b}</span>`).join('')}
          </div>
        </div>
        ` : ''}
      </div>

      <div class="dashboard-country-actions">
        <a href="https://www.google.com/maps/place/${encodeURIComponent(country.name.common)}" 
           target="_blank" 
           class="btn-map-link">
          <i class="fa-solid fa-map"></i> View on Google Maps
        </a>
      </div>
    `;

    // Show the country info section
    document.getElementById('dashboard-country-info-section')?.classList.remove('hidden');
    
    // Restart the time update after rendering
    this.startCountryTime();
  }

  static clearSelection() {
    const display = document.getElementById('selected-destination');
    if (display) display.classList.add('hidden');
    
    document.getElementById('global-country').value = '';
    document.getElementById('global-city').value = '';
    
    // Clear custom select
    const trigger = document.querySelector('#custom-country-select .currency-custom-trigger');
    if (trigger) {
      const flagImg = trigger.querySelector('.country-flag-small');
      const codeSpan = trigger.querySelector('.currency-code');
      flagImg.style.display = 'none';
      codeSpan.textContent = 'Select Country';
    }
    
    const infoSection = document.getElementById('dashboard-country-info-section');
    if (infoSection) infoSection.classList.add('hidden');
    
    // Clear the time display
    const timeElement = document.getElementById('country-local-time');
    if (timeElement) {
      timeElement.textContent = '--:--:--';
    }
  }

  static async loadSavedSettings() {
    const settings = StorageManager.getSettings();
    if (settings.country) {
      const oldSelect = document.getElementById('global-country');
      const citySelect = document.getElementById('global-city');
      const yearSelect = document.getElementById('global-year');
      
      // Set values
      oldSelect.value = settings.country;
      if (citySelect) citySelect.value = settings.city || '';
      if (yearSelect) yearSelect.value = settings.year || '2026';
      
      // Update custom select if it exists - with delay to ensure it's rendered
      setTimeout(async () => {
        if (settings.countryName && settings.country) {
          // Update the custom select trigger
          const trigger = document.querySelector('#custom-country-select .currency-custom-trigger');
          if (trigger) {
            const flagImg = trigger.querySelector('.country-flag-small');
            const codeSpan = trigger.querySelector('.currency-code');
            
            if (flagImg && codeSpan) {
              flagImg.src = `https://flagcdn.com/w40/${settings.country.toLowerCase()}.png`;
              flagImg.style.display = 'block';
              codeSpan.textContent = settings.countryName;
            }
          }
          
          // Store country name in dataset
          oldSelect.dataset.countryName = settings.countryName;
          
          // Update display and load info
          this.updateSelectionDisplay(settings.country, settings.countryName, settings.city);
          await this.loadCountryInfo(settings.country);
          this.handleCountryChange(settings.country);
          
          // Start country time with saved timezone
          this.startCountryTime();
        }
      }, 500);
    }
  }

  static updateStats() {
    const settings = StorageManager.getSettings();
    const plans = StorageManager.getPlans();
    
    document.getElementById('stat-saved').textContent = plans.length;
  }

  static updateDateTime() {
    const now = new Date();
    const formatted = now.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const el = document.getElementById('current-datetime');
    if (el) el.textContent = formatted;
  }
}

// ==================== HOLIDAYS CONTROLLER ====================
class HolidaysController {
  static async loadHolidays() {
    const settings = StorageManager.getSettings();
    if (!settings.country) {
      this.showEmptyState();
      return;
    }

    try {
      UIManager.showLoading('Loading holidays...');
      const holidays = await APIManager.getHolidays(settings.country, settings.year);
      this.renderHolidays(holidays);
      this.updateHeaderSelection(settings);
      UIManager.hideLoading();
    } catch (error) {
      console.error('Error loading holidays:', error);
      UIManager.hideLoading();
      this.showEmptyState('Failed to load holidays. Please try again.');
    }
  }

  static renderHolidays(holidays) {
    const container = document.getElementById('holidays-content');
    if (!container) return;

    if (!holidays || holidays.length === 0) {
      this.showEmptyState();
      return;
    }

    container.innerHTML = holidays.map(holiday => {
      const date = new Date(holiday.date);
      const day = date.getDate();
      const month = date.toLocaleDateString('en-US', { month: 'short' });
      const dayOfWeek = UIManager.getDayOfWeek(holiday.date);
      const isSaved = StorageManager.isPlanSaved('holiday', holiday.date);

      return `
        <div class="holiday-card" data-id="${holiday.date}">
          <div class="holiday-card-header">
            <div class="holiday-date-box">
              <span class="day">${day}</span>
              <span class="month">${month}</span>
            </div>
            <button class="holiday-action-btn ${isSaved ? 'saved' : ''}" 
                    onclick="app.saveHoliday('${holiday.date}', '${holiday.name.replace(/'/g, "\\'")}', '${holiday.localName.replace(/'/g, "\\'")}', '${dayOfWeek}')">
              <i class="fa-${isSaved ? 'solid' : 'regular'} fa-heart"></i>
            </button>
          </div>
          <h3>${holiday.name}</h3>
          <p class="holiday-name">${holiday.localName}</p>
          <div class="holiday-card-footer">
            <span class="holiday-day-badge">
              <i class="fa-regular fa-calendar"></i> ${dayOfWeek}
            </span>
            <span class="holiday-type-badge">${holiday.types?.join(', ') || 'Public'}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  static updateHeaderSelection(settings) {
    const selectionBadge = document.querySelector('#holidays-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
        <img src="${CONFIG.apis.flags}/w40/${settings.country.toLowerCase()}.png" 
             alt="${settings.countryName}" 
             class="selection-flag">
        <span>${settings.countryName}</span>
        <span class="selection-year">${settings.year}</span>
      `;
    }
  }

  static showEmptyState(message = 'No holidays found for this country.') {
    const container = document.getElementById('holidays-content');
    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-calendar-xmark"></i></div>
          <h3>No Holidays Found</h3>
          <p>${message}</p>
          <button class="btn-primary" onclick="ViewManager.switchView('dashboard')">
            <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
          </button>
        </div>
      `;
    }
  }
}

// ==================== EVENTS CONTROLLER ====================
class EventsController {
  static async loadEvents() {
    const settings = StorageManager.getSettings();
    if (!settings.city || !settings.country) {
      this.showEmptyState('Please select a country and city from the dashboard.');
      return;
    }

    try {
      UIManager.showLoading('Loading events...');
      const data = await APIManager.getEvents(settings.city, settings.country);
      
      if (data._embedded && data._embedded.events) {
        this.renderEvents(data._embedded.events);
        this.updateHeaderSelection(settings);
      } else {
        this.showEmptyState('No events found for this city.');
      }
      
      UIManager.hideLoading();
    } catch (error) {
      console.error('Error loading events:', error);
      UIManager.hideLoading();
      this.showEmptyState('Failed to load events. Please try again.');
    }
  }

  static renderEvents(events) {
    const container = document.getElementById('events-content');
    if (!container) return;

    if (!events || events.length === 0) {
      this.showEmptyState('No events found for this city.');
      return;
    }

    // Set the grid layout class
    container.className = 'events-grid-layout';

    container.innerHTML = events.map(event => {
      const eventId = event.id;
      const eventName = event.name;
      const eventDate = event.dates?.start?.localDate || 'TBA';
      const eventTime = event.dates?.start?.localTime || '';
      const venueName = event._embedded?.venues?.[0]?.name || 'Venue TBA';
      const imageUrl = event.images?.[0]?.url || '';
      const eventUrl = event.url || '#';
      const category = event.classifications?.[0]?.segment?.name || 'Event';
      
      const isSaved = StorageManager.isPlanSaved('event', eventId);

      // Format date and time
      const formattedDate = eventDate !== 'TBA' ? UIManager.formatDate(eventDate) : 'TBA';
      const dateTimeString = eventTime ? `${formattedDate} at ${eventTime}` : formattedDate;

      return `
        <div class="event-card" data-id="${eventId}">
          <div class="event-card-image">
            ${imageUrl ? `<img src="${imageUrl}" alt="${eventName}">` : ''}
            <span class="event-card-category">${category}</span>
            <button class="event-card-save ${isSaved ? 'saved' : ''}" 
                    onclick="app.saveEvent('${eventId}', '${eventName.replace(/'/g, "\\'")}', '${eventDate}', '${venueName.replace(/'/g, "\\'")}')">
              <i class="fa-${isSaved ? 'solid' : 'regular'} fa-heart"></i>
            </button>
          </div>
          <div class="event-card-body">
            <h3>${eventName}</h3>
            <div class="event-card-info">
              <div><i class="fa-regular fa-calendar"></i>${dateTimeString}</div>
              <div><i class="fa-solid fa-location-dot"></i>${venueName}</div>
            </div>
            <div class="event-card-footer">
              <button class="btn-event" onclick="app.saveEvent('${eventId}', '${eventName.replace(/'/g, "\\'")}', '${eventDate}', '${venueName.replace(/'/g, "\\'")}')">
                <i class="fa-${isSaved ? 'solid' : 'regular'} fa-heart"></i> ${isSaved ? 'Saved' : 'Save'}
              </button>
              <a href="${eventUrl}" target="_blank" class="btn-buy-ticket">
                <i class="fa-solid fa-ticket"></i> Buy Tickets
              </a>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  static updateHeaderSelection(settings) {
    const selectionBadge = document.querySelector('#events-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
        <img src="${CONFIG.apis.flags}/w40/${settings.country.toLowerCase()}.png" 
             alt="${settings.countryName}" 
             class="selection-flag">
        <span>${settings.countryName}</span>
        <span class="selection-city">• ${settings.city}</span>
      `;
    }
  }

  static showEmptyState(message) {
    const container = document.getElementById('events-content');
    if (container) {
      container.className = 'events-grid-layout';
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-calendar-xmark"></i></div>
          <h3>No Events Found</h3>
          <p>${message}</p>
          <button class="btn-primary" onclick="ViewManager.switchView('dashboard')">
            <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
          </button>
        </div>
      `;
    }
  }
}

// ==================== WEATHER CONTROLLER ====================
class WeatherController {
  static async loadWeather() {
    const settings = StorageManager.getSettings();
    if (!settings.city) {
      this.showEmptyState('Please select a city from the dashboard.');
      return;
    }

    try {
      UIManager.showLoading('Loading weather forecast...');
      
      const location = await APIManager.geocodeCity(settings.city);
      if (!location) {
        throw new Error('City not found');
      }

      const weather = await APIManager.getWeather(location.latitude, location.longitude);
      this.renderWeather(weather, settings);
      this.updateHeaderSelection(settings);
      
      UIManager.hideLoading();
    } catch (error) {
      console.error('Error loading weather:', error);
      UIManager.hideLoading();
      this.showEmptyState('Failed to load weather data. Please try again.');
    }
  }

  static renderWeather(weather, settings) {
    const container = document.getElementById('weather-content');
    if (!container) return;

    const current = weather.current;
    const hourly = weather.hourly;
    const daily = weather.daily;

    const weatherClass = UIManager.getWeatherClass(current.weather_code);
    const weatherIcon = UIManager.getWeatherIcon(current.weather_code);

    container.innerHTML = `
      <!-- Current Weather Hero -->
      <div class="weather-hero-card ${weatherClass}">
        <div class="weather-location">
          <i class="fa-solid fa-location-dot"></i>
          <span>${settings.city}</span>
          <span class="weather-time">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <div class="weather-hero-main">
          <div class="weather-hero-left">
            <div class="weather-hero-icon"><i class="fa-solid ${weatherIcon}"></i></div>
            <div class="weather-hero-temp">
              <span class="temp-value">${Math.round(current.temperature_2m)}</span>
              <span class="temp-unit">°C</span>
            </div>
          </div>
          <div class="weather-hero-right">
            <div class="weather-condition">${this.getWeatherDescription(current.weather_code)}</div>
            <div class="weather-feels">Feels like ${Math.round(current.apparent_temperature)}°C</div>
            <div class="weather-high-low">
              <span class="high"><i class="fa-solid fa-arrow-up"></i> ${Math.round(daily.temperature_2m_max[0])}°</span>
              <span class="low"><i class="fa-solid fa-arrow-down"></i> ${Math.round(daily.temperature_2m_min[0])}°</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Weather Details Grid -->
      <div class="weather-details-grid">
        <div class="weather-detail-card">
          <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
          <div class="detail-info">
            <span class="detail-label">Humidity</span>
            <span class="detail-value">${current.relative_humidity_2m}%</span>
          </div>
        </div>
        <div class="weather-detail-card">
          <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
          <div class="detail-info">
            <span class="detail-label">Wind</span>
            <span class="detail-value">${Math.round(current.wind_speed_10m)} km/h</span>
          </div>
        </div>
        <div class="weather-detail-card">
          <div class="detail-icon uv"><i class="fa-solid fa-sun"></i></div>
          <div class="detail-info">
            <span class="detail-label">UV Index</span>
            <span class="detail-value">6</span>
          </div>
        </div>
        <div class="weather-detail-card">
          <div class="detail-icon precip"><i class="fa-solid fa-cloud-rain"></i></div>
          <div class="detail-info">
            <span class="detail-label">Precipitation</span>
            <span class="detail-value">${current.precipitation}%</span>
          </div>
        </div>
      </div>

      <!-- Hourly Forecast -->
      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-clock"></i> Hourly Forecast</h3>
        <div class="hourly-scroll">
          ${this.renderHourlyForecast(hourly)}
        </div>
      </div>

      <!-- 7-Day Forecast -->
      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
        ${this.renderDailyForecast(daily)}
      </div>
    `;
  }

  static renderHourlyForecast(hourly) {
    const hours = hourly.time.slice(0, 24);
    return hours.map((time, index) => {
      const date = new Date(time);
      const hour = date.getHours();
      const temp = Math.round(hourly.temperature_2m[index]);
      const icon = UIManager.getWeatherIcon(hourly.weather_code[index]);
      const precip = hourly.precipitation_probability[index];

      return `
        <div class="hourly-item">
          <div class="hourly-time">${hour}:00</div>
          <div class="hourly-icon"><i class="fa-solid ${icon}"></i></div>
          <div class="hourly-temp">${temp}°</div>
          ${precip > 0 ? `<div class="hourly-precip">${precip}%</div>` : ''}
        </div>
      `;
    }).join('');
  }

  static renderDailyForecast(daily) {
    const days = daily.time.slice(0, 7);
    return `
      <div class="forecast-list">
        ${days
          .map((date, index) => {
            const d = new Date(date);
            const dayLabel =
              index === 0
                ? "Today"
                : d.toLocaleDateString("en-US", { weekday: "short" });
            const dayDate = d.toLocaleDateString("en-US", {
              day: "numeric",
              month: "short",
            });
            const maxTemp = Math.round(daily.temperature_2m_max[index]);
            const minTemp = Math.round(daily.temperature_2m_min[index]);
            const icon = UIManager.getWeatherIcon(daily.weather_code[index]);
            const precipProb = daily.precipitation_probability_max[index];

            return `
            <div class="forecast-day ${index === 0 ? "today" : ""}">
              <div class="forecast-day-name">
                <span class="day-label">${dayLabel}</span>
                <span class="day-date">${dayDate}</span>
              </div>
              <div class="forecast-icon"><i class="fa-solid ${icon}"></i></div>
              <div class="forecast-temps">
                <span class="temp-max">${maxTemp}°</span>
                <span class="temp-min">${minTemp}°</span>
              </div>
              ${
                precipProb > 0
                  ? `
                <div class="forecast-precip">
                  <i class="fa-solid fa-droplet"></i>
                  <span>${precipProb}%</span>
                </div>
              `
                  : '<div class="forecast-precip"></div>'
              }
            </div>
          `;
          })
          .join("")}
      </div>
    `;
  }

  static getWeatherDescription(code) {
    const descriptions = {
      0: "Clear sky",
      1: "Partly cloudy",
      2: "Cloudy",
      3: "Overcast",
      45: "Foggy",
      48: "Foggy",
      51: "Light drizzle",
      61: "Rain",
      71: "Snow",
      95: "Thunderstorm",
    };
    return descriptions[code] || "Unknown";
  }

  static updateHeaderSelection(settings) {
    const selectionBadge = document.querySelector(
      "#weather-view .current-selection-badge",
    );
    if (selectionBadge) {
      selectionBadge.innerHTML = `
        <img src="${CONFIG.apis.flags}/w40/${settings.country.toLowerCase()}.png" 
             alt="${settings.countryName}" 
             class="selection-flag">
        <span>${settings.countryName}</span>
        <span class="selection-city">${settings.city}</span>
      `;
    }
  }

  static showEmptyState(message) {
    const container = document.getElementById("weather-content");
    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-cloud-xmark"></i></div>
          <h3>No Weather Data</h3>
          <p>${message}</p>
          <button class="btn-primary" onclick="ViewManager.switchView('dashboard')">
            <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
          </button>
        </div>
      `;
    }
  }
}

// ==================== LONG WEEKENDS CONTROLLER ====================
class LongWeekendsController {
  static async loadLongWeekends() {
    const settings = StorageManager.getSettings();
    if (!settings.country) {
      this.showEmptyState("Please select a country from the dashboard.");
      return;
    }

    try {
      UIManager.showLoading("Finding long weekends...");
      const longWeekends = await APIManager.getLongWeekends(
        settings.country,
        settings.year,
      );
      this.renderLongWeekends(longWeekends);
      this.updateHeaderSelection(settings);
      UIManager.hideLoading();
    } catch (error) {
      console.error("Error loading long weekends:", error);
      UIManager.hideLoading();
      this.showEmptyState("Failed to load long weekends. Please try again.");
    }
  }

  static renderLongWeekends(weekends) {
    const container = document.getElementById("lw-content");
    if (!container) return;

    if (!weekends || weekends.length === 0) {
      this.showEmptyState("No long weekends found for this country and year.");
      return;
    }

    container.innerHTML = weekends
      .map((weekend, index) => {
        const start = new Date(weekend.startDate);
        const end = new Date(weekend.endDate);
        const dayCount = weekend.dayCount;
        const needBridge = weekend.needBridgeDay;
        const isSaved = StorageManager.isPlanSaved(
          "longweekend",
          weekend.startDate,
        );

        return `
        <div class="lw-card" data-id="${weekend.startDate}">
          <div class="lw-card-header">
            <span class="lw-badge">
              <i class="fa-solid fa-calendar-days"></i> ${dayCount} Days
            </span>
            <button class="holiday-action-btn ${isSaved ? "saved" : ""}" 
                    onclick="app.saveLongWeekend('${weekend.startDate}', '${weekend.endDate}', ${dayCount}, ${needBridge})">
              <i class="fa-${isSaved ? "solid" : "regular"} fa-heart"></i>
            </button>
          </div>
          <h3>Long Weekend #${index + 1}</h3>
          <div class="lw-dates">
            <i class="fa-regular fa-calendar"></i> 
            ${UIManager.formatDate(weekend.startDate)} - ${UIManager.formatDate(weekend.endDate)}
          </div>
          <div class="lw-info-box ${needBridge ? "warning" : "success"}">
            <i class="fa-solid fa-${needBridge ? "info-circle" : "check-circle"}"></i>
            ${needBridge ? "Requires taking a bridge day off" : "No extra days off needed!"}
          </div>
        </div>
      `;
      })
      .join("");
  }

  static updateHeaderSelection(settings) {
    const selectionBadge = document.querySelector(
      "#long-weekends-view .current-selection-badge",
    );
    if (selectionBadge) {
      selectionBadge.innerHTML = `
        <img src="${CONFIG.apis.flags}/w40/${settings.country.toLowerCase()}.png" 
             alt="${settings.countryName}" 
             class="selection-flag">
        <span>${settings.countryName}</span>
        <span class="selection-year">${settings.year}</span>
      `;
    }
  }

  static showEmptyState(message) {
    const container = document.getElementById("lw-content");
    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-umbrella-beach"></i></div>
          <h3>No Long Weekends Found</h3>
          <p>${message}</p>
          <button class="btn-primary" onclick="ViewManager.switchView('dashboard')">
            <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
          </button>
        </div>
      `;
    }
  }
}

// ==================== CURRENCY CONTROLLER ====================
class CurrencyController {
  static rates = null;
  static baseCurrency = "USD";

  static async init() {
    this.setupEventListeners();
    await this.loadExchangeRates();
  }

  static setupEventListeners() {
    const convertBtn = document.getElementById("convert-btn");
    const swapBtn = document.getElementById("swap-currencies-btn");

    if (convertBtn) {
      convertBtn.onclick = () => this.convertCurrency();
    }

    if (swapBtn) {
      swapBtn.onclick = () => this.swapCurrencies();
    }
  }

  static async loadExchangeRates() {
    try {
      const data = await APIManager.getExchangeRates(this.baseCurrency);
      this.rates = data.rates;
      this.renderPopularCurrencies();
    } catch (error) {
      console.error("Error loading exchange rates:", error);
      UIManager.showToast("Failed to load exchange rates", "error");
    }
  }

  static convertCurrency() {
    const amount = parseFloat(document.getElementById("currency-amount").value);
    const from = document.getElementById("currency-from").value;
    const to = document.getElementById("currency-to").value;

    if (!amount || !from || !to) {
      UIManager.showToast("Please fill in all fields", "error");
      return;
    }

    if (!this.rates) {
      UIManager.showToast("Exchange rates not loaded", "error");
      return;
    }

    const fromRate = from === this.baseCurrency ? 1 : this.rates[from];
    const toRate = to === this.baseCurrency ? 1 : this.rates[to];
    const result = (amount / fromRate) * toRate;

    this.displayResult(amount, from, result, to);
  }

  static displayResult(fromAmount, fromCurrency, toAmount, toCurrency) {
    const container = document.getElementById("currency-result");
    if (!container) return;

    const fromRate =
      fromCurrency === this.baseCurrency ? 1 : this.rates[fromCurrency];
    const toRate =
      toCurrency === this.baseCurrency ? 1 : this.rates[toCurrency];
    const exchangeRate = toRate / fromRate;

    container.innerHTML = `
      <div class="conversion-display">
        <div class="conversion-from">
          <span class="amount">${fromAmount.toFixed(2)}</span>
          <span class="currency-code">${fromCurrency}</span>
        </div>
        <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
        <div class="conversion-to">
          <span class="amount">${toAmount.toFixed(2)}</span>
          <span class="currency-code">${toCurrency}</span>
        </div>
      </div>
      <div class="exchange-rate-info">
        <p>1 ${fromCurrency} = ${exchangeRate.toFixed(4)} ${toCurrency}</p>
        <small>Last updated: ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</small>
      </div>
    `;

    container.classList.remove("hidden");
  }

  static swapCurrencies() {
    const fromSelect = document.getElementById("currency-from");
    const toSelect = document.getElementById("currency-to");

    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
  }

  static renderPopularCurrencies() {
    const container = document.getElementById("popular-currencies");
    if (!container || !this.rates) return;

    const popular = [
      { code: "EUR", name: "Euro", flag: "eu" },
      { code: "GBP", name: "British Pound", flag: "gb" },
      { code: "EGP", name: "Egyptian Pound", flag: "eg" },
      { code: "AED", name: "UAE Dirham", flag: "ae" },
      { code: "SAR", name: "Saudi Riyal", flag: "sa" },
      { code: "JPY", name: "Japanese Yen", flag: "jp" },
      { code: "CAD", name: "Canadian Dollar", flag: "ca" },
      { code: "INR", name: "Indian Rupee", flag: "in" },
    ];

    container.innerHTML = popular
      .map((currency) => {
        const rate = this.rates[currency.code] || 0;
        return `
        <div class="popular-currency-card">
          <img src="${CONFIG.apis.flags}/w40/${currency.flag}.png" alt="${currency.code}" class="flag">
          <div class="info">
            <div class="code">${currency.code}</div>
            <div class="name">${currency.name}</div>
          </div>
          <div class="rate">${rate.toFixed(4)}</div>
        </div>
      `;
      })
      .join("");
  }
}

// ==================== SUN TIMES CONTROLLER ====================
class SunTimesController {
  static async loadSunTimes() {
    const settings = StorageManager.getSettings();
    if (!settings.city) {
      this.showEmptyState("Please select a city from the dashboard.");
      return;
    }

    try {
      UIManager.showLoading("Loading sun times...");

      const location = await APIManager.geocodeCity(settings.city);
      if (!location) {
        throw new Error("City not found");
      }

      const sunData = await APIManager.getSunTimes(
        location.latitude,
        location.longitude,
      );
      this.renderSunTimes(sunData.results, settings);
      this.updateHeaderSelection(settings);

      UIManager.hideLoading();
    } catch (error) {
      console.error("Error loading sun times:", error);
      UIManager.hideLoading();
      this.showEmptyState("Failed to load sun times. Please try again.");
    }
  }

  static renderSunTimes(results, settings) {
    const container = document.getElementById("sun-times-content");
    if (!container) return;

    const sunrise = new Date(results.sunrise);
    const sunset = new Date(results.sunset);
    const solarNoon = new Date(results.solar_noon);
    const dawn = new Date(results.civil_twilight_begin);
    const dusk = new Date(results.civil_twilight_end);
    const dayLength = Math.floor(results.day_length / 3600);
    const dayLengthMinutes = Math.floor((results.day_length % 3600) / 60);
    const dayLengthPercent = ((results.day_length / 86400) * 100).toFixed(1);

    container.innerHTML = `
      <div class="sun-main-card">
        <div class="sun-main-header">
          <div class="sun-location">
            <h2><i class="fa-solid fa-location-dot"></i> ${settings.city}</h2>
            <p>Sun times for your selected location</p>
          </div>
          <div class="sun-date-display">
            <div class="date">${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</div>
            <div class="day">${new Date().toLocaleDateString("en-US", { weekday: "long" })}</div>
          </div>
        </div>
        
        <div class="sun-times-grid">
          <div class="sun-time-card dawn">
            <div class="icon"><i class="fa-solid fa-moon"></i></div>
            <div class="label">Dawn</div>
            <div class="time">${UIManager.formatTime(dawn)}</div>
            <div class="sub-label">Civil Twilight</div>
          </div>
          <div class="sun-time-card sunrise">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Sunrise</div>
            <div class="time">${UIManager.formatTime(sunrise)}</div>
            <div class="sub-label">Golden Hour Start</div>
          </div>
          <div class="sun-time-card noon">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Solar Noon</div>
            <div class="time">${UIManager.formatTime(solarNoon)}</div>
            <div class="sub-label">Sun at Highest</div>
          </div>
          <div class="sun-time-card sunset">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Sunset</div>
            <div class="time">${UIManager.formatTime(sunset)}</div>
            <div class="sub-label">Golden Hour End</div>
          </div>
          <div class="sun-time-card dusk">
            <div class="icon"><i class="fa-solid fa-moon"></i></div>
            <div class="label">Dusk</div>
            <div class="time">${UIManager.formatTime(dusk)}</div>
            <div class="sub-label">Civil Twilight</div>
          </div>
          <div class="sun-time-card daylight">
            <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
            <div class="label">Day Length</div>
            <div class="time">${dayLength}h ${dayLengthMinutes}m</div>
            <div class="sub-label">Total Daylight</div>
          </div>
        </div>
      </div>
      
      <div class="day-length-card">
        <h3><i class="fa-solid fa-chart-pie"></i> Daylight Distribution</h3>
        <div class="day-progress">
          <div class="day-progress-bar">
            <div class="day-progress-fill" style="width: ${dayLengthPercent}%"></div>
          </div>
        </div>
        <div class="day-length-stats">
          <div class="day-stat">
            <div class="value">${dayLength}h ${dayLengthMinutes}m</div>
            <div class="label">Daylight</div>
          </div>
          <div class="day-stat">
            <div class="value">${dayLengthPercent}%</div>
            <div class="label">of 24 Hours</div>
          </div>
          <div class="day-stat">
            <div class="value">${24 - dayLength}h ${60 - dayLengthMinutes}m</div>
            <div class="label">Darkness</div>
          </div>
        </div>
      </div>
    `;
  }

  static updateHeaderSelection(settings) {
    const selectionBadge = document.querySelector(
      "#sun-times-view .current-selection-badge",
    );
    if (selectionBadge) {
      selectionBadge.innerHTML = `
        <img src="${CONFIG.apis.flags}/w40/${settings.country.toLowerCase()}.png" 
             alt="${settings.countryName}" 
             class="selection-flag">
        <span>${settings.countryName}</span>
        <span class="selection-city">${settings.city}</span>
      `;
    }
  }

  static showEmptyState(message) {
    const container = document.getElementById("sun-times-content");
    if (container) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-sun"></i></div>
          <h3>No Sun Times Data</h3>
          <p>${message}</p>
          <button class="btn-primary" onclick="ViewManager.switchView('dashboard')">
            <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
          </button>
        </div>
      `;
    }
  }
}

// ==================== MY PLANS CONTROLLER ====================
class MyPlansController {
  static currentFilter = "all";

  static init() {
    this.setupEventListeners();
    this.loadPlans();
  }

  static setupEventListeners() {
    const clearAllBtn = document.getElementById("clear-all-plans-btn");
    if (clearAllBtn) {
      clearAllBtn.onclick = () => this.clearAllPlans();
    }

    document.querySelectorAll(".plan-filter").forEach((btn) => {
      btn.onclick = (e) => {
        const filter = e.currentTarget.dataset.filter;
        this.filterPlans(filter);
      };
    });
  }

  static loadPlans() {
    const plans = StorageManager.getPlans();
    this.updateFilterCounts(plans);
    this.renderPlans(plans);
  }

  static updateFilterCounts(plans) {
    const counts = {
      all: plans.length,
      holiday: plans.filter((p) => p.type === "holiday").length,
      event: plans.filter((p) => p.type === "event").length,
      longweekend: plans.filter((p) => p.type === "longweekend").length,
    };

    document.getElementById("filter-all-count").textContent = counts.all;
    document.getElementById("filter-holiday-count").textContent =
      counts.holiday;
    document.getElementById("filter-event-count").textContent = counts.event;
    document.getElementById("filter-lw-count").textContent = counts.longweekend;

    // Update badge in sidebar
    const badge = document.getElementById("plans-count");
    if (badge) {
      badge.textContent = counts.all;
      badge.classList.toggle("hidden", counts.all === 0);
    }

    // Update stat
    const stat = document.getElementById("stat-saved");
    if (stat) stat.textContent = counts.all;
  }

  static renderPlans(plans) {
    const container = document.getElementById("plans-content");
    if (!container) return;

    const filtered =
      this.currentFilter === "all"
        ? plans
        : plans.filter((p) => p.type === this.currentFilter);

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
          <h3>No Saved Plans Yet</h3>
          <p>Start exploring and save holidays, events, or long weekends you like!</p>
          <button class="btn-primary" id="start-exploring-btn" onclick="ViewManager.switchView('holidays')">
            <i class="fa-solid fa-compass"></i> Start Exploring
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((plan) => {
        return `
        <div class="plan-card">
          <span class="plan-card-type ${plan.type}">${plan.type}</span>
          <div class="plan-card-content">
            <h4>${plan.name}</h4>
            <div class="plan-card-details">
              <div><i class="fa-regular fa-calendar"></i> ${UIManager.formatDate(plan.date)}</div>
              ${plan.dayOfWeek ? `<div><i class="fa-solid fa-calendar-day"></i> ${plan.dayOfWeek}</div>` : ""}
              ${plan.dayCount ? `<div><i class="fa-solid fa-hourglass-half"></i> ${plan.dayCount} days</div>` : ""}
              ${plan.venue ? `<div><i class="fa-solid fa-location-dot"></i> ${plan.venue}</div>` : ""}
            </div>
            <div class="plan-card-actions">
              <button class="btn-plan-remove" onclick="app.removePlan('${plan.type}', '${plan.id}')">
                <i class="fa-solid fa-trash"></i> Remove
              </button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");
  }

  static filterPlans(filter) {
    this.currentFilter = filter;

    document.querySelectorAll(".plan-filter").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === filter);
    });

    const plans = StorageManager.getPlans();
    this.renderPlans(plans);
  }

  static clearAllPlans() {
    if (confirm("Are you sure you want to clear all saved plans?")) {
      StorageManager.clearAllPlans();
      this.loadPlans();
      UIManager.showToast("All plans cleared", "success");
    }
  }
}

// ==================== APPLICATION ====================
class WanderlustApp {
  async init() {
    console.log("🌍 Wanderlust Travel Planner Initializing...");

    this.setupNavigation();
    this.setupMobileMenu();

    await DashboardController.init();
    await CurrencyController.init();
    MyPlansController.init();

    console.log("✅ Wanderlust Ready!");
  }

  setupNavigation() {
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.addEventListener("click", async (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        ViewManager.switchView(view);

        // Load data for specific views
        if (view === "holidays") await HolidaysController.loadHolidays();
        if (view === "events") await EventsController.loadEvents();
        if (view === "weather") await WeatherController.loadWeather();
        if (view === "long-weekends")
          await LongWeekendsController.loadLongWeekends();
        if (view === "sun-times") await SunTimesController.loadSunTimes();
        if (view === "my-plans") MyPlansController.loadPlans();
      });
    });
  }

  setupMobileMenu() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    if (menuBtn && sidebar && overlay) {
      menuBtn.onclick = () => {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("active");
      };

      overlay.onclick = () => {
        sidebar.classList.remove("open");
        overlay.classList.remove("active");
      };
    }
  }

  // Save functions exposed globally
  saveHoliday(date, name, localName, dayOfWeek) {
    const plan = {
      type: "holiday",
      id: date,
      date: date,
      name: name,
      localName: localName,
      dayOfWeek: dayOfWeek,
    };

    const saved = StorageManager.savePlan(plan);
    if (saved) {
      UIManager.showToast(`${name} saved to your plans!`, "success");
      this.updateSaveButtons();
      MyPlansController.updateFilterCounts(StorageManager.getPlans());
    } else {
      UIManager.showToast("Already saved!", "info");
    }
  }

  saveEvent(eventId, eventName, eventDate, venueName) {
    const plan = {
      type: "event",
      id: eventId,
      date: eventDate,
      name: eventName,
      venue: venueName,
    };

    const saved = StorageManager.savePlan(plan);
    if (saved) {
      UIManager.showToast(`${eventName} saved to your plans!`, "success");
      this.updateSaveButtons();
      MyPlansController.updateFilterCounts(StorageManager.getPlans());
    } else {
      UIManager.showToast("Already saved!", "info");
    }
  }

  saveLongWeekend(startDate, endDate, dayCount, needBridge) {
    const plan = {
      type: "longweekend",
      id: startDate,
      date: startDate,
      name: `${dayCount}-Day Long Weekend`,
      endDate: endDate,
      dayCount: dayCount,
      needBridge: needBridge,
    };

    const saved = StorageManager.savePlan(plan);
    if (saved) {
      UIManager.showToast("Long weekend saved to your plans!", "success");
      this.updateSaveButtons();
      MyPlansController.updateFilterCounts(StorageManager.getPlans());
    } else {
      UIManager.showToast("Already saved!", "info");
    }
  }

  removePlan(type, id) {
    StorageManager.removePlan(type, id);
    UIManager.showToast("Plan removed", "success");
    MyPlansController.loadPlans();
    this.updateSaveButtons();
  }

  updateSaveButtons() {
    document
      .querySelectorAll(".holiday-action-btn, .event-card-save")
      .forEach((btn) => {
        const card = btn.closest("[data-id]");
        if (card) {
          const id = card.dataset.id;
          const type = card.closest(".holiday-card")
            ? "holiday"
            : card.closest(".lw-card")
              ? "longweekend"
              : "event";
          const isSaved = StorageManager.isPlanSaved(type, id);

          btn.classList.toggle("saved", isSaved);
          const icon = btn.querySelector("i");
          if (icon) {
            icon.className = isSaved
              ? "fa-solid fa-heart"
              : "fa-regular fa-heart";
          }
        }
      });
  }
}

// ==================== INITIALIZE APP ====================
const app = new WanderlustApp();
document.addEventListener("DOMContentLoaded", () => {
  app.init();
});

// Make app globally accessible for onclick handlers
window.app = app;
window.ViewManager = ViewManager;