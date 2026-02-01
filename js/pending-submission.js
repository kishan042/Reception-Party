// Pending Submission Module
// Handles unmatched guests submitting their details for review

const PendingSubmission = {
  memberCount: 0,

  init() {
    const pendingForm = document.getElementById('pending-form');
    const addMemberBtn = document.getElementById('add-member-btn');

    // Pre-fill name from lookup if available
    const pendingFirstName = sessionStorage.getItem('pendingFirstName');
    const pendingSurname = sessionStorage.getItem('pendingSurname');

    if (pendingFirstName) {
      const firstNameInput = document.getElementById('pending-first-name');
      if (firstNameInput) firstNameInput.value = pendingFirstName;
    }

    if (pendingSurname) {
      const surnameInput = document.getElementById('pending-surname');
      if (surnameInput) surnameInput.value = pendingSurname;
    }

    // Add first member card by default
    this.addMemberCard();

    if (addMemberBtn) {
      addMemberBtn.addEventListener('click', () => {
        this.addMemberCard();
      });
    }

    if (pendingForm) {
      pendingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleSubmit();
      });
    }
  },

  addMemberCard() {
    const membersList = document.getElementById('pending-members-list');
    if (!membersList) return;

    this.memberCount++;
    const memberId = `member-${this.memberCount}`;

    const memberCard = document.createElement('div');
    memberCard.className = 'pending-member-card';
    memberCard.dataset.memberId = memberId;

    memberCard.innerHTML = `
      <h3>Family Member ${this.memberCount}</h3>
      <div class="form-group">
        <input type="text" class="member-first-name" placeholder="First Name" required>
      </div>
      <div class="form-group">
        <input type="text" class="member-surname" placeholder="Surname" required>
      </div>
      <div class="form-group">
        <label>
          <input type="checkbox" class="member-attending"> Attending
        </label>
      </div>
      <div class="form-group">
        <label>Dietary Requirements:</label>
        <select class="member-dietary" multiple>
          <option value="vegetarian">Vegetarian</option>
          <option value="vegan">Vegan</option>
          <option value="gluten-free">Gluten-free</option>
          <option value="dairy-free">Dairy-free</option>
          <option value="nut-free">Nut-free</option>
          <option value="halal">Halal</option>
          <option value="kosher">Kosher</option>
          <option value="none">None</option>
        </select>
        <small>Hold Ctrl/Cmd to select multiple</small>
      </div>
      <div class="form-group">
        <textarea class="member-allergies" placeholder="Allergies (optional)" rows="2"></textarea>
      </div>
      ${this.memberCount > 1 ? '<button type="button" class="remove-member-btn btn-secondary">Remove</button>' : ''}
    `;

    membersList.appendChild(memberCard);

    // Add remove button functionality
    const removeBtn = memberCard.querySelector('.remove-member-btn');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        memberCard.remove();
        this.updateMemberNumbers();
      });
    }
  },

  updateMemberNumbers() {
    const cards = document.querySelectorAll('.pending-member-card');
    cards.forEach((card, index) => {
      const heading = card.querySelector('h3');
      if (heading) {
        heading.textContent = `Family Member ${index + 1}`;
      }
    });
  },

  collectMemberData(card) {
    const firstName = card.querySelector('.member-first-name')?.value.trim();
    const surname = card.querySelector('.member-surname')?.value.trim();
    const attending = card.querySelector('.member-attending')?.checked || false;
    const dietarySelect = card.querySelector('.member-dietary');
    const allergies = card.querySelector('.member-allergies')?.value.trim() || '';

    // Get selected dietary requirements
    const dietaryRequirements = [];
    if (dietarySelect) {
      Array.from(dietarySelect.selectedOptions).forEach(option => {
        dietaryRequirements.push(option.value);
      });
    }

    if (!firstName || !surname) {
      return null;
    }

    return {
      first_name: firstName,
      surname: surname,
      attending: attending,
      dietary_requirements: dietaryRequirements,
      allergies: allergies || null
    };
  },

  async handleSubmit() {
    const firstNameInput = document.getElementById('pending-first-name');
    const surnameInput = document.getElementById('pending-surname');
    const errorDiv = document.getElementById('pending-error');

    const firstName = firstNameInput?.value.trim();
    const surname = surnameInput?.value.trim();

    if (!firstName || !surname) {
      this.showError('Please enter your first name and surname');
      return;
    }

    // Collect all member data
    const memberCards = document.querySelectorAll('.pending-member-card');
    const members = [];

    for (const card of memberCards) {
      const memberData = this.collectMemberData(card);
      if (memberData) {
        members.push(memberData);
      }
    }

    if (members.length === 0) {
      this.showError('Please add at least one family member');
      return;
    }

    // Show loading
    this.showLoading(true);
    if (errorDiv) errorDiv.textContent = '';

    try {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      // Submit to pending_submissions table
      const { data, error } = await supabase
        .from('pending_submissions')
        .insert({
          first_name: firstName,
          surname: surname,
          status: 'pending',
          submitted_data: {
            members: members,
            submitted_at: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Store submission ID and mark as pending
      sessionStorage.setItem('pendingSubmissionId', data.id);
      sessionStorage.setItem('isPendingSubmission', 'true');
      sessionStorage.setItem('pendingSubmissionData', JSON.stringify({
        firstName: firstName,
        surname: surname,
        members: members
      }));
      sessionStorage.setItem('showDetailsAfterRefresh', 'true');

      // Refresh page to show updated status
      this.showLoading(false);
      window.location.reload();

    } catch (error) {
      console.error('Submission error:', error);
      this.showLoading(false);
      this.showError('An error occurred. Please try again.');
    }
  },

  showError(message) {
    const errorDiv = document.getElementById('pending-error');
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
  document.addEventListener('DOMContentLoaded', () => PendingSubmission.init());
} else {
  PendingSubmission.init();
}
