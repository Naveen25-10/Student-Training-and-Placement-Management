// Student Component Loader
async function loadComponent(id, url) {
    try {
        const response = await fetch(url);
        const html = await response.text();
        document.getElementById(id).innerHTML = html;
    } catch (error) {
        console.error(`Error loading component ${url}:`, error);
    }
}

// Router for SPA navigation
async function navigateTo(page, event) {
    if (event) {
        event.preventDefault();
        document.querySelectorAll('#sidebar ul li').forEach(li => li.classList.remove('active'));
        event.currentTarget.parentElement.classList.add('active');
    }

    showLoader();
    try {
        const response = await fetch(`pages/${page}.html`);
        if (!response.ok) throw new Error('Page not found');
        const html = await response.text();
        document.getElementById('main-content-area').innerHTML = html;
        
        // Update title (Optional, if we had a dedicated header element)
        // document.title = page.charAt(0).toUpperCase() + page.slice(1) + " - EduPlace";

        initPageScripts(page);
    } catch (error) {
        document.getElementById('main-content-area').innerHTML = `
            <div class="alert alert-danger">Error loading module: ${error.message}</div>
        `;
    }
    hideLoader();
}

function initPageScripts(page) {
    if (page === 'dashboard') {
        fetchStudentDashboardData();
    } else if (page === 'drives') {
        fetchStudentDrives();
    } else if (page === 'applications') {
        fetchStudentApplications();
    } else if (page === 'profile') {
        fetchMyProfile();
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    if (!localStorage.getItem('auth_token') || localStorage.getItem('user_role') !== 'student') {
        if(window.location.pathname.endsWith('index.html')) {
            window.location.href = '../login.html';
            return;
        }
    }

    if (document.getElementById('sidebar-container')) {
        showLoader();
        await loadComponent('sidebar-container', 'components/sidebar.html');
        await loadComponent('navbar-container', 'components/navbar.html');
        
        document.getElementById('sidebarCollapse')?.addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('active');
        });

        // Set user name in navbar
        const userName = localStorage.getItem('user_name') || 'Student';
        const nameEl = document.getElementById('user-name-display');
        if(nameEl) nameEl.innerText = userName;

        await navigateTo('dashboard');
        hideLoader();
    }
});

function showLoader() {
    const loader = document.getElementById('global-loader');
    if (loader) loader.style.display = 'flex';
}

function hideLoader() {
    const loader = document.getElementById('global-loader');
    if (loader) loader.style.display = 'none';
}

function showToast(message, type = 'success') {
    Swal.fire({
        toast: true,
        position: 'top-end',
        icon: type === 'danger' ? 'error' : type,
        title: message,
        showConfirmButton: false,
        timer: 3000
    });
}

function logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_role');
    window.location.href = '../login.html';
}

async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('auth_token');
    const headers = { ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    if (options.body && typeof options.body === 'string' && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(endpoint, { ...options, headers });
    if (res.status === 401 || res.status === 403) {
        logout();
        throw new Error('Unauthorized');
    }
    return res;
}

// DataTables Helper
function initDataTable(tableId) {
    if ($.fn.DataTable.isDataTable(tableId)) {
        $(tableId).DataTable().destroy();
    }
    $(tableId).DataTable({
        pageLength: 10,
        responsive: true
    });
}

// Student Specific Fetches
async function fetchStudentDashboardData() {
    try {
        const appsRes = await apiFetch('/api/applications');
        const apps = await appsRes.json();
        
        if(document.getElementById('student-apps-count')) {
            document.getElementById('student-apps-count').innerText = apps.length || 0;
            const offers = apps.filter(a => a.status === 'Offered').length;
            document.getElementById('student-offers-count').innerText = offers;
        }
    } catch(e) { console.error('Dashboard error', e); }
}

async function fetchStudentDrives() {
    try {
        const res = await apiFetch('/api/jobs');
        const data = await res.json();
        
        if ($.fn.DataTable.isDataTable('#student-drives-table')) {
            $('#student-drives-table').DataTable().destroy();
        }

        const tbody = document.getElementById('student-drives-table-body');
        if(!tbody) return;
        tbody.innerHTML = '';
        data.forEach(d => {
            tbody.innerHTML += `
                <tr>
                    <td>${d.company_name}</td>
                    <td>${d.job_role}</td>
                    <td>${d.package_lpa} LPA</td>
                    <td>${d.eligibility_cgpa}</td>
                    <td>${new Date(d.drive_date).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-sm btn-info text-white" onclick="applyForJob(${d.id})">Apply Now</button>
                    </td>
                </tr>
            `;
        });
        
        initDataTable('#student-drives-table');
    } catch(e) { console.error(e); }
}

async function applyForJob(jobId) {
    Swal.fire({
        title: 'Apply for Job?',
        text: "Are you sure you want to apply for this position?",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#10b981',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Yes, Apply'
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                // The student id is injected by the JWT token in the backend via authMiddleware!
                const res = await apiFetch('/api/applications', {
                    method: 'POST',
                    body: JSON.stringify({ job_id: jobId })
                });
                if(res.ok) {
                    showToast('Application Submitted successfully!');
                } else {
                    const error = await res.json();
                    showToast(error.error || 'Failed to apply', 'danger');
                }
            } catch(err) { showToast('Error applying for job', 'danger'); }
        }
    });
}

async function fetchStudentApplications() {
    try {
        const res = await apiFetch('/api/applications');
        const data = await res.json();
        
        if ($.fn.DataTable.isDataTable('#student-apps-table')) {
            $('#student-apps-table').DataTable().destroy();
        }

        const tbody = document.getElementById('student-apps-table-body');
        if(!tbody) return;
        tbody.innerHTML = '';
        data.forEach(a => {
            let badgeClass = 'badge-info';
            if (a.status === 'Offered') badgeClass = 'badge-success';
            if (a.status === 'Rejected') badgeClass = 'badge-danger';
            if (a.status === 'Shortlisted') badgeClass = 'badge-warning';

            tbody.innerHTML += `
                <tr>
                    <td>${a.company_name}</td>
                    <td>${a.job_role}</td>
                    <td>${new Date(a.application_date).toLocaleDateString()}</td>
                    <td><span class="badge ${badgeClass}">${a.status}</span></td>
                </tr>
            `;
        });
        
        initDataTable('#student-apps-table');
    } catch(e) { console.error(e); }
}

async function fetchMyProfile() {
    try {
        const res = await apiFetch('/api/my-profile');
        const data = await res.json();
        
        if(document.getElementById('p_name')) {
            document.getElementById('p_name').value = data.name;
            document.getElementById('p_roll').value = data.roll_number;
            document.getElementById('p_branch').value = data.branch;
            document.getElementById('p_cgpa').value = data.cgpa;
            document.getElementById('p_email').value = data.email;
            document.getElementById('p_phone').value = data.phone || '';
            document.getElementById('p_skills').value = data.skills || '';
            
            if(data.resume_path) {
                document.getElementById('resume-link').innerHTML = `<a href="/${data.resume_path}" target="_blank" class="btn btn-sm btn-outline-primary">View Current Resume</a>`;
            }
        }
    } catch(e) { console.error('Profile fetch error', e); }
}

document.addEventListener('submit', async (e) => {
    if (e.target && e.target.id === 'updateProfileForm') {
        e.preventDefault();
        
        const formData = new FormData();
        formData.append('phone', document.getElementById('p_phone').value);
        formData.append('skills', document.getElementById('p_skills').value);
        
        const resumeFile = document.getElementById('p_resume').files[0];
        if(resumeFile) formData.append('resume', resumeFile);
        
        try {
            // Can't use apiFetch for FormData directly without modifying headers to let browser set boundary
            const token = localStorage.getItem('auth_token');
            const res = await fetch('/api/my-profile', {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            
            if(res.ok) {
                showToast('Profile updated successfully!');
                fetchMyProfile();
            } else {
                showToast('Failed to update profile', 'danger');
            }
        } catch(err) { showToast('Error', 'danger'); }
    }

    // Change Password
    if (e.target && e.target.id === 'changePasswordForm') {
        e.preventDefault();
        const currentPassword = document.getElementById('current_password').value;
        const newPassword = document.getElementById('new_password').value;
        const confirmPassword = document.getElementById('confirm_new_password').value;

        if (newPassword !== confirmPassword) {
            return showToast('New passwords do not match', 'danger');
        }

        try {
            const res = await apiFetch('/api/auth/update-password', {
                method: 'PUT',
                body: JSON.stringify({ currentPassword, newPassword })
            });

            const data = await res.json();
            if (res.ok) {
                showToast('Password updated successfully!');
                e.target.reset();
            } else {
                showToast(data.error || 'Failed to update password', 'danger');
            }
        } catch(err) {
            showToast('Error', 'danger');
        }
    }
});
