// Simulated Database
const mockData = [
    { id: 1, username: 'john_doe', email: 'john@example.com', platform: 'Twitter', lastSeen: '2026-11-28' },
    { id: 2, username: 'jane_smith', email: 'jane@tech.io', platform: 'LinkedIn', lastSeen: '2026-11-27' },
    { id: 3, username: 'alex_99', email: 'alex@dev.net', platform: 'GitHub', lastSeen: '2026-11-26' }
];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadSQLData();
});

// Navigation
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    // Show selected
    document.getElementById(sectionId).classList.add('active');
    
    // Update sidebar active state
    document.querySelectorAll('nav li').forEach(li => li.classList.remove('active'));
    event.target.closest('li').classList.add('active');
}

// OSINT Simulation
function performOSINT() {
    const username = document.getElementById('usernameInput').value.trim();
    if (!username) return alert('Please enter a username');

    const resultsContainer = document.getElementById('results');
    resultsContainer.innerHTML = '<p class="loading">Scanning networks...</p>';

    // Simulate API delay
    setTimeout(() => {
        resultsContainer.innerHTML = '';
        
        // Generate fake profiles based on input
        const platforms = ['Twitter', 'Instagram', 'LinkedIn', 'GitHub'];
        platforms.forEach(platform => {
            const card = document.createElement('div');
            card.className = 'card glass profile-card';
            card.innerHTML = `
                <div class="avatar">${username[0].toUpperCase()}</div>
                <div>
                    <h4>${username}</h4>
                    <p class="text-muted">@${username} • ${platform}</p>
                    <small style="color: #10b981;">● Active</small>
                </div>
            `;
            resultsContainer.appendChild(card);
        });
    }, 1500);
}

// Load SQL Data into Table
function loadSQLData() {
    const tbody = document.getElementById('sqlTableBody');
    mockData.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.id}</td>
            <td>${row.username}</td>
            <td>${row.email}</td>
            <td>${row.platform}</td>
            <td>${row.lastSeen}</td>
        `;
        tbody.appendChild(tr);
    });
}
