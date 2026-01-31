// Dashboard Logic - Updated for Firebase v12
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js';
import { 
    collection, 
    query, 
    where, 
    getDocs, 
    deleteDoc, 
    doc,
    orderBy 
} from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js';

let allResumes = [];
let currentUser = null;

// Check authentication
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        console.log('User logged in:', user.email);
        
        // Display user email
        const userEmailElement = document.getElementById('userEmail');
        if (userEmailElement) {
            userEmailElement.textContent = user.displayName || user.email;
        }
        
        loadResumes();
    } else {
        console.log('No user logged in, redirecting...');
        window.location.href = 'index.html';
    }
});

// Logout functionality
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
            console.log('User logged out successfully');
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Logout error:', error);
            alert('Error logging out. Please try again.');
        }
    });
}

// Load resumes from Firestore
async function loadResumes() {
    try {
        console.log('Loading resumes for user:', currentUser.uid);
        
        // Query resumes collection for current user
        const q = query(
            collection(db, 'resumes'),
            where('userId', '==', currentUser.uid),
            orderBy('updatedAt', 'desc')
        );
        
        const querySnapshot = await getDocs(q);
        allResumes = [];
        
        querySnapshot.forEach((doc) => {
            allResumes.push({
                id: doc.id,
                ...doc.data()
            });
        });

        console.log('Loaded resumes:', allResumes.length);
        
        updateStats();
        displayResumes(allResumes);
    } catch (error) {
        console.error('Error loading resumes:', error);
        
        // If error is due to missing index, show helpful message
        if (error.code === 'failed-precondition') {
            console.error('Firestore index required. Creating index...');
            alert('Setting up database. Please wait a moment and refresh the page.');
        }
    }
}

// Update statistics
function updateStats() {
    const totalResumesElement = document.getElementById('totalResumes');
    const lastUpdatedElement = document.getElementById('lastUpdated');
    
    if (totalResumesElement) {
        totalResumesElement.textContent = allResumes.length;
    }
    
    if (lastUpdatedElement) {
        if (allResumes.length > 0) {
            const lastUpdated = new Date(allResumes[0].updatedAt);
            const now = new Date();
            const diffDays = Math.floor((now - lastUpdated) / (1000 * 60 * 60 * 24));
            
            if (diffDays === 0) {
                lastUpdatedElement.textContent = 'Today';
            } else if (diffDays === 1) {
                lastUpdatedElement.textContent = '1 day ago';
            } else if (diffDays < 7) {
                lastUpdatedElement.textContent = `${diffDays} days ago`;
            } else {
                lastUpdatedElement.textContent = lastUpdated.toLocaleDateString();
            }
        } else {
            lastUpdatedElement.textContent = 'Never';
        }
    }
}

// Display resumes in grid
function displayResumes(resumes) {
    const grid = document.getElementById('resumeGrid');
    const emptyState = document.getElementById('emptyState');

    if (!grid || !emptyState) return;

    if (resumes.length === 0) {
        grid.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }

    grid.style.display = 'grid';
    emptyState.style.display = 'none';
    grid.innerHTML = '';

    resumes.forEach(resume => {
        const card = createResumeCard(resume);
        grid.appendChild(card);
    });
}

// Create resume card element
function createResumeCard(resume) {
    const card = document.createElement('div');
    card.className = 'resume-card';
    
    const updatedDate = new Date(resume.updatedAt).toLocaleDateString();
    const templateName = capitalize(resume.template || 'professional');
    
    card.innerHTML = `
        <div class="resume-card-header">
            <h3>${escapeHtml(resume.title)}</h3>
            <span style="font-size: 1.5rem;">📄</span>
        </div>
        <div class="resume-card-meta">Template: ${templateName}</div>
        <div class="resume-card-meta">Updated: ${updatedDate}</div>
        <div class="resume-card-actions">
            <button class="btn btn-primary view-btn" data-id="${resume.id}">View</button>
            <button class="btn btn-secondary edit-btn" data-id="${resume.id}">Edit</button>
            <button class="btn btn-danger delete-btn" data-id="${resume.id}" data-title="${escapeHtml(resume.title)}">Delete</button>
        </div>
    `;
    
    // Add event listeners
    card.querySelector('.view-btn').addEventListener('click', () => viewResume(resume.id));
    card.querySelector('.edit-btn').addEventListener('click', () => editResume(resume.id));
    card.querySelector('.delete-btn').addEventListener('click', () => deleteResume(resume.id, resume.title));
    
    return card;
}

// Search functionality
const searchInput = document.getElementById('searchInput');
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        filterResumes();
    });
}

// Template filter
const templateFilter = document.getElementById('templateFilter');
if (templateFilter) {
    templateFilter.addEventListener('change', () => {
        filterResumes();
    });
}

// Filter resumes based on search and template
function filterResumes() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const templateValue = document.getElementById('templateFilter')?.value || '';
    
    let filtered = allResumes;
    
    // Filter by search term
    if (searchTerm) {
        filtered = filtered.filter(resume => {
            const titleMatch = resume.title.toLowerCase().includes(searchTerm);
            const skillsMatch = resume.personalInfo?.skills?.some(skill => 
                skill.toLowerCase().includes(searchTerm)
            );
            return titleMatch || skillsMatch;
        });
    }
    
    // Filter by template
    if (templateValue) {
        filtered = filtered.filter(resume => resume.template === templateValue);
    }
    
    displayResumes(filtered);
}

// View resume
function viewResume(id) {
    window.location.href = `preview-resume.html?id=${id}`;
}

// Edit resume
function editResume(id) {
    localStorage.setItem('editResumeId', id);
    window.location.href = 'create-resume.html';
}

// Delete resume
async function deleteResume(id, title) {
    if (!confirm(`Are you sure you want to delete "${title}"?\n\nThis action cannot be undone.`)) {
        return;
    }
    
    try {
        console.log('Deleting resume:', id);
        await deleteDoc(doc(db, 'resumes', id));
        
        console.log('Resume deleted successfully');
        await loadResumes();
        
        // Show success message
        showNotification('Resume deleted successfully!', 'success');
    } catch (error) {
        console.error('Error deleting resume:', error);
        showNotification('Error deleting resume. Please try again.', 'error');
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#28a745' : '#dc3545'};
        color: white;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Helper functions
function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add CSS for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

console.log('Dashboard script loaded successfully!');