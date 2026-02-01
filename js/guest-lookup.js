// Guest Lookup Module
// Handles name matching, email/password auth, and family data retrieval from Supabase

const GuestLookup = {
  init() {
    // Set up tab switching
    this.setupTabs();

    // Check for auth callback (email confirmation)
    this.checkAuthState();

    const lookupForm = document.getElementById('lookup-form');
    const continuePendingBtn = document.getElementById('continue-pending-btn');
    const loginForm = document.getElementById('login-form');
    const createAccountForm = document.getElementById('create-account-form');
    const skipAccountBtn = document.getElementById('skip-account-btn');

    if (lookupForm) {
      lookupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleLookup();
      });
    }

    if (continuePendingBtn) {
      continuePendingBtn.addEventListener('click', () => {
        this.handleNoMatch();
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleLogin();
      });
    }

    if (createAccountForm) {
      createAccountForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleCreateAccount();
      });
    }

    if (skipAccountBtn) {
      skipAccountBtn.addEventListener('click', () => {
        // Skip account creation and go to RSVP
        if (typeof App !== 'undefined' && App.showView) {
          App.showView('rsvp');
        }
      });
    }
  },

  async checkAuthState() {
    // Check if user is already logged in
    const supabase = getSupabase();
    if (!supabase) return;

    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      // User is logged in, check if they have a linked guest record
      const { data: guest } = await supabase
        .from('guests')
        .select('*, families(*)')
        .eq('auth_user_id', user.id)
        .single();

      if (guest) {
        // Store guest data and navigate to RSVP
        sessionStorage.setItem('currentGuest', JSON.stringify(guest));
        sessionStorage.setItem('currentFamily', JSON.stringify(guest.families));
        
        // Get all family members
        const { data: familyMembers } = await supabase
          .from('guests')
          .select('*')
          .eq('family_id', guest.family_id);
        
        sessionStorage.setItem('familyMembers', JSON.stringify(familyMembers || [guest]));
        sessionStorage.setItem('isPendingSubmission', 'false');
        
        // Auto-navigate if we're on lookup view
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('skipSlideshow') === 'true') {
          if (typeof App !== 'undefined' && App.showView) {
            App.showView('rsvp');
          }
        }
      }
    }
  },

  setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-tab');

        // Remove active class from all buttons and contents
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));

        // Add active class to clicked button and corresponding content
        button.classList.add('active');
        const targetContent = document.getElementById(`${targetTab}-tab`);
        if (targetContent) {
          targetContent.classList.add('active');
        }

        // Clear any error messages when switching tabs
        this.clearErrors();
        
        // Reset forms when switching tabs
        this.resetForms();
      });
    });
  },

  clearErrors() {
    const errorDivs = document.querySelectorAll('.error-message');
    errorDivs.forEach(div => {
      div.textContent = '';
      div.style.display = 'none';
    });
  },

  resetForms() {
    // Hide create account prompt and show lookup form
    const createAccountPrompt = document.getElementById('create-account-prompt');
    const lookupForm = document.getElementById('lookup-form');
    const noMatchDiv = document.getElementById('lookup-no-match');
    
    if (createAccountPrompt) createAccountPrompt.style.display = 'none';
    if (lookupForm) lookupForm.style.display = 'block';
    if (noMatchDiv) noMatchDiv.style.display = 'none';
  },

  async handleLogin() {
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const errorDiv = document.getElementById('login-error');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Clear previous errors
    if (errorDiv) {
      errorDiv.textContent = '';
      errorDiv.style.display = 'none';
    }

    if (!email || !password) {
      this.showLoginError('Please enter both email and password');
      return;
    }

    // Show loading
    this.showLoading(true);

    try {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      // Sign in with email/password
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) {
        throw error;
      }

      if (data.user) {
        // Find the guest record linked to this user
        const { data: guest, error: guestError } = await supabase
          .from('guests')
          .select('*, families(*)')
          .eq('auth_user_id', data.user.id)
          .single();

        if (guestError || !guest) {
          this.showLoading(false);
          this.showLoginError('No invitation linked to this account. Please use "Find Your Invite" first.');
          return;
        }

        // Store guest data
        sessionStorage.setItem('currentGuest', JSON.stringify(guest));
        sessionStorage.setItem('currentFamily', JSON.stringify(guest.families));
        
        // Get all family members
        const { data: familyMembers } = await supabase
          .from('guests')
          .select('*')
          .eq('family_id', guest.family_id);
        
        sessionStorage.setItem('familyMembers', JSON.stringify(familyMembers || [guest]));
        sessionStorage.setItem('isPendingSubmission', 'false');
        
        this.showLoading(false);
        if (typeof App !== 'undefined' && App.showView) {
          App.showView('rsvp');
        }
      }

    } catch (error) {
      console.error('Login error:', error);
      this.showLoading(false);
      
      if (error.message.includes('Invalid login credentials')) {
        this.showLoginError('Invalid email or password. Please try again.');
      } else if (error.message.includes('Email not confirmed')) {
        this.showLoginError('Please check your email and confirm your account first.');
      } else {
        this.showLoginError('An error occurred. Please try again.');
      }
    }
  },

  async handleCreateAccount() {
    const emailInput = document.getElementById('create-email');
    const passwordInput = document.getElementById('create-password');
    const errorDiv = document.getElementById('create-account-error');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Clear previous errors
    if (errorDiv) {
      errorDiv.textContent = '';
      errorDiv.style.display = 'none';
    }

    if (!email || !password) {
      this.showCreateAccountError('Please enter both email and password');
      return;
    }

    if (password.length < 6) {
      this.showCreateAccountError('Password must be at least 6 characters');
      return;
    }

    // Show loading
    this.showLoading(true);

    try {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      // Get the guest data from session storage
      const guestStr = sessionStorage.getItem('currentGuest');
      if (!guestStr) {
        throw new Error('Guest data not found');
      }
      const guest = JSON.parse(guestStr);

      // Create account
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
          emailRedirectTo: window.location.origin + window.location.pathname + '?skipSlideshow=true'
        }
      });

      if (error) {
        throw error;
      }

      if (data.user) {
        // Link the guest record to this user
        const { error: updateError } = await supabase
          .from('guests')
          .update({ 
            auth_user_id: data.user.id,
            email: email 
          })
          .eq('id', guest.id);

        if (updateError) {
          console.error('Error linking account:', updateError);
          // Don't throw - account was created, just couldn't link
        }

        // Update stored guest data
        guest.auth_user_id = data.user.id;
        guest.email = email;
        sessionStorage.setItem('currentGuest', JSON.stringify(guest));

        this.showLoading(false);

        // Check if email confirmation is required
        if (data.user.confirmed_at || data.session) {
          // Email confirmed or no confirmation needed - go to RSVP
          if (typeof App !== 'undefined' && App.showView) {
            App.showView('rsvp');
          }
        } else {
          // Email confirmation needed
          this.showCreateAccountSuccess('Account created! Please check your email to confirm, then you can login.');
        }
      }

    } catch (error) {
      console.error('Create account error:', error);
      this.showLoading(false);
      
      if (error.message.includes('already registered')) {
        this.showCreateAccountError('This email is already registered. Please login instead.');
      } else {
        this.showCreateAccountError('Failed to create account. Please try again.');
      }
    }
  },

  showLoginError(message) {
    const errorDiv = document.getElementById('login-error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
    }
  },

  showCreateAccountError(message) {
    const errorDiv = document.getElementById('create-account-error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
      errorDiv.className = 'error-message';
    }
  },

  showCreateAccountSuccess(message) {
    const errorDiv = document.getElementById('create-account-error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
      errorDiv.className = 'success-message';
    }
  },

  async handleLookup() {
    const firstNameInput = document.getElementById('first-name');
    const surnameInput = document.getElementById('surname');
    const errorDiv = document.getElementById('lookup-error');
    const noMatchDiv = document.getElementById('lookup-no-match');
    const createAccountPrompt = document.getElementById('create-account-prompt');

    const firstName = firstNameInput.value.trim();
    const surname = surnameInput.value.trim();

    // Clear previous errors
    if (errorDiv) errorDiv.textContent = '';
    if (noMatchDiv) noMatchDiv.style.display = 'none';
    if (createAccountPrompt) createAccountPrompt.style.display = 'none';

    if (!firstName || !surname) {
      this.showError('Please enter both first name and surname');
      return;
    }

    // Show loading
    this.showLoading(true);

    try {
      const supabase = getSupabase();
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      // Query for guest with case-insensitive matching
      const { data: guests, error } = await supabase
        .from('guests')
        .select('*')
        .ilike('first_name', firstName)
        .ilike('surname', surname)
        .limit(1);

      if (error) {
        throw error;
      }

      if (!guests || guests.length === 0) {
        // No match found - show no match message
        this.showLoading(false);
        if (noMatchDiv) {
          noMatchDiv.style.display = 'block';
        }
        // Store entered name for pending submission
        sessionStorage.setItem('pendingFirstName', firstName);
        sessionStorage.setItem('pendingSurname', surname);
        return;
      }

      // Match found - get guest and family data
      const guest = guests[0];
      
      // Fetch family
      const { data: family, error: familyError } = await supabase
        .from('families')
        .select('*')
        .eq('id', guest.family_id)
        .single();

      if (familyError) {
        throw familyError;
      }

      // Fetch all family members
      const { data: familyMembers, error: membersError } = await supabase
        .from('guests')
        .select('*')
        .eq('family_id', guest.family_id)
        .order('created_at');

      if (membersError) {
        throw membersError;
      }

      // Store in sessionStorage
      sessionStorage.setItem('currentGuest', JSON.stringify(guest));
      sessionStorage.setItem('currentFamily', JSON.stringify(family));
      sessionStorage.setItem('familyMembers', JSON.stringify(familyMembers));
      sessionStorage.setItem('isPendingSubmission', 'false');

      this.showLoading(false);

      // Check if guest already has an auth account linked
      if (guest.auth_user_id) {
        // Already linked - navigate to RSVP
        if (typeof App !== 'undefined' && App.showView) {
          App.showView('rsvp');
        }
      } else {
        // Not linked - show create account prompt
        this.showCreateAccountPrompt(guest);
      }

    } catch (error) {
      console.error('Lookup error:', error);
      this.showLoading(false);
      this.showError('An error occurred. Please try again.');
    }
  },

  handleNoMatch() {
    // Navigate to pending submission view
    if (typeof App !== 'undefined' && App.showView) {
      App.showView('pending');
    }
  },

  showCreateAccountPrompt(guest) {
    const lookupForm = document.getElementById('lookup-form');
    const noMatchDiv = document.getElementById('lookup-no-match');
    const createAccountPrompt = document.getElementById('create-account-prompt');
    const foundGuestName = document.getElementById('found-guest-name');

    // Hide lookup form and no match message
    if (lookupForm) lookupForm.style.display = 'none';
    if (noMatchDiv) noMatchDiv.style.display = 'none';

    // Show create account prompt
    if (createAccountPrompt) {
      createAccountPrompt.style.display = 'block';
    }

    // Update guest name
    if (foundGuestName) {
      foundGuestName.textContent = guest.first_name;
    }
  },

  showError(message) {
    const errorDiv = document.getElementById('lookup-error');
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
  document.addEventListener('DOMContentLoaded', () => GuestLookup.init());
} else {
  GuestLookup.init();
}
