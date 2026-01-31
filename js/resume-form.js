// Resume Form Logic - Updated for Firebase v12
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js';
import { 
    collection, 
    addDoc, 
    doc, 
    getDoc, 
    updateDoc,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js';

let currentUser = null;
let isEditMode = false;
let editResumeId = null;
const skillsArray = [];

// Check authentication
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        console.log('User authenticated:', user.email);
        checkEditMode();
    } else {
        console.log('No user, redirecting to login');
        window.location.href = 'index.html';
    }
});

// Check if editing existing resume
async function checkEditMode() {
    editResumeId = localStorage.getItem('editResumeId');
    
    if (editResumeId) {
        isEditMode = true;
        const pageTitle = document.querySelector('h1');
        if (pageTitle) {
            pageTitle.textContent = 'Edit Resume';
        }
        await loadResumeData(editResumeId);
        localStorage.removeItem('editResumeId');
    } else {
        // Add initial sections for new resume
        addEducation();
        addExperience();
    }
}

// Load existing resume data
async function loadResumeData(id) {
    try {
        console.log('Loading resume data:', id);
        const docRef = doc(db, 'resumes', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            console.log('Resume data loaded:', data);
            populateForm(data);
        } else {
            alert('Resume not found!');
            window.location.href = 'dashboard.html';
        }
    } catch (error) {
        console.error('Error loading resume:', error);
        alert('Error loading resume data');
    }
}

// Populate form with existing data
function populateForm(data) {
    // Resume title
    const resumeTitleInput = document.getElementById('resumeTitle');
    if (resumeTitleInput) {
        resumeTitleInput.value = data.title || '';
    }
    
    // Personal info
    const pi = data.personalInfo || {};
    setValue('fullName', pi.fullName);
    setValue('email', pi.email);
    setValue('phone', pi.phone);
    setValue('location', pi.location);
    setValue('linkedin', pi.linkedin);
    setValue('summary', pi.summary);
    
    // Education
    if (data.education && data.education.length > 0) {
        data.education.forEach(edu => {
            addEducation(edu);
        });
    } else {
        addEducation();
    }
    
    // Experience
    if (data.experience && data.experience.length > 0) {
        data.experience.forEach(exp => {
            addExperience(exp);
        });
    } else {
        addExperience();
    }
    
    // Skills
    if (pi.skills && pi.skills.length > 0) {
        pi.skills.forEach(skill => {
            addSkillTag(skill);
        });
    }
    
    // Projects
    if (data.projects && data.projects.length > 0) {
        data.projects.forEach(proj => {
            addProject(proj);
        });
    }
    
    // Languages
    if (data.languages && data.languages.length > 0) {
        data.languages.forEach(lang => {
            addLanguage(lang);
        });
    }
    
    // Template
    if (data.template) {
        const templateRadio = document.querySelector(`input[name="template"][value="${data.template}"]`);
        if (templateRadio) {
            templateRadio.checked = true;
        }
    }
}

// Helper function to set input value
function setValue(id, value) {
    const element = document.getElementById(id);
    if (element && value) {
        element.value = value;
    }
}

// Add Education Section
window.addEducation = function(data = null) {
    const container = document.getElementById('educationContainer');
    if (!container) return;
    
    const section = document.createElement('div');
    section.className = 'dynamic-section';
    
    section.innerHTML = `
        <div class="dynamic-section-header">
            <h4>Education Entry</h4>
            <button type="button" class="btn btn-small btn-danger" onclick="this.closest('.dynamic-section').remove()">Remove</button>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Degree/Qualification *</label>
                <input type="text" class="edu-degree" value="${data?.degree || ''}" required>
            </div>
            <div class="form-group">
                <label>Institution *</label>
                <input type="text" class="edu-institution" value="${data?.institution || ''}" required>
            </div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Start Date *</label>
                <input type="month" class="edu-start" value="${data?.startDate || ''}" required>
            </div>
            <div class="form-group">
                <label>End Date (or leave blank if current)</label>
                <input type="month" class="edu-end" value="${data?.endDate || ''}">
            </div>
        </div>
    `;
    
    container.appendChild(section);
};

// Add Experience Section
window.addExperience = function(data = null) {
    const container = document.getElementById('experienceContainer');
    if (!container) return;
    
    const section = document.createElement('div');
    section.className = 'dynamic-section';
    
    section.innerHTML = `
        <div class="dynamic-section-header">
            <h4>Experience Entry</h4>
            <button type="button" class="btn btn-small btn-danger" onclick="this.closest('.dynamic-section').remove()">Remove</button>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Job Title *</label>
                <input type="text" class="exp-title" value="${data?.title || ''}" required>
            </div>
            <div class="form-group">
                <label>Company *</label>
                <input type="text" class="exp-company" value="${data?.company || ''}" required>
            </div>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Start Date *</label>
                <input type="month" class="exp-start" value="${data?.startDate || ''}" required>
            </div>
            <div class="form-group">
                <label>End Date (type "Present" if current)</label>
                <input type="text" class="exp-end" value="${data?.endDate || ''}" placeholder="2024-12 or Present">
            </div>
        </div>
        <div class="form-group">
            <label>Description/Responsibilities</label>
            <textarea class="exp-description" rows="4" placeholder="• Describe your key responsibilities\n• List your achievements\n• Highlight your impact">${data?.description || ''}</textarea>
        </div>
    `;
    
    container.appendChild(section);
};

// Skills management
const skillInput = document.getElementById('skillInput');
if (skillInput) {
    skillInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const skill = e.target.value.trim();
            if (skill) {
                addSkillTag(skill);
                e.target.value = '';
            }
        }
    });
}

function addSkillTag(skill) {
    if (skillsArray.includes(skill)) {
        console.log('Skill already added:', skill);
        return;
    }
    
    skillsArray.push(skill);
    const container = document.getElementById('skillsContainer');
    if (!container) return;
    
    const tag = document.createElement('div');
    tag.className = 'skill-tag';
    tag.innerHTML = `
        ${escapeHtml(skill)}
        <button type="button" data-skill="${escapeHtml(skill)}">×</button>
    `;
    
    // Add remove event listener
    tag.querySelector('button').addEventListener('click', function() {
        const skillToRemove = this.dataset.skill;
        removeSkill(skillToRemove);
    });
    
    container.appendChild(tag);
}

window.removeSkill = function(skill) {
    const index = skillsArray.indexOf(skill);
    if (index > -1) {
        skillsArray.splice(index, 1);
    }
    
    // Remove the tag from DOM
    const container = document.getElementById('skillsContainer');
    if (!container) return;
    
    const tags = container.querySelectorAll('.skill-tag');
    tags.forEach(tag => {
        if (tag.textContent.trim().startsWith(skill)) {
            tag.remove();
        }
    });
};

// Add Project Section
window.addProject = function(data = null) {
    const container = document.getElementById('projectsContainer');
    if (!container) return;
    
    const section = document.createElement('div');
    section.className = 'dynamic-section';
    
    section.innerHTML = `
        <div class="dynamic-section-header">
            <h4>Project/Certification Entry</h4>
            <button type="button" class="btn btn-small btn-danger" onclick="this.closest('.dynamic-section').remove()">Remove</button>
        </div>
        <div class="form-group">
            <label>Project/Certification Name *</label>
            <input type="text" class="proj-name" value="${data?.name || ''}" required>
        </div>
        <div class="form-group">
            <label>Description</label>
            <textarea class="proj-description" rows="3" placeholder="Describe the project or certification details">${data?.description || ''}</textarea>
        </div>
        <div class="form-group">
            <label>Link (Optional)</label>
            <input type="url" class="proj-link" value="${data?.link || ''}" placeholder="https://github.com/yourproject">
        </div>
    `;
    
    container.appendChild(section);
};

// Add Language Section
window.addLanguage = function(data = null) {
    const container = document.getElementById('languagesContainer');
    if (!container) return;
    
    const section = document.createElement('div');
    section.className = 'dynamic-section';
    
    section.innerHTML = `
        <div class="dynamic-section-header">
            <h4>Language Entry</h4>
            <button type="button" class="btn btn-small btn-danger" onclick="this.closest('.dynamic-section').remove()">Remove</button>
        </div>
        <div class="form-row">
            <div class="form-group">
                <label>Language *</label>
                <input type="text" class="lang-name" value="${data?.language || ''}" placeholder="e.g., English, Spanish" required>
            </div>
            <div class="form-group">
                <label>Proficiency *</label>
                <select class="lang-proficiency" required>
                    <option value="" ${!data?.proficiency ? 'selected' : ''}>Select proficiency</option>
                    <option value="Native" ${data?.proficiency === 'Native' ? 'selected' : ''}>Native</option>
                    <option value="Fluent" ${data?.proficiency === 'Fluent' ? 'selected' : ''}>Fluent</option>
                    <option value="Professional" ${data?.proficiency === 'Professional' ? 'selected' : ''}>Professional</option>
                    <option value="Intermediate" ${data?.proficiency === 'Intermediate' ? 'selected' : ''}>Intermediate</option>
                    <option value="Basic" ${data?.proficiency === 'Basic' ? 'selected' : ''}>Basic</option>
                </select>
            </div>
        </div>
    `;
    
    container.appendChild(section);
};

// Save Draft
const saveDraftBtn = document.getElementById('saveDraftBtn');
if (saveDraftBtn) {
    saveDraftBtn.addEventListener('click', async () => {
        await saveResume(true);
    });
}

// Form submission
const resumeForm = document.getElementById('resumeForm');
if (resumeForm) {
    resumeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveResume(false);
    });
}

// Save resume to Firestore
async function saveResume(isDraft) {
    // Validate required fields
    const resumeTitle = document.getElementById('resumeTitle').value.trim();
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    
    if (!resumeTitle || !fullName || !email) {
        alert('Please fill in all required fields (Resume Title, Full Name, and Email)!');
        return;
    }
    
    const resumeData = {
        userId: currentUser.uid,
        title: resumeTitle,
        personalInfo: {
            fullName: fullName,
            email: email,
            phone: document.getElementById('phone').value.trim(),
            location: document.getElementById('location').value.trim(),
            linkedin: document.getElementById('linkedin').value.trim(),
            summary: document.getElementById('summary').value.trim(),
            skills: [...skillsArray] // Copy array
        },
        education: getEducationData(),
        experience: getExperienceData(),
        projects: getProjectsData(),
        languages: getLanguagesData(),
        template: document.querySelector('input[name="template"]:checked')?.value || 'professional',
        updatedAt: new Date().toISOString()
    };

    console.log('Saving resume:', resumeData);

    try {
        if (isEditMode && editResumeId) {
            // Update existing resume
            await updateDoc(doc(db, 'resumes', editResumeId), resumeData);
            console.log('Resume updated successfully');
            
            if (isDraft) {
                showNotification('Draft saved successfully!', 'success');
            } else {
                showNotification('Resume updated successfully!', 'success');
                setTimeout(() => {
                    window.location.href = `preview-resume.html?id=${editResumeId}`;
                }, 1000);
            }
        } else {
            // Create new resume
            resumeData.createdAt = new Date().toISOString();
            const docRef = await addDoc(collection(db, 'resumes'), resumeData);
            console.log('Resume created with ID:', docRef.id);
            
            editResumeId = docRef.id;
            isEditMode = true;
            
            if (isDraft) {
                showNotification('Draft saved successfully!', 'success');
            } else {
                showNotification('Resume created successfully!', 'success');
                setTimeout(() => {
                    window.location.href = `preview-resume.html?id=${docRef.id}`;
                }, 1000);
            }
        }
    } catch (error) {
        console.error('Error saving resume:', error);
        showNotification('Error saving resume. Please try again.', 'error');
    }
}

// Helper functions to collect form data
function getEducationData() {
    const sections = document.querySelectorAll('#educationContainer .dynamic-section');
    return Array.from(sections).map(section => ({
        degree: section.querySelector('.edu-degree')?.value.trim() || '',
        institution: section.querySelector('.edu-institution')?.value.trim() || '',
        startDate: section.querySelector('.edu-start')?.value || '',
        endDate: section.querySelector('.edu-end')?.value || ''
    })).filter(edu => edu.degree && edu.institution); // Filter out empty entries
}

function getExperienceData() {
    const sections = document.querySelectorAll('#experienceContainer .dynamic-section');
    return Array.from(sections).map(section => ({
        title: section.querySelector('.exp-title')?.value.trim() || '',
        company: section.querySelector('.exp-company')?.value.trim() || '',
        startDate: section.querySelector('.exp-start')?.value || '',
        endDate: section.querySelector('.exp-end')?.value.trim() || '',
        description: section.querySelector('.exp-description')?.value.trim() || ''
    })).filter(exp => exp.title && exp.company); // Filter out empty entries
}

function getProjectsData() {
    const sections = document.querySelectorAll('#projectsContainer .dynamic-section');
    return Array.from(sections).map(section => ({
        name: section.querySelector('.proj-name')?.value.trim() || '',
        description: section.querySelector('.proj-description')?.value.trim() || '',
        link: section.querySelector('.proj-link')?.value.trim() || ''
    })).filter(proj => proj.name); // Filter out empty entries
}

function getLanguagesData() {
    const sections = document.querySelectorAll('#languagesContainer .dynamic-section');
    return Array.from(sections).map(section => ({
        language: section.querySelector('.lang-name')?.value.trim() || '',
        proficiency: section.querySelector('.lang-proficiency')?.value || ''
    })).filter(lang => lang.language && lang.proficiency); // Filter out empty entries
}

// Show notification
function showNotification(message, type = 'info') {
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
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

console.log('Resume form script loaded successfully!');