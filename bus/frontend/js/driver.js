const API_BASE = 'http://localhost:5000/api';

async function checkAuth() {
    try {
        const response = await fetch(`${API_BASE}/driver/dashboard`, {
            credentials: 'include'
        });
        
        if (!response.ok) {
            window.location.href = 'index.html';
            return false;
        }
        
        const data = await response.json();
        document.getElementById('driverName').textContent = data.driver_name;
        document.getElementById('busNumber').textContent = data.bus.bus_number;
        document.getElementById('busCapacity').textContent = data.bus.capacity;
        
        // Get driver's assigned route
        const driverRoute = getDriverRoute(data.driver_name);
        document.getElementById('busRoute').textContent = driverRoute || 'Not assigned';
        
        // Get boarding list for this driver
        const allBoardingLists = JSON.parse(localStorage.getItem('driverBoardingLists') || '[]');
        const myBoardingList = allBoardingLists.filter(item => {
            const itemDriverRoute = driverToRoute[item.assignedDriver];
            return itemDriverRoute === driverRoute || item.assignedDriver === getDriverIdFromRoute(driverRoute);
        });
        
        if (myBoardingList.length > 0) {
            displayBoardingList(myBoardingList, driverRoute);
        } else {
            document.getElementById('boardingList').innerHTML = '<p>No boarding list assigned yet.</p>';
        }
        
        return true;
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = 'index.html';
        return false;
    }
}

// Helper functions for route-driver mapping
const driverRouteMapping = {
    'Mukhani': 'DRV001',
    'Rampur Road': 'DRV002',
    'Nawabi Road': 'DRV003',
    'Jolikot': 'DRV004',
    'Bhowali': 'DRV005',
    'Sattal': 'DRV006'
};

const routeToDriver = {
    'Mukhani': 'DRV001',
    'Rampur Road': 'DRV002',
    'Nawabi Road': 'DRV003',
    'Jolikot': 'DRV004',
    'Bhowali': 'DRV005',
    'Sattal': 'DRV006'
};

const driverToRoute = {
    'DRV001': 'Mukhani',
    'DRV002': 'Rampur Road',
    'DRV003': 'Nawabi Road',
    'DRV004': 'Jolikot',
    'DRV005': 'Bhowali',
    'DRV006': 'Sattal'
};

function getDriverRoute(driverName) {
    // Extract route from driver name or use mapping
    return 'Nawabi Road'; // Default, adjust based on your backend
}

function getDriverIdFromRoute(route) {
    return routeToDriver[route] || 'DRV001';
}

function displayBoardingList(students, driverRoute) {
    const container = document.getElementById('boardingList');
    
    // Separate merged students
    const mergedStudents = students.filter(s => s.isMerged);
    const regularStudents = students.filter(s => !s.isMerged);
    
    let html = '';
    
    // Show merge notification banner
    if (mergedStudents.length > 0) {
        const uniqueMerges = new Map();
        mergedStudents.forEach(student => {
            if (!uniqueMerges.has(student.mergedFromRoute)) {
                uniqueMerges.set(student.mergedFromRoute, student);
            }
        });
        
        uniqueMerges.forEach((student, route) => {
            html += `
                <div style="background: linear-gradient(135deg, #FF9800, #FF5722); color: white; padding: 15px; border-radius: 12px; margin-bottom: 20px; border-left: 4px solid #FFC107;">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                        <span style="font-size: 24px;">🔀</span>
                        <strong style="font-size: 16px;">MERGE NOTIFICATION</strong>
                    </div>
                    <p style="margin: 5px 0; font-size: 14px;">${mergedStudents.length} student(s) from ${route} have been merged into this bus.</p>
                    <p style="margin: 8px 0 0 0; font-size: 11px; opacity: 0.7;">⚠️ Please ensure all students from ${route} are on board</p>
                </div>
            `;
        });
    }
    
    html += '<div class="boarding-list">';
    
    // Display all students
    [...regularStudents, ...mergedStudents].forEach(student => {
        const isMerged = student.isMerged;
        const mergeBadge = isMerged ? `<span style="background: #9C27B0; color: white; padding: 2px 8px; border-radius: 12px; font-size: 10px; margin-left: 8px;">🔀 From ${student.mergedFromRoute}</span>` : '';
        
        html += `
            <div class="boarding-list-item" style="${isMerged ? 'border-left: 3px solid #FF9800; background: rgba(255,152,0,0.1);' : ''}">
                <div>
                    <strong>${student.studentName}</strong> ${mergeBadge}<br>
                    <small>ID: ${student.studentId} | Route: ${student.displayRoute || student.originalRoute} | Shift: ${student.shift}</small>
                    ${isMerged ? `<br><small style="color: #FF9800;">🔀 This student normally travels on ${student.mergedFromRoute} route</small>` : ''}
                </div>
                <button class="verify-btn" data-student-id="${student.studentId}">✓ Verify Boarding</button>
            </div>
        `;
    });
    
    html += '</div>';
    
    // Summary
    html += `
        <div style="background: rgba(255,255,255,0.1); padding: 12px; border-radius: 10px; margin-top: 15px;">
            <strong>📊 Boarding Summary</strong>
            <div style="display: flex; gap: 15px; margin-top: 8px; font-size: 13px;">
                <span>👥 Total Students: ${students.length}</span>
                ${mergedStudents.length > 0 ? `<span style="color: #FF9800;">🔀 Merged: ${mergedStudents.length}</span>` : ''}
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    
    // Add verify button handlers
    document.querySelectorAll('.verify-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const studentId = btn.dataset.studentId;
            await verifyStudent(studentId);
            btn.disabled = true;
            btn.textContent = '✓ Verified';
            btn.style.background = '#4CAF50';
        });
    });
}

async function verifyStudent(studentId) {
    try {
        const response = await fetch(`${API_BASE}/driver/verify-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id: studentId }),
            credentials: 'include'
        });
        
        const data = await response.json();
        if (data.success) {
            showToast(`✅ Student ${studentId} verified successfully!`, 'success');
        } else {
            showToast(`❌ Verification failed: ${data.error}`, 'error');
        }
    } catch (error) {
        showToast('❌ Connection error. Please try again.', 'error');
    }
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : '#f44336'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 10000;
        font-size: 14px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        animation: slideInRight 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add CSS animations
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(styleSheet);

// Update bus status
document.getElementById('busStatusForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const fuelLevel = document.getElementById('fuelLevel').value;
    const cleanliness = document.getElementById('cleanliness').value;
    const mechanicalStatus = document.getElementById('mechanicalStatus').value;
    const isReady = document.getElementById('busReady').checked;
    
    try {
        const response = await fetch(`${API_BASE}/driver/update-status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fuel_level: fuelLevel,
                cleanliness: cleanliness,
                mechanical_status: mechanicalStatus,
                is_ready: isReady
            }),
            credentials: 'include'
        });
        
        const data = await response.json();
        if (data.success) {
            showToast('✅ Bus status updated successfully!', 'success');
            document.getElementById('busStatusForm').reset();
        } else {
            showToast('❌ Update failed: ' + (data.error || 'Unknown error'), 'error');
        }
    } catch (error) {
        showToast('❌ Connection error. Please try again.', 'error');
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch(`${API_BASE}/driver/logout`, { method: 'POST', credentials: 'include' });
    window.location.href = 'index.html';
});

// Auto-refresh
let refreshInterval = setInterval(() => {
    checkAuth();
}, 10000);

window.addEventListener('beforeunload', () => {
    if (refreshInterval) clearInterval(refreshInterval);
});

checkAuth();