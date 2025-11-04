import * as API from './api.js';
import * as Components from './components.js';

// Router state
let currentPage = 1;
let currentQuery = '';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    setupRouter();
    setupSearch();
    setupScrollHeader();
    handleRoute();
});

// Navigation function (exposed globally)
window.navigateTo = (path) => {
    window.history.pushState({}, '', path);
    handleRoute();
};

// Router setup
function setupRouter() {
    window.addEventListener('popstate', handleRoute);
}

async function handleRoute() {
    const path = window.location.pathname;
    const app = document.getElementById('app');
    
    Components.showLoading();
    
    try {
        if (path === '/' || path === '/index.html') {
            await renderHome();
        } else if (path.startsWith('/movie/')) {
            const movieId = path.split('/')[2];
            await renderMovieDetail(movieId);
        } else if (path.startsWith('/search')) {
            const params = new URLSearchParams(window.location.search);
            const query = params.get('q');
            const page = parseInt(params.get('page') || '1');
            await renderSearch(query, page);
        } else {
            Components.showError('Página no encontrada');
        }
    } catch (error) {
        console.error('Error rendering page:', error);
        Components.showError('😕 Oops!\nContacta con m8 la web esta coocked 💀');
    } finally {
        Components.hideLoading();
    }
    
    // Scroll to top
    window.scrollTo(0, 0);
}

async function renderHome() {
    const app = document.getElementById('app');
    app.innerHTML = '';
    
    try {
        // Load all data in parallel
        const [trending, popular, topRated, nowPlaying, action, comedy, horror, drama, year2024, year2025] = await Promise.all([
            API.getTrendingMovies(),
            API.getPopularMovies(),
            API.getTopRatedMovies(),
            API.getNowPlayingMovies(),
            API.getMoviesByGenre(28),
            API.getMoviesByGenre(35),
            API.getMoviesByGenre(27),
            API.getMoviesByGenre(18),
            API.getMoviesByYear(2024),
            API.getMoviesByYear(2025)
        ]);
        
        // Get hero movie details
        const heroMovie = await API.getMovieDetails(trending[0].id);
        
        // Create and append hero
        app.appendChild(Components.createHero(heroMovie));
        
        // Create and append carousels
        app.appendChild(Components.createCarousel('Tendencias', trending, 'trending'));
        app.appendChild(Components.createCarousel('En Cines Ahora', nowPlaying, 'now-playing'));
        app.appendChild(Components.createCarousel('Popular en m8flix', popular, 'popular'));
        app.appendChild(Components.createCarousel('Mejor Valoradas', topRated, 'top-rated'));
        app.appendChild(Components.createCarousel('Acción', action, 'action'));
        app.appendChild(Components.createCarousel('Comedia', comedy, 'comedy'));
        app.appendChild(Components.createCarousel('Terror', horror, 'horror'));
        app.appendChild(Components.createCarousel('Drama', drama, 'drama'));
        app.appendChild(Components.createCarousel('Películas de 2024', year2024, 'year-2024'));
        app.appendChild(Components.createCarousel('Estrenos 2025', year2025, 'year-2025'));
        
    } catch (error) {
        console.error('Error loading home:', error);
        Components.showError('😕 Oops!\nContacta con m8 la web esta coocked 💀');
    }
}

async function renderMovieDetail(movieId) {
    const app = document.getElementById('app');
    app.innerHTML = '';
    
    try {
        const movie = await API.getMovieDetails(movieId);
        app.appendChild(Components.createMovieDetail(movie));
        
        // Load recommendations
        const recommendations = await API.getMovieRecommendations(movieId);
        if (recommendations.length > 0) {
            const recSection = Components.createCarousel('Recomendaciones', recommendations, 'recommendations-carousel');
            document.getElementById('recommendations').appendChild(recSection);
        }
    } catch (error) {
        console.error('Error loading movie:', error);
        Components.showError('😕 Oops!\nContacta con m8 la web esta coocked 💀');
    }
}

async function renderSearch(query, page = 1) {
    const app = document.getElementById('app');
    app.innerHTML = '';
    
    if (!query) {
        navigateTo('/');
        return;
    }
    
    try {
        const { results, total_pages } = await API.searchMovies(query, page);
        app.appendChild(Components.createSearchResults(query, results, total_pages, page));
    } catch (error) {
        console.error('Error searching:', error);
        Components.showError('😕 Oops!\nContacta con m8 la web esta coocked 💀');
    }
}

// Search functionality
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            window.searchMovies();
        }
    });
}

window.searchMovies = (page = 1) => {
    const query = document.getElementById('searchInput').value.trim();
    if (query) {
        currentQuery = query;
        currentPage = page;
        navigateTo(`/search?q=${encodeURIComponent(query)}&page=${page}`);
    }
};

// Header scroll effect
function setupScrollHeader() {
    const header = document.getElementById('header');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('header-scrolled');
        } else {
            header.classList.remove('header-scrolled');
        }
    });
}

// Navigate to section - goes home if not on home page, otherwise scrolls
window.navigateToSection = (sectionId) => {
    const currentPath = window.location.pathname;
    
    // If not on home page, navigate to home first
    if (currentPath !== '/' && currentPath !== '/index.html') {
        window.navigateTo('/');
        // Wait for page load, then scroll to section
        setTimeout(() => {
            const section = document.getElementById(sectionId);
            if (section) {
                const headerHeight = 80;
                const elementPosition = section.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerHeight;
                
                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        }, 300);
    } else {
        // Already on home page, just scroll
        const section = document.getElementById(sectionId);
        if (section) {
            const headerHeight = 80;
            const elementPosition = section.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerHeight;
            
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    }
};
