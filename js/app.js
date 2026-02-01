// Main App Controller
// Manages view transitions, state handling, and coordination between modules

const App = {
  currentView: 'slideshow',

  init() {
    // Check if we should show details view after refresh (e.g., after RSVP or pending submission)
    const showDetails = sessionStorage.getItem('showDetailsAfterRefresh') === 'true';
    
    if (showDetails) {
      // Clear the flag
      sessionStorage.removeItem('showDetailsAfterRefresh');
      // Show details view
      this.showView('details');
    } else {
      // Check if we should skip the slideshow (e.g., when coming from admin page)
      const urlParams = new URLSearchParams(window.location.search);
      const skipSlideshow = urlParams.get('skipSlideshow') === 'true';
      
      if (skipSlideshow) {
        // Skip slideshow and go directly to lookup
        this.showView('lookup');
      } else {
        // Always start with slideshow - ensure it's visible
        this.showView('slideshow');
      }
    }
    
    // Listen for slideshow completion
    document.addEventListener('slideshowComplete', () => {
      this.showView('lookup');
    });

    // Set up navigation links
    this.setupNavigation();

    // Set up view transitions
    this.setupViewTransitions();
  },

  setupNavigation() {
    // Set active state for Guests link (since we're on index.html)
    const guestsLink = document.getElementById('nav-guests');
    const adminLink = document.getElementById('nav-admin');
    
    if (guestsLink) {
      guestsLink.classList.add('active');
      
      guestsLink.addEventListener('click', (e) => {
        e.preventDefault();
        // If slideshow is active, complete it first, otherwise go to lookup
        if (this.currentView === 'slideshow') {
          // Trigger slideshow completion
          if (typeof Slideshow !== 'undefined') {
            Slideshow.complete();
          } else {
            this.showView('lookup');
          }
        } else {
          this.showView('lookup');
        }
      });
    }
    
    if (adminLink) {
      adminLink.addEventListener('click', (e) => {
        // Allow default navigation to admin.html
        // The admin page will set its own active state
      });
    }
  },

  initializeView() {
    // Check if we should skip the slideshow (e.g., when coming from admin page)
    const urlParams = new URLSearchParams(window.location.search);
    const skipSlideshow = urlParams.get('skipSlideshow') === 'true';
    
    if (skipSlideshow) {
      // Skip slideshow and go directly to lookup
      this.showView('lookup');
    } else {
      // Always start with slideshow view on page load
      // This ensures slideshow displays on every refresh
      // The slideshow will handle its own completion and trigger the next view
      this.showView('slideshow');
    }
  },

  setupViewTransitions() {
    // Handle any view-specific initialization
    // This is called whenever a view is shown
  },

  showView(viewName) {
    // Hide all views
    const views = document.querySelectorAll('.view');
    views.forEach(view => {
      view.classList.remove('active');
    });

    // Toggle body class for slideshow to prevent scrolling
    if (viewName === 'slideshow') {
      document.body.classList.add('slideshow-active');
    } else {
      document.body.classList.remove('slideshow-active');
    }

    // Show target view
    const targetView = document.getElementById(`${viewName}-view`);
    if (targetView) {
      targetView.classList.add('active');
      this.currentView = viewName;

      // Initialize view-specific functionality
      this.initializeViewContent(viewName);
    }
  },

  initializeViewContent(viewName) {
    switch (viewName) {
      case 'rsvp':
        if (typeof RSVP !== 'undefined') {
          RSVP.render();
        }
        break;

      case 'pending':
        if (typeof PendingSubmission !== 'undefined') {
          PendingSubmission.init();
        }
        break;

      case 'details':
        const isPending = sessionStorage.getItem('isPendingSubmission') === 'true';
        this.renderDetailsView(isPending);
        break;

      default:
        break;
    }
  },

  renderDetailsView(isPending) {
    const pendingSection = document.getElementById('pending-status-section');
    const rsvpSummary = document.getElementById('rsvp-summary-content');
    const roomAllocation = document.getElementById('room-allocation');
    const specialNotes = document.getElementById('special-notes');
    const specialNotesContent = document.getElementById('special-notes-content');
    const parkingInstructions = document.getElementById('parking-instructions');

    if (isPending) {
      // Show pending status
      if (pendingSection) {
        pendingSection.style.display = 'block';
      }

      // Show pending submission data
      const pendingDataStr = sessionStorage.getItem('pendingSubmissionData');
      if (pendingDataStr && rsvpSummary) {
        const pendingData = JSON.parse(pendingDataStr);
        let html = `<p><strong>Submitted by:</strong> ${pendingData.firstName} ${pendingData.surname}</p>`;
        html += '<h3>Family Members:</h3><ul>';
        pendingData.members.forEach(member => {
          html += `<li>${member.first_name} ${member.surname} - ${member.attending ? 'Attending' : 'Not Attending'}`;
          if (member.dietary_requirements && member.dietary_requirements.length > 0) {
            html += ` (${member.dietary_requirements.join(', ')})`;
          }
          if (member.allergies) {
            html += ` - Allergies: ${member.allergies}`;
          }
          html += '</li>';
        });
        html += '</ul>';
        rsvpSummary.innerHTML = html;
      }

      // Hide room allocation and special notes for pending
      if (roomAllocation) roomAllocation.style.display = 'none';
      if (specialNotes) specialNotes.style.display = 'none';

    } else {
      // Show matched guest details
      if (pendingSection) {
        pendingSection.style.display = 'none';
      }

      const familyDataStr = sessionStorage.getItem('currentFamily');
      const membersStr = sessionStorage.getItem('familyMembers');

      if (familyDataStr && membersStr) {
        const familyData = JSON.parse(familyDataStr);
        const members = JSON.parse(membersStr);

        // Show room allocation if applicable
        if (familyData.room_allocated && roomAllocation) {
          roomAllocation.style.display = 'block';
        }

        // Show special notes if available
        if (familyData.special_notes && specialNotes && specialNotesContent) {
          specialNotes.style.display = 'block';
          specialNotesContent.textContent = familyData.special_notes;
          
          // Check if special notes contain parking info
          if (familyData.special_notes.toLowerCase().includes('parking')) {
            if (parkingInstructions) {
              parkingInstructions.textContent = familyData.special_notes;
            }
          }
        }

        // Render RSVP summary
        if (rsvpSummary) {
          let html = '<ul class="rsvp-list">';
          members.forEach(member => {
            const status = member.attending === true ? 'Attending' : 
                          member.attending === false ? 'Not Attending' : 'Not Responded';
            html += `<li class="rsvp-item">`;
            html += `<strong>${member.first_name} ${member.surname}</strong> - ${status}`;
            
            if (member.dietary_requirements && member.dietary_requirements.length > 0) {
              html += `<br><span class="dietary-info">Dietary: ${member.dietary_requirements.join(', ')}</span>`;
            }
            
            if (member.allergies) {
              html += `<br><span class="allergy-info">Allergies: ${member.allergies}</span>`;
            }
            
            html += `</li>`;
          });
          html += '</ul>';
          rsvpSummary.innerHTML = html;
        }
      }
    }
  }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}
