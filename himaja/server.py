import os
import uuid
import datetime
from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import io

# Optional imports for PDF generation
try:
    from reportlab.lib.pagesizes import letter
    from reportlab.lib import colors
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.graphics.shapes import Drawing, Rect, String, Line
    REPORTLAB_AVAILABLE = True
except ImportError:
    REPORTLAB_AVAILABLE = False

app = FastAPI(title="CardioAI Medical Chatbot & Diagnostics API")

# Enable CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simulated Database in memory
PATIENTS_DATABASE = {}
REPORTS_DATABASE = {}

# Prepopulated reports for demonstration
PREPOPULATED_REPORTS = [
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
        "doctor_signed": True,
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
        "doctor_notes": "Mild cardiomegaly noted on AP chest view. Correlation with clinical heart failure symptoms. Initiating low-dose ACE inhibitor.",
        "doctor_signed": True,
        "doctor_signature_date": "2026-06-12",
        "severity": 72.1
    },
    {
        "id": "rep_3",
        "patient_name": "Robert Chen",
        "patient_age": 35,
        "patient_gender": "Male",
        "patient_height": 182,
        "patient_weight": 74,
        "patient_blood_group": "B-",
        "image_category": "Cardiac MRI",
        "model_used": "DenseNet121",
        "date": "2026-06-12 11:20:10",
        "status": "Normal",
        "probability": 12.4,
        "anomalies": [],
        "doctor_notes": "Cardiac MRI shows normal left ventricular ejection fraction. No late gadolinium enhancement. Heart function is normal.",
        "doctor_signed": False,
        "doctor_signature_date": "",
        "severity": 12.4
    }
]

for rep in PREPOPULATED_REPORTS:
    REPORTS_DATABASE[rep["id"]] = rep


class ChatRequest(BaseModel):
    message: str
    chat_history: List[dict] = []
    diagnosis_context: Optional[dict] = None
    bot_model: str = "BioGPT"  # BioGPT or MedAlpaca


class ReportSignOffRequest(BaseModel):
    doctor_notes: str
    confirm_diagnosis: str  # "Heart Disease Detected" or "Normal"
    risk_probability: float


# API: Predict Endpoint
@app.post("/api/predict")
async def predict(
    image: UploadFile = File(...),
    model_type: str = Form("ViT (Vision Transformer)"),
    image_category: str = Form("ECG"),
    patient_name: str = Form("Anonymous Patient"),
    patient_age: int = Form(30),
    patient_gender: str = Form("Other"),
    patient_height: int = Form(175),
    patient_weight: int = Form(70),
    patient_blood_group: str = Form("A+")
):
    # Determine result based on file name or simulated randomized logic
    filename_lower = image.filename.lower()
    
    # Simple rule based mapping to make the download sample images yield consistent, realistic predictions
    if "ecg" in filename_lower or image_category == "ECG":
        disease_detected = True
        status = "Heart Disease Detected"
        probability = 84.5
        anomalies = ["Arrhythmia", "Myocardial Infarction"]
        heatmap_points = [
            {"x": 120, "y": 150, "radius": 40, "intensity": 0.8},
            {"x": 280, "y": 140, "radius": 30, "intensity": 0.9},
            {"x": 450, "y": 160, "radius": 50, "intensity": 0.7}
        ]
    elif "xray" in filename_lower or "x-ray" in filename_lower or image_category == "Chest X-ray":
        disease_detected = True
        status = "Heart Disease Detected"
        probability = 72.1
        anomalies = ["Cardiomegaly", "Congestion"]
        heatmap_points = [
            {"x": 200, "y": 250, "radius": 80, "intensity": 0.85},
            {"x": 380, "y": 280, "radius": 75, "intensity": 0.75}
        ]
    elif "mri" in filename_lower or image_category == "Cardiac MRI":
        disease_detected = False
        status = "Normal"
        probability = 12.4
        anomalies = []
        heatmap_points = [
            {"x": 250, "y": 250, "radius": 30, "intensity": 0.3}
        ]
    else:
        # Default fallback
        disease_detected = (hash(image.filename) % 2 == 0)
        status = "Heart Disease Detected" if disease_detected else "Normal"
        probability = round(65.0 + (hash(image.filename) % 30) + (hash(image.filename) % 10) * 0.1, 1) if disease_detected else round(5.0 + (hash(image.filename) % 15) * 0.5, 1)
        anomalies = ["Arrhythmia"] if disease_detected else []
        heatmap_points = [{"x": 150, "y": 180, "radius": 60, "intensity": 0.8}] if disease_detected else []

    # Insert into reports database
    report_id = f"rep_{uuid.uuid4().hex[:6]}"
    new_report = {
        "id": report_id,
        "patient_name": patient_name,
        "patient_age": patient_age,
        "patient_gender": patient_gender,
        "patient_height": patient_height,
        "patient_weight": patient_weight,
        "patient_blood_group": patient_blood_group,
        "image_category": image_category,
        "model_used": model_type,
        "date": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "status": status,
        "probability": probability,
        "anomalies": anomalies,
        "doctor_notes": "",
        "doctor_signed": False,
        "doctor_signature_date": "",
        "severity": probability,
        "heatmap_points": heatmap_points
    }
    
    REPORTS_DATABASE[report_id] = new_report

    return new_report


# API: Chat Endpoint
@app.post("/api/chat")
async def chat(request: ChatRequest):
    message = request.message.lower()
    bot_model = request.bot_model
    context = request.diagnosis_context or {}
    
    # Extract diagnosis context details
    status = context.get("status", "Unknown")
    prob = context.get("probability", 0.0)
    anomalies = context.get("anomalies", [])
    category = context.get("image_category", "Scan")
    model_used = context.get("model_used", "AI Engine")

    # Generate medical response based on context and keywords
    has_disease = "Heart Disease" in status or prob > 50.0

    # Prefix representing model style
    model_tag = f"[{bot_model} - Medical AI]"
    
    # 1. Check if user is asking for general help/explain results
    if "explain" in message or "result" in message or "what does this mean" in message:
        if has_disease:
            anomalies_str = ", ".join(anomalies) if anomalies else "signs of anomalies"
            if bot_model == "BioGPT":
                reply = (
                    f"{model_tag} Under BioGPT's clinical validation protocol: Your {category} scan was evaluated via {model_used} "
                    f"showing a {prob}% risk indicator of cardiovascular abnormality, specifically corresponding to {anomalies_str}.\n\n"
                    f"This classification represents structural or electrical deviations that correlate with elevated cardiac risk. "
                    f"We recommend cross-examination with clinical biomarkers and scheduling a professional cardiology consultation."
                )
            else:
                reply = (
                    f"{model_tag} Hello! Let's break down these results together. Your {category} scan suggests a {prob}% probability of cardiac issues, "
                    f"and the AI highlighted {anomalies_str}.\n\n"
                    f"An irregular rhythm or structural enlargement may be occurring. Please don't panic—this is a screening scanner mockup. "
                    f"I highly recommend scheduling an appointment with a cardiologist to run standard diagnostic tests."
                )
        else:
            reply = (
                f"{model_tag} The AI evaluation of your {category} shows normal characteristics (Risk index: {prob}%). "
                f"No immediate clinical anomalies were detected. Continue regular heart-healthy practices, and consult your primary physician for routine physicals."
            )

    # 2. Check for diet / nutrition queries
    elif "diet" in message or "eat" in message or "food" in message or "nutrition" in message:
        if bot_model == "BioGPT":
            reply = (
                f"{model_tag} **Cardiology Nutrition Directive**:\n"
                f"1. **Sodium Restriction**: Limit daily intake to <1,500mg to manage arterial pressures.\n"
                f"2. **Lipid Profiling Management**: Prioritize Omega-3 polyunsaturated fatty acids (EPA/DHA) and soluble fiber (e.g., oats, legumes) to optimize LDL cholesterol clearance.\n"
                f"3. **Dietary Pattern**: Adhere to a Mediterranean-style regimen, rich in antioxidants, leafy greens, and lean proteins."
            )
        else:
            reply = (
                f"{model_tag} A heart-healthy diet is one of your best shields! Here's what doctors recommend:\n\n"
                f"- **More of this**: Fresh berries, spinach, walnuts, oats, and fatty fish like salmon.\n"
                f"- **Less of this**: Trans fats, highly processed snacks, white sugar, and excess salt.\n"
                f"- **Simple Switch**: Use extra virgin olive oil instead of butter when cooking. Your heart will thank you!"
            )

    # 3. Check for exercise / activities queries
    elif "exercise" in message or "workout" in message or "run" in message or "activity" in message or "walk" in message:
        if has_disease:
            reply = (
                f"{model_tag} **WARNING**: Since your current report highlights potential {', '.join(anomalies) or 'abnormalities'} with a {prob}% probability, "
                f"intense exertion is contra-indicated before clinical validation.\n\n"
                f"We suggest low-impact activities like slow walking (20-30 mins, 3 times a week). Avoid lifting heavy weights, "
                f"and stop immediately if you feel dizzy, short of breath, or experience chest discomfort."
            )
        else:
            reply = (
                f"{model_tag} For general cardiovascular health, the American Heart Association recommends:\n\n"
                f"- **150 minutes** of moderate-intensity aerobic exercise per week (like brisk walking or cycling).\n"
                f"- Alternatively, **75 minutes** of vigorous exercise per week.\n"
                f"- **Strength training** at least 2 days a week to support metabolic and cardiovascular efficiency."
            )

    # 4. Check for symptoms / chest pain / emergency
    elif "pain" in message or "chest" in message or "dizzy" in message or "breath" in message or "symptom" in message:
        reply = (
            f"{model_tag} **CRITICAL SAFETY DISCLAIMER**: If you are experiencing acute chest pain, pressure, radiating pain "
            f"in your left arm or jaw, severe shortness of breath, or sudden fainting, **please call emergency services (like 911) immediately**.\n\n"
            f"These symptoms can indicate active myocardial infarction (heart attack) and require immediate in-person emergency care. Do not wait for AI predictions."
        )

    # 5. Check for precautions
    elif "precaution" in message or "prevent" in message or "avoid" in message:
        if bot_model == "BioGPT":
            reply = (
                f"{model_tag} **Prophylactic Cardiovascular Measures**:\n"
                f"- **Pharmacological Compliance**: Maintain current prescribed therapies (e.g. beta-blockers, statins).\n"
                f"- **Biometric Monitoring**: Log blood pressure, resting heart rate, and weight parameters daily.\n"
                f"- **Lifestyle Adjustments**: Absolute cessation of tobacco products, limiting alcohol intake, and managing glycemic index levels."
            )
        else:
            reply = (
                f"{model_tag} Taking preventative steps is key. Here are some smart daily precautions:\n\n"
                f"- **Know your numbers**: Keep tabs on your blood pressure and cholesterol.\n"
                f"- **De-stress**: Use breathing exercises, yoga, or meditation to keep stress hormones low.\n"
                f"- **Sleep well**: Aim for 7-8 hours of quality sleep to let your cardiovascular system rest.\n"
                f"- **Hydrate**: Drink plenty of water and avoid sugary soda drinks."
            )

    # 6. Default answer
    else:
        anomalies_info = f" indicative of {', '.join(anomalies)}" if anomalies else ""
        reply = (
            f"{model_tag} I have noted your message. As a clinical simulation assistant, I will keep in mind your uploaded "
            f"{category} showing {status} (confidence: {prob}%{anomalies_info}).\n\n"
            f"Could you please specify if you'd like guidance regarding: **diet recommendations, exercise guidelines, "
            f"understanding your diagnostic metrics**, or **what clinical tests to discuss with your doctor**?"
        )

    return {"reply": reply}


# API: Get Patient Queue (Doctor View)
@app.get("/api/reports")
async def get_reports():
    # Sort reports by probability desc (highest risk first)
    sorted_reports = sorted(REPORTS_DATABASE.values(), key=lambda x: x["probability"], reverse=True)
    return sorted_reports


# API: Sign Off / Confirm Diagnosis (Doctor View)
@app.post("/api/reports/{report_id}/signoff")
async def signoff_report(report_id: str, request: ReportSignOffRequest):
    if report_id not in REPORTS_DATABASE:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report = REPORTS_DATABASE[report_id]
    report["doctor_notes"] = request.doctor_notes
    report["status"] = request.confirm_diagnosis
    report["probability"] = request.risk_probability
    report["doctor_signed"] = True
    report["doctor_signature_date"] = datetime.date.today().isoformat()
    
    REPORTS_DATABASE[report_id] = report
    return report


# API: PDF Generation Endpoint (returns a beautiful generated PDF)
@app.get("/api/reports/{report_id}/pdf")
async def get_report_pdf(report_id: str):
    if report_id not in REPORTS_DATABASE:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report = REPORTS_DATABASE[report_id]
    
    if not REPORTLAB_AVAILABLE:
        # Fallback if ReportLab is not available
        return {"error": "ReportLab not installed. Cannot compile PDF."}
    
    # Create file-like buffer in memory
    buffer = io.BytesIO()
    
    # Set up document
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    story = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'ReportTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=colors.HexColor('#ff3366'), # Crimson
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'ReportSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#64748b'), # Slate grey
        spaceAfter=20
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=12,
        spaceAfter=8,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155'),
        spaceAfter=10
    )
    
    meta_label = ParagraphStyle(
        'MetaLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#475569')
    )

    meta_val = ParagraphStyle(
        'MetaValue',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=12,
        textColor=colors.HexColor('#0f172a')
    )

    # Document Header
    story.append(Paragraph("CARDIO.AI CLINICAL REPORT", title_style))
    story.append(Paragraph(f"PRELIMINARY AI CARDIOVASCULAR RISK EVALUATION & CLINICAL SIGN-OFF", subtitle_style))
    
    # Horizontal line
    d = Drawing(doc.width, 10)
    d.add(Line(0, 5, doc.width, 5, strokeColor=colors.HexColor('#cbd5e1'), strokeWidth=1))
    story.append(d)
    story.append(Spacer(1, 15))
    
    # Patient Demographics Table
    demographic_data = [
        [
            Paragraph("Patient Name:", meta_label), Paragraph(report["patient_name"], meta_val),
            Paragraph("Submission Time:", meta_label), Paragraph(report["date"], meta_val)
        ],
        [
            Paragraph("Age / Gender:", meta_label), Paragraph(f"{report.get('patient_age', 'N/A')} yrs / {report.get('patient_gender', 'N/A')}", meta_val),
            Paragraph("Modality / Scan:", meta_label), Paragraph(report["image_category"], meta_val)
        ],
        [
            Paragraph("Height / Weight:", meta_label), Paragraph(f"{report.get('patient_height', 'N/A')} cm / {report.get('patient_weight', 'N/A')} kg", meta_val),
            Paragraph("Blood Group:", meta_label), Paragraph(report.get("patient_blood_group", "N/A"), meta_val)
        ],
        [
            Paragraph("Report Reference:", meta_label), Paragraph(f"REF-{report['id'].upper()}", meta_val),
            Paragraph("AI Engine Model:", meta_label), Paragraph(report["model_used"], meta_val)
        ]
    ]
    
    demo_table = Table(demographic_data, colWidths=[100, 150, 100, 150])
    demo_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor('#f1f5f9')),
    ]))
    story.append(demo_table)
    story.append(Spacer(1, 20))
    
    # AI Prediction Metrics Box
    story.append(Paragraph("AI Diagnostics Prediction Summary", section_heading))
    
    status_color = '#ef4444' if "Detected" in report["status"] else '#22c55e'
    status_para = ParagraphStyle(
        'StatusText',
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=14,
        textColor=colors.HexColor(status_color)
    )
    
    metrics_data = [
        [Paragraph("AI CLASSIFICATION STATUS:", meta_label), Paragraph(report["status"].upper(), status_para)],
        [Paragraph("DISEASE RISK PROBABILITY:", meta_label), Paragraph(f"{report['probability']}%", meta_val)],
        [Paragraph("HIGHLIGHTED ANOMALIES:", meta_label), Paragraph(", ".join(report["anomalies"]) if report["anomalies"] else "None Detected", meta_val)]
    ]
    
    metrics_table = Table(metrics_data, colWidths=[180, 320])
    metrics_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 12),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
    ]))
    story.append(metrics_table)
    story.append(Spacer(1, 20))
    
    # Doctor Review Portal
    story.append(Paragraph("Clinical Practitioner Sign-off & Recommendations", section_heading))
    
    if report["doctor_signed"]:
        signature_block = [
            [Paragraph("Clinician Signature Status:", meta_label), Paragraph("VERIFIED AND SIGNED OFF", ParagraphStyle('SignText', fontName='Helvetica-Bold', fontSize=10, textColor=colors.HexColor('#22c55e')))],
            [Paragraph("Sign-off Date:", meta_label), Paragraph(report["doctor_signature_date"], meta_val)],
            [Paragraph("Doctor Clinical Notes & Care Directives:", meta_label), Paragraph(report["doctor_notes"] or "No specific notes provided.", body_style)]
        ]
    else:
        signature_block = [
            [Paragraph("Clinician Signature Status:", meta_label), Paragraph("PENDING REVIEW / PRE-AUTHORIZATION", ParagraphStyle('SignText', fontName='Helvetica-Bold', fontSize=10, textColor=colors.HexColor('#f59e0b')))],
            [Paragraph("Doctor Clinical Notes & Care Directives:", meta_label), Paragraph("This report has not yet been reviewed or approved by an attending physician. Attending comments are pending patient clinical consult.", body_style)]
        ]
        
    sig_table = Table(signature_block, colWidths=[180, 320])
    sig_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('PADDING', (0,0), (-1,-1), 10),
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc') if report["doctor_signed"] else colors.HexColor('#fffbeb')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#cbd5e1') if report["doctor_signed"] else colors.HexColor('#fef3c7')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1') if report["doctor_signed"] else colors.HexColor('#fef3c7')),
    ]))
    story.append(sig_table)
    story.append(Spacer(1, 40))
    
    # Disclaimer block
    disclaimer_style = ParagraphStyle(
        'DisclaimerText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#94a3b8'),
        alignment=1 # Centered
    )
    story.append(Paragraph(
        "<b>LEGAL DISCLAIMER:</b> CardioAI is a clinical simulation and decision support tool for screening purposes only. "
        "The diagnostic metrics and automated predictions are simulated model evaluations and do not constitute absolute "
        "medical diagnoses. Patients must cross-examine these findings with formal electrocardiography and physical examinations "
        "by qualified healthcare practitioners.",
        disclaimer_style
    ))
    
    # Build doc
    doc.build(story)
    
    # Retrieve the PDF content from buffer
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=CardioAI_Report_{report_id}.pdf"}
    )


# Serve Static Files (SPA Pages)
# First let's check if the directory contains index.html, style.css, app.js
@app.get("/")
async def serve_index():
    return FileResponse("index.html")

# Mount directories (assets, style.css, app.js)
# We can do specific routes or Mount directories. Mounting C:\himaja directly might lead to recursive problems, so let's serve static assets and specific files.
@app.get("/style.css")
async def serve_css():
    return FileResponse("style.css")

@app.get("/app.js")
async def serve_js():
    return FileResponse("app.js")

if os.path.exists("assets"):
    app.mount("/assets", StaticFiles(directory="assets"), name="assets")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
