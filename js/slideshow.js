// Slideshow Module
// Handles the entry slideshow with auto-play, transitions, and skip functionality

const Slideshow = {
  currentSlide: 0,
  slides: [],
  indicators: [],
  intervalId: null,
  slideDuration: 2000, // 2 seconds per slide
  previousSlideIndex: 0, // Store previous slide index (renamed to avoid conflict with method)
  isTransitioning: false, // Prevent overlapping transitions
  imagesLoaded: false,
  autoPlayPaused: false, // Track if auto-play is paused due to user interaction
  inactivityTimer: null, // Timer to resume auto-play after inactivity
  inactivityDelay: 2000, // 2 seconds of inactivity before resuming auto-play
  keyboardHandler: null, // Store keyboard event handler reference

  init() {
    // Always show slideshow on page load (removed sessionStorage check)
    // This ensures slideshow displays on every refresh
    
    this.slides = document.querySelectorAll('#slideshow-view .slide');
    const indicatorsContainer = document.querySelector('#slideshow-view .slide-indicators');
    const skipBtn = document.querySelector('#slideshow-view .skip-btn');

    // Preload all images before starting slideshow
    this.preloadImages().then(() => {
      this.imagesLoaded = true;
      // Start auto-play after images are loaded
      this.startAutoPlay();
    });

    // Create indicators
    if (indicatorsContainer) {
      this.slides.forEach((_, index) => {
        const indicator = document.createElement('span');
        indicator.className = 'indicator';
        if (index === 0) indicator.classList.add('active');
        indicator.addEventListener('click', () => {
          if (!this.isTransitioning) {
            this.handleUserInteraction();
            this.goToSlide(index);
          }
        });
        indicatorsContainer.appendChild(indicator);
        this.indicators.push(indicator);
      });
    }

    // Skip button functionality
    if (skipBtn) {
      skipBtn.addEventListener('click', () => {
        this.complete();
      });
    }

    // Keyboard navigation (arrow keys)
    // Store handler reference to prevent duplicate listeners
    if (!this.keyboardHandler) {
      this.keyboardHandler = (e) => {
        // Only handle if slideshow view is active
        const slideshowView = document.getElementById('slideshow-view');
        if (!slideshowView || !slideshowView.classList.contains('active')) {
          return;
        }

        // Handle arrow keys
        if (e.key === 'ArrowLeft' || e.key === 'Left') {
          e.preventDefault();
          e.stopPropagation();
          if (!this.isTransitioning) {
            this.handleUserInteraction();
            this.previousSlide();
          }
        } else if (e.key === 'ArrowRight' || e.key === 'Right') {
          e.preventDefault();
          e.stopPropagation();
          if (!this.isTransitioning) {
            this.handleUserInteraction();
            this.nextSlide();
          }
        }
      };
      
      // Add event listener to window for better capture
      window.addEventListener('keydown', this.keyboardHandler, true);
    }

    // Pause on hover (optional)
    const slideshowContainer = document.querySelector('#slideshow-view .slideshow-container');
    if (slideshowContainer) {
      slideshowContainer.addEventListener('mouseenter', () => this.pause());
      slideshowContainer.addEventListener('mouseleave', () => {
        if (this.imagesLoaded && !this.autoPlayPaused) {
          this.startAutoPlay();
        }
      });
    }
  },

  preloadImages() {
    const imagePromises = [];
    this.slides.forEach((slide) => {
      const img = slide.querySelector('img');
      if (img && img.src) {
        const promise = new Promise((resolve, reject) => {
          if (img.complete) {
            resolve();
          } else {
            img.onload = resolve;
            img.onerror = resolve; // Continue even if image fails to load
          }
        });
        imagePromises.push(promise);
      }
    });
    return Promise.all(imagePromises);
  },

  startAutoPlay() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    // Only start if images are loaded, not currently transitioning, and not paused by user
    if (this.imagesLoaded && !this.isTransitioning && !this.autoPlayPaused) {
      this.intervalId = setInterval(() => {
        if (!this.isTransitioning && !this.autoPlayPaused) {
          this.nextSlide();
        }
      }, this.slideDuration);
    }
  },

  handleUserInteraction() {
    // Pause auto-play when user interacts
    this.autoPlayPaused = true;
    this.pause();

    // Clear any existing inactivity timer
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
    }

    // Set timer to resume auto-play after inactivity period
    this.inactivityTimer = setTimeout(() => {
      this.autoPlayPaused = false;
      if (this.imagesLoaded) {
        this.startAutoPlay();
      }
    }, this.inactivityDelay);
  },

  pause() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  },

  nextSlide() {
    if (this.isTransitioning) return; // Don't advance if transitioning
    
    if (this.currentSlide < this.slides.length - 1) {
      this.goToSlide(this.currentSlide + 1);
    } else {
      // Last slide - show continue button and stop auto-play
      this.complete();
    }
  },

  previousSlide() {
    if (this.isTransitioning) return; // Don't go back if transitioning
    
    if (this.currentSlide > 0) {
      this.goToSlide(this.currentSlide - 1);
    } else {
      // First slide - loop to last slide
      this.goToSlide(this.slides.length - 1);
    }
  },

  goToSlide(index) {
    if (index < 0 || index >= this.slides.length) return;
    if (this.isTransitioning) return; // Prevent overlapping transitions
    if (index === this.currentSlide) return; // Already on this slide

    // Set transitioning flag
    this.isTransitioning = true;

    // Determine direction
    const direction = index > this.currentSlide ? 'next' : 'prev';
    this.previousSlideIndex = this.currentSlide;
    this.currentSlide = index;

    const prevSlide = this.slides[this.previousSlideIndex];
    const nextSlide = this.slides[index];

    // Remove all transition classes first
    this.slides.forEach(slide => {
      slide.classList.remove('active', 'slide-in-left', 'slide-in-right', 'slide-out-left', 'slide-out-right');
    });

    // Apply transition classes based on direction
    if (direction === 'next') {
      // Current slide exits left, new slide enters from right
      prevSlide.classList.add('slide-out-left');
      nextSlide.classList.add('slide-in-right');
      // Small delay to ensure classes are applied before adding active
      requestAnimationFrame(() => {
        nextSlide.classList.add('active');
      });
    } else {
      // Current slide exits right, new slide enters from left
      prevSlide.classList.add('slide-out-right');
      nextSlide.classList.add('slide-in-left');
      // Small delay to ensure classes are applied before adding active
      requestAnimationFrame(() => {
        nextSlide.classList.add('active');
      });
    }

    // Clean up transition classes after animation completes
    setTimeout(() => {
      prevSlide.classList.remove('active', 'slide-out-left', 'slide-out-right');
      nextSlide.classList.remove('slide-in-left', 'slide-in-right');
      this.isTransitioning = false;
      
      // Restart auto-play after transition completes (only if not paused by user)
      if (!this.autoPlayPaused) {
        this.startAutoPlay();
      }
    }, 600); // Match CSS transition duration

    // Update indicators immediately
    this.indicators.forEach((indicator, i) => {
      indicator.classList.remove('active');
      if (i === index) {
        indicator.classList.add('active');
      }
    });
  },

  complete() {
    this.pause();
    sessionStorage.setItem('slideshowCompleted', 'true');
    
    // Trigger event for app.js to handle view transition
    const event = new CustomEvent('slideshowComplete');
    document.dispatchEvent(event);
  },

  skipToEnd() {
    // If already completed, skip directly to lookup view
    if (typeof App !== 'undefined' && App.showView) {
      App.showView('lookup');
    }
  }
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Slideshow.init());
} else {
  Slideshow.init();
}
