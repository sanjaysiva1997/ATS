// ========== STATE MANAGEMENT ==========
let allJobs = [];
let filteredJobs = [];
let currentJobId = null;
let currentCandidates = [];

// ========== DOM ELEMENTS ==========
const jobsList = document.getElementById('jobsList');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const jobsCount = document.getElementById('jobsCount');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const candidateModal = document.getElementById('candidateModal');
const modalClose = document.getElementById('modalClose');

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
    loadJobs();
    
    // Event listeners
    searchInput?.addEventListener('input', filterJobs);
    sortSelect?.addEventListener('change', sortJobs);
    modalClose?.addEventListener('click', closeModal);
    candidateModal?.addEventListener('click', (e) => {
        if (e.target === candidateModal) closeModal();
    });
});

// ========== FETCH AND LOAD JOBS ==========
async function loadJobs() {
    try {
        loadingState.style.display = 'flex';
        jobsList.innerHTML = '';
        emptyState.style.display = 'none';
        
        const response = await fetch('/api/recruiter/jobs', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (!data.success) {
            showError('Failed to load jobs');
            loadingState.style.display = 'none';
            return;
        }
        
        allJobs = data.data || [];
        filteredJobs = [...allJobs];
        
        loadingState.style.display = 'none';
        
        if (allJobs.length === 0) {
            emptyState.style.display = 'block';
        } else {
            displayJobs(filteredJobs);
        }
    } catch (error) {
        console.error('Error loading jobs:', error);
        showError('Error loading jobs');
        loadingState.style.display = 'none';
    }
}

// ========== DISPLAY JOBS ==========
function displayJobs(jobs) {
    jobsList.innerHTML = '';
    jobsCount.textContent = `${jobs.length} job${jobs.length !== 1 ? 's' : ''}`;
    
    jobs.forEach(job => {
        const jobCard = createJobCard(job);
        jobsList.appendChild(jobCard);
    });
}

function createJobCard(job) {
    const card = document.createElement('div');
    card.className = 'job-card';
    card.dataset.jobId = job.id;
    
    const statusBadge = job.is_active ? '🟢 Active' : '🔴 Closed';
    const dateFormatted = new Date(job.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    
    card.innerHTML = `
        <div class="job-card-header" onclick="toggleCandidates('${job.id}')">
            <div class="job-card-title">
                <h3>${escapeHtml(job.title)}</h3>
                <span class="company-name">${escapeHtml(job.company)}</span>
            </div>
            <div class="job-card-meta">
                <span class="status-indicator">${statusBadge}</span>
                <span class="date-badge">${dateFormatted}</span>
                <span class="expand-icon">▶</span>
            </div>
        </div>
        
        <div class="job-card-details">
            <div class="detail-row">
                <span class="detail-icon">📍</span>
                <span class="detail-text">${escapeHtml(job.location)}</span>
            </div>
            <div class="detail-row">
                <span class="detail-icon">💼</span>
                <span class="detail-text">${escapeHtml(job.job_type)}</span>
            </div>
            <div class="detail-row">
                <span class="detail-icon">💰</span>
                <span class="detail-text">${escapeHtml(job.salary || 'Not specified')}</span>
            </div>
            <div class="detail-row">
                <span class="detail-icon">📝</span>
                <span class="detail-text">${job.application_count} application${job.application_count !== 1 ? 's' : ''}</span>
            </div>
        </div>
        
        <div class="candidates-container" id="candidates-${job.id}" style="display: none;">
            <div class="candidates-loading">
                <div class="spinner-small"></div>
                <p>Loading candidates...</p>
            </div>
        </div>
    `;
    
    return card;
}

// ========== TOGGLE CANDIDATES LIST ==========
async function toggleCandidates(jobId) {
    const container = document.getElementById(`candidates-${jobId}`);
    const card = document.querySelector(`[data-job-id="${jobId}"]`);
    
    // Toggle visibility
    if (container.style.display === 'none') {
        container.style.display = 'block';
        card.classList.add('expanded');
        
        // Load candidates if not already loaded
        if (!container.dataset.loaded) {
            await loadCandidates(jobId, container);
            container.dataset.loaded = 'true';
        }
    } else {
        container.style.display = 'none';
        card.classList.remove('expanded');
    }
}

// ========== FETCH CANDIDATES WITH ANALYSIS ==========
async function loadCandidates(jobId, container) {
    try {
        container.innerHTML = `
            <div class="candidates-loading">
                <div class="spinner-small"></div>
                <p>Loading candidates...</p>
            </div>
        `;
        
        const response = await fetch(`/api/recruiter/job/${jobId}/candidates-with-analysis`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (!data.success) {
            container.innerHTML = '<p class="error-message">Failed to load candidates</p>';
            return;
        }
        
        currentCandidates = data.data.candidates || [];
        displayCandidates(jobId, container, currentCandidates);
    } catch (error) {
        console.error('Error loading candidates:', error);
        container.innerHTML = '<p class="error-message">Error loading candidates</p>';
    }
}

// ========== DISPLAY CANDIDATES ==========
function displayCandidates(jobId, container, candidates) {
    if (candidates.length === 0) {
        container.innerHTML = '<div class="no-candidates"><p>No applications yet</p></div>';
        return;
    }
    
    const candidatesList = document.createElement('div');
    candidatesList.className = 'candidates-list';
    
    candidates.forEach(candidate => {
        const candidateCard = createCandidateCard(candidate);
        candidatesList.appendChild(candidateCard);
    });
    
    container.innerHTML = '';
    container.appendChild(candidatesList);
}

function createCandidateCard(candidate) {
    const card = document.createElement('div');
    card.className = 'candidate-card';
    
    const matchScore = candidate.analysis?.overall_score || null;
    const scoreColor = getScoreColor(matchScore);
    const scoreDisplay = matchScore !== null ? `${matchScore}%` : 'No Analysis';
    const statusClass = `status-${candidate.application_status.toLowerCase().replace(' ', '-')}`;
    
    const appliedDate = new Date(candidate.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
    });
    
    card.innerHTML = `
        <div class="candidate-header">
            <div class="candidate-info">
                <h4 class="candidate-name">${escapeHtml(candidate.applicant_name)}</h4>
                <p class="candidate-email">${escapeHtml(candidate.applicant_email)}</p>
            </div>
            <div class="candidate-stats">
                <div class="match-score" style="background-color: ${scoreColor}">
                    ${scoreDisplay}
                </div>
                <span class="status-badge ${statusClass}">${candidate.application_status}</span>
                <span class="applied-date">${appliedDate}</span>
            </div>
        </div>
        
        <div class="candidate-body">
            ${candidate.analysis ? createAnalysisPreview(candidate.analysis) : '<p class="no-analysis">Analysis pending...</p>'}
        </div>
        
        <div class="candidate-actions">
            <button class="btn-view-details" onclick="openCandidateModal('${candidate.id}', '${candidate.applicant_name}', '${candidate.applicant_email}', '${candidate.applicant_contact}', '${candidate.created_at}', '${candidate.resume_url}', '${candidate.application_status}', ${JSON.stringify(candidate.analysis).replace(/'/g, '&#39;')})">
                View Full Details
            </button>
        </div>
    `;
    
    return card;
}

// ========== CREATE ANALYSIS PREVIEW ==========
function createAnalysisPreview(analysis) {
    if (!analysis) return '';
    
    const breakdown = analysis.score_breakdown || {};
    
    return `
        <div class="analysis-preview">
            <div class="preview-grid">
                <div class="preview-item">
                    <span class="label">Experience</span>
                    <span class="value">${breakdown.experience || '—'}${typeof breakdown.experience === 'number' ? '%' : ''}</span>
                </div>
                <div class="preview-item">
                    <span class="label">Skills</span>
                    <span class="value">${breakdown.technical_skills || '—'}${typeof breakdown.technical_skills === 'number' ? '%' : ''}</span>
                </div>
                <div class="preview-item">
                    <span class="label">Achievements</span>
                    <span class="value">${breakdown.achievements || '—'}${typeof breakdown.achievements === 'number' ? '%' : ''}</span>
                </div>
                <div class="preview-item">
                    <span class="label">Education</span>
                    <span class="value">${breakdown.education || '—'}${typeof breakdown.education === 'number' ? '%' : ''}</span>
                </div>
            </div>
        </div>
    `;
}

// ========== MODAL MANAGEMENT ==========
function openCandidateModal(candidateId, name, email, contact, appliedDate, resumeUrl, status, analysis) {
    currentJobId = candidateId;
    
    // Parse analysis if it's a string
    if (typeof analysis === 'string') {
        try {
            analysis = JSON.parse(analysis);
        } catch {
            analysis = null;
        }
    }
    
    // Fill in candidate info
    document.getElementById('modalCandidateName').textContent = name;
    document.getElementById('modalEmail').textContent = email;
    document.getElementById('modalContact').textContent = contact || '—';
    document.getElementById('modalStatus').textContent = status;
    document.getElementById('modalStatus').className = `status-badge status-${status.toLowerCase().replace(' ', '-')}`;
    
    const appliedDateObj = new Date(appliedDate);
    document.getElementById('modalAppliedDate').textContent = appliedDateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    // Set resume link
    const resumeLink = document.getElementById('modalResumeLink');
    if (resumeUrl) {
        resumeLink.href = resumeUrl;
        resumeLink.style.display = 'inline-block';
    } else {
        resumeLink.style.display = 'none';
    }
    
    // Display analysis if available
    if (analysis) {
        displayAnalysisInModal(analysis);
    } else {
        document.getElementById('noAnalysis').style.display = 'block';
        document.getElementById('analysisContent').style.display = 'none';
    }
    
    // Show modal
    candidateModal.style.display = 'flex';
}

function displayAnalysisInModal(analysis) {
    document.getElementById('noAnalysis').style.display = 'none';
    document.getElementById('analysisContent').style.display = 'block';
    
    // Overall score
    const overallScore = analysis.overall_score || 0;
    const scoreElement = document.getElementById('modalOverallScore');
    scoreElement.textContent = `${overallScore}%`;
    scoreElement.style.backgroundColor = getScoreColor(overallScore);
    
    // Score breakdown
    const breakdown = analysis.score_breakdown || {};
    document.getElementById('modalScoreExperience').textContent = formatScore(breakdown.experience);
    document.getElementById('modalScoreTechnical').textContent = formatScore(breakdown.technical_skills);
    document.getElementById('modalScoreAchievements').textContent = formatScore(breakdown.achievements);
    document.getElementById('modalScoreEducation').textContent = formatScore(breakdown.education);
    
    // Candidate profile
    document.getElementById('modalExperience').textContent = analysis.years_experience ? `${analysis.years_experience} years` : '—';
    document.getElementById('modalCurrentRole').textContent = analysis.candidate_role || '—';
    document.getElementById('modalCandidateLocation').textContent = analysis.candidate_location || '—';
    
    // Skills and achievements
    document.getElementById('modalTechnicalSkills').textContent = analysis.technical_skills || '—';
    document.getElementById('modalKeyAchievements').textContent = analysis.key_achievements || '—';
    
    // Fit reasoning
    document.getElementById('modalFitReasoning').textContent = analysis.fit_reasoning || 'No reasoning provided';
}

function closeModal() {
    candidateModal.style.display = 'none';
    currentJobId = null;
}

// ========== SEARCH AND FILTER ==========
function filterJobs() {
    const searchTerm = searchInput.value.toLowerCase();
    
    filteredJobs = allJobs.filter(job => {
        const titleMatch = job.title.toLowerCase().includes(searchTerm);
        const companyMatch = job.company.toLowerCase().includes(searchTerm);
        return titleMatch || companyMatch;
    });
    
    sortJobs();
}

// ========== SORTING ==========
function sortJobs() {
    const sortValue = sortSelect.value;
    
    switch(sortValue) {
        case 'newest':
            filteredJobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            break;
        case 'oldest':
            filteredJobs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            break;
        case 'most-applications':
            filteredJobs.sort((a, b) => b.application_count - a.application_count);
            break;
        case 'least-applications':
            filteredJobs.sort((a, b) => a.application_count - b.application_count);
            break;
    }
    
    displayJobs(filteredJobs);
}

// ========== UTILITY FUNCTIONS ==========
function getScoreColor(score) {
    if (typeof score !== 'number') score = parseFloat(score);
    if (isNaN(score)) return '#ccc';
    if (score >= 80) return '#4CAF50'; // Green
    if (score >= 60) return '#FFC107'; // Yellow
    if (score >= 40) return '#FF9800'; // Orange
    return '#f44336'; // Red
}

function formatScore(value) {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'number') return `${value}%`;
    return value;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showError(message) {
    // You can implement a toast notification here
    console.error(message);
    alert(message);
}
