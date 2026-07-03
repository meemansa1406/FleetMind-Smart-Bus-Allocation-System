const API_BASE = 'http://localhost:5000/api';

// Check authentication
async function checkAuth() {
    try {
        const response = await fetch(`${API_BASE}/student/dashboard`, {
            credentials: 'include'
        });
        
        if (!response.ok) {
            window.location.href = 'index.html';
            return false;
        }
        
        const data = await response.json();
        document.getElementById('studentName').textContent = data.student_name;
        document.getElementById('studentId').textContent = localStorage.getItem('studentId') || 'STU001';
        document.getElementById('studentRoute').textContent = data.available_routes[0] || 'Not assigned';
        
        // Set cutoff info
        document.getElementById('cutoffTime').textContent = data.cutoff_time;
        if (data.cutoff_passed) {
            document.getElementById('cutoffStatus').innerHTML = '⚠️ Cutoff time passed. Cannot submit new requests.';
            document.getElementById('submitBtn').disabled = true;
        } else {
            document.getElementById('cutoffStatus').innerHTML = '✅ You can submit requests before cutoff';
        }
        
        // Populate routes
        const routeSelect = document.getElementById('routeSelect');
        data.available_routes.forEach(route => {
            const option = document.createElement('option');
            option.value = route;
            option.textContent = route;
            routeSelect.appendChild(option);
        });
        
        // Display allocations
        if (data.allocations && data.allocations.length > 0) {
            displayAllocations(data.allocations);
        }
        
        return true;
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = 'index.html';
        return false;
    }
}

function displayAllocations(allocations) {
    const container = document.getElementById('allocationsList');
    if (allocations.length === 0) {
        container.innerHTML = '<p>No bus allocations yet. MTO will assign after cutoff.</p>';
        return;
    }
    
    let html = '<div class="allocations-grid">';
    allocations.forEach(alloc => {
        html += `
            <div class="allocation-card-mini">
                <h4>🚍 ${alloc.bus_number}</h4>
                <p><strong>Route:</strong> ${alloc.route_name}</p>
                <p><strong>Shift:</strong> ${alloc.shift}</p>
                <p><strong>Status:</strong> <span class="status-badge">${alloc.boarding_status}</span></p>
            </div>
        `;
    });
    html += '</div>';
    container.innerHTML = html;
}

// Submit travel request
document.getElementById('travelRequestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const route = document.getElementById('routeSelect').value;
    const shift = document.querySelector('input[name="shift"]:checked').value;
    
    try {
        const response = await fetch(`${API_BASE}/student/request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ route_name: route, shift }),
            credentials: 'include'
        });
        
        const data = await response.json();
        const messageDiv = document.getElementById('requestMessage');
        
        if (data.success) {
            messageDiv.innerHTML = '<p class="success">✅ Request submitted successfully!</p>';
            document.getElementById('travelRequestForm').reset();
        } else {
            messageDiv.innerHTML = `<p class="error">❌ ${data.error}</p>`;
        }
    } catch (error) {
        alert('Submission failed. Please try again.');
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch(`${API_BASE}/student/logout`, { method: 'POST', credentials: 'include' });
    window.location.href = 'index.html';
});

// Initialize
checkAuth();