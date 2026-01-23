from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import google.generativeai as genai
import requests
import httpx
from auth import hash_password, verify_password, create_access_token, get_current_user

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Configure Gemini
genai.configure(api_key=os.environ['GEMINI_API_KEY'])

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

class CoopMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"
        return response

app.add_middleware(CoopMiddleware)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== Models ====================

# Auth Models
class UserSignup(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class GoogleAuthRequest(BaseModel):
    token: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    auth_provider: str = "email"  # email or google
    google_id: Optional[str] = None
    password_hash: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_verified: bool = False
    verification_token: Optional[str] = None

class ChatMessage(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str

class JobSearchRequest(BaseModel):
    query: str
    location: Optional[str] = None
    page: int = 1
    num_pages: int = 1

class ResumeGenerateRequest(BaseModel):
    personal_info: Dict[str, Any]
    work_experience: List[Dict[str, Any]]
    education: List[Dict[str, Any]]
    skills: List[str]
    additional_info: Optional[str] = None

class ResumeAnalyzeRequest(BaseModel):
    resume_text: str

class CoverLetterRequest(BaseModel):
    job_title: str
    company_name: str
    job_description: str
    resume_text: str
    additional_notes: Optional[str] = None

class Resume(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ResumeCreate(BaseModel):
    user_id: str
    title: str
    content: str

# ==================== Authentication Endpoints ====================

@api_router.post("/auth/signup")
async def signup(user_data: UserSignup):
    """Register a new user with email and password"""
    try:
        # Check if user already exists
        existing_user = await db.users.find_one({"email": user_data.email})
        
        user_to_email = None
        verification_token = None
        
        if existing_user:
            if existing_user.get('is_verified'):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already registered"
                )
            else:
                # User exists but not verified. Resend email.
                user_to_email = existing_user
                verification_token = existing_user.get('verification_token')
                if not verification_token:
                    verification_token = str(uuid.uuid4())
                    await db.users.update_one(
                        {"_id": existing_user['_id']},
                        {"$set": {"verification_token": verification_token}}
                    )
        else:
            # Create new user
            verification_token = str(uuid.uuid4())
            user = User(
                email=user_data.email,
                full_name=user_data.full_name,
                auth_provider="email",
                password_hash=hash_password(user_data.password),
                is_verified=False,
                verification_token=verification_token
            )
            
            # Save to database
            user_dict = user.model_dump()
            user_dict['created_at'] = user_dict['created_at'].isoformat()
            await db.users.insert_one(user_dict)
            user_to_email = user
            
        # Send Verification Email
        verify_link = f"http://localhost:3000/verify-email?token={verification_token}"
        
        message = MessageSchema(
            subject="Verify Your Email - Resume Genius",
            recipients=[user_to_email['email'] if isinstance(user_to_email, dict) else user_to_email.email],
            body=f"""
            <p>Hello {user_to_email.get('full_name') if isinstance(user_to_email, dict) else user_to_email.full_name},</p>
            <p>Thank you for signing up. Please verify your email address to activate your account:</p>
            <p><a href="{verify_link}">Verify Email</a></p>
            <p>If you didn't create an account, please ignore this email.</p>
            """,
            subtype=MessageType.html
        )
        
        fm = FastMail(email_conf)
        await fm.send_message(message)
        
        return {
            "message": "Please check your email to verify your account."
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Signup error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Signup failed: {str(e)}")

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    """Login with email and password"""
    try:
        # Find user
        user = await db.users.find_one({"email": credentials.email})
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Verify password
        if not user.get('password_hash') or not verify_password(credentials.password, user['password_hash']):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
            
        # Legacy support: Default to True if field is missing (for existing users)
        if not user.get('is_verified', True):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email not verified. Please check your inbox."
            )
        
        # Create access token
        access_token = create_access_token(data={"sub": user['id'], "email": user['email']})
        
        return TokenResponse(
            access_token=access_token,
            user={
                "id": user['id'],
                "email": user['email'],
                "full_name": user['full_name']
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Login error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")

@api_router.post("/auth/google", response_model=TokenResponse)
async def google_auth(auth_request: GoogleAuthRequest):
    """Authenticate with Google OAuth token"""
    try:
        # Verify Google token
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://oauth2.googleapis.com/tokeninfo?id_token={auth_request.token}"
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid Google token"
                )
            
            google_data = response.json()
            
            # Verify the token is for our app
            if google_data.get('aud') != os.environ.get('GOOGLE_CLIENT_ID'):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token audience"
                )
            
            email = google_data.get('email')
            google_id = google_data.get('sub')
            name = google_data.get('name', email.split('@')[0])
            
            # Find or create user
            user = await db.users.find_one({"email": email})
            
            if not user:
                # Create new user
                new_user = User(
                    email=email,
                    full_name=name,
                    auth_provider="google",
                    google_id=google_id,
                    is_verified=True
                )
                user_dict = new_user.model_dump()
                user_dict['created_at'] = user_dict['created_at'].isoformat()
                await db.users.insert_one(user_dict)
                user = user_dict
            else:
                # Update google_id if not set
                if not user.get('google_id'):
                    await db.users.update_one(
                        {"email": email},
                        {"$set": {"google_id": google_id}}
                    )
            
            # Create access token
            access_token = create_access_token(data={"sub": user['id'], "email": user['email']})
            
            return TokenResponse(
                access_token=access_token,
                user={
                    "id": user['id'],
                    "email": user['email'],
                    "full_name": user['full_name']
                }
            )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Google auth error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Google authentication failed: {str(e)}")

@api_router.post("/auth/verify-email")
async def verify_email(token: str):
    """Verify user email with token"""
    try:
        user = await db.users.find_one({"verification_token": token})
        if not user:
            raise HTTPException(status_code=400, detail="Invalid verification token")
        
        await db.users.update_one(
            {"_id": user['_id']},
            {
                "$set": {"is_verified": True},
                "$unset": {"verification_token": ""}
            }
        )
        
        return {"message": "Email verified successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Verification error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user information"""
    try:
        user = await db.users.find_one({"id": current_user["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get user error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get user: {str(e)}")

# ==================== Job Search Endpoints ====================

@api_router.post("/jobs/search")
async def search_jobs(request: JobSearchRequest):
    """Search for jobs using RapidAPI JSearch"""
    try:
        url = "https://jsearch.p.rapidapi.com/search"
        
        # Build query
        query = request.query
        if request.location:
            query = f"{query} in {request.location}"
        
        querystring = {
            "query": query,
            "page": str(request.page),
            "num_pages": str(request.num_pages)
        }
        
        headers = {
            "x-rapidapi-host": "jsearch.p.rapidapi.com",
            "x-rapidapi-key": os.environ['RAPIDAPI_KEY']
        }
        
        response = requests.get(url, headers=headers, params=querystring)
        response.raise_for_status()
        
        return response.json()
    except Exception as e:
        logger.error(f"Job search error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Job search failed: {str(e)}")

# ==================== Gemini AI Endpoints ====================

@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(request: ChatMessage, current_user: dict = Depends(get_current_user)):
    """Chat with Gemini AI assistant for resume and career advice"""
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        # Add context to the conversation
        context = """You are a helpful and friendly career advisor. 
        
        CRITICAL INSTRUCTIONS:
        1. Keep your responses SHORT and CONCISE.
        2. style: conversational, like a chat message. NOT a email or essay.
        3. Avoid long paragraphs. Use bullet points only if absolutely necessary and keep them brief.
        4. Do not provide a wall of text.
        5. If the user asks a complex question, give a high-level summary and ask if they want more details.
        
        Your goal is to have a natural back-and-forth conversation."""
        
        full_prompt = f"{context}\n\nUser: {request.message}\n\nAssistant:"
        
        response = model.generate_content(full_prompt)
        
        # Check if the response was blocked
        if response.prompt_feedback and response.prompt_feedback.block_reason:
            return ChatResponse(response="I'm sorry, I cannot answer that question as it violates my safety guidelines. Please ask something else related to career advice.")

        try:
             return ChatResponse(response=response.text)
        except ValueError:
             # This usually happens if the response was blocked but no block_reason was explicitly in the top-level
             return ChatResponse(response="I'm sorry, I couldn't generate a response for that. Could you please rephrase your question?")
             
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        # Return a friendly error instead of 500
        return ChatResponse(response="I'm having trouble connecting right now. Please try again in a moment.")

@api_router.post("/resume/generate")
async def generate_resume(request: ResumeGenerateRequest):
    """Generate a professional resume using Gemini AI"""
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        prompt = f"""Generate a professional, ATS-friendly resume based on the following information. 
        
        CRITICAL: Output must be valid JSON only, without any markdown formatting or explanation. 
        Structure the JSON exactly as follows:
        {{
            "personal_info": {{
                "name": "...",
                "email": "...",
                "phone": "...",
                "location": "...",
                "summary": "..."
            }},
            "work_experience": [
                {{
                    "company": "...",
                    "position": "...",
                    "duration": "...",
                    "description": ["bullet point 1", "bullet point 2"] 
                }}
            ],
            "education": [
                {{
                    "school": "...",
                    "degree": "...",
                    "year": "..."
                }}
            ],
            "skills": ["skill1", "skill2"],
            "additional_info": "..."
        }}

        Input Data:
        Personal Information: {request.personal_info}
        Work Experience: {request.work_experience}
        Education: {request.education}
        Skills: {', '.join(request.skills)}
        Additional Information: {request.additional_info or 'None'}
        
        Enhance the content with professional action verbs and clear achievements.
        Ensure the 'description' in work experience is an array of strings (bullet points).
        """

        response = model.generate_content(prompt)
        
        # Clean up the response to ensure it's valid JSON
        text = response.text.replace('```json', '').replace('```', '').strip()
        
        import json
        resume_json = json.loads(text)
        
        return {"resume": resume_json}
    except Exception as e:
        logger.error(f"Resume generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Resume generation failed: {str(e)}")

import pypdf
import docx
from fastapi import UploadFile, File

# ... (Helper function for analysis reuse)
async def _get_resume_analysis(text: str):
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        prompt = f"""As a professional resume reviewer, analyze the following resume.
        
        CRITICAL: Output must be valid JSON only, without any markdown formatting.
        Structure the JSON exactly as follows:
        {{
            "score": 85,
            "summary": "A brief 2-3 sentence summary of the resume quality.",
            "strengths": ["strength 1", "strength 2", "strength 3"],
            "improvements": ["improvement 1", "improvement 2", "improvement 3"],
            "detailed_feedback": [
                {{
                    "section": "Experience",
                    "feedback": "Use more action verbs..."
                }},
                {{
                     "section": "Skills",
                     "feedback": "Group skills by category..."
                }}
            ],
            "ats_tips": ["tip 1", "tip 2"],
            "missing_keywords": ["keyword 1", "keyword 2"]
        }}

        Resume:
        {text}

        Provide concise, actionable, and high-quality feedback."""

        response = model.generate_content(prompt)
        text_resp = response.text.replace('```json', '').replace('```', '').strip()
        import json
        return json.loads(text_resp)
    except Exception as e:
        logger.error(f"Gemini analysis error: {str(e)}")
        raise e

@api_router.post("/resume/analyze")
async def analyze_resume(request: ResumeAnalyzeRequest):
    """Analyze a resume and provide improvement suggestions using Gemini AI"""
    try:
        analysis_text = await _get_resume_analysis(request.resume_text)
        return {"analysis": analysis_text}
    except Exception as e:
        logger.error(f"Resume analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Resume analysis failed: {str(e)}")

@api_router.post("/resume/analyze-upload")
async def analyze_resume_upload(file: UploadFile = File(...)):
    """Analyze a resume from an uploaded file (PDF or DOCX)"""
    try:
        text = ""
        filename = file.filename.lower()
        
        if filename.endswith('.pdf'):
            pdf_reader = pypdf.PdfReader(file.file)
            for page in pdf_reader.pages:
                text += page.extract_text() or ""
        elif filename.endswith('.docx'):
            doc = docx.Document(file.file)
            for para in doc.paragraphs:
                text += para.text + "\n"
        else:
             raise HTTPException(status_code=400, detail="Unsupported file format. Please upload PDF or DOCX.")

        if not text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from the file.")

        analysis_text = await _get_resume_analysis(text)
        return {"analysis": analysis_text}
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Resume upload analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@api_router.post("/coverletter/generate")
async def generate_cover_letter(request: CoverLetterRequest):
    """Generate a personalized cover letter using Gemini AI"""
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        

        prompt = f"""Generate a professional, personalized cover letter for the following:

Job Title: {request.job_title}
Company: {request.company_name}

Job Description:
{request.job_description}

Candidate's Resume/Background:
{request.resume_text}

Additional Notes:
{request.additional_notes or 'None'}

CRITICAL: Output must be valid JSON only. Structure:
{{
    "candidate_info": {{
        "name": "[Candidate Name]", 
        "email": "[Email]",
        "phone": "[Phone]"
    }},
    "recipient_info": {{
        "name": "Hiring Manager",
        "company": "{request.company_name}",
        "address": "[Company Address if known, else omit]"
    }},
    "subject": "Application for {request.job_title}",
    "salutation": "Dear Hiring Manager,",
    "opening": "Strong opening paragraph...",
    "body_paragraphs": ["paragraph 1", "paragraph 2", "paragraph 3"],
    "closing": "Strong closing paragraph...",
    "signoff": "Sincerely,"
}}
"""

        response = model.generate_content(prompt)
        text_resp = response.text.replace('```json', '').replace('```', '').strip()
        import json
        return {"cover_letter": json.loads(text_resp)}
    except Exception as e:
        logger.error(f"Cover letter generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Cover letter generation failed: {str(e)}")

# ==================== Resume CRUD Endpoints ====================

@api_router.post("/resumes", response_model=Resume)
async def create_resume(input: ResumeCreate):
    """Save a resume to the database"""
    try:
        resume_obj = Resume(**input.model_dump())
        
        doc = resume_obj.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        
        await db.resumes.insert_one(doc)
        return resume_obj
    except Exception as e:
        logger.error(f"Resume creation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Resume creation failed: {str(e)}")

@api_router.get("/resumes/{user_id}", response_model=List[Resume])
async def get_user_resumes(user_id: str):
    """Get all resumes for a user"""
    try:
        resumes = await db.resumes.find({"user_id": user_id}, {"_id": 0}).to_list(100)
        
        for resume in resumes:
            if isinstance(resume['created_at'], str):
                resume['created_at'] = datetime.fromisoformat(resume['created_at'])
            if isinstance(resume['updated_at'], str):
                resume['updated_at'] = datetime.fromisoformat(resume['updated_at'])
        
        return resumes
    except Exception as e:
        logger.error(f"Get resumes error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Get resumes failed: {str(e)}")

@api_router.delete("/resumes/{resume_id}")
async def delete_resume(resume_id: str):
    """Delete a resume"""
    try:
        result = await db.resumes.delete_one({"id": resume_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Resume not found")
        return {"message": "Resume deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Resume deletion error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Resume deletion failed: {str(e)}")

# ==================== Health Check ====================

@api_router.get("/")
async def root():
    return {"message": "Resume Genius API is running", "status": "healthy"}

@api_router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "gemini_configured": bool(os.environ.get('GEMINI_API_KEY')),
        "rapidapi_configured": bool(os.environ.get('RAPIDAPI_KEY'))
    }



app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# ==================== Password Reset ====================

from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from pydantic import EmailStr

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

# Email Configuration
# Handle potential mismatch in env var names (MAIL_ vs SMTP_)
mail_username = os.environ.get("MAIL_USERNAME") or os.environ.get("SMTP_MAIL") or ""
mail_password = os.environ.get("MAIL_PASSWORD") or os.environ.get("SMTP_PASSWORD") or ""
mail_server = os.environ.get("MAIL_SERVER") or os.environ.get("SMTP_HOST") or "smtp.gmail.com"
mail_port = int(os.environ.get("MAIL_PORT") or os.environ.get("SMTP_PORT") or 587)
mail_from = os.environ.get("MAIL_FROM") or mail_username

# Check if we have credentials to report helpful errors
if not mail_username or not mail_password:
    logger.warning("SMTP Credentials missing. Forgot Password feature will fail.")

email_conf = ConnectionConfig(
    MAIL_USERNAME=mail_username,
    MAIL_PASSWORD=mail_password,
    MAIL_FROM=mail_from,
    MAIL_PORT=mail_port,
    MAIL_SERVER=mail_server,
    # Gmail typically uses 465 for SSL or 587 for TLS
    MAIL_STARTTLS=True if mail_port == 587 else False,
    MAIL_SSL_TLS=True if mail_port == 465 else False,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True,
    TIMEOUT=60 # Extended timeout for slower networks
)

@api_router.post("/auth/forgot-password")
async def forgot_password(request: PasswordResetRequest):
    """Request a password reset link"""
    try:
        user = await db.users.find_one({"email": request.email})
        if not user:
            # Don't reveal if user exists
            return {"message": "If the email exists, a reset link has been sent."}
        
        # Generate token
        reset_token = str(uuid.uuid4())
        
        # Save token to user (expires in 1 hour)
        await db.users.update_one(
            {"email": request.email},
            {"$set": {
                "reset_token": reset_token,
                "reset_expires": datetime.now(timezone.utc).timestamp() + 3600
            }}
        )
        
        # Send Email
        reset_link = f"http://localhost:3000/reset-password?token={reset_token}"
        
        message = MessageSchema(
            subject="Reset Your Password - Resume Genius",
            recipients=[request.email],
            body=f"""
            <p>Hello {user.get('full_name', 'User')},</p>
            <p>You requested a password reset. Click the link below to verify your email and set a new password:</p>
            <p><a href="{reset_link}">Reset Password</a></p>
            <p>If you didn't request this, please ignore this email.</p>
            <p>Link expires in 1 hour.</p>
            """,
            subtype=MessageType.html
        )
        
        fm = FastMail(email_conf)
        await fm.send_message(message)
        
        return {"message": "If the email exists, a reset link has been sent."}
        
    except Exception as e:
        print(f"DEBUG EMAIL ERROR: {str(e)}") # PRINT TO CONSOLE
        logger.error(f"Forgot password error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process request: {str(e)}")

@api_router.post("/auth/reset-password")
async def reset_password(request: PasswordResetConfirm):
    """Reset password with token"""
    try:
        # Find user with token
        user = await db.users.find_one({"reset_token": request.token})
        
        if not user:
            raise HTTPException(status_code=400, detail="Invalid or expired token")
            
        # Check expiration
        if datetime.now(timezone.utc).timestamp() > user.get('reset_expires', 0):
            raise HTTPException(status_code=400, detail="Token expired")
            
        # Update password
        new_hash = hash_password(request.new_password)
        
        await db.users.update_one(
            {"_id": user['_id']},
            {
                "$set": {"password_hash": new_hash},
                "$unset": {"reset_token": "", "reset_expires": ""}
            }
        )
        
        return {"message": "Password updated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Reset password error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to reset password: {str(e)}")

@api_router.post("/test-email")
async def test_email(to_email: str):
    """Test email configuration"""
    try:
        message = MessageSchema(
            subject="Test Email - Resume Genius",
            recipients=[to_email],
            body="If you received this, your email configuration is working correctly!",
            subtype=MessageType.html
        )
        
        fm = FastMail(email_conf)
        await fm.send_message(message)
        
        return {"message": "Test email sent successfully"}
    except Exception as e:
        logger.error(f"Test email error: {str(e)}")
        # Return detailed error
        return {"error": str(e), "detail": "Check server logs for more info"}

# Include the router in the main app
app.include_router(api_router)
