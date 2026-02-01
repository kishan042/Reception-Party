// Admin Dashboard Module
// Uses Supabase Auth for secure admin authentication
// Admin must be a user in Supabase Auth with admin role

const Admin = {
  isAuthenticated: false,

  init() {
    // Set active state for Admin link
    const guestsLink = document.getElementById('nav-guests');
    const adminLink = document.getElementById('nav-admin');
    
    if (guestsLink) guestsLink.classList.remove('active');
    if (adminLink) adminLink.classList.add('active');

    // Check if already authenticated via Supabase Auth
    this.checkAuthState();

    // Set up login form
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleLogin();
      });
    }

    // Set up logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => this.handleLogout());
    }
  },

  async checkAuthState() {
    const supabase = getSupabase();
    if (!supabase) return;

    const { data: { user } } = await supabase.auth.getUser();
    
    if (user && user.email === 'kishankoriya7@gmail.com') {
      // Admin user is logged in
      this.isAuthenticated = true;
      this.showDashboard();
    } else {
      this.showLogin();
    }
  },

  async handleLogin() {
    const emailInput = document.getElementById('admin-username');
    const passwordInput = document.getElementById('admin-password');
    const errorDiv = document.getElementById('login-error');

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      this.showError('Please enter both email and password');
      return;
    }

    this.showLoading(true);
    if (errorDiv) errorDiv.textContent = '';

    try {
      const supabase = getSupabase();
      if (!supabase) throw new Error('Supabase not initialized');

      // Sign in with Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      // Check if this is an admin user
      if (data.user && data.user.email === 'kishankoriya7@gmail.com') {
        this.isAuthenticated = true;
        this.showDashboard();
      } else {
        // Not an admin - sign out
        await supabase.auth.signOut();
        throw new Error('Not authorized as admin');
      }

    } catch (error) {
      console.error('Login error:', error);
      if (error.message.includes('Invalid login credentials')) {
        this.showError('Invalid email or password');
      } else if (error.message.includes('Not authorized')) {
        this.showError('This account is not authorized for admin access');
      } else {
        this.showError('Login failed. Please try again.');
      }
    } finally {
      this.showLoading(false);
    }
  },

  async handleLogout() {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut();
    }
    this.isAuthenticated = false;
    this.showLogin();
  },

  showLogin() {
    const loginView = document.getElementById('admin-login-view');
    const dashboardView = document.getElementById('admin-dashboard-view');
    if (loginView) loginView.classList.add('active');
    if (dashboardView) dashboardView.classList.remove('active');
  },

  showDashboard() {
    const loginView = document.getElementById('admin-login-view');
    const dashboardView = document.getElementById('admin-dashboard-view');
    if (loginView) loginView.classList.remove('active');
    if (dashboardView) dashboardView.classList.add('active');
    this.loadDashboard();
  },

  async loadDashboard() {
    this.showLoading(true);

    try {
      await Promise.all([
        this.loadPendingSubmissions(),
        this.loadStats()
      ]);
      this.setupRealtimeSubscription();
    } catch (error) {
      console.error('Dashboard load error:', error);
      this.showError('Failed to load dashboard. Check RLS policies.');
    } finally {
      this.showLoading(false);
    }
  },

  async loadPendingSubmissions() {
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      // Note: This requires RLS policy to allow admin users to read pending_submissions
      const { data: pendingSubmissions, error } = await supabase
        .from('pending_submissions')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      this.renderPendingSubmissions(pendingSubmissions || []);

    } catch (error) {
      console.error('Error loading pending submissions:', error);
      // Show message about RLS if data can't be loaded
      const pendingList = document.getElementById('pending-list');
      if (pendingList) {
        pendingList.innerHTML = '<p class="error-message">Unable to load data. Please ensure RLS policies allow admin access.</p>';
      }
    }
  },

  async loadStats() {
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const { count: pendingCount } = await supabase
        .from('pending_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      const { count: familiesCount } = await supabase
        .from('families')
        .select('*', { count: 'exact', head: true });

      const { count: guestsCount } = await supabase
        .from('guests')
        .select('*', { count: 'exact', head: true });

      const pendingEl = document.getElementById('pending-count');
      const familiesEl = document.getElementById('total-families');
      const guestsEl = document.getElementById('total-guests');

      if (pendingEl) pendingEl.textContent = pendingCount || 0;
      if (familiesEl) familiesEl.textContent = familiesCount || 0;
      if (guestsEl) guestsEl.textContent = guestsCount || 0;

    } catch (error) {
      console.error('Error loading stats:', error);
    }
  },

  renderPendingSubmissions(submissions) {
    const pendingList = document.getElementById('pending-list');
    const emptyState = document.getElementById('pending-empty');

    if (!pendingList) return;

    if (submissions.length === 0) {
      pendingList.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';
    pendingList.innerHTML = '';

    submissions.forEach(submission => {
      const card = this.createPendingCard(submission);
      pendingList.appendChild(card);
    });
  },

  createPendingCard(submission) {
    const card = document.createElement('div');
    card.className = 'pending-card';
    card.dataset.submissionId = submission.id;

    const submittedData = submission.submitted_data || {};
    const members = submittedData.members || [];

    const membersList = members.map(member => {
      let html = `<li><strong>${member.first_name} ${member.surname}</strong>`;
      html += ` - ${member.attending ? 'Attending' : 'Not Attending'}`;
      if (member.dietary_requirements?.length > 0) {
        html += ` (${member.dietary_requirements.join(', ')})`;
      }
      if (member.allergies) {
        html += ` - Allergies: ${member.allergies}`;
      }
      html += '</li>';
      return html;
    }).join('');

    const submittedDate = new Date(submission.created_at).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    card.innerHTML = `
      <h3>${submission.first_name} ${submission.surname}</h3>
      <div class="pending-card-meta">Submitted: ${submittedDate}</div>
      <div>
        <strong>Family Members:</strong>
        <ul class="member-list">${membersList}</ul>
      </div>
      <div class="pending-card-actions">
        <button class="btn-primary approve-btn">Approve & Create Family</button>
        <button class="btn-secondary reject-btn">Reject</button>
      </div>
      <div class="rejection-section" style="display: none; margin-top: 1rem;">
        <textarea class="rejection-notes" placeholder="Rejection reason (optional)" rows="2"></textarea>
        <button class="btn-secondary confirm-reject-btn" style="margin-top: 0.5rem;">Confirm Rejection</button>
      </div>
    `;

    // Event listeners
    card.querySelector('.approve-btn')?.addEventListener('click', () => 
      this.handleApprove(submission.id, submission));
    
    card.querySelector('.reject-btn')?.addEventListener('click', () => {
      card.querySelector('.rejection-section').style.display = 'block';
    });
    
    card.querySelector('.confirm-reject-btn')?.addEventListener('click', () => {
      const notes = card.querySelector('.rejection-notes')?.value || '';
      this.handleReject(submission.id, notes);
    });

    return card;
  },

  async handleApprove(submissionId, submission) {
    if (!confirm('Approve this submission and create a family?')) return;

    this.showLoading(true);
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const submittedData = submission.submitted_data || {};
      const members = submittedData.members || [];

      // Create family
      const { data: family, error: familyError } = await supabase
        .from('families')
        .insert({
          family_name: `${submission.first_name} ${submission.surname} Family`,
          room_allocated: false
        })
        .select()
        .single();

      if (familyError) throw familyError;

      // Create guests
      const guestInserts = members.map(m => ({
        family_id: family.id,
        first_name: m.first_name,
        surname: m.surname,
        attending: m.attending || false,
        dietary_requirements: m.dietary_requirements || null,
        allergies: m.allergies || null
      }));

      const { error: guestsError } = await supabase.from('guests').insert(guestInserts);
      if (guestsError) throw guestsError;

      // Update submission status
      const { error: updateError } = await supabase
        .from('pending_submissions')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: 'admin'
        })
        .eq('id', submissionId);

      if (updateError) throw updateError;

      alert('Approved! Family created successfully.');
      window.location.reload();

    } catch (error) {
      console.error('Approve error:', error);
      alert('Error: ' + error.message);
    } finally {
      this.showLoading(false);
    }
  },

  async handleReject(submissionId, notes) {
    if (!confirm('Reject this submission?')) return;

    this.showLoading(true);
    const supabase = getSupabase();
    if (!supabase) return;

    try {
      const { error } = await supabase
        .from('pending_submissions')
        .update({
          status: 'rejected',
          admin_notes: notes || null,
          reviewed_at: new Date().toISOString(),
          reviewed_by: 'admin'
        })
        .eq('id', submissionId);

      if (error) throw error;

      alert('Submission rejected.');
      window.location.reload();

    } catch (error) {
      console.error('Reject error:', error);
      alert('Error: ' + error.message);
    } finally {
      this.showLoading(false);
    }
  },

  setupRealtimeSubscription() {
    const supabase = getSupabase();
    if (!supabase) return;

    supabase
      .channel('pending_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'pending_submissions' },
        () => {
          this.loadPendingSubmissions();
          this.loadStats();
        }
      )
      .subscribe();
  },

  showError(message) {
    const errorDiv = document.getElementById('login-error');
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = 'block';
    }
  },

  showLoading(show) {
    const spinner = document.getElementById('loading-spinner');
    if (spinner) spinner.style.display = show ? 'flex' : 'none';
  }
};

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Admin.init());
} else {
  Admin.init();
}
