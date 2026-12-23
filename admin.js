import { translate } from './language.js';

document.addEventListener('DOMContentLoaded', () => {
    const authArea = document.getElementById('auth-area');
    const dashboardArea = document.getElementById('dashboard-area');
    const passcodeField = document.getElementById('passcode-input');
    const loginBtn = document.getElementById('login-submit-btn');
    const loginError = document.getElementById('login-error');

    const totalStatVal = document.getElementById('stat-total');
    const volunteerStatVal = document.getElementById('stat-volunteers');
    const partnerStatVal = document.getElementById('stat-partners');
    const financialStatVal = document.getElementById('stat-financial');

    const rowsContainer = document.getElementById('signup-rows');
    const searchField = document.getElementById('filter-search');
    const roleField = document.getElementById('filter-role');

    const exportBtn = document.getElementById('btn-export-excel');
    const clearBtn = document.getElementById('btn-clear-all');

    // --- Authentication Security ---
    const CORRECT_PASSCODE = 'nativeground2026';

    const attemptLogin = () => {
        const enteredVal = passcodeField.value.trim();
        if (enteredVal === CORRECT_PASSCODE) {
            // Auth success
            sessionStorage.setItem('ng_admin_authenticated', 'true');
            showDashboard();
        } else {
            // Auth failure
            loginError.style.display = 'block';
            passcodeField.value = '';
            passcodeField.focus();
        }
    };

    loginBtn.addEventListener('click', attemptLogin);
    passcodeField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            attemptLogin();
        }
    });

    function showDashboard() {
        authArea.style.display = 'none';
        dashboardArea.style.display = 'block';
        renderDashboard();
    }

    // --- Load and Render Data ---
    let signupData = [];
    const malayalamDate = new Intl.DateTimeFormat('ml-IN', { dateStyle: 'medium', timeStyle: 'short' });

    function loadData() {
        signupData = JSON.parse(localStorage.getItem('nativeground_signups') || '[]');
        // Sort by date/id descending (newest first)
        signupData.sort((a, b) => b.id - a.id);
    }

    function renderDashboard() {
        loadData();
        calculateStats();
        applyFilters();
    }

    function calculateStats() {
        totalStatVal.textContent = signupData.length;
        volunteerStatVal.textContent = signupData.filter(d => d.role === 'Become a Volunteer').length;
        partnerStatVal.textContent = signupData.filter(d => d.role === 'Partner with Native Ground').length;
        financialStatVal.textContent = signupData.filter(d => d.role === 'Offer financial support').length;
    }

    function applyFilters() {
        const searchVal = searchField.value.toLowerCase().trim();
        const selectedRole = roleField.value;

        const filtered = signupData.filter(d => {
            const matchesSearch =
                !searchVal ||
                d.name.toLowerCase().includes(searchVal) ||
                d.email.toLowerCase().includes(searchVal) ||
                d.mobile.toLowerCase().includes(searchVal) ||
                d.city.toLowerCase().includes(searchVal) ||
                d.district.toLowerCase().includes(searchVal) ||
                d.state.toLowerCase().includes(searchVal) ||
                d.country.toLowerCase().includes(searchVal);

            const matchesRole = !selectedRole || d.role === selectedRole;

            return matchesSearch && matchesRole;
        });

        renderRows(filtered);
    }

    function renderRows(data) {
        rowsContainer.innerHTML = '';

        if (data.length === 0) {
            rowsContainer.innerHTML = `
                <tr>
                    <td colspan="7" class="no-data">${translate('No signup entries found matching the filter parameters.')}</td>
                </tr>
            `;
            return;
        }

        data.forEach(item => {
            const tr = document.createElement('tr');

            let roleBadge = '';
            if (item.role === 'Become a Volunteer') {
                roleBadge = `<span class="badge badge-volunteer">${translate('Volunteer')}</span>`;
            } else if (item.role === 'Partner with Native Ground') {
                roleBadge = `<span class="badge badge-partner">${translate('Partner')}</span>`;
            } else {
                roleBadge = `<span class="badge badge-finance">${translate('Finance Support')}</span>`;
            }

            const date = document.documentElement.lang === 'ml' && Number.isFinite(item.id)
                ? malayalamDate.format(item.id)
                : item.date;

            tr.innerHTML = `
                <td style="font-weight: 600; color: var(--white);">${escapeHTML(item.name)}</td>
                <td>${escapeHTML(item.mobile)}</td>
                <td><a href="mailto:${escapeHTML(item.email)}" style="color: var(--accent); text-decoration: none;">${escapeHTML(item.email)}</a></td>
                <td>${roleBadge}</td>
                <td>${escapeHTML(item.city)}, ${escapeHTML(item.district)}, ${escapeHTML(item.state)}, ${escapeHTML(item.country)}</td>
                <td style="font-size: 0.85rem; opacity: 0.75;">${escapeHTML(date)}</td>
                <td style="text-align: center;">
                    <button class="btn-delete" data-id="${item.id}">${translate('Delete')}</button>
                </td>
            `;

            rowsContainer.appendChild(tr);
        });

        // Attach delete listeners
        rowsContainer.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetId = parseInt(e.target.getAttribute('data-id'));
                if (confirm(translate('Are you sure you want to delete this applicant record?'))) {
                    deleteRecord(targetId);
                }
            });
        });
    }

    function deleteRecord(id) {
        let localData = JSON.parse(localStorage.getItem('nativeground_signups') || '[]');
        localData = localData.filter(d => d.id !== id);
        localStorage.setItem('nativeground_signups', JSON.stringify(localData));
        renderDashboard();
    }

    // --- Reset Database ---
    clearBtn.addEventListener('click', () => {
        if (confirm(translate('CRITICAL WARNING: This will permanently wipe all local applicant signups from this browser. This action cannot be undone. Do you wish to proceed?'))) {
            localStorage.removeItem('nativeground_signups');
            renderDashboard();
        }
    });

    // --- Filters and Search Triggers ---
    searchField.addEventListener('input', applyFilters);
    roleField.addEventListener('change', applyFilters);
    document.addEventListener('nativeground:languagechange', () => {
        if (sessionStorage.getItem('ng_admin_authenticated') === 'true') applyFilters();
    });

    if (sessionStorage.getItem('ng_admin_authenticated') === 'true') {
        showDashboard();
    }

    // --- Export to Excel (CSV) ---
    exportBtn.addEventListener('click', () => {
        if (signupData.length === 0) {
            alert(translate('There is no applicant data available to export.'));
            return;
        }

        // Construct CSV format
        const headers = ['Submission Date', 'Full Name', 'Mobile Number', 'Email Address', 'Selected Role/Tier', 'Village/City', 'District', 'State', 'Country'];
        const csvRows = [headers.join(',')];

        signupData.forEach(item => {
            const row = [
                item.date,
                item.name,
                item.mobile,
                item.email,
                item.role,
                item.city,
                item.district,
                item.state,
                item.country
            ].map(val => `"${val.replace(/"/g, '""')}"`); // Escape quotes and wrap in quotes

            csvRows.push(row.join(','));
        });

        const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + csvRows.join('\n');
        const encodedUri = encodeURI(csvContent);
        const downloadLink = document.createElement('a');

        downloadLink.setAttribute('href', encodedUri);
        downloadLink.setAttribute('download', `Native_Ground_Community_Signups_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
    });

    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/&/g, '&amp;')
                  .replace(/</g, '&lt;')
                  .replace(/>/g, '&gt;')
                  .replace(/"/g, '&quot;')
                  .replace(/'/g, '&#039;');
    }
});
