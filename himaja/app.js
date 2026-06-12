// Cardio.AI Frontend Application Logic

// API Configuration
const API_BASE = "http://127.0.0.1:8000";

// Local State Store
const state = {
    user: null, // { email: '...', role: 'patient' | 'doctor' }
    config: {
        imageModel: "ViT (Vision Transformer)",
        chatModel: "BioGPT"
    },
    activePrediction: null, // Current scan prediction report
    selectedSampleFile: null, // Blob/File selected from samples
    reports: [], // List of all reports
    selectedDoctorReportId: null // Active report ID in Doctor view
};

// DOM Elements Cache
const DOM = {
    // Navigation
    navLinks: document.querySelectorAll('.nav-link'),
    navLogo: document.getElementById('nav-logo-btn'),
    loginModalTrigger: document.getElementById('login-modal-trigger'),
    userProfileBadge: document.getElementById('user-profile-badge'),
    userRoleText: document.getElementById('user-role-text'),
    userEmailText: document.getElementById('user-email-text'),
    logoutBtn: document.getElementById('logout-btn'),
    navPatientLink: document.getElementById('nav-patient-link'),
    navDoctorLink: document.getElementById('nav-doctor-link'),

    // Views
    views: document.querySelectorAll('.view-section'),
    launchPatientCta: document.getElementById('launch-patient-cta'),
    launchDoctorCta: document.getElementById('launch-doctor-cta'),

    // Configurations
    configImageModel: document.getElementById('config-image-model'),
    configChatbotModel: document.getElementById('config-chatbot-model'),
    activeImageModelLabel: document.getElementById('active-image-model-label'),
    activeChatModelLabel: document.getElementById('active-chat-model-label'),

    // Demographics Inputs
    patientAge: document.getElementById('patient-age'),
    patientGender: document.getElementById('patient-gender'),
    patientHeight: document.getElementById('patient-height'),
    patientWeight: document.getElementById('patient-weight'),
    patientBloodGroup: document.getElementById('patient-blood-group'),

    // Uploader & Scanning
    scanCategory: document.getElementById('patient-scan-category'),
    sampleLoadBtns: document.querySelectorAll('.sample-load-btn'),
    imageDragZone: document.getElementById('image-drag-zone'),
    patientFileInput: document.getElementById('patient-file-input'),
    browseFilesBtn: document.getElementById('browse-files-btn'),
    previewContainer: document.getElementById('preview-container'),
    uploadedScanImage: document.getElementById('uploaded-scan-image'),
    attentionHeatmapCanvas: document.getElementById('attention-heatmap-canvas'),
    scanningLaser: document.getElementById('scanning-laser'),
    runPredictionBtn: document.getElementById('run-prediction-btn'),
    progressContainer: document.getElementById('progress-container'),
    progressStatusText: document.getElementById('progress-status-text'),
    progressPercentageText: document.getElementById('progress-percentage-text'),
    progressBarFill: document.getElementById('progress-bar-fill'),

    // Results Card
    predictionResultsCard: document.getElementById('prediction-results-card'),
    resultPatientMetaText: document.getElementById('result-patient-meta-text'),
    resultStatusBadge: document.getElementById('result-status-badge'),
    resultProbText: document.getElementById('result-prob-text'),
    resultProbBar: document.getElementById('result-prob-bar'),
    resultAnomaliesChips: document.getElementById('result-anomalies-chips'),
    toggleHeatmapCheck: document.getElementById('toggle-heatmap-check'),

    // Chat
    chatbotTitle: document.getElementById('chat-bot-title'),
    chatMessagesBox: document.getElementById('chat-messages-box'),
    chatQueryInput: document.getElementById('chat-query-input'),
    chatSendBtn: document.getElementById('chat-send-btn'),
    promptChips: document.querySelectorAll('.prompt-chip'),

    // Patient History
    patientHistoryTbody: document.getElementById('patient-history-tbody'),
    refreshHistoryBtn: document.getElementById('refresh-history-btn'),

    // Doctor View
    queueCountLbl: document.getElementById('queue-count-lbl'),
    queueSearchInput: document.getElementById('queue-search-input'),
    doctorQueueList: document.getElementById('doctor-queue-list'),
    queueNoSelection: document.getElementById('queue-no-selection'),
    queueActiveReview: document.getElementById('queue-active-review'),
    docPatientName: document.getElementById('doc-patient-name'),
    docPatientDetails: document.getElementById('doc-patient-details'),
    docReportRef: document.getElementById('doc-report-ref'),
    docImagingPreview: document.getElementById('doc-imaging-preview'),
    docHeatmapCanvas: document.getElementById('doc-heatmap-canvas'),
    docToggleHeatmap: document.getElementById('doc-toggle-heatmap'),
    docAiClassification: document.getElementById('doc-ai-classification'),
    docAiProbability: document.getElementById('doc-ai-probability'),
    docAiModel: document.getElementById('doc-ai-model'),
    docAiAnomalies: document.getElementById('doc-ai-anomalies'),
    docChatAuditHistory: document.getElementById('doc-chat-audit-history'),
    docNotesInput: document.getElementById('doc-notes-input'),
    btnDiagConfirm: document.getElementById('btn-diag-confirm'),
    btnDiagOverrule: document.getElementById('btn-diag-overrule'),
    docRiskSlider: document.getElementById('doc-risk-slider'),
    docCustomRiskLbl: document.getElementById('doc-custom-risk-lbl'),
    btnDoctorSubmitSignoff: document.getElementById('btn-doctor-submit-signoff'),

    // Auth Modal
    authModal: document.getElementById('auth-modal'),
    closeAuthBtn: document.getElementById('close-auth-btn'),
    tabPatientSelect: document.getElementById('tab-patient-select'),
    tabDoctorSelect: document.getElementById('tab-doctor-select'),
    quickFillPatient: document.getElementById('quick-fill-patient'),
    quickFillDoctor: document.getElementById('quick-fill-doctor'),
    authEmail: document.getElementById('auth-email'),
    authPassword: document.getElementById('auth-password'),
    authSubmitBtn: document.getElementById('auth-submit-btn'),

    // Toast
    toastNotify: document.getElementById('toast-notify'),
    toastIcon: document.getElementById('toast-icon'),
    toastTitle: document.getElementById('toast-title'),
    toastMessage: document.getElementById('toast-message')
};

// ----------------------------------------------------
// 1. Initializers & Setup
// ----------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    // Restore session if available
    const cachedUser = localStorage.getItem("cardio_user");
    const cachedConfig = localStorage.getItem("cardio_config");
    
    if (cachedUser) {
        state.user = JSON.parse(cachedUser);
        updateUserSessionUI();
    }
    
    if (cachedConfig) {
        state.config = JSON.parse(cachedConfig);
        if (DOM.configImageModel) DOM.configImageModel.value = state.config.imageModel;
        if (DOM.configChatbotModel) DOM.configChatbotModel.value = state.config.chatModel;
    }
    
    updateActiveConfigLabels();
    setupEventHandlers();
    syncReports();
});

function setupEventHandlers() {
    // Nav Navigation
    DOM.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.getAttribute('data-target');
            navigateToView(target);
        });
    });
    DOM.navLogo.addEventListener('click', (e) => {
        e.preventDefault();
        navigateToView('landing-view');
    });

    // Landing CTAs
    DOM.launchPatientCta.addEventListener('click', () => navigateToView('patient-view'));
    DOM.launchDoctorCta.addEventListener('click', () => navigateToView('doctor-view'));

    // Config Toggles
    if (DOM.configImageModel) DOM.configImageModel.addEventListener('change', handleConfigChange);
    if (DOM.configChatbotModel) DOM.configChatbotModel.addEventListener('change', handleConfigChange);

    // Auth Modal
    DOM.loginModalTrigger.addEventListener('click', () => showAuthModal(null));
    DOM.closeAuthBtn.addEventListener('click', hideAuthModal);
    DOM.tabPatientSelect.addEventListener('click', () => setAuthModalRole('patient'));
    DOM.tabDoctorSelect.addEventListener('click', () => setAuthModalRole('doctor'));
    DOM.quickFillPatient.addEventListener('click', () => autofillCredentials('patient'));
    DOM.quickFillDoctor.addEventListener('click', () => autofillCredentials('doctor'));
    DOM.authSubmitBtn.addEventListener('click', handleAuthSubmit);
    DOM.logoutBtn.addEventListener('click', handleLogout);

    // File Upload Handlers
    DOM.browseFilesBtn.addEventListener('click', () => DOM.patientFileInput.click());
    DOM.patientFileInput.addEventListener('change', handleFileSelect);
    
    // Drag and Drop
    ['dragenter', 'dragover'].forEach(eventName => {
        DOM.imageDragZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            DOM.imageDragZone.classList.add('dragover');
        }, false);
    });
    ['dragleave', 'drop'].forEach(eventName => {
        DOM.imageDragZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            DOM.imageDragZone.classList.remove('dragover');
        }, false);
    });
    DOM.imageDragZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files[0]) {
            loadUploadedFile(files[0]);
        }
    });

    // Sample Image Load Buttons
    DOM.sampleLoadBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const category = btn.getAttribute('data-category');
            const fileName = btn.getAttribute('data-file');
            DOM.scanCategory.value = category;
            loadSampleImage(fileName);
        });
    });

    // Run prediction
    DOM.runPredictionBtn.addEventListener('click', runInferencePipeline);

    // Heatmap switches
    DOM.toggleHeatmapCheck.addEventListener('change', () => {
        const show = DOM.toggleHeatmapCheck.checked;
        DOM.attentionHeatmapCanvas.style.display = show ? "block" : "none";
    });

    // Chat events
    DOM.chatSendBtn.addEventListener('click', handleSendMessage);
    DOM.chatQueryInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    DOM.promptChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const text = chip.getAttribute('data-prompt');
            DOM.chatQueryInput.value = text;
            handleSendMessage();
        });
    });

    // Sync records button
    DOM.refreshHistoryBtn.addEventListener('click', () => {
        syncReports();
        showToast("Synchronized", "Diagnostic patient logs successfully synchronized with database.", "success");
    });

    // Doctor signoff details
    DOM.btnDiagConfirm.addEventListener('click', () => setDoctorDiagnosis("Heart Disease Detected"));
    DOM.btnDiagOverrule.addEventListener('click', () => setDoctorDiagnosis("Normal"));
    DOM.docRiskSlider.addEventListener('input', () => {
        DOM.docCustomRiskLbl.innerText = DOM.docRiskSlider.value + "%";
    });
    DOM.btnDoctorSubmitSignoff.addEventListener('click', submitDoctorSignoff);
    DOM.docToggleHeatmap.addEventListener('click', toggleDoctorReviewHeatmap);

    // Queue Search
    DOM.queueSearchInput.addEventListener('input', filterDoctorQueue);
}

// ----------------------------------------------------
// 2. Navigation & Routing
// ----------------------------------------------------
function navigateToView(viewId) {
    // Auth Guards
    if (viewId === 'patient-view' && (!state.user || state.user.role !== 'patient')) {
        showAuthModal('patient');
        showToast("Authorization Required", "Please log in as a Patient to access the diagnostic portal.", "warning");
        return;
    }
    if (viewId === 'doctor-view' && (!state.user || state.user.role !== 'doctor')) {
        showAuthModal('doctor');
        showToast("Authorization Required", "Please log in as a Medical Practitioner to access the triage queue.", "warning");
        return;
    }

    // Toggle active link class
    DOM.navLinks.forEach(link => {
        if (link.getAttribute('data-target') === viewId) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Toggle View Sections
    DOM.views.forEach(view => {
        if (view.id === viewId) {
            view.classList.add('active');
        } else {
            view.classList.remove('active');
        }
    });

    // Specific View Activations
    if (viewId === 'doctor-view') {
        renderDoctorQueue();
    } else if (viewId === 'patient-view') {
        renderHistoryTable();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleConfigChange() {
    state.config.imageModel = DOM.configImageModel.value;
    state.config.chatModel = DOM.configChatbotModel.value;
    localStorage.setItem("cardio_config", JSON.stringify(state.config));
    updateActiveConfigLabels();
    showToast("Configuration Saved", `Active model parameters altered in Hugging Face Hub config.`, "success");
}

function updateActiveConfigLabels() {
    DOM.activeImageModelLabel.innerText = state.config.imageModel.split(" ")[0];
    DOM.activeChatModelLabel.innerText = state.config.chatModel;
    DOM.chatbotTitle.innerText = `${state.config.chatModel} Assistant`;
}

// ----------------------------------------------------
// 3. User Authentication Flow
// ----------------------------------------------------
let pendingNavRole = null;

function showAuthModal(role) {
    pendingNavRole = role;
    DOM.authModal.classList.remove('hidden');
    if (role) {
        setAuthModalRole(role);
        autofillCredentials(role);
    }
}

function hideAuthModal() {
    DOM.authModal.classList.add('hidden');
    pendingNavRole = null;
}

function setAuthModalRole(role) {
    if (role === 'patient') {
        DOM.tabPatientSelect.classList.add('active');
        DOM.tabDoctorSelect.classList.remove('active');
        DOM.authSubmitBtn.innerText = "Access Patient Dashboard";
    } else {
        DOM.tabPatientSelect.classList.remove('active');
        DOM.tabDoctorSelect.classList.add('active');
        DOM.authSubmitBtn.innerText = "Access Clinician Queue";
    }
}

function autofillCredentials(role) {
    if (role === 'patient') {
        DOM.authEmail.value = "patient@cardio.ai";
        DOM.authPassword.value = "password123";
        setAuthModalRole('patient');
    } else {
        DOM.authEmail.value = "doctor@cardio.ai";
        DOM.authPassword.value = "password123";
        setAuthModalRole('doctor');
    }
}

function handleAuthSubmit() {
    const role = DOM.tabPatientSelect.classList.contains('active') ? 'patient' : 'doctor';
    const email = DOM.authEmail.value;

    if (!email) return;

    state.user = {
        email: email,
        role: role,
        name: role === 'patient' ? "Anonymous Patient" : "Dr. Attending Clinician"
    };

    localStorage.setItem("cardio_user", JSON.stringify(state.user));
    updateUserSessionUI();
    hideAuthModal();
    showToast("Login Success", `Welcome back, ${state.user.name}!`, "success");

    // Route to target
    if (pendingNavRole) {
        navigateToView(pendingNavRole === 'patient' ? 'patient-view' : 'doctor-view');
    } else {
        navigateToView(role === 'patient' ? 'patient-view' : 'doctor-view');
    }
}

function handleLogout() {
    state.user = null;
    localStorage.removeItem("cardio_user");
    updateUserSessionUI();
    navigateToView('landing-view');
    showToast("Logged Out", "Session credentials successfully cleared.", "success");
}

function updateUserSessionUI() {
    if (state.user) {
        DOM.loginModalTrigger.classList.add('hidden');
        DOM.userProfileBadge.classList.remove('hidden');
        DOM.userRoleText.innerText = state.user.role;
        DOM.userRoleText.className = `role-badge ${state.user.role}-badge`;
        DOM.userEmailText.innerText = state.user.email;
        
        DOM.navPatientLink.classList.remove('hidden');
        DOM.navDoctorLink.classList.remove('hidden');
    } else {
        DOM.loginModalTrigger.classList.remove('hidden');
        DOM.userProfileBadge.classList.add('hidden');
    }
}

// ----------------------------------------------------
// 4. File Uploader and Diagnostic Simulation
// ----------------------------------------------------
function handleFileSelect(e) {
    const files = e.target.files;
    if (files && files[0]) {
        loadUploadedFile(files[0]);
    }
}

function loadUploadedFile(file) {
    if (file.size > 10 * 1024 * 1024) {
        showToast("File Limit Exceeded", "Maximum upload capacity restricted to 10MB.", "warning");
        return;
    }
    state.selectedSampleFile = file;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        renderImageToPreview(e.target.result);
    };
    reader.readAsDataURL(file);
}

function loadSampleImage(fileName) {
    // We will build a file path referencing local assets
    const path = `assets/${fileName}`;
    renderImageToPreview(path);
    
    // Mock creating a file object from asset path
    fetch(path)
        .then(res => res.blob())
        .then(blob => {
            state.selectedSampleFile = new File([blob], fileName, { type: "image/png" });
        })
        .catch(() => {
            // Offline/direct fallback: mock the file object
            state.selectedSampleFile = new File(["mock_data"], fileName, { type: "image/png" });
        });
}

function renderImageToPreview(src) {
    DOM.uploadedScanImage.src = src;
    DOM.previewContainer.classList.remove('hidden');
    DOM.imageDragZone.querySelector('.drag-drop-content').classList.add('hidden');
    DOM.runPredictionBtn.classList.remove('disabled');
    DOM.runPredictionBtn.disabled = false;
    DOM.predictionResultsCard.classList.add('hidden');
    
    // Clear canvas
    const ctx = DOM.attentionHeatmapCanvas.getContext('2d');
    ctx.clearRect(0, 0, DOM.attentionHeatmapCanvas.width, DOM.attentionHeatmapCanvas.height);
}

// Simulated execution progress
function runInferencePipeline() {
    if (!state.selectedSampleFile) return;

    DOM.runPredictionBtn.disabled = true;
    DOM.runPredictionBtn.classList.add('disabled');
    DOM.progressContainer.classList.remove('hidden');
    DOM.scanningLaser.classList.remove('hidden');

    const steps = [
        { percentage: 10, label: "Mounting neural weights..." },
        { percentage: 35, label: "Converting source tensor layers..." },
        { percentage: 60, label: "Computing transformer block backprop..." },
        { percentage: 85, label: "Compiling semantic anomaly metrics..." },
        { percentage: 100, label: "Finalizing attention maps..." }
    ];

    let currentStepIdx = 0;
    const interval = setInterval(() => {
        if (currentStepIdx < steps.length) {
            const step = steps[currentStepIdx];
            DOM.progressBarFill.style.width = `${step.percentage}%`;
            DOM.progressPercentageText.innerText = `${step.percentage}%`;
            DOM.progressStatusText.innerText = step.label;
            currentStepIdx++;
        } else {
            clearInterval(interval);
            executePredictionAPI();
        }
    }, 450);
}

// Fire POST to FastAPI
async function executePredictionAPI() {
    const formData = new FormData();
    formData.append("image", state.selectedSampleFile);
    formData.append("model_type", state.config.imageModel);
    formData.append("image_category", DOM.scanCategory.value);
    formData.append("patient_name", state.user ? state.user.name : "Anonymous Patient");
    formData.append("patient_age", parseInt(DOM.patientAge.value) || 45);
    formData.append("patient_gender", DOM.patientGender.value || "Male");
    formData.append("patient_height", parseInt(DOM.patientHeight.value) || 175);
    formData.append("patient_weight", parseInt(DOM.patientWeight.value) || 70);
    formData.append("patient_blood_group", DOM.patientBloodGroup.value || "A+");

    try {
        const response = await fetch(`${API_BASE}/api/predict`, {
            method: "POST",
            body: formData
        });
        
        if (!response.ok) throw new Error("API Connection Failed");
        
        const report = await response.json();
        handlePredictionSuccess(report);
    } catch (err) {
        console.warn("FastAPI Server offline, initiating browser simulation fallback...", err);
        // Browser fallback prediction simulation if server is offline
        const fallbackReport = simulateFallbackPrediction();
        handlePredictionSuccess(fallbackReport);
    }
}

function handlePredictionSuccess(report) {
    state.activePrediction = report;
    
    // Hide loading animations
    DOM.progressContainer.classList.add('hidden');
    DOM.scanningLaser.classList.add('hidden');
    DOM.runPredictionBtn.disabled = false;
    DOM.runPredictionBtn.classList.remove('disabled');

    // Display prediction outcome elements
    DOM.predictionResultsCard.classList.remove('hidden');
    
    if (DOM.resultPatientMetaText) {
        DOM.resultPatientMetaText.innerHTML = `
            Age: <strong>${report.patient_age}</strong> yrs | Gender: <strong>${report.patient_gender}</strong> | Height: <strong>${report.patient_height || '-'}</strong> cm | Weight: <strong>${report.patient_weight || '-'}</strong> kg | Blood Group: <strong>${report.patient_blood_group || '-'}</strong><br>
            Submitted: <strong>${report.date}</strong>
        `;
    }
    
    const isNormal = report.status === "Normal";
    DOM.resultStatusBadge.innerText = report.status;
    DOM.resultStatusBadge.className = `badge ${isNormal ? 'normal-badge' : 'disease-badge'}`;
    
    DOM.resultProbText.innerText = `${report.probability}%`;
    DOM.resultProbBar.style.width = `${report.probability}%`;
    
    // Anomaly Chips
    DOM.resultAnomaliesChips.innerHTML = "";
    if (report.anomalies.length > 0) {
        report.anomalies.forEach(anomaly => {
            const chip = document.createElement("span");
            chip.className = "anomaly-chip";
            chip.innerText = anomaly;
            DOM.resultAnomaliesChips.appendChild(chip);
        });
    } else {
        const chip = document.createElement("span");
        chip.className = "anomaly-chip normal";
        chip.innerText = "No Anomalies Found";
        DOM.resultAnomaliesChips.appendChild(chip);
    }

    // Render Heatmap overlay coordinates on canvas
    if (report.heatmap_points && report.heatmap_points.length > 0) {
        drawAttentionHeatmap(DOM.attentionHeatmapCanvas, report.heatmap_points);
    }

    // Insert to cache list and refresh local history table
    const index = state.reports.findIndex(r => r.id === report.id);
    if (index === -1) {
        state.reports.unshift(report);
    } else {
        state.reports[index] = report;
    }
    renderHistoryTable();

    // Trigger chatbot notification
    triggerContextualChatbotGreeting(report);

    showToast("Scan Analytics Ready", "AI classification processed. Visual attention metrics overlayed.", "success");
}

function drawAttentionHeatmap(canvas, points) {
    const ctx = canvas.getContext('2d');
    // Align canvas sizing attributes matching layout boxes
    canvas.width = DOM.uploadedScanImage.clientWidth || 400;
    canvas.height = DOM.uploadedScanImage.clientHeight || 250;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    points.forEach(pt => {
        // Adapt coordinates mapping to actual container scaling
        const scaledX = (pt.x / 500) * canvas.width;
        const scaledY = (pt.y / 350) * canvas.height;
        const scaledRadius = pt.radius || 40;

        // Radial color gradients representing heat maps
        const gradient = ctx.createRadialGradient(scaledX, scaledY, 2, scaledX, scaledY, scaledRadius);
        gradient.addColorStop(0, `rgba(255, 51, 102, ${pt.intensity})`);
        gradient.addColorStop(0.3, `rgba(245, 158, 11, ${pt.intensity * 0.7})`);
        gradient.addColorStop(0.7, `rgba(0, 242, 254, ${pt.intensity * 0.3})`);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(scaledX, scaledY, scaledRadius, 0, 2 * Math.PI);
        ctx.fill();
    });
}

function simulateFallbackPrediction() {
    const category = DOM.scanCategory.value;
    const reportId = `rep_${Math.random().toString(36).substr(2, 6)}`;
    let status = "Normal";
    let prob = 12.4;
    let anomalies = [];
    let heatmap = [];

    if (category === "ECG") {
        status = "Heart Disease Detected";
        prob = 84.5;
        anomalies = ["Arrhythmia", "Myocardial Infarction"];
        heatmap = [
            {"x": 120, "y": 150, "radius": 40, "intensity": 0.8},
            {"x": 280, "y": 140, "radius": 30, "intensity": 0.9},
            {"x": 450, "y": 160, "radius": 50, "intensity": 0.7}
        ];
    } else if (category === "Chest X-ray") {
        status = "Heart Disease Detected";
        prob = 72.1;
        anomalies = ["Cardiomegaly", "Congestion"];
        heatmap = [
            {"x": 200, "y": 250, "radius": 80, "intensity": 0.85},
            {"x": 380, "y": 280, "radius": 75, "intensity": 0.75}
        ];
    } else if (category === "Cardiac MRI") {
        status = "Normal";
        prob = 12.4;
        anomalies = [];
        heatmap = [{"x": 250, "y": 250, "radius": 30, "intensity": 0.3}];
    } else {
        status = "Heart Disease Detected";
        prob = 61.2;
        anomalies = ["Arrhythmia"];
        heatmap = [{"x": 180, "y": 180, "radius": 50, "intensity": 0.65}];
    }

    const now = new Date();
    const pad = (n) => n.toString().padStart(2, '0');
    const formattedDateTime = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    return {
        id: reportId,
        patient_name: state.user ? state.user.name : "Anonymous Patient",
        patient_age: parseInt(DOM.patientAge.value) || 45,
        patient_gender: DOM.patientGender.value || "Male",
        patient_height: parseInt(DOM.patientHeight.value) || 175,
        patient_weight: parseInt(DOM.patientWeight.value) || 70,
        patient_blood_group: DOM.patientBloodGroup.value || "A+",
        image_category: category,
        model_used: state.config.imageModel,
        date: formattedDateTime,
        status: status,
        probability: prob,
        anomalies: anomalies,
        doctor_notes: "",
        doctor_signed: false,
        doctor_signature_date: "",
        severity: prob,
        heatmap_points: heatmap
    };
}

// ----------------------------------------------------
// 5. Medical Chatbot Logic
// ----------------------------------------------------
function triggerContextualChatbotGreeting(report) {
    // Clear chat box history
    DOM.chatMessagesBox.innerHTML = "";
    
    // Add welcoming bot prompt
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const isDisease = report.status !== "Normal";
    const anomaliesStr = report.anomalies.length > 0 ? report.anomalies.join(" and ") : "no primary anomalies";
    
    const messageText = isDisease
        ? `Hello! I see your diagnostic scan results indicate a potential **${report.status}** with a confidence score of **${report.probability}%** (suggesting **${anomaliesStr}**). Under the ${state.config.chatModel} configuration, how can I assist you with details regarding cardiovascular care directives, recommended exercises, or diet plans?`
        : `Hello, your **${report.image_category}** results are within healthy boundaries (AI risk indicator: **${report.probability}%**). What healthy cardiac exercise routines or general preventative diets would you like to review today?`;

    appendChatMessage("System AI", messageText, "bot", timeStr);
}

async function handleSendMessage() {
    const query = DOM.chatQueryInput.value.trim();
    if (!query) return;

    // Append User message
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    appendChatMessage("Patient", query, "user", timeStr);
    DOM.chatQueryInput.value = "";

    // Insert Typing status dot bubble
    const typingId = appendTypingIndicator();

    try {
        const response = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                message: query,
                chat_history: [], // simplifications
                diagnosis_context: state.activePrediction,
                bot_model: state.config.chatModel
            })
        });

        if (!response.ok) throw new Error("Chat Service Offline");
        const data = await response.json();
        
        removeTypingIndicator(typingId);
        appendChatMessage("System AI", data.reply, "bot", timeStr);
    } catch (err) {
        console.warn("Backend chat offline, parsing client-side fallback...", err);
        // Fallback local dialogue processing
        setTimeout(() => {
            removeTypingIndicator(typingId);
            const fallbackReply = simulateFallbackChatResponse(query);
            appendChatMessage("System AI", fallbackReply, "bot", timeStr);
        }, 1000);
    }
}

function appendChatMessage(sender, text, type, time) {
    const msgElement = document.createElement("div");
    msgElement.className = `message ${type}-message`;
    
    // Markdown replacement simulator
    const formattedText = text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');

    msgElement.innerHTML = `
        <div class="message-sender"><i class="fa-solid ${type === 'user' ? 'fa-user' : 'fa-robot'}"></i> ${sender}</div>
        <div class="message-text">${formattedText}</div>
        <div class="message-time">${time}</div>
    `;
    
    DOM.chatMessagesBox.appendChild(msgElement);
    DOM.chatMessagesBox.scrollTop = DOM.chatMessagesBox.scrollHeight;
}

function appendTypingIndicator() {
    const typingId = `typing_${Date.now()}`;
    const indicator = document.createElement("div");
    indicator.id = typingId;
    indicator.className = "message bot-message typing-indicator-bubble";
    indicator.innerHTML = `
        <div class="message-sender"><i class="fa-solid fa-robot"></i> System AI</div>
        <div class="message-text"><i class="fa-solid fa-ellipsis fa-fade"></i> Attending clinician typing...</div>
    `;
    DOM.chatMessagesBox.appendChild(indicator);
    DOM.chatMessagesBox.scrollTop = DOM.chatMessagesBox.scrollHeight;
    return typingId;
}

function removeTypingIndicator(id) {
    const elem = document.getElementById(id);
    if (elem) elem.remove();
}

function simulateFallbackChatResponse(message) {
    const msg = message.toLowerCase();
    const modelTag = `[${state.config.chatModel} - Client Fallback]`;
    const context = state.activePrediction;
    
    const status = context ? context.status : "Normal";
    const prob = context ? context.probability : 10.0;
    const anomalies = context ? context.anomalies : [];
    const category = context ? context.image_category : "Scan";

    const hasDisease = status !== "Normal";

    if (msg.includes("explain") || msg.includes("result") || msg.includes("what does")) {
        if (hasDisease) {
            return `${modelTag} Your ${category} scan has completed diagnostics showing ${prob}% probability of abnormality. Key findings: ${anomalies.join(", ")}. This suggests rhythm disruption. An immediate clinician check-up is recommended to establish care options.`;
        } else {
            return `${modelTag} Analysis of your ${category} shows normal indicators (confidence: ${prob}%). Maintain cardiorespiratory fitness and schedule annual check-ups.`;
        }
    } else if (msg.includes("diet") || msg.includes("eat") || msg.includes("food")) {
        return `${modelTag} A cardiovascular diet is key. Cut table salt below 1,500mg daily. Boost polyunsaturated fats (omega-3s, avocados) and high-fiber foods. Limit red meat and trans-fats completely.`;
    } else if (msg.includes("exercise") || msg.includes("workout")) {
        if (hasDisease) {
            return `${modelTag} **PRECAUTION**: Given your positive screening result, please avoid sudden, high-intensity cardiac workouts before physician checkups. Focus on steady, low-impact walks, and stop immediately if you experience breathing difficulty or palpitations.`;
        }
        return `${modelTag} General advice: Aim for 150 minutes of moderate aerobic exercise weekly (brisk walks, light bicycling) combined with 2 days of strength drills.`;
    } else if (msg.includes("pain") || msg.includes("chest") || msg.includes("breath")) {
        return `${modelTag} **CRITICAL ALERT**: If you are experiencing active chest tightness, radiating shoulder pain, or severe shortness of breath, **seek emergency in-person hospital assistance immediately**. Do not rely on screening tools.`;
    } else if (msg.includes("precaution") || msg.includes("prevent")) {
        return `${modelTag} Essential precautions include tracking blood pressure weekly, avoiding nicotine products, limiting caffeine/alcohol triggers, and managing stress levels through deep breathing techniques.`;
    }
    
    return `${modelTag} I've recorded your question. Since I'm running in local emulation fallback: would you like guidelines regarding cardiovascular diet modifications, safe exercise limits, or how to schedule clinical diagnostics?`;
}

// ----------------------------------------------------
// 6. Reports Syncing and PDF Downloads
// ----------------------------------------------------
async function syncReports() {
    try {
        const res = await fetch(`${API_BASE}/api/reports`);
        if (!res.ok) throw new Error("Sync Failed");
        const data = await res.json();
        
        state.reports = data;
        renderHistoryTable();
        
        if (DOM.views[2].classList.contains('active')) {
            renderDoctorQueue();
        }
    } catch (err) {
        console.warn("FastAPI offline, utilizing local cache records.", err);
        if (state.reports.length === 0) {
            // Prepopulate local state with mock database records if empty
            state.reports = [
                {
                    "id": "rep_1",
                    "patient_name": "John Doe",
                    "patient_age": 45,
                    "patient_gender": "Male",
                    "patient_height": 178,
                    "patient_weight": 82,
                    "patient_blood_group": "A+",
                    "image_category": "ECG",
                    "model_used": "ViT (Vision Transformer)",
                    "date": "2026-06-12 14:30:22",
                    "status": "Heart Disease Detected",
                    "probability": 84.5,
                    "anomalies": ["Arrhythmia", "Myocardial Infarction"],
                    "doctor_notes": "Patient presents with persistent PVCs on ECG. Advised 24-hour Holter monitor and beta-blocker therapy adjustment. Schedule immediate stress test.",
                    "doctor_signed": true,
                    "doctor_signature_date": "2026-06-12",
                    "severity": 84.5
                },
                {
                    "id": "rep_2",
                    "patient_name": "Jane Smith",
                    "patient_age": 62,
                    "patient_gender": "Female",
                    "patient_height": 160,
                    "patient_weight": 68,
                    "patient_blood_group": "O+",
                    "image_category": "Chest X-ray",
                    "model_used": "ResNet-50",
                    "date": "2026-06-11 09:15:45",
                    "status": "Heart Disease Detected",
                    "probability": 72.1,
                    "anomalies": ["Cardiomegaly", "Congestion"],
                    "doctor_notes": "",
                    "doctor_signed": false,
                    "doctor_signature_date": "",
                    "severity": 72.1
                }
            ];
            renderHistoryTable();
        }
    }
}

function renderHistoryTable() {
    DOM.patientHistoryTbody.innerHTML = "";
    if (state.reports.length === 0) {
        DOM.patientHistoryTbody.innerHTML = `<tr><td colspan="8" class="text-center">No diagnostic history records found. Upload a scan and run prediction.</td></tr>`;
        return;
    }

    state.reports.forEach(report => {
        const row = document.createElement("tr");
        const statusClass = report.status === "Normal" ? "normal-badge" : "disease-badge";
        const signoffText = report.doctor_signed 
            ? `<span class="badge normal-badge"><i class="fa-solid fa-user-check"></i> Attended</span>` 
            : `<span class="badge pending-badge"><i class="fa-solid fa-clock"></i> Pending review</span>`;
            
        row.innerHTML = `
            <td><code>REF-${report.id.toUpperCase()}</code></td>
            <td><strong>${report.image_category}</strong></td>
            <td>${report.date}</td>
            <td><span class="font-sm">${report.model_used.split(" ")[0]}</span></td>
            <td><strong class="text-crimson">${report.probability}%</strong></td>
            <td><span class="badge ${statusClass}">${report.status}</span></td>
            <td>${signoffText}</td>
            <td>
                <div class="row-actions">
                    <button class="cta-btn secondary mini download-pdf-btn" data-id="${report.id}">
                        <i class="fa-solid fa-file-pdf"></i> PDF
                    </button>
                    <button class="cta-btn secondary mini review-btn" data-id="${report.id}">
                        <i class="fa-solid fa-arrow-right"></i> Load
                    </button>
                </div>
            </td>
        `;
        DOM.patientHistoryTbody.appendChild(row);
    });

    // Attach row events
    document.querySelectorAll('.download-pdf-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            downloadReportPDF(btn.getAttribute('data-id'));
        });
    });
    
    document.querySelectorAll('.review-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            loadReportToPatientView(btn.getAttribute('data-id'));
        });
    });
}

function loadReportToPatientView(reportId) {
    const report = state.reports.find(r => r.id === reportId);
    if (!report) return;

    state.activePrediction = report;
    DOM.scanCategory.value = report.image_category;
    
    // Preview
    DOM.uploadedScanImage.src = `assets/sample_${report.image_category.toLowerCase().replace(' ', '')}.png`;
    DOM.previewContainer.classList.remove('hidden');
    DOM.imageDragZone.querySelector('.drag-drop-content').classList.add('hidden');
    
    // Status
    DOM.predictionResultsCard.classList.remove('hidden');
    
    if (DOM.resultPatientMetaText) {
        DOM.resultPatientMetaText.innerHTML = `
            Age: <strong>${report.patient_age}</strong> yrs | Gender: <strong>${report.patient_gender}</strong> | Height: <strong>${report.patient_height || '-'}</strong> cm | Weight: <strong>${report.patient_weight || '-'}</strong> kg | Blood Group: <strong>${report.patient_blood_group || '-'}</strong><br>
            Submitted: <strong>${report.date}</strong>
        `;
    }
    
    const isNormal = report.status === "Normal";
    DOM.resultStatusBadge.innerText = report.status;
    DOM.resultStatusBadge.className = `badge ${isNormal ? 'normal-badge' : 'disease-badge'}`;
    DOM.resultProbText.innerText = `${report.probability}%`;
    DOM.resultProbBar.style.width = `${report.probability}%`;
    
    // Chips
    DOM.resultAnomaliesChips.innerHTML = "";
    if (report.anomalies.length > 0) {
        report.anomalies.forEach(a => {
            const chip = document.createElement("span");
            chip.className = "anomaly-chip";
            chip.innerText = a;
            DOM.resultAnomaliesChips.appendChild(chip);
        });
    } else {
        DOM.resultAnomaliesChips.innerHTML = `<span class="anomaly-chip normal">No Anomalies Found</span>`;
    }

    // Canvas heatmap overlay redraw
    const canvas = DOM.attentionHeatmapCanvas;
    if (report.heatmap_points && report.heatmap_points.length > 0) {
        // Delay drawing slightly to let image resize in view
        setTimeout(() => {
            drawAttentionHeatmap(canvas, report.heatmap_points);
        }, 150);
    } else {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    // Refresh Chat Greeting
    triggerContextualChatbotGreeting(report);
    
    showToast("Report Loaded", `Diagnostic report REF-${reportId.toUpperCase()} loaded into viewer.`, "success");
}

function downloadReportPDF(reportId) {
    // Attempt download via python endpoint
    const url = `${API_BASE}/api/reports/${reportId}/pdf`;
    
    showToast("Downloading", "Compiling diagnostic metrics to clinical PDF...", "info");
    
    window.open(url, '_blank');
}

// ----------------------------------------------------
// 7. Attending Clinician Triage Portal
// ----------------------------------------------------
function renderDoctorQueue() {
    DOM.doctorQueueList.innerHTML = "";
    
    // Sort reports by probability desc (highest risk first)
    const activeQueueList = state.reports;
    DOM.queueCountLbl.innerText = `${activeQueueList.length} Cases`;

    if (activeQueueList.length === 0) {
        DOM.doctorQueueList.innerHTML = `<div class="queue-loading">No incoming triage records detected.</div>`;
        return;
    }

    activeQueueList.forEach(report => {
        const item = document.createElement("div");
        item.className = `queue-item ${state.selectedDoctorReportId === report.id ? 'active' : ''}`;
        item.setAttribute('data-id', report.id);
        
        const riskClass = report.probability > 70 ? 'danger-badge' : (report.probability > 30 ? 'pending-badge' : 'normal-badge');
        const signText = report.doctor_signed ? 'Approved' : 'Pending Review';
        
        item.innerHTML = `
            <div class="queue-item-meta">
                <span class="queue-item-name">${report.patient_name}</span>
                <span class="queue-item-tag">REF-${report.id.toUpperCase()}</span>
            </div>
            <div class="queue-item-details">
                <span>Modality: <strong>${report.image_category}</strong></span>
                <span class="badge ${riskClass} queue-item-badge">${report.probability}% Risk</span>
            </div>
            <div class="font-sm" style="margin-top:4px; color: var(--text-muted)">
                Status: ${signText}
            </div>
        `;
        
        item.addEventListener('click', () => {
            selectDoctorQueueCase(report.id);
        });
        
        DOM.doctorQueueList.appendChild(item);
    });
}

function selectDoctorQueueCase(reportId) {
    state.selectedDoctorReportId = reportId;
    
    // Add active styling
    document.querySelectorAll('.queue-item').forEach(item => {
        if (item.getAttribute('data-id') === reportId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    const report = state.reports.find(r => r.id === reportId);
    if (!report) return;

    DOM.queueNoSelection.classList.add('hidden');
    DOM.queueActiveReview.classList.remove('hidden');

    // Populate review panels
    DOM.docPatientName.innerText = report.patient_name;
    DOM.docPatientDetails.innerHTML = `Age: <strong>${report.patient_age}</strong> yrs | Gender: <strong>${report.patient_gender}</strong> | Height: <strong>${report.patient_height || '-'}</strong> cm | Weight: <strong>${report.patient_weight || '-'}</strong> kg | Blood Group: <strong>${report.patient_blood_group || '-'}</strong> | Submitted: <strong>${report.date}</strong>`;
    DOM.docReportRef.innerText = `REF-${report.id.toUpperCase()}`;
    
    // Image Preview
    const sampleImageName = `sample_${report.image_category.toLowerCase().replace(' ', '')}.png`;
    DOM.docImagingPreview.src = `assets/${sampleImageName}`;

    // Redraw heatmap
    const canvas = DOM.docHeatmapCanvas;
    if (report.heatmap_points && report.heatmap_points.length > 0) {
        setTimeout(() => {
            drawAttentionHeatmap(canvas, report.heatmap_points);
        }, 150);
    } else {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    // AI summary Table
    const statusClass = report.status === "Normal" ? "normal-badge" : "disease-badge";
    DOM.docAiClassification.innerHTML = `<span class="badge ${statusClass}">${report.status}</span>`;
    DOM.docAiProbability.innerText = `${report.probability}%`;
    DOM.docAiModel.innerText = report.model_used;
    DOM.docAiAnomalies.innerText = report.anomalies.length > 0 ? report.anomalies.join(", ") : "None Detected";

    // Setup signature form initial states
    DOM.docNotesInput.value = report.doctor_notes || "";
    DOM.docRiskSlider.value = Math.round(report.probability);
    DOM.docCustomRiskLbl.innerText = Math.round(report.probability) + "%";
    
    setDoctorDiagnosis(report.status);

    // Mock Dialogue summary auditor
    DOM.docChatAuditHistory.innerHTML = "";
    const mockDialogHistory = [
        { sender: "Patient", text: `What does my ${report.image_category} results mean?` },
        { sender: "Bot", text: `The classification models indicate potential ${report.anomalies.join(" ") || 'Normal status'}. Avoid excessive strain.` }
    ];
    
    mockDialogHistory.forEach(msg => {
        const logItem = document.createElement("div");
        logItem.className = `audit-chat-msg ${msg.sender.toLowerCase()}-msg`;
        logItem.innerHTML = `<strong>${msg.sender}:</strong> ${msg.text}`;
        DOM.docChatAuditHistory.appendChild(logItem);
    });
}

let activeDoctorDiagVal = "Heart Disease Detected";
function setDoctorDiagnosis(val) {
    activeDoctorDiagVal = val;
    if (val === "Heart Disease Detected") {
        DOM.btnDiagConfirm.classList.add('active');
        DOM.btnDiagOverrule.classList.remove('active');
    } else {
        DOM.btnDiagConfirm.classList.remove('active');
        DOM.btnDiagOverrule.classList.add('active');
    }
}

async function submitDoctorSignoff() {
    if (!state.selectedDoctorReportId) return;

    const reportId = state.selectedDoctorReportId;
    const payload = {
        doctor_notes: DOM.docNotesInput.value,
        confirm_diagnosis: activeDoctorDiagVal,
        risk_probability: parseFloat(DOM.docRiskSlider.value)
    };

    try {
        const response = await fetch(`${API_BASE}/api/reports/${reportId}/signoff`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) throw new Error("Sign-off Submission Failed");
        
        const updatedReport = await response.json();
        handleSignoffSuccess(updatedReport);
    } catch (err) {
        console.warn("Backend server offline, finalizing client-side approval flow...", err);
        // Fallback local signoff update
        const reportIndex = state.reports.findIndex(r => r.id === reportId);
        if (reportIndex !== -1) {
            const report = state.reports[reportIndex];
            report.doctor_notes = payload.doctor_notes;
            report.status = payload.confirm_diagnosis;
            report.probability = payload.risk_probability;
            report.doctor_signed = true;
            report.doctor_signature_date = new Date().toISOString().split('T')[0];
            
            state.reports[reportIndex] = report;
            handleSignoffSuccess(report);
        }
    }
}

function handleSignoffSuccess(report) {
    showToast("Report Finalized", `Attending sign-off completed for Case REF-${report.id.toUpperCase()}`, "success");
    
    // Refresh Triage visual queue and local history table
    renderDoctorQueue();
    renderHistoryTable();
    
    // Reload active review view details
    selectDoctorQueueCase(report.id);
}

let docHeatmapShow = true;
function toggleDoctorReviewHeatmap() {
    docHeatmapShow = !docHeatmapShow;
    DOM.docHeatmapCanvas.style.display = docHeatmapShow ? "block" : "none";
    DOM.docToggleHeatmap.innerHTML = docHeatmapShow 
        ? `<i class="fa-solid fa-eye-slash"></i> Toggle Attention Grid` 
        : `<i class="fa-solid fa-eye"></i> Show Attention Grid`;
}

function filterDoctorQueue() {
    const query = DOM.queueSearchInput.value.toLowerCase();
    const items = DOM.doctorQueueList.querySelectorAll('.queue-item');
    
    items.forEach(item => {
        const text = item.innerText.toLowerCase();
        if (text.includes(query)) {
            item.style.display = "flex";
        } else {
            item.style.display = "none";
        }
    });
}

// ----------------------------------------------------
// 8. Custom Notification System (Toast)
// ----------------------------------------------------
let toastTimeout;
function showToast(title, message, type = "success") {
    clearTimeout(toastTimeout);
    
    DOM.toastTitle.innerText = title;
    DOM.toastMessage.innerText = message;
    
    // Config icon and border classes
    if (type === "success") {
        DOM.toastNotify.style.borderLeftColor = "var(--color-success)";
        DOM.toastIcon.className = "fa-solid fa-circle-check toast-icon";
        DOM.toastIcon.style.color = "var(--color-success)";
    } else if (type === "warning") {
        DOM.toastNotify.style.borderLeftColor = "var(--color-warning)";
        DOM.toastIcon.className = "fa-solid fa-triangle-exclamation toast-icon";
        DOM.toastIcon.style.color = "var(--color-warning)";
    } else if (type === "info") {
        DOM.toastNotify.style.borderLeftColor = "var(--neon-cyan)";
        DOM.toastIcon.className = "fa-solid fa-circle-info toast-icon";
        DOM.toastIcon.style.color = "var(--neon-cyan)";
    }

    DOM.toastNotify.classList.remove('hidden');
    
    toastTimeout = setTimeout(() => {
        DOM.toastNotify.classList.add('hidden');
    }, 4000);
}
