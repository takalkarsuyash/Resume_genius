from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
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

@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(user_data: UserSignup):
    """Register a new user with email and password"""
    try:
        # Check if user already exists
        existing_user = await db.users.find_one({"email": user_data.email})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create new user
        user = User(
            email=user_data.email,
            full_name=user_data.full_name,
            auth_provider="email",
            password_hash=hash_password(user_data.password)
        )
        
        # Save to database
        user_dict = user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        await db.users.insert_one(user_dict)
        
        # Create access token
        access_token = create_access_token(data={"sub": user.id, "email": user.email})
        
        return TokenResponse(
            access_token=access_token,
            user={
                "id": user.id,
                "email": user.email,
                "full_name": user.full_name
            }
        )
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
                    google_id=google_id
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
        context = """You are a professional career advisor and resume expert. 
        Help users with resume writing, career advice, job search strategies, 
        interview preparation, and professional development. Be friendly, 
        professional, and provide actionable advice."""
        
        full_prompt = f"{context}\n\nUser: {request.message}\n\nAssistant:"
        
        response = model.generate_content(full_prompt)
        
        return ChatResponse(response=response.text)
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")

@api_router.post("/resume/generate")
async def generate_resume(request: ResumeGenerateRequest):
    """Generate a professional resume using Gemini AI"""
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        prompt = f"""Generate a professional, ATS-friendly resume in a clean format based on the following information:

Personal Information:
{request.personal_info}

Work Experience:
{request.work_experience}

Education:
{request.education}

Skills:
{', '.join(request.skills)}

Additional Information:
{request.additional_info or 'None'}

Please create a well-structured resume with:
1. A strong professional summary
2. Properly formatted work experience with achievements
3. Education section
4. Skills section organized by category
5. Use action verbs and quantify achievements where possible

Format the resume in a clean, professional manner."""

        response = model.generate_content(prompt)
        
        return {"resume": response.text}
    except Exception as e:
        logger.error(f"Resume generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Resume generation failed: {str(e)}")

@api_router.post("/resume/analyze")
async def analyze_resume(request: ResumeAnalyzeRequest):
    """Analyze a resume and provide improvement suggestions using Gemini AI"""
    try:
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        prompt = f"""As a professional resume reviewer, analyze the following resume and provide:

1. Overall assessment (score out of 10)
2. Strengths
3. Areas for improvement
4. Specific suggestions for each section
5. ATS optimization recommendations
6. Keywords that should be added

Resume:
{request.resume_text}

Provide detailed, actionable feedback."""

        response = model.generate_content(prompt)
        
        return {"analysis": response.text}
    except Exception as e:
        logger.error(f"Resume analysis error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Resume analysis failed: {str(e)}")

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

Create a compelling cover letter that:
1. Shows genuine interest in the position and company
2. Highlights relevant experience and skills from the resume
3. Demonstrates understanding of the job requirements
4. Is professional yet personable
5. Includes a strong opening and closing
6. Is concise (around 3-4 paragraphs)"""

        response = model.generate_content(prompt)
        
        return {"cover_letter": response.text}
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

# Include the router in the main app
app.include_router(api_router)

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
