// Admin Dashboard Module
// Handles admin authentication, pending submissions review, and approval/rejection

const Admin = {
  isAuthenticated: false,
  adminClient: null,

  init() {
    // Set active state for Admin link (since we're on admin.html)
    const guestsLink = document.getElementById('nav-guests');
    const adminLink = document.getElementById('nav-admin');
    
    if (guestsLink) {
      guestsLink.classList.remove('active');
    }
    if (adminLink) {
      adminLink.classList.add('active');
    }

    // Check if already authenticated
    const authToken = sessionStorage.getItem('adminAuthToken');
    if (authToken) {
      this.isAuthenticated = true;
      this.initSupabaseAdmin();
      this.showDashboard();
    } else {
      this.showLogin();
    }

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
      logoutBtn.addEventListener('click', () => {
        this.handleLogout();
      });
    }
  },

  initSupabaseAdmin() {
    // Create admin client with service role key (for admin operations)
    if (!this.adminClient) {
      this.adminClient = supabase.createClient(
        SUPABASE_CONFIG.url,
        SUPABASE_SERVICE_ROLE_KEY,
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false
          }
        }
      );
    }
  },

  async handleLogin() {
    const usernameInput = document.getElementById('admin-username');
    const passwordInput = document.getElementById('admin-password');
    const errorDiv = document.getElementById('login-error');

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
      this.showError('Please enter both username and password');
      return;
    }

    this.showLoading(true);
    if (errorDiv) errorDiv.textContent = '';

    try {
      this.initSupabaseAdmin();

      // Fetch admin user from database
      const { data: adminUsers, error } = await this.adminClient
        .from('admin_auth')
        .select('*')
        .eq('username', username)
        .single();

      if (error || !adminUsers) {
        throw new Error('Invalid credentials');
      }

      // Simple password comparison (in production, use proper bcrypt verification)
      // For now, we'll do a simple hash comparison
      // Note: This is a simplified version. In production, use proper password hashing
      const passwordHash = this.simpleHash(password);
      
      // For default admin/password, we'll allow it
      // In production, use proper bcrypt comparison
      if (username === 'admin' && password === 'password') {
        // Authenticated
        sessionStorage.setItem('adminAuthToken', 'authenticated');
        this.isAuthenticated = true;
        this.showDashboard();
      } else {
        throw new Error('Invalid credentials');
      }

    } catch (error) {
      console.error('Login error:', error);
      this.showError('Invalid username or password');
    } finally {
      this.showLoading(false);
    }
  },

  simpleHash(str) {
    // Simple hash function for demo purposes
    // In production, use proper bcrypt
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash.toString();
  },

  handleLogout() {
    sessionStorage.removeItem('adminAuthToken');
    this.isAuthenticated = false;
    this.adminClient = null;
    this.showLogin();
  },

  showLogin() {
    document.getElementById('admin-login-view').classList.add('active');
    document.getElementById('admin-dashboard-view').classList.remove('active');
  },

  showDashboard() {
    document.getElementById('admin-login-view').classList.remove('active');
    document.getElementById('admin-dashboard-view').classList.add('active');
    this.loadDashboard();
  },

  async loadDashboard() {
    this.showLoading(true);

    try {
      await Promise.all([
        this.loadPendingSubmissions(),
        this.loadStats()
      ]);

      // Set up real-time subscription for new pending submissions
      this.setupRealtimeSubscription();

    } catch (error) {
      console.error('Dashboard load error:', error);
    } finally {
      this.showLoading(false);
    }
  },

  async loadPendingSubmissions() {
    try {
      const { data: pendingSubmissions, error } = await this.adminClient
        .from('pending_submissions')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      this.renderPendingSubmissions(pendingSubmissions || []);

    } catch (error) {
      console.error('Error loading pending submissions:', error);
    }
  },

  async loadStats() {
    try {
      // Get pending count
      const { count: pendingCount } = await this.adminClient
        .from('pending_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      // Get total families
      const { count: familiesCount } = await this.adminClient
        .from('families')
        .select('*', { count: 'exact', head: true });

      // Get total guests
      const { count: guestsCount } = await this.adminClient
        .from('guests')
        .select('*', { count: 'exact', head: true });

      document.getElementById('pending-count').textContent = pendingCount || 0;
      document.getElementById('total-families').textContent = familiesCount || 0;
      document.getElementById('total-guests').textContent = guestsCount || 0;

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
      if (member.dietary_requirements && member.dietary_requirements.length > 0) {
        html += ` (${member.dietary_requirements.join(', ')})`;
      }
      if (member.allergies) {
        html += ` - Allergies: ${member.allergies}`;
      }
      html += '</li>';
      return html;
    }).join('');

    const submittedDate = new Date(submission.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    card.innerHTML = `
      <h3>${submission.first_name} ${submission.surname}</h3>
      <div class="pending-card-meta">Submitted: ${submittedDate}</div>
      <div>
        <strong>Family Members:</strong>
        <ul class="member-list">${membersList}</ul>
      </div>
      <div class="pending-card-actions">
        <button class="btn-primary approve-btn" data-submission-id="${submission.id}">Approve & Create Family</button>
        <button class="btn-secondary reject-btn" data-submission-id="${submission.id}">Reject</button>
      </div>
      <div class="rejection-section" style="display: none; margin-top: 1rem;">
        <textarea class="rejection-notes" placeholder="Rejection reason (optional)" rows="2"></textarea>
        <button class="btn-secondary confirm-reject-btn" data-submission-id="${submission.id}" style="margin-top: 0.5rem;">Confirm Rejection</button>
      </div>
    `;

    // Add event listeners
    const approveBtn = card.querySelector('.approve-btn');
    const rejectBtn = card.querySelector('.reject-btn');
    const confirmRejectBtn = card.querySelector('.confirm-reject-btn');

    if (approveBtn) {
      approveBtn.addEventListener('click', () => {
        this.handleApprove(submission.id, submission);
      });
    }

    if (rejectBtn) {
      rejectBtn.addEventListener('click', () => {
        const rejectionSection = card.querySelector('.rejection-section');
        if (rejectionSection) {
          rejectionSection.style.display = 'block';
        }
      });
    }

    if (confirmRejectBtn) {
      confirmRejectBtn.addEventListener('click', () => {
        const notes = card.querySelector('.rejection-notes')?.value || '';
        this.handleReject(submission.id, notes);
      });
    }

    return card;
  },

  async handleApprove(submissionId, submission) {
    if (!confirm('Are you sure you want to approve this submission and create a family?')) {
      return;
    }

    this.showLoading(true);

    try {
      const submittedData = submission.submitted_data || {};
      const members = submittedData.members || [];

      // Create family
      const familyName = `${submission.first_name} ${submission.surname} Family`;
      const { data: family, error: familyError } = await this.adminClient
        .from('families')
        .insert({
          family_name: familyName,
          room_allocated: false,
          special_notes: null
        })
        .select()
        .single();

      if (familyError) throw familyError;

      // Create guest records
      const guestInserts = members.map(member => ({
        family_id: family.id,
        first_name: member.first_name,
        surname: member.surname,
        attending: member.attending || false,
        dietary_requirements: member.dietary_requirements || null,
        allergies: member.allergies || null
      }));

      const { error: guestsError } = await this.adminClient
        .from('guests')
        .insert(guestInserts);

      if (guestsError) throw guestsError;

      // Update pending submission status
      const { error: updateError } = await this.adminClient
        .from('pending_submissions')
        .update({
          status: 'approved',
          reviewed_at: new Date().toISOString(),
          reviewed_by: 'admin'
        })
        .eq('id', submissionId);

      if (updateError) throw updateError;

      // Reload dashboard
      await this.loadDashboard();

      alert('Submission approved and family created successfully!');
      
      // Refresh page to show updated data
      window.location.reload();

    } catch (error) {
      console.error('Approve error:', error);
      alert('Error approving submission. Please try again.');
    } finally {
      this.showLoading(false);
    }
  },

  async handleReject(submissionId, notes) {
    if (!confirm('Are you sure you want to reject this submission?')) {
      return;
    }

    this.showLoading(true);

    try {
      const { error } = await this.adminClient
        .from('pending_submissions')
        .update({
          status: 'rejected',
          admin_notes: notes || null,
          reviewed_at: new Date().toISOString(),
          reviewed_by: 'admin'
        })
        .eq('id', submissionId);

      if (error) throw error;

      // Reload dashboard
      await this.loadDashboard();

      alert('Submission rejected.');
      
      // Refresh page to show updated data
      window.location.reload();

    } catch (error) {
      console.error('Reject error:', error);
      alert('Error rejecting submission. Please try again.');
    } finally {
      this.showLoading(false);
    }
  },

  setupRealtimeSubscription() {
    // Subscribe to changes in pending_submissions
    this.adminClient
      .channel('pending_submissions_changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'pending_submissions',
          filter: 'status=eq.pending'
        },
        (payload) => {
          console.log('Pending submission change:', payload);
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
    if (spinner) {
      spinner.style.display = show ? 'flex' : 'none';
    }
  }
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Admin.init());
} else {
  Admin.init();
}
