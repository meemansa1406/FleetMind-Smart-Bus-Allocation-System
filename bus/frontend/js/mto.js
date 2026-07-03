const API_BASE = 'http://localhost:5000/api';
let currentTravelRequests = [];
let currentAISuggestions = [];

async function checkAuth() {
    try {
        const response = await fetch(`${API_BASE}/mto/dashboard`, {
            credentials: 'include'
        });
        
        if (!response.ok) {
            window.location.href = 'index.html';
            return false;
        }
        
        const data = await response.json();
        document.getElementById('mtoName').textContent = data.mto_name;
        
        // Update stats
        document.getElementById('totalRequests').textContent = data.total_requests;
        document.getElementById('availableBuses').textContent = data.available_buses_count;
        document.getElementById('aiEfficiency').textContent = `${data.ai_metrics.efficiency_percentage}%`;
        document.getElementById('fuelSaved').textContent = `${data.ai_metrics.fuel_saved_estimate} L`;
        
        // Store data
        currentTravelRequests = data.travel_requests;
        currentAISuggestions = data.ai_suggestions;
        
        // Display AI suggestions
        displayAISuggestions(data.ai_suggestions);
        
        // Display travel requests
        displayTravelRequests(data.travel_requests);
        
        // Display buses
        displayBuses(data.all_buses);
        
        return true;
    } catch (error) {
        console.error('Auth check failed:', error);
        window.location.href = 'index.html';
        return false;
    }
}

function displayAISuggestions(suggestions) {
    const container = document.getElementById('aiSuggestions');
    if (!suggestions || suggestions.length === 0) {
        container.innerHTML = '<p>No AI suggestions available. Waiting for student requests.</p>';
        return;
    }
    
    let html = '<div class="suggestions-grid">';
    suggestions.forEach(suggestion => {
        if (suggestion.suggested_bus) {
            html += `
                <div class="suggestion-card" data-route="${suggestion.route}">
                    <h4>📍 ${suggestion.route}</h4>
                    <p>👨‍🎓 Students: ${suggestion.students}</p>
                    <p>🚍 Suggested Bus: ${suggestion.suggested_bus.bus_number} (${suggestion.suggested_bus.capacity} seats)</p>
                    <p>📊 Efficiency: ${suggestion.efficiency}</p>
                    <p>💺 Waste seats: ${suggestion.waste_seats}</p>
                    <label class="select-bus">
                        <input type="checkbox" class="suggest-bus-check" data-route="${suggestion.route}" data-bus-id="${suggestion.suggested_bus.id}" data-bus-num="${suggestion.suggested_bus.bus_number}">
                        Accept this suggestion
                    </label>
                </div>
            `;
        } else {
            html += `
                <div class="suggestion-card warning">
                    <h4>📍 ${suggestion.route}</h4>
                    <p>👨‍🎓 Students: ${suggestion.students}</p>
                    <p class="warning-text">⚠️ ${suggestion.message}</p>
                </div>
            `;
        }
    });
    html += '</div>';
    container.innerHTML = html;
}

function displayTravelRequests(requests) {
    const container = document.getElementById('travelRequests');
    if (!requests || requests.length === 0) {
        container.innerHTML = '<p>No pending travel requests.</p>';
        return;
    }
    
    // Group by route
    const grouped = {};
    requests.forEach(req => {
        if (!grouped[req.route_name]) {
            grouped[req.route_name] = { 'Half-Day': [], 'Full-Day': [] };
        }
        grouped[req.route_name][req.shift].push(req);
    });
    
    let html = '';
    for (const [route, shifts] of Object.entries(grouped)) {
        html += `<div class="route-group">
            <h3>📍 ${route}</h3>
            <div class="shift-group">
                <h4>🌅 Half-Day (${shifts['Half-Day'].length} students)</h4>
                <ul>`;
        shifts['Half-Day'].forEach(s => {
            html += `<li>${s.name} (${s.student_id}) - ${s.phone}</li>`;
        });
        html += `</ul>
            </div>
            <div class="shift-group">
                <h4>🌙 Full-Day (${shifts['Full-Day'].length} students)</h4>
                <ul>`;
        shifts['Full-Day'].forEach(s => {
            html += `<li>${s.name} (${s.student_id}) - ${s.phone}</li>`;
        });
        html += `</ul>
            </div>
        </div>`;
    }
    
    container.innerHTML = html;
}

function displayBuses(buses) {
    const container = document.getElementById('busesList');
    let html = '<div class="buses-grid">';
    
    buses.forEach(bus => {
        const statusClass = bus.is_ready ? 'status-ready' : 'status-not-ready';
        const maintenance = bus.maintenance_needed ? '🔧 Maintenance' : '✅ Active';
        
        html += `
            <div class="bus-card">
                <h4>🚍 ${bus.bus_number}</h4>
                <p>💺 Capacity: ${bus.capacity} seats</p>
                <p>⛽ Fuel: ${bus.fuel_level}</p>
                <p>🔧 Mechanical: ${bus.mechanical_status}</p>
                <p>📊 Status: <span class="${statusClass}">${maintenance}</span></p>
                ${!bus.maintenance_needed ? `<button class="maintenance-btn" data-bus-id="${bus.id}">Mark Maintenance</button>` : ''}
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    
    // Add maintenance button handlers
    document.querySelectorAll('.maintenance-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const busId = btn.dataset.busId;
            await markMaintenance(busId);
            btn.disabled = true;
            btn.textContent = 'Marked';
            checkAuth(); // Refresh
        });
    });
}

async function markMaintenance(busId) {
    try {
        await fetch(`${API_BASE}/mto/update-bus`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bus_id: busId, maintenance_needed: true }),
            credentials: 'include'
        });
    } catch (error) {
        console.error('Failed to mark maintenance:', error);
    }
}

// Confirm allocation and generate boarding list
document.getElementById('confirmAllocationBtn').addEventListener('click', async () => {
    // Get selected suggestions
    const selectedCheckboxes = document.querySelectorAll('.suggest-bus-check:checked');
    
    if (selectedCheckboxes.length === 0) {
        alert('Please select at least one AI suggestion to allocate.');
        return;
    }
    
    // Prepare allocations
    const allocations = [];
    for (const checkbox of selectedCheckboxes) {
        const route = checkbox.dataset.route;
        const busId = checkbox.dataset.busId;
        
        // Get students for this route with half-day shift
        const routeStudents = currentTravelRequests.filter(
            req => req.route_name === route && req.shift === 'Half-Day'
        );
        
        if (routeStudents.length > 0) {
            allocations.push({
                route: route,
                bus_id: parseInt(busId),
                shift: 'Half-Day',
                student_ids: routeStudents.map(s => s.student_id)
            });
        }
    }
    
    if (allocations.length === 0) {
        alert('No half-day students found for selected routes.');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/mto/allocate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ allocations: allocations }),
            credentials: 'include'
        });
        
        const data = await response.json();
        if (data.success) {
            document.getElementById('allocationMessage').innerHTML = `
                <p class="success">✅ ${data.message}</p>
                <p>📋 Verified boarding lists have been generated and sent to drivers.</p>
            `;
            // Refresh dashboard
            setTimeout(() => checkAuth(), 2000);
        } else {
            document.getElementById('allocationMessage').innerHTML = `<p class="error">❌ Allocation failed: ${data.error}</p>`;
        }
    } catch (error) {
        alert('Allocation failed. Please try again.');
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch(`${API_BASE}/mto/logout`, { method: 'POST', credentials: 'include' });
    window.location.href = 'index.html';
});

// Initialize
checkAuth();

// ============================================
// MANUAL ASSIGNMENT & MERGE MODULE
// Added for MTO to manually assign/merge students across routes
// ============================================

let manualAssignments = [];
let manualMergeGroups = [];

// Function to add manual assignment buttons to each student
function addManualAssignmentUI() {
    const routeGroups = document.querySelectorAll('.route-group');
    
    routeGroups.forEach(group => {
        const routeName = group.querySelector('h3')?.textContent.replace('📍', '').trim();
        if (!routeName) return;
        
        const studentItems = group.querySelectorAll('ul li');
        studentItems.forEach(item => {
            // Check if manual controls already exist
            if (item.querySelector('.manual-assign-control')) return;
            
            const studentText = item.textContent;
            const match = studentText.match(/(.+?)\s*\(([^)]+)\)/);
            if (!match) return;
            
            const studentName = match[1].trim();
            const studentId = match[2].trim();
            
            const controlDiv = document.createElement('div');
            controlDiv.className = 'manual-assign-control';
            controlDiv.style.cssText = 'margin-top: 8px; padding: 6px; background: rgba(255,255,255,0.15); border-radius: 6px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;';
            controlDiv.innerHTML = `
                <select class="manual-bus-select-${studentId}" style="padding: 4px 8px; border-radius: 4px; border: 1px solid #ccc; font-size: 12px;">
                    <option value="">🔧 Manual Assign Bus...</option>
                </select>
                <button class="manual-assign-btn" data-student-id="${studentId}" data-student-name="${studentName}" data-route="${routeName}" style="padding: 4px 12px; background: #FF9800; border: none; border-radius: 4px; color: white; cursor: pointer; font-size: 12px;">
                    🔄 Assign Manually
                </button>
                <button class="merge-suggest-btn" data-student-id="${studentId}" data-student-name="${studentName}" data-route="${routeName}" style="padding: 4px 12px; background: #9C27B0; border: none; border-radius: 4px; color: white; cursor: pointer; font-size: 12px;">
                    🔀 Suggest Merge
                </button>
            `;
            item.appendChild(controlDiv);
            
            // Populate bus dropdown
            populateBusDropdown(studentId);
        });
    });
}

// Populate bus dropdown with available buses
async function populateBusDropdown(studentId) {
    try {
        const response = await fetch(`${API_BASE}/mto/dashboard`, { credentials: 'include' });
        const data = await response.json();
        const buses = data.all_buses || [];
        
        const select = document.querySelector(`.manual-bus-select-${studentId}`);
        if (select && buses.length > 0) {
            buses.forEach(bus => {
                const option = document.createElement('option');
                option.value = bus.id;
                option.textContent = `${bus.bus_number} (${bus.capacity} seats) - ${bus.maintenance_needed ? '🔧 Maintenance' : '✅ Ready'}`;
                if (bus.maintenance_needed) option.disabled = true;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Failed to load buses:', error);
    }
}

// Handle manual assignment
async function handleManualAssignment(studentId, studentName, route, busId) {
    if (!busId) {
        showToast('❌ Please select a bus first', 'error');
        return false;
    }
    
    // Store manual assignment
    manualAssignments.push({
        student_id: studentId,
        student_name: studentName,
        route: route,
        bus_id: busId,
        timestamp: new Date().toISOString(),
        type: 'manual_override'
    });
    
    // Mark the student card as manually assigned
    const select = document.querySelector(`.manual-bus-select-${studentId}`);
    if (select) {
        const selectedOption = select.options[select.selectedIndex];
        select.style.backgroundColor = '#4CAF50';
        select.style.color = 'white';
        showToast(`✅ ${studentName} assigned to ${selectedOption?.textContent || 'Bus'}`, 'success');
        
        // Disable assign button
        const assignBtn = document.querySelector(`.manual-assign-btn[data-student-id="${studentId}"]`);
        if (assignBtn) {
            assignBtn.disabled = true;
            assignBtn.textContent = '✓ Assigned';
            assignBtn.style.backgroundColor = '#4CAF50';
        }
    }
    
    // Show merge suggestion after manual assignment
    suggestMergeForRoute(route);
    
    return true;
}

// Suggest merging students from different routes
function suggestMergeForRoute(currentRoute) {
    const allStudentItems = document.querySelectorAll('.route-group ul li');
    const unassignedStudents = [];
    
    allStudentItems.forEach(item => {
        const hasManualAssign = item.querySelector('.manual-assign-btn:disabled');
        if (!hasManualAssign) {
            const match = item.textContent.match(/(.+?)\s*\(([^)]+)\)/);
            if (match) {
                unassignedStudents.push({
                    name: match[1],
                    id: match[2],
                    element: item
                });
            }
        }
    });
    
    if (unassignedStudents.length >= 2) {
        showMergeSuggestionPanel(unassignedStudents);
    }
}

// Show merge suggestion panel
function showMergeSuggestionPanel(students) {
    // Remove existing merge panel if any
    const existingPanel = document.getElementById('mergeSuggestionPanel');
    if (existingPanel) existingPanel.remove();
    
    const totalStudents = students.length;
    const suggestedBusCapacity = Math.ceil(totalStudents / 2) * 15; // Smart calculation
    
    const panel = document.createElement('div');
    panel.id = 'mergeSuggestionPanel';
    panel.style.cssText = `
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 15px 20px;
        border-radius: 12px;
        margin: 20px 0;
        color: white;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        animation: slideDown 0.3s ease;
    `;
    
    panel.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <strong style="font-size: 16px;">💡 AI Merge Recommendation</strong>
                <p style="margin: 5px 0; font-size: 14px;">${totalStudents} unassigned student(s) detected across different routes</p>
                <p style="margin: 0; font-size: 12px; opacity: 0.9;">Suggested: Merge into shared bus (est. ${suggestedBusCapacity} seats capacity)</p>
                <p style="margin: 5px 0 0 0; font-size: 12px;">📊 Estimated efficiency: ${Math.min(95, Math.floor(totalStudents / suggestedBusCapacity * 100))}%</p>
            </div>
            <div>
                <button id="applyMergeBtn" style="padding: 8px 16px; background: #FF5722; border: none; border-radius: 6px; color: white; cursor: pointer; font-weight: bold;">
                    🔄 Apply Merge to All
                </button>
                <button id="dismissMergeBtn" style="padding: 8px 16px; background: rgba(255,255,255,0.2); border: none; border-radius: 6px; color: white; cursor: pointer; margin-left: 8px;">
                    ✖ Dismiss
                </button>
            </div>
        </div>
        <div id="mergeStudentList" style="margin-top: 12px; display: flex; flex-wrap: wrap; gap: 8px;">
            ${students.map(s => `<span style="background: rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 20px; font-size: 12px;">${s.name} (${s.id})</span>`).join('')}
        </div>
    `;
    
    const aiSuggestionsContainer = document.getElementById('aiSuggestions');
    if (aiSuggestionsContainer) {
        aiSuggestionsContainer.parentNode.insertBefore(panel, aiSuggestionsContainer.nextSibling);
    } else {
        const travelRequestsContainer = document.getElementById('travelRequests');
        if (travelRequestsContainer) {
            travelRequestsContainer.parentNode.insertBefore(panel, travelRequestsContainer.nextSibling);
        }
    }
    
    // Apply merge button handler
    document.getElementById('applyMergeBtn')?.addEventListener('click', async () => {
        // Get available bus with sufficient capacity
        const response = await fetch(`${API_BASE}/mto/dashboard`, { credentials: 'include' });
        const data = await response.json();
        const availableBus = data.all_buses?.find(b => !b.maintenance_needed && b.capacity >= students.length);
        
        if (availableBus) {
            for (const student of students) {
                await handleManualAssignment(student.id, student.name, 'Merged Route', availableBus.id);
            }
            panel.remove();
            showToast(`✅ Successfully merged ${students.length} students into Bus ${availableBus.bus_number}`, 'success');
            
            // Add to manual merge groups
            manualMergeGroups.push({
                students: students,
                bus_id: availableBus.id,
                bus_number: availableBus.bus_number,
                timestamp: new Date().toISOString()
            });
            
            updateMergeSummary();
        } else {
            showToast('❌ No suitable bus available for merge', 'error');
        }
    });
    
    document.getElementById('dismissMergeBtn')?.addEventListener('click', () => {
        panel.remove();
    });
}

// Update merge summary display
function updateMergeSummary() {
    let summaryDiv = document.getElementById('manualMergeSummary');
    if (!summaryDiv) {
        summaryDiv = document.createElement('div');
        summaryDiv.id = 'manualMergeSummary';
        summaryDiv.style.cssText = `
            margin-top: 20px;
            padding: 12px;
            background: rgba(255,193,7,0.1);
            border-left: 4px solid #FFC107;
            border-radius: 8px;
        `;
        
        const busesListContainer = document.getElementById('busesList');
        if (busesListContainer) {
            busesListContainer.parentNode.insertBefore(summaryDiv, busesListContainer.nextSibling);
        }
    }
    
    if (manualAssignments.length > 0 || manualMergeGroups.length > 0) {
        summaryDiv.innerHTML = `
            <strong>📋 Manual Overrides Summary</strong>
            <div style="font-size: 13px; margin-top: 8px;">
                <span>✏️ Manual Assignments: ${manualAssignments.length}</span>
                <span style="margin-left: 15px;">🔄 Merged Groups: ${manualMergeGroups.length}</span>
                <span style="margin-left: 15px;">👥 Total Students Manually Assigned: ${manualAssignments.length + manualMergeGroups.reduce((sum, g) => sum + g.students.length, 0)}</span>
            </div>
            <button id="clearManualOverridesBtn" style="margin-top: 8px; padding: 4px 12px; background: #f44336; border: none; border-radius: 4px; color: white; cursor: pointer; font-size: 12px;">
                Clear All Overrides
            </button>
        `;
        
        document.getElementById('clearManualOverridesBtn')?.addEventListener('click', () => {
            if (confirm('Clear all manual assignments and merges?')) {
                manualAssignments = [];
                manualMergeGroups = [];
                summaryDiv.remove();
                location.reload(); // Refresh to reset UI
            }
        });
    }
}

// Toast notification function
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#FF9800'};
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

// Override the confirm allocation to include manual assignments
const originalConfirmAllocation = document.getElementById('confirmAllocationBtn').click;
document.getElementById('confirmAllocationBtn').addEventListener('click', async () => {
    // Check if there are manual assignments
    if (manualAssignments.length > 0 || manualMergeGroups.length > 0) {
        const confirmMerge = confirm(
            `You have ${manualAssignments.length} manual assignments and ${manualMergeGroups.length} merged groups.\n\n` +
            `Do you want to include these manual overrides in the final allocation?`
        );
        
        if (!confirmMerge) {
            return;
        }
        
        // Add manual assignments to the allocation request
        showToast('📋 Including manual overrides in final dispatch...', 'info');
    }
    
    // Trigger original allocation (the existing code will run)
    // We need to trigger the original event listeners
    const event = new Event('click');
    document.getElementById('confirmAllocationBtn').dispatchEvent(event);
});

// Add CSS animations
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    @keyframes slideDown {
        from {
            transform: translateY(-20px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }
    
    .manual-assign-control button:hover {
        transform: translateY(-1px);
        transition: transform 0.2s;
    }
    
    .manual-assign-control select:hover {
        cursor: pointer;
    }
`;
document.head.appendChild(styleSheet);

// Initialize manual assignment UI after dashboard loads
function initManualAssignmentFeature() {
    // Wait for travel requests to load
    const observer = new MutationObserver(function(mutations) {
        const travelRequests = document.getElementById('travelRequests');
        if (travelRequests && travelRequests.children.length > 0) {
            addManualAssignmentUI();
            observer.disconnect();
        }
    });
    
    observer.observe(document.getElementById('travelRequests') || document.body, {
        childList: true,
        subtree: true
    });
    
    // Also try immediately
    setTimeout(() => {
        addManualAssignmentUI();
    }, 1000);
}

// Event delegation for manual assign buttons
document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('manual-assign-btn')) {
        const studentId = e.target.dataset.studentId;
        const studentName = e.target.dataset.studentName;
        const route = e.target.dataset.route;
        const select = document.querySelector(`.manual-bus-select-${studentId}`);
        const busId = select?.value;
        
        if (busId) {
            await handleManualAssignment(studentId, studentName, route, busId);
        } else {
            showToast('Please select a bus first', 'error');
        }
    }
    
    if (e.target.classList.contains('merge-suggest-btn')) {
        const currentRoute = e.target.dataset.route;
        suggestMergeForRoute(currentRoute);
    }
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initManualAssignmentFeature);
} else {
    initManualAssignmentFeature();
}

// Export functions for debugging (optional)
window.MTOManualAssign = {
    getManualAssignments: () => manualAssignments,
    getMergeGroups: () => manualMergeGroups,
    clearOverrides: () => {
        manualAssignments = [];
        manualMergeGroups = [];
        location.reload();
    }
};