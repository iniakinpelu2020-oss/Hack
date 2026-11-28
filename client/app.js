// API Base URL
const API_URL = 'http://localhost:3000/api';

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await loadDashboard();
    await loadSQLData();
});

// Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    
    document.querySelectorAll('nav li').forEach(li => li.classList.remove('active'));
    event.target.closest('li').classList.add('active');

    if (sectionId === 'database') {
        loadSQLData();
    } else if (sectionId === 'dashboard') {
        loadDashboard();
    }
}

// Load Dashboard Stats
async function loadDashboard() {
    try {
        const response = await fetch(`${API_URL}/profiles`);
        const profiles = await response.json();
        
        document.getElementById('totalProfiles').textContent = profiles.length;
        document.getElementById('dataPoints').textContent = profiles.length * 5; // Mock metric
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Perform OSINT
async function performOSINT() {
    const username = document.getElementById('usernameInput').value.trim();
    if (!username) return alert('Please enter a username');

    const resultsContainer = document.getElementById('results');
    resultsContainer.innerHTML = '<p class="loading">Scanning networks...</p>';

    try {
        const response = await fetch(`${API_URL}/osint`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username })
        });

        const data = await response.json();
        
        resultsContainer.innerHTML = '';
        const card = document.createElement('div');
        card.className = 'card glass profile-card';
        card.innerHTML = `
            <div class="avatar">${username[0].toUpperCase()}</div>
            <div>
                <h4>${data.username}</h4>
                <p class="text-muted">@${data.username} • ${data.platform}</p>
                <small style="color: #10b981;">● Active</small>
            </div>
        `;
        resultsContainer.appendChild(card);
        
        // Refresh dashboard stats
        loadDashboard();
    } catch (error) {
        console.error('OSINT Error:', error);
        resultsContainer.innerHTML = '<p class="error">Error scanning profile.</p>';
    }
}

// Load SQL Data into Table
async function loadSQLData() {
    try {
        const response = await fetch(`${API_URL}/profiles`);
        const profiles = await response.json();
        
        const tbody = document.getElementById('sqlTableBody');
        tbody.innerHTML = '';
        
        profiles.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.id}</td>
                <td>${row.username}</td>
                <td>${row.email}</td>
                <td>${row.platform}</td>
                <td>${row.last_seen}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('Error loading SQL data:', error);
    }
}
