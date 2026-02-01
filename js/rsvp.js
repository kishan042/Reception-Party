// RSVP Module
// Handles RSVP submission for matched guests

const RSVP = {
  familyMembers: [],
  familyData: null,

  init() {
    const submitBtn = document.getElementById('submit-rsvp');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        this.handleSubmit();
      });
    }
  },

  render() {
    // Get data from sessionStorage
    const familyDataStr = sessionStorage.getItem('currentFamily');
    const membersStr = sessionStorage.getItem('familyMembers');

    if (!familyDataStr || !membersStr) {
      console.error('Family data not found');
      return;
    }

    this.familyData = JSON.parse(familyDataStr);
    this.familyMembers = JSON.parse(membersStr);

    // Update family name
    const familyNameEl = document.getElementById('family-name');
    if (familyNameEl) {
      familyNameEl.textContent = this.familyData.family_name || 'Your Family';
    }

    // Render member cards
    const membersList = document.getElementById('family-members-list');
    if (!membersList) return;

    membersList.innerHTML = '';

    this.familyMembers.forEach((member) => {
      const memberCard = this.createMemberCard(member);
      membersList.appendChild(memberCard);
    });
  },

  createMemberCard(member) {
    const card = document.createElement('div');
    card.className = 'member-card';
    card.dataset.guestId = member.id;

    const dietaryOptions = [
      { value: 'vegetarian', label: 'Vegetarian' },
      { value: 'vegan', label: 'Vegan' },
      { value: 'gluten-free', label: 'Gluten-free' },
      { value: 'dairy-free', label: 'Dairy-free' },
      { value: 'nut-free', label: 'Nut-free' },
      { value: 'halal', label: 'Halal' },
      { value: 'kosher', label: 'Kosher' },
      { value: 'none', label: 'None' }
    ];

    const dietarySelectOptions = dietaryOptions.map(opt => {
      const selected = member.dietary_requirements && member.dietary_requirements.includes(opt.value) ? 'selected' : '';
      return `<option value="${opt.value}" ${selected}>${opt.label}</option>`;
    }).join('');

    card.innerHTML = `
      <h3>${member.first_name} ${member.surname}</h3>
      <div class="form-group">
        <label>
          <input type="checkbox" class="attending-checkbox" ${member.attending === true ? 'checked' : ''} data-guest-id="${member.id}">
          Attending
        </label>
      </div>
      <div class="form-group">
        <label>Dietary Requirements:</label>
        <select class="dietary-select" multiple data-guest-id="${member.id}">
          ${dietarySelectOptions}
        </select>
        <small>Hold Ctrl/Cmd to select multiple</small>
      </div>
      <div class="form-group">
        <textarea class="allergies-input" placeholder="Allergies (optional)" data-guest-id="${member.id}" rows="2">${member.allergies || ''}</textarea>
      </div>
    `;

    return card;
  },

  collectRSVPData() {
    const rsvpData = [];

    this.familyMembers.forEach((member) => {
      const card = document.querySelector(`.member-card[data-guest-id="${member.id}"]`);
      if (!card) return;

      const attending = card.querySelector('.attending-checkbox')?.checked || false;
      const dietarySelect = card.querySelector('.dietary-select');
      const allergies = card.querySelector('.allergies-input')?.value.trim() || '';

      // Get selected dietary requirements
      const dietaryRequirements = [];
      if (dietarySelect) {
        Array.from(dietarySelect.selectedOptions).forEach(option => {
          if (option.value !== 'none') {
            dietaryRequirements.push(option.value);
          }
        });
      }

      rsvpData.push({
        id: member.id,
        attending: attending,
        dietary_requirements: dietaryRequirements.length > 0 ? dietaryRequirements : null,
        allergies: allergies || null
      });
    });

    return rsvpData;
  },

  async handleSubmit() {
    const errorDiv = document.getElementById('rsvp-error');
    if (errorDiv) errorDiv.textContent = '';

    const rsvpData = this.collectRSVPData();

    if (rsvpData.length === 0) {
      this.showError('No data to submit');
      return;
    }

    // Show loading
    this.showLoading(true);

    try {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      // Batch update all guests
      const updatePromises = rsvpData.map(guest => {
        return supabase
          .from('guests')
          .update({
            attending: guest.attending,
            dietary_requirements: guest.dietary_requirements,
            allergies: guest.allergies,
            updated_at: new Date().toISOString()
          })
          .eq('id', guest.id);
      });

      const results = await Promise.all(updatePromises);

      // Check for errors
      const hasError = results.some(result => result.error);
      if (hasError) {
        const errorResult = results.find(result => result.error);
        throw errorResult.error;
      }

      // Update sessionStorage with new data
      const updatedMembers = this.familyMembers.map(member => {
        const updated = rsvpData.find(g => g.id === member.id);
        if (updated) {
          return {
            ...member,
            attending: updated.attending,
            dietary_requirements: updated.dietary_requirements,
            allergies: updated.allergies
          };
        }
        return member;
      });

      sessionStorage.setItem('familyMembers', JSON.stringify(updatedMembers));
      sessionStorage.setItem('showDetailsAfterRefresh', 'true');

      // Refresh page to show updated data
      this.showLoading(false);
      window.location.reload();

    } catch (error) {
      console.error('RSVP submission error:', error);
      this.showLoading(false);
      this.showError('An error occurred. Please try again.');
    }
  },

  showError(message) {
    const errorDiv = document.getElementById('rsvp-error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
    }
  },

  showLoading(show) {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) {
      spinner.style.display = show ? 'flex' : 'none';
    }
  }
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => RSVP.init());
} else {
  RSVP.init();
}
