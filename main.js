// تحميل ال API
const API_KEY = "0f5562f2813c1065e5bf1daec153ec1c";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w500";

// بمسك من ال HTML
const main = document.getElementById("main");
const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menu-btn");
const offcanvas = document.getElementById('offcanvasMenu');
const searchInput = document.getElementById("search");
const searchBtn = document.getElementById("search-btn");
const pager = document.getElementById("pager");
const contactLink = document.getElementById("contact");
const contactSection = document.getElementById("contact-section");

let currentType = "popular";
let currentExtra = null;
let currentPage = 1;
let totalPages = 1;

// Watchlist (localStorage)
let watchlist = (JSON.parse(localStorage.getItem("watchlist")) || []).map(Number);

function saveWatchlist() {
  localStorage.setItem("watchlist", JSON.stringify(watchlist));
}

function isInWatchlist(id) {
  return watchlist.includes(Number(id));
}

function toggleWatchlist(id) {
  id = Number(id);
  if (!isInWatchlist(id)) {
    watchlist.push(id);
  } else {
    watchlist = watchlist.filter(x => x !== id);
  }
  saveWatchlist();
  updateButtonsForId(id);
}

function updateButtonsForId(id) {
  document.querySelectorAll(`.add-watch[data-id="${id}"]`).forEach(btn => {
    if (isInWatchlist(id)) {
      btn.textContent = "✓ In Watchlist";
      btn.classList.add("in-watch");
    } else {
      btn.textContent = "+ Watchlist";
      btn.classList.remove("in-watch");
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  // فتح/قفل المينيو
  menuBtn.addEventListener('click', () => {
    const isOpen = offcanvas.classList.contains('show');
    if (isOpen) {
      offcanvas.classList.remove('show');
      sidebar.classList.remove('shifted');
      menuBtn.classList.remove('active');
    } else {
      offcanvas.classList.add('show');
      sidebar.classList.add('shifted');
      menuBtn.classList.add('active');
    }
  });

  // روابط offcanvas و browse-bar
  document.querySelectorAll("#offcanvasMenu a, .browse-bar a").forEach(link => {
    link.addEventListener("click", function(e) {
      e.preventDefault();
      const type = this.dataset.type;
      const extra = this.dataset.extra;

      if (type === "year") {
        getMoviesByYear(extra, 1);
      } else if (type === "genre") {
        getMoviesByGenre(extra, 1);
      } else if (type) {
        getMovies(type, 1);
      }

      // قفل المينيو بعد الضغط
      offcanvas.classList.remove('show');
      sidebar.classList.remove('shifted');
      menuBtn.classList.remove('active');
    });
  });

  // دوال الأفلام
  function getMovies(type = "popular", page = 1) {
    let url = (type === "trending")
      ? `${BASE_URL}/trending/movie/week?api_key=${API_KEY}&page=${page}`
      : `${BASE_URL}/movie/${type}?api_key=${API_KEY}&page=${page}`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        currentType = type;
        currentPage = data.page;
        totalPages = Math.min(data.total_pages, 500);
        showMovies(data.results);
        renderPager();
      })
      .catch(err => {
        console.error(err);
        main.innerHTML = "<p class='text-white text-center'>Failed to load movies.</p>";
      });
  }

  function getMoviesByYear(year, page = 1) {
    fetch(`${BASE_URL}/discover/movie?api_key=${API_KEY}&primary_release_year=${year}&page=${page}&sort_by=popularity.desc`)
      .then(res => res.json())
      .then(data => {
        currentType = "year";
        currentExtra = year;
        currentPage = data.page;
        totalPages = Math.min(data.total_pages, 500);
        showMovies(data.results);
        renderPager();
      })
      .catch(err => {
        console.error(err);
        main.innerHTML = "<p class='text-white text-center'>Failed to load movies.</p>";
      });
  }

  function getMoviesByGenre(genreId, page = 1) {
    fetch(`${BASE_URL}/discover/movie?api_key=${API_KEY}&with_genres=${genreId}&page=${page}&sort_by=popularity.desc`)
      .then(res => res.json())
      .then(data => {
        currentType = "genre";
        currentExtra = genreId;
        currentPage = data.page;
        totalPages = Math.min(data.total_pages, 500);
        showMovies(data.results);
        renderPager();
      })
      .catch(err => {
        console.error(err);
        main.innerHTML = "<p class='text-white text-center'>Failed to load movies.</p>";
      });
  }

  // عرض الأفلام
  function showMovies(movies) {
    main.innerHTML = "";

    movies.forEach((m, index) => {
      const inWL = isInWatchlist(m.id);
      const div = document.createElement("div");
      div.className = "col";
      div.innerHTML = `
        <div class="movie-card" style="animation-delay:${index * 0.05}s">
          <img src="${m.poster_path ? IMG_URL + m.poster_path : ''}" class="poster" alt="${m.title}">
          <div class="overlay">
            <div class="movie-info">
              <h5>${m.title}</h5>
              <p>${m.overview || 'No description available.'}</p>
              <p>Rate: ${m.vote_average}</p>
              <div class="movie-actions mt-2">
                <button class="btn btn-sm btn-outline-dark add-watch ${inWL ? 'in-watch' : ''}" data-id="${m.id}">
                  ${inWL ? '✓ In Watchlist' : '+ Watchlist'}
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      main.appendChild(div);
    });

    document.querySelectorAll(".add-watch").forEach(btn => {
      btn.addEventListener("click", () => {
        const movieId = Number(btn.dataset.id);
        toggleWatchlist(movieId);
      });
    });
  }

  // بحث
  function searchMovies(query) {
    fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`)
      .then(res => res.json())
      .then(data => {
        if (data.results.length > 0) {
          showMovies(data.results);
          pager.innerHTML = '';
        } else {
          main.innerHTML = "<p class='text-white text-center'>No results found.</p>";
          pager.innerHTML = '';
        }
      })
      .catch(err => {
        console.error(err);
        main.innerHTML = "<p class='text-white text-center'>Search failed.</p>";
      });
  }

  searchBtn.addEventListener("click", () => {
    const query = searchInput.value.trim();
    if (query) searchMovies(query);
  });

  searchInput.addEventListener("keyup", (e) => {
    if (e.key === "Enter") searchBtn.click();
  });

  // Pagination
  function renderPager() {
    pager.innerHTML = "";

    const prev = document.createElement("span");
    prev.textContent = "«";
    prev.className = "page-item px-2";
    if (currentPage === 1) prev.style.opacity = 0.5;
    prev.addEventListener("click", () => {
      if (currentPage > 1) loadPage(currentPage - 1);
    });
    pager.appendChild(prev);

    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p++) {
      const span = document.createElement("span");
      span.textContent = p;
      span.className = "page-item px-2";
      if (p === currentPage) span.classList.add("active");
      span.addEventListener("click", () => loadPage(p));
      pager.appendChild(span);
    }

    const next = document.createElement("span");
    next.textContent = "»";
    next.className = "page-item px-2";
    if (currentPage === totalPages) next.style.opacity = 0.5;
    next.addEventListener("click", () => {
      if (currentPage < totalPages) loadPage(currentPage + 1);
    });
    pager.appendChild(next);
  }

  function loadPage(page) {
    if (currentType === "year") getMoviesByYear(currentExtra, page);
    else if (currentType === "genre") getMoviesByGenre(currentExtra, page);
    else getMovies(currentType, page);
  }

  // Contact overlay
  contactLink.addEventListener("click", (e) => {
    e.preventDefault();
    contactSection.classList.add("active");
  });

  contactSection.addEventListener("click", (e) => {
    if (e.target === contactSection) {
      contactSection.classList.remove("active");
    }
  });

  // أول تحميل
  getMovies(currentType);
});
