// Preview and PDF Generation Logic - Updated for Firebase v12
import { auth, db } from './firebase-config.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-firestore.js';

let resumeData = null;
let resumeId = null;

// Check authentication
onAuthStateChanged(auth, (user) => {
    if (user) {
        console.log('User authenticated:', user.email);
        loadResume();
    } else {
        console.log('No user, redirecting to login');
        window.location.href = 'index.html';
    }
});

// Get resume ID from URL
const urlParams = new URLSearchParams(window.location.search);
resumeId = urlParams.get('id');

if (!resumeId) {
    alert('No resume found!');
    window.location.href = 'dashboard.html';
}

// Load resume data
async function loadResume() {
    try {
        console.log('Loading resume:', resumeId);
        const docRef = doc(db, 'resumes', resumeId);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            resumeData = docSnap.data();
            console.log('Resume loaded:', resumeData);
            
            // Update page title
            const titleDisplay = document.getElementById('resumeTitleDisplay');
            if (titleDisplay) {
                titleDisplay.textContent = resumeData.title;
            }
            
            // Render resume
            renderResume();
        } else {
            alert('Resume not found!');
            window.location.href = 'dashboard.html';
        }
    } catch (error) {
        console.error('Error loading resume:', error);
        alert('Error loading resume');
        window.location.href = 'dashboard.html';
    }
}

// Render resume based on template
function renderResume() {
    const preview = document.getElementById('resumePreview');
    if (!preview) return;
    
    const html = generateResumeHTML(resumeData);
    preview.innerHTML = html;
}

// Generate resume HTML based on template
function generateResumeHTML(data) {
    const pi = data.personalInfo || {};
    const template = data.template || 'professional';
    
    let contactInfo = [pi.email];
    if (pi.phone) contactInfo.push(pi.phone);
    if (pi.location) contactInfo.push(pi.location);
    
    return `
        <div class="resume-container ${template}-template">
            <!-- Header -->
            <div class="resume-header">
                <h1>${escapeHtml(pi.fullName || 'Your Name')}</h1>
                <p class="contact-info">
                    ${contactInfo.map(info => escapeHtml(info)).join(' | ')}
                    ${pi.linkedin ? '<br>' + escapeHtml(pi.linkedin) : ''}
                </p>
            </div>

            <!-- Professional Summary -->
            ${pi.summary ? `
                <div class="resume-section">
                    <h2>PROFESSIONAL SUMMARY</h2>
                    <p>${escapeHtml(pi.summary)}</p>
                </div>
            ` : ''}

            <!-- Work Experience -->
            ${data.experience && data.experience.length > 0 ? `
                <div class="resume-section">
                    <h2>WORK EXPERIENCE</h2>
                    ${data.experience.map(exp => `
                        <div class="resume-item">
                            <div class="item-header">
                                <strong>${escapeHtml(exp.title)}</strong>
                                <span>${formatDate(exp.startDate)} - ${exp.endDate === 'Present' ? 'Present' : formatDate(exp.endDate)}</span>
                            </div>
                            <div class="item-subheader">${escapeHtml(exp.company)}</div>
                            ${exp.description ? `<p>${formatDescription(exp.description)}</p>` : ''}
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            <!-- Education -->
            ${data.education && data.education.length > 0 ? `
                <div class="resume-section">
                    <h2>EDUCATION</h2>
                    ${data.education.map(edu => `
                        <div class="resume-item">
                            <div class="item-header">
                                <strong>${escapeHtml(edu.degree)}</strong>
                                <span>${formatDate(edu.startDate)} - ${edu.endDate ? formatDate(edu.endDate) : 'Present'}</span>
                            </div>
                            <div class="item-subheader">${escapeHtml(edu.institution)}</div>
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            <!-- Skills -->
            ${pi.skills && pi.skills.length > 0 ? `
                <div class="resume-section">
                    <h2>SKILLS</h2>
                    <div class="skills-list">${pi.skills.map(skill => escapeHtml(skill)).join(' • ')}</div>
                </div>
            ` : ''}

            <!-- Projects & Certifications -->
            ${data.projects && data.projects.length > 0 ? `
                <div class="resume-section">
                    <h2>PROJECTS & CERTIFICATIONS</h2>
                    ${data.projects.map(proj => `
                        <div class="resume-item">
                            <strong>${escapeHtml(proj.name)}</strong>
                            ${proj.description ? `<p>${escapeHtml(proj.description)}</p>` : ''}
                            ${proj.link ? `<p class="project-link">${escapeHtml(proj.link)}</p>` : ''}
                        </div>
                    `).join('')}
                </div>
            ` : ''}

            <!-- Languages -->
            ${data.languages && data.languages.length > 0 ? `
                <div class="resume-section">
                    <h2>LANGUAGES</h2>
                    ${data.languages.map(lang => `
                        <div class="language-item">${escapeHtml(lang.language)} - ${escapeHtml(lang.proficiency)}</div>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;
}

// Format date from YYYY-MM to Month Year
function formatDate(dateString) {
    if (!dateString) return '';
    if (dateString.toLowerCase() === 'present') return 'Present';
    
    try {
        const [year, month] = dateString.split('-');
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${months[parseInt(month) - 1]} ${year}`;
    } catch (e) {
        return dateString;
    }
}

// Format description with line breaks
function formatDescription(desc) {
    if (!desc) return '';
    return escapeHtml(desc).replace(/\n/g, '<br>');
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}


// Delete button
const deleteAllBtn = document.getElementById('deleteAllBtn');

if (deleteAllBtn) {
    deleteAllBtn.addEventListener('click', () => {
        
        const confirmDelete = confirm("Are you sure you want to delete your resumes?");
        if (!confirmDelete) return;
        localStorage.removeItem('formgroup');
        window.location.reload();
    });
}


// Edit button
const editBtn = document.getElementById('editBtn');
if (editBtn) {
    editBtn.addEventListener('click', () => {
        localStorage.setItem('editResumeId', resumeId);
        window.location.href = 'create-resume.html';
    });
}

// Change template button
const changeTemplateBtn = document.getElementById('changeTemplateBtn');
if (changeTemplateBtn) {
    changeTemplateBtn.addEventListener('click', () => {
        window.location.href = `templates.html?resumeId=${resumeId}`;
    });
}

// Download PDF button
const downloadBtn = document.getElementById('downloadBtn');
if (downloadBtn) {
    downloadBtn.addEventListener('click', async () => {
        await downloadPDF();
    });
}

// Download PDF function
async function downloadPDF() {
    const button = document.getElementById('downloadBtn');
    if (!button) return;
    
    button.textContent = 'Preparing PDF...';
    button.disabled = true;
    
    try {
        // Check if libraries are loaded
        if (typeof window.jspdf === 'undefined' || typeof window.html2canvas === 'undefined') {
            console.log('PDF libraries not loaded, using print dialog');
            window.print();
            button.textContent = 'Download PDF';
            button.disabled = false;
            return;
        }
        
        const { jsPDF } = window.jspdf;
        const html2canvas = window.html2canvas;
        
        const resumeElement = document.getElementById('resumePreview');
        if (!resumeElement) {
            throw new Error('Resume preview element not found');
        }
        
        console.log('Generating PDF...');
        
        // Create canvas from HTML
        const canvas = await html2canvas(resumeElement, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });
        
        const imgData = canvas.toDataURL('image/png');
        
        // Create PDF
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        
        // Calculate dimensions to fit page
        const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
        const imgX = (pdfWidth - imgWidth * ratio) / 2;
        const imgY = 5; // Small margin from top
        
        pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
        
        // Generate filename from resume title
        const filename = `${resumeData.title.replace(/[^a-z0-9]/gi, '_')}.pdf`;
        pdf.save(filename);
        
        console.log('PDF generated successfully');
        button.textContent = 'Download PDF';
        button.disabled = false;
        
        showNotification('PDF downloaded successfully!', 'success');
    } catch (error) {
        console.error('PDF generation error:', error);
        
        // Fallback to print dialog
        console.log('Falling back to print dialog');
        window.print();
        
        button.textContent = 'Download PDF';
        button.disabled = false;
        
        showNotification('Opening print dialog...', 'info');
    }
}

// Load PDF libraries from CDN
function loadPDFLibraries() {
    // Check if already loaded
    if (window.jspdf && window.html2canvas) {
        console.log('PDF libraries already loaded');
        return;
    }
    
    console.log('Loading PDF libraries...');
    
    
    const jsPDFScript = document.createElement('script');
    jsPDFScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    jsPDFScript.onload = () => console.log('jsPDF loaded');
    jsPDFScript.onerror = () => console.error('Failed to load jsPDF');
    document.head.appendChild(jsPDFScript);
    
    
    const html2canvasScript = document.createElement('script');
    html2canvasScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    html2canvasScript.onload = () => console.log('html2canvas loaded');
    html2canvasScript.onerror = () => console.error('Failed to load html2canvas');
    document.head.appendChild(html2canvasScript);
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
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#17a2b8'};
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

// Load libraries on page load
loadPDFLibraries();

console.log('Preview script loaded successfully!');