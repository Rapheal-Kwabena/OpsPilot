# OpsPilot - Complete Setup & Deployment Guide

## ⚡ Quick Start (5 minutes)

### Step 1: Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # macOS/Linux
# On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file with your keys
cp .env.example .env

# Edit .env and add:
# SUPABASE_URL=your-supabase-url
# SUPABASE_KEY=your-supabase-anon-key
# GROQ_API_KEY=your-groq-api-key
# JWT_SECRET=any-random-string

# Run the server
python3 -m uvicorn app.main:app --reload --port 8000
```

✅ Backend running at `http://localhost:8000`

### Step 2: Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

✅ Frontend running at `http://localhost:5173`

---

## 🗄️ Database Setup (Required!)

### Using Supabase (Recommended)

1. **Sign up** at [supabase.com](https://supabase.com) (free)

2. **Create new project** and wait for it to initialize

3. **Go to SQL Editor** and run this script:

```sql
-- Create users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create workflows table
CREATE TABLE workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  content TEXT NOT NULL,
  content_type TEXT,
  status TEXT DEFAULT 'pending',
  processing_time FLOAT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create workflow_results table
CREATE TABLE workflow_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  agent TEXT NOT NULL,
  result JSONB,
  processing_time FLOAT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX idx_workflows_user_id ON workflows(user_id);
CREATE INDEX idx_workflow_results_workflow_id ON workflow_results(workflow_id);
```

4. **Get your API keys**:
   - Go to `Settings` → `API`
   - Copy `Project URL` and set as `SUPABASE_URL`
   - Copy `anon public` key and set as `SUPABASE_KEY`

5. **Update `.env` files** with your Supabase credentials

---

## 🔑 Get Groq API Key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up (free account)
3. Go to **API Keys**
4. Create new key and copy it
5. Add to backend `.env` as `GROQ_API_KEY=your-key`

---

## 🧪 Test the Application

### 1. Sign Up
- Open `http://localhost:5173`
- Click "Sign Up"
- Enter email: `test@example.com`
- Enter password: `password123`
- Click "Sign Up"

### 2. Upload Test Document

**Option A: Paste Invoice Text**
```
INVOICE #INV-2026-001
From: ABC Supplies Inc.
To: Your Company Name
Date: May 21, 2026
Due Date: June 21, 2026

Items:
- Widget A x 10 @ $50 = $500
- Service B x 2 @ $250 = $500

Subtotal: $1,000
Tax (10%): $100
TOTAL: $1,100

Payment Terms: Net 30
```

Click "Process Text" and watch it extract invoice data

**Option B: Upload Sample File**
- Create `invoice.txt` with the text above
- Drag it to the upload area OR click to browse
- Watch status change: pending → processing → completed

### 3. View Results

Once processing completes (usually <5s):
- Results appear in right panel
- Click "Copy Results as JSON" to get structured data
- Each field can be expanded to see details

---

## 🚀 Deployment

### Deploy Backend to Render

1. **Push code to GitHub**

2. **Go to [render.com](https://render.com)** and sign up (free)

3. **Create New Web Service**:
   - Connect your GitHub repository
   - Set Build Command: `pip install -r requirements.txt`
   - Set Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 8000`

4. **Add Environment Variables** in Render dashboard:
   ```
   SUPABASE_URL=your-supabase-url
   SUPABASE_KEY=your-supabase-key
   GROQ_API_KEY=your-groq-api-key
   JWT_SECRET=random-string
   ```

5. **Deploy** and copy the URL (e.g., `https://opspilot-backend.onrender.com`)

### Deploy Frontend to Vercel

1. **Go to [vercel.com](https://vercel.com)** and sign in with GitHub

2. **Import Project**:
   - Select your GitHub repo
   - Framework: `Vite`
   - Root Directory: `frontend`

3. **Add Environment Variable**:
   ```
   VITE_API_URL=https://opspilot-backend.onrender.com
   ```
   (Use your Render backend URL)

4. **Deploy** - your app is live!

---

## 🧠 How the AI Agents Work

### Content Type Detection
The system automatically detects what kind of document you uploaded:
- **Invoice** → Finance Agent
- **Customer Message** → Support Agent  
- **Report/Analysis** → Analytics Agent
- **Task/Reminder** → Scheduler Agent

### Finance Agent
Extracts:
- Vendor name
- Amount & currency
- Date & due date
- Tax information
- Total amount
- Line items
- Payment terms

**Example output:**
```json
{
  "vendor": "ABC Supplies Inc.",
  "amount": "1100",
  "currency": "USD",
  "date": "May 21, 2026",
  "tax": "100",
  "total": "1100",
  "invoice_number": "INV-2026-001"
}
```

### Support Agent
Generates:
- Sentiment analysis
- Urgency assessment
- Professional response
- Action items
- Follow-up requirements

### Analytics Agent
Provides:
- Executive summary
- Key insights
- Entity extraction (people, companies, locations)
- Sentiment & tone
- Main topics
- Recommendations

### Scheduler Agent
Extracts:
- Tasks & priorities
- Deadlines & due dates
- Meetings & participants
- Reminders
- Next steps
- Critical dates

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Groq API error" | Check `GROQ_API_KEY` is set correctly in backend `.env` |
| "Database connection failed" | Verify `SUPABASE_URL` and `SUPABASE_KEY` are correct |
| "Workflows stuck on processing" | Check backend is running: `http://localhost:8000/health` |
| "CORS errors" | Make sure `VITE_API_URL` in frontend `.env` matches backend URL |
| "File upload fails" | Check file size <5MB and format is PDF/TXT/JPG/PNG |
| "Login fails" | Clear browser cache, check email/password are correct |

### Check Backend Health
```bash
curl http://localhost:8000/health
# Should return: {"status":"ok"}
```

### Check API Endpoints
```bash
# List all workflows (requires valid token)
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8000/api/workflows/
```

---

## 📊 Project Structure

```
OpsPilot/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application
│   │   ├── config.py            # Environment settings
│   │   ├── db.py                # Database connection
│   │   ├── routes/              # API routes
│   │   ├── agents/              # AI agents
│   │   ├── services/            # Business logic
│   │   └── models/              # Data models
│   ├── venv/                    # Python virtual environment
│   ├── requirements.txt         # Python dependencies
│   └── .env                     # Environment variables (create this)
│
├── frontend/
│   ├── src/
│   │   ├── pages/               # React pages
│   │   ├── components/          # React components
│   │   ├── services/            # API client
│   │   ├── store/               # State management
│   │   ├── types/               # TypeScript types
│   │   ├── App.tsx              # Main app
│   │   └── index.css            # Styles
│   ├── package.json
│   ├── vite.config.ts
│   └── .env                     # Frontend env vars
│
└── README.md
```

---

## 🛠️ Tech Stack

- **Frontend**: React 19 + TypeScript + Tailwind CSS + Zustand
- **Backend**: FastAPI + Python 3.9+
- **Database**: Supabase (PostgreSQL)
- **AI**: Groq API (Mixtral-8x7b LLM)
- **Auth**: JWT + bcrypt
- **Deployment**: Vercel (frontend) + Render (backend)

---

## 📝 API Documentation

### Authentication

#### Sign Up
```bash
POST /api/auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response:
{
  "access_token": "jwt-token-here",
  "token_type": "bearer",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "created_at": "2026-05-21T00:00:00"
  }
}
```

#### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

### Workflows

#### Upload File or Text
```bash
POST /api/workflows/upload
Authorization: Bearer your-token
Content-Type: multipart/form-data

# For file upload:
file=<binary-file>

# For text upload:
text_content=<your-text-here>

Response:
{
  "id": "workflow-id",
  "filename": "invoice.txt",
  "content_type": "invoice",
  "status": "pending",
  "created_at": "2026-05-21T00:00:00"
}
```

#### Get Workflows
```bash
GET /api/workflows/
Authorization: Bearer your-token

Response: [
  { "id": "...", "filename": "...", "status": "completed", ... },
  { "id": "...", "filename": "...", "status": "processing", ... }
]
```

#### Get Workflow Result
```bash
GET /api/workflows/{workflow-id}
Authorization: Bearer your-token

Response:
{
  "workflow": { ... },
  "result": {
    "id": "result-id",
    "agent": "Finance Agent",
    "result": { ... extracted data ... },
    "processing_time": 2.34
  }
}
```

---

## 🎓 Learning Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Groq API Docs](https://console.groq.com/docs)
- [Supabase Docs](https://supabase.com/docs)

---

## 💡 Tips for Success

1. **Start with localhost** - Get everything working locally before deploying
2. **Use sample data** - Test with the provided invoice examples
3. **Check logs** - Always look at terminal output when something fails
4. **Clear cache** - If frontend acts weird, clear browser cache
5. **Monitor usage** - Keep track of Groq API calls (free tier has limits)

---

**Built for hackathons. Ship fast. 🚀**
